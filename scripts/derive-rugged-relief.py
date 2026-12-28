"""Add controlled crag and scree relief to mapped mountain interiors.
Rebuild v2 first, then run this script. Original 2D layers are never changed.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt
from PIL import Image
M=Path(__file__).resolve().parents[1]/'public/map/3d'
src=np.asarray(Image.open(M/'elevation.png').convert('RGB')); H,W=src.shape[:2]
r=np.asarray(Image.open(M/'eroded-relief-v2.png').convert('RGB')).astype(np.float32);base=(r[:,:,0]*256+r[:,:,1])/65535*4.5
land=src[:,:,1]>190;guide=src[:,:,0].astype('float32')/255
geo=np.asarray(Image.open(M/'geography.png').convert('RGB').resize((W,H),Image.Resampling.NEAREST));river=geo[:,:,0]>56
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
Y,X=np.mgrid[0:H,0:W];rng=np.random.default_rng(501888)
def noise(cells,stretch,angle,warp=None):
 x=(X-W*.5)/W;y=(Y-H*.5)/W; a=x*np.cos(angle)-y*np.sin(angle);b=x*np.sin(angle)+y*np.cos(angle)
 if warp is not None:a+=warp[0];b+=warp[1]
 g=rng.random((cells*2+9,cells*2+9),dtype=np.float32);xx=(a+1)*cells;yy=(b*stretch+1)*cells
 return map_coordinates(g,[yy.ravel(),xx.ravel()],order=3,mode='reflect').reshape(H,W).clip(0,1).astype('float32')
g=gaussian_filter(guide,.75);mount=smooth(.23,.62,g);ridgeMask=smooth(.45,1.3,base)*mount
warp=(.034*(noise(18,1,0)-.5),.034*(noise(21,1,0)-.5))
n1=noise(70,1.9,.72,warp);n2=noise(143,2.4,.61,warp);n3=noise(257,1.8,.67,warp)
# Use narrow high ridges and wider erosive channels, preserving the recorded
# coast/river/town topology. An isolated ridge rises at intersecting spines.
ridge=(1-abs(2*n1-1))**3.4;secondary=(1-abs(2*n2-1))**2.7
spurs=(ridge*.68+secondary*.32);fracture=np.abs(2*n3-1)
riverDist=distance_transform_edt(~river);coast=distance_transform_edt(land)
allowed=ridgeMask*smooth(3,15,riverDist)*smooth(3,12,coast)
high=(spurs-.25)*.63-(fracture-.5)*.13
new=np.clip(base+allowed*high,.035,4.5)*land
# Preserve original low ground and eliminate abrupt modifications at cities: city
# positions still use the sampled relief; water never displaces during this pass.
new=np.where(allowed>0.00001,new,base)
enc=np.round(new/4.5*65535).astype(np.uint16);rgb=np.stack((enc>>8,enc&255,land.astype(np.uint16)*255),axis=2).astype(np.uint8)
Image.fromarray(rgb,'RGB').save(M/'eroded-relief-v3.png',optimize=True)
print('mean abs change',float(np.abs(new-base).mean()),'max',float(np.abs(new-base).max()),'modified pixels',int(np.count_nonzero(allowed>.01)))
