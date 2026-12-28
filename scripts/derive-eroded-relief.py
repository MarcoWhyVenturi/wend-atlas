#!/usr/bin/env python3
"""Deterministic 16-bit terrain reconstruction from the registered WEND masks.
No canonical coastline, waterways, city coordinates or original 2D artwork is
altered. Thermal weathering and drainage only affect illustrative elevation.
The browser decodes R/G channels; heavy erosion runs offline once, not at load.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom, map_coordinates, distance_transform_edt
ROOT=Path(__file__).resolve().parents[1];M=ROOT/'public/map/3d';src=np.asarray(Image.open(M/'elevation.png').convert('RGB'));h,w=src.shape[:2];rng=np.random.default_rng(81632)
land=src[:,:,1]>190;guide=src[:,:,0].astype(np.float32)/255;forest=src[:,:,2]/255
Y,X=np.mgrid[0:h,0:w];aspect=w/h

def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def noise(cells,stretch=1,angle=0,warp=None):
 # Rotate the domain before sampling an oversized interpolated random lattice.
 x=(X-w*.5)/w;y=(Y-h*.5)/w
 a=x*np.cos(angle)-y*np.sin(angle);b=x*np.sin(angle)+y*np.cos(angle)
 if warp is not None:a=a+warp[0];b=b+warp[1]
 g=rng.random((cells*2+9,cells*2+9),dtype=np.float32)
 xx=(a*.8+1)*cells;yy=(b*stretch+1)*cells
 return map_coordinates(g,[yy.ravel(),xx.ravel()],order=3,mode='reflect').reshape(h,w).clip(0,1).astype('float32')
coast=smooth(0,8,distance_transform_edt(land));g=gaussian_filter(guide,.85)*land;mount=smooth(.16,.45,g)
warp=(.041*(noise(11)-.5),.041*(noise(13)-.5));macro=noise(35,1.75,.88,warp);meso=noise(66,1.4,.76,warp);fine=noise(135,1.23,.72,warp)
ridge=(1-abs(2*macro-1))**2*.55+(1-abs(2*meso-1))**1.65*.32+(1-abs(2*fine-1))**1.8*.13
rolling=(noise(42)-.5)*.27+(noise(105)-.5)*.075
broad=1.52*g**1.34;ridgeHeight=mount*ridge*(.78+g*2.10)
# Broad saddles with regionally varied highland shoulders instead of repeated spikes.
height=(.085+broad+ridgeHeight+rolling*(1-.72*mount))*coast+.032
height*=land
# Stable multi-pass thermal redistribution: steep scree migrates downslope,
# smoothing isolated spikes while leaving ridges and principal drainage intact.
for _ in range(9):
 new=height.copy();total=np.zeros_like(height)
 for dy,dx in [(1,0),(-1,0),(0,1),(0,-1)]:
  neighbor=np.roll(np.roll(height,dy,axis=0),dx,axis=1); neighLand=np.roll(np.roll(land,dy,0),dx,1)
  delta=np.maximum(height-neighbor-.15,0)*.12*land*neighLand*mount
  delta[0,:]=delta[-1,:]=delta[:,0]=delta[:,-1]=0
  total+=delta;new+=np.roll(np.roll(delta,-dy,0),-dx,1)
 height=(new-total)*land
# D8 downstream accumulation, finite drainage horizon: carve branching runoff
# only inside the mapped highlands. Do not invent new mapped waterways.
slopeMax=np.zeros_like(height);down=np.arange(h*w).reshape(h,w);idx=down.copy()
for dy,dx in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]:
 n=np.roll(np.roll(height,dy,0),dx,1);nidx=np.roll(np.roll(idx,dy,0),dx,1)
 slope=(height-n)/(np.sqrt(2) if dx and dy else 1);take=(slope>slopeMax)&land
 slopeMax[take]=slope[take];down[take]=nidx[take]
water=(land*mount*.4).astype('float32').ravel();acc=water.copy();target=down.ravel();valid=(target!=idx.ravel())
for step in range(28):
 nxt=np.zeros(h*w,dtype='float32');np.add.at(nxt,target[valid],water[valid]);water=nxt;acc+=nxt
flow=acc.reshape(h,w);channels=gaussian_filter(np.log1p(flow),.65);channels=smooth(.60,3.0,channels)*mount
height-=channels*(.12+.24*g);height=gaussian_filter(height,.36)*land
# The registered river guide overrides the illustrative drainage: carved valleys
# around exact original watercourses, not new rivers.
geo=np.asarray(Image.open(M/'geography.png').convert('RGB').resize((w,h),Image.Resampling.NEAREST));river=geo[:,:,0]>56
riverDist=distance_transform_edt(~river);valley=(1-smooth(0,15,riverDist))*land
height=height*(1-valley*.92)+np.minimum(height,.18+g*.29)*valley*.92
height=np.where(land,np.clip(height,.035,4.5),0);encoded=np.round(height/4.5*65535).astype(np.uint16)
rgb=np.stack((encoded>>8,encoded&255,land.astype(np.uint16)*255),axis=2).astype(np.uint8);Image.fromarray(rgb,'RGB').save(M/'eroded-relief-v2.png',optimize=True)
# Diagnostic grayscale is deliberately outside the public atlas.
print('RELIEF',height.shape,'range',float(height.min()),float(height.max()),'land',int(land.sum()),'river',int(river.sum()),'mountain',int((mount>.5).sum()))
