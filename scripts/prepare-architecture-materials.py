"""Crop the original generated WEND material sheet into runtime texture maps.
Normalizes albedo for region-specific vertex pigments; derives height from its
luminance, cross-fades repeat edges and generates no baked shadow/geometry.
Usage: python scripts/prepare-architecture-materials.py /path/to/source.png
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
root=Path(__file__).resolve().parents[1];out=root/'public/map/3d/materials/architecture';out.mkdir(parents=True,exist_ok=True)
source=Image.open(sys.argv[1]).convert('RGB')
W,H=source.size
def periodic(a):
 a=a.copy();n=a.shape[0];edge=28
 for k in range(edge):
  weight=(1-k/edge)**2*.5
  l=a[:,k].copy();r=a[:,n-1-k].copy()
  a[:,k]=l*(1-weight)+r*weight;a[:,n-1-k]=r*(1-weight)+l*weight
 for k in range(edge):
  weight=(1-k/edge)**2*.5
  t=a[k].copy();b=a[n-1-k].copy()
  a[k]=t*(1-weight)+b*weight;a[n-1-k]=b*(1-weight)+t*weight
 return a
for name,x,y,target,contrast in [('stone',0,0,197,.87),('slate',1,0,188,.77),('paving',1,1,191,.80)]:
 src=source.crop((int(x*W/2)+3,int(y*H/2)+3,int((x+1)*W/2)-3,int((y+1)*H/2)-3)).resize((512,512),Image.Resampling.LANCZOS)
 raw=np.asarray(src).astype('float32');grey=raw@np.array([.2126,.7152,.0722],dtype=np.float32)
 # Neutralize baked directional tone; retain color differences and material pores.
 field=gaussian_filter(grey,22,mode='wrap');flat=grey-field+field.mean()
 lum=target+(flat-flat.mean())*contrast+(field-field.mean())*.36
 chroma=(raw-grey[...,None])*.34
 albedo=np.clip(periodic(lum[...,None]+chroma),0,255).astype('uint8')
 height=gaussian_filter(grey,.65,mode='wrap');height=128+(height-height.mean())*1.12+(height-gaussian_filter(height,3,mode='wrap'))*.38
 bump=np.clip(periodic(height[...,None])[:,:,0],0,255).astype('uint8')
 Image.fromarray(albedo,'RGB').save(out/(name+'.webp'),quality=93)
 Image.fromarray(bump,'L').save(out/(name+'-height.png'),optimize=True)
print('Generated three 512×512 albedo/height pairs')
