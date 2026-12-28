"""A local geological shelf for the 3D miniature of Vigerval; all 2D anchors,
river, road and coast positions and other settlement areas remain registered.
The road elevation within this local shoulder follows its sculpted ground."""
from pathlib import Path
from PIL import Image
from scipy.ndimage import distance_transform_edt
import numpy as np,json,hashlib
root=Path(__file__).resolve().parents[1];m=root/'public/map/3d';source=m/'eroded-relief-v5.png'
r=np.asarray(Image.open(source).convert('RGB'));H,W=r.shape[:2]
old=r[:,:,0].astype(np.uint16)*256+r[:,:,1].astype(np.uint16);z=old.astype(np.float32)/65535*4.5
land=r[:,:,2]>127;Y,X=np.mgrid[0:H,0:W].astype(np.float32)
worldW=120.;worldH=120*2411/4608
place=next(p for p in json.loads((root/'src/atlas-public.json').read_text())['labels'] if p['id']=='psd-131')
cx,cy=place['xy'];dx=(X/(W-1)-cx)*worldW;dy=(Y/(H-1)-cy)*worldH
dist=np.maximum(np.maximum(abs(dx),abs(dy)),.69*(abs(dx)+abs(dy)))
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
geo=np.asarray(Image.open(m/'geography.png').convert('RGB').resize((W,H),Image.Resampling.NEAREST));river=geo[:,:,0]>56
roadimg=Image.new('RGBA',(W,H));roads=Image.open(root/'public/map/roads.png').convert('RGBA');layer=next(l for l in json.loads((root/'public/map/layers.json').read_text()) if l['id']=='roads')
roadimg.paste(roads.resize((round(layer['width']*W/4608),round(layer['height']*H/2411)),Image.Resampling.BILINEAR),(round(layer['x']*W/4608),round(layer['y']*H/2411)))
road=np.asarray(roadimg)[:,:,3]>38;coastDist=distance_transform_edt(land)*worldW/W;riverDist=distance_transform_edt(~river)*worldW/W;roadDist=distance_transform_edt(~road)*worldW/W
weight=(1-smooth(.98,1.62,dist))*smooth(.08,.25,riverDist)*smooth(.25,.55,coastDist)
# An existing spur above the valley is selectively leveled, including the
# rear where the old miniature intersected the peak, without moving the city.
# Preserve any lower natural slope, no artificially raised roadside.
cap=.84+.028*np.sin(dx*3+dy*2)
cut=(np.minimum(z,cap)-z)*weight
# A gently raised natural shoulder beneath the already-mapped city. Using the
# real terrain heightfield (not a separate rock-coloured block) makes the
# same terrain shader, slopes, shadow and road mesh follow the city base.
shelf=cap-.045+.014*np.sin(dx*6-dy*3)
raising=(1-smooth(.68,1.35,dist))*smooth(.12,.35,riverDist)*smooth(.25,.55,coastDist)
fill=np.maximum(0,shelf-(z+cut))*raising
delta=cut+fill
nextZ=np.clip(z+delta,0,4.5);enc=np.round(nextZ/4.5*65535).astype(np.uint16)
protected=(dist>=1.62)|(riverDist<=.08)|(coastDist<=.25)|(~land)
enc[protected]=old[protected]
assert np.array_equal(enc[protected],old[protected])
img=np.stack([enc>>8,enc&255,r[:,:,2]],axis=2).astype(np.uint8)
out=m/'eroded-relief-v6.png';Image.fromarray(img).save(out,optimize=True)
actual=abs(enc.astype(np.int32)-old.astype(np.int32))*4.5/65535
meta={'source':'eroded-relief-v5.png','sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'detailSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'anchor':place['xy'],'radiusWorld':1.62,'changedPixels':int((actual>0).sum()),'maxDelta':float(actual.max()),'maxFill':float(fill.max()),'maxCut':float(-cut.min()),'localRoadMaxDelta':float(actual[roadDist<=.06].max()),'outsideRoadMaxDelta':float(actual[(roadDist<=.06)&(dist>=1.62)].max()),'riverMaxDelta':float(actual[riverDist<=.08].max()),'coastMaxDelta':float(actual[coastDist<=.25].max()),'outsideMaxDelta':float(actual[dist>=1.62].max())}
(m/'relief-v6-provenance.json').write_text(json.dumps(meta,indent=2)+'\n');print(meta)
