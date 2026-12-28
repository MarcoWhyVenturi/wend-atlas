"""High resolution interpretive crags from the existing WEND v3 height field.
The registered shoreline, original map layers, rivers, roads and town anchors
remain unchanged. This is a geometric detail layer, not a new canonical map.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from PIL import Image
import json,hashlib
ROOT=Path(__file__).resolve().parents[1]
M=ROOT/'public/map/3d'
src=np.asarray(Image.open(M/'elevation.png').convert('RGB'));sh,sw=src.shape[:2];H,W=sh*2,sw*2
Y,X=np.mgrid[0:H,0:W].astype(np.float32);worldW=120.;worldH=120*2411/4608
r=np.asarray(Image.open(M/'eroded-relief-v3.png').convert('RGB')).astype(np.float32)
base=(r[:,:,0]*256+r[:,:,1])/65535*4.5
def resize(a,resampling=Image.Resampling.BICUBIC):return np.asarray(Image.fromarray(a.astype(np.float32),'F').resize((W,H),resampling),dtype=np.float32)
land=resize((src[:,:,1]>190).astype('float32'),Image.Resampling.NEAREST)>.5
guide=resize(src[:,:,0]/255.)
height=resize(base);height=np.clip(height,0,4.5)*land
geo=np.asarray(Image.open(M/'geography.png').convert('RGB').resize((W,H),Image.Resampling.NEAREST))
river=geo[:,:,0]>56
roads=Image.open(ROOT/'public/map/roads.png').convert('RGBA')
layers=json.loads((ROOT/'public/map/layers.json').read_text());roads_meta=next(v for v in layers if v['id']=='roads')
roadImage=Image.new('RGBA',(W,H));rw=round(roads_meta['width']*W/4608);rh=round(roads_meta['height']*H/2411)
roadImage.paste(roads.resize((rw,rh),Image.Resampling.BILINEAR),(round(roads_meta['x']*W/4608),round(roads_meta['y']*H/2411)))
road=np.asarray(roadImage)[:,:,3]>38
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
coast=distance_transform_edt(land)*worldW/W;riverDist=distance_transform_edt(~river)*worldW/W;roadDist=distance_transform_edt(~road)*worldW/W
labels=json.loads((ROOT/'src/atlas-public.json').read_text())['labels']
settlements=np.ones((H,W),dtype=np.float32)
for item in labels:
 if item.get('kind') not in ['capital','city','settlement','fortress','landmark']:continue
 x,y=item['xy'];d=np.hypot((X/(W-1)-x)*worldW,(Y/(H-1)-y)*worldH)
 settlements=np.minimum(settlements,smooth(.65,1.7,d))
sy,sx=np.gradient(gaussian_filter(height,1.7),worldH/H,worldW/W);slope=np.hypot(sx,sy)
allowed=smooth(.18,.53,guide)*smooth(.36,1.15,height)*smooth(.14,.67,slope)*smooth(.40,1.25,coast)*smooth(.30,1.0,riverDist)*smooth(.18,.70,roadDist)*settlements
rng=np.random.default_rng(88519)
def f(cells,stretch,angle,warp=None):
 x=(X-W*.5)/W;y=(Y-H*.5)/W;a=x*np.cos(angle)-y*np.sin(angle);b=x*np.sin(angle)+y*np.cos(angle)
 if warp is not None:a+=warp[0];b+=warp[1]
 g=rng.random((cells*2+11,cells*2+11),dtype=np.float32)
 return map_coordinates(g,[(b*stretch+1).ravel()*cells,(a+1).ravel()*cells],order=3,mode='reflect').reshape(H,W).clip(0,1).astype('float32')
warp=((f(22,1.2,.7)-.5)*.022,(f(27,1.1,-.3)-.5)*.025)
a=f(161,2.4,.64,warp);b=f(239,2.0,-.45,warp);c=f(389,1.8,.54,warp)
ridgeA=(1-np.abs(2*a-1))**4.0;ridgeB=(1-np.abs(2*b-1))**3.3
channels=np.maximum(0,gaussian_filter(height,6)-height)
detail=(ridgeA-.25)*.234+(ridgeB-.30)*.125+(c-.5)*.075-np.clip(channels,0,.2)*.35
new=np.clip(height+allowed*detail,0,4.5)*land
enc=np.round(new/4.5*65535).astype(np.uint16);im=np.stack([enc>>8,enc&255,land.astype(np.uint16)*255],axis=2).astype(np.uint8)
Image.fromarray(im,'RGB').save(M/'eroded-relief-v4.png',optimize=True)
delta=np.abs(new-height)
meta={'width':W,'height':H,'encoding':'16-bit RGB (high, low, source land mask)','source':'eroded-relief-v3.png','sourceSha256':hashlib.sha256((M/'eroded-relief-v3.png').read_bytes()).hexdigest(),'detailSha256':hashlib.sha256((M/'eroded-relief-v4.png').read_bytes()).hexdigest(),'maxDelta':float(delta.max()),'detailPixels':int((allowed>.05).sum()),'coastMaxDelta':float(delta[coast<.40].max()),'riverMaxDelta':float(delta[riverDist<.30].max())}
assert meta['coastMaxDelta']==0 and meta['riverMaxDelta']==0
(M/'relief-v4-provenance.json').write_text(json.dumps(meta,indent=2)+'\n')
print(json.dumps(meta))
