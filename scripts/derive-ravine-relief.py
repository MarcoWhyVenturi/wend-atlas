"""Offline geological detail for original WEND terrain. Protects exact coastline,
river and road geometry and all city masks. No canonical positions are altered."""
from pathlib import Path
import os,json,hashlib
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt
ROOT=Path(os.environ.get('WEND_BASE',Path(__file__).resolve().parents[1]))
M=ROOT/'public/map/3d';OUT=Path(os.environ.get('WEND_RELIEF_OUT',M));OUT.mkdir(exist_ok=True,parents=True)
r=np.asarray(Image.open(M/'eroded-relief-v4.png').convert('RGB'));H,W=r.shape[:2]
enc0=r[:,:,0].astype(np.uint16)*256+r[:,:,1].astype(np.uint16);height=enc0.astype(np.float32)/65535*4.5
land=r[:,:,2]>127;Y,X=np.mgrid[0:H,0:W].astype(np.float32);worldW=120.;worldH=120*2411/4608
src=np.asarray(Image.open(M/'elevation.png').convert('RGB').resize((W,H),Image.Resampling.BICUBIC));guide=src[:,:,0].astype(np.float32)/255
geo=np.asarray(Image.open(M/'geography.png').convert('RGB').resize((W,H),Image.Resampling.NEAREST));river=geo[:,:,0]>56
roadImage=Image.new('RGBA',(W,H));roads=Image.open(ROOT/'public/map/roads.png').convert('RGBA');layer=next(l for l in json.loads((ROOT/'public/map/layers.json').read_text()) if l['id']=='roads')
roadImage.paste(roads.resize((round(layer['width']*W/4608),round(layer['height']*H/2411)),Image.Resampling.BILINEAR),(round(layer['x']*W/4608),round(layer['y']*H/2411)))
road=np.asarray(roadImage)[:,:,3]>38
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
coast=distance_transform_edt(land)*worldW/W;riverDist=distance_transform_edt(~river)*worldW/W;roadDist=distance_transform_edt(~road)*worldW/W
settlements=np.ones((H,W),dtype=np.float32)
for p in json.loads((ROOT/'src/atlas-public.json').read_text())['labels']:
 if p.get('kind') not in ['capital','city','settlement','fortress','landmark']:continue
 x,y=p['xy'];d=np.hypot((X/(W-1)-x)*worldW,(Y/(H-1)-y)*worldH);settlements=np.minimum(settlements,smooth(.82,1.75,d))
gy,gx=np.gradient(gaussian_filter(height,2.0),worldH/H,worldW/W);slope=np.hypot(gx,gy)
allowed=smooth(.17,.47,guide)*smooth(.31,1.05,height)*smooth(.16,.63,slope)*smooth(.42,1.30,coast)*smooth(.32,1.0,riverDist)*smooth(.25,.85,roadDist)*settlements
rng=np.random.default_rng(94401)
def noise(cells,stretch,angle,warp=None):
 x=(X-W*.5)/W;y=(Y-H*.5)/W;a=x*np.cos(angle)-y*np.sin(angle);b=x*np.sin(angle)+y*np.cos(angle)
 if warp is not None:a+=warp[0];b+=warp[1]
 grid=rng.random((cells*2+11,cells*2+11),dtype=np.float32)
 return map_coordinates(grid,[(b*stretch+1).ravel()*cells,(a+1).ravel()*cells],order=3,mode='reflect').reshape(H,W).clip(0,1).astype(np.float32)
# Locally vary the ridge direction using the existing terrain normal, so the
# micro-ravines follow the mountain rather than an imposed global grid.
nx=gx/np.maximum(.001,slope);ny=gy/np.maximum(.001,slope)
warp=((noise(31,1.2,.7)-.5)*.014+nx*.0027,(noise(28,1.1,-.3)-.5)*.015+ny*.0027)
coarse=noise(125,2.8,.63,warp);cross=noise(187,2.4,-.29,warp);fine=noise(345,1.65,.71,warp)
ridges=(1-np.abs(2*coarse-1))**3.5;secondary=(1-np.abs(2*cross-1))**2.7
# Amplify ridges already present in the sculpt; valleys are cut into shoulders,
# not raised as new spurious mountains. The hard cap preserves broad geology.
curvature=height-gaussian_filter(height,3.3)
channel=(1-np.abs(coarse*2-1))**8.0
micro=(ridges-.31)*.19+(secondary-.38)*.105+(fine-.5)*.073-curvature.clip(-.11,.11)*.30-channel*.07
micro+=np.clip(curvature,-.19,.19)*.52
delta=np.clip(allowed*micro,-.22,.22)
nextHeight=np.clip(height+delta,0,4.5)*land
enc=np.round(nextHeight/4.5*65535).astype(np.uint16)
# Exact integer preservation in protected zones, including the original land mask.
protected=(coast<.42)|(riverDist<.32)|(roadDist<.25)|(settlements<=0)|(~land)
enc[protected]=enc0[protected]
img=np.stack([enc>>8,enc&255,r[:,:,2]],axis=2).astype(np.uint8)
path=OUT/'eroded-relief-v5.png';Image.fromarray(img).save(path,optimize=True)
actual=np.abs(enc.astype(np.int32)-enc0.astype(np.int32))*4.5/65535
assert np.max(actual[protected])==0
meta={'width':W,'height':H,'encoding':'16-bit RGB (high, low, original land mask)','source':'eroded-relief-v4.png','sourceSha256':hashlib.sha256((M/'eroded-relief-v4.png').read_bytes()).hexdigest(),'detailSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'maxDelta':float(actual.max()),'detailPixels':int((actual>.008).sum()),'coastMaxDelta':float(actual[coast<.42].max()),'riverMaxDelta':float(actual[riverDist<.32].max()),'roadMaxDelta':float(actual[roadDist<.25].max()),'settlementMaxDelta':float(actual[settlements<=0].max())}
(OUT/'relief-v5-provenance.json').write_text(json.dumps(meta,indent=2)+'\n')
print(json.dumps(meta),flush=True)
