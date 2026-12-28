"""Prepare the original generated terrain ecosystem sheet for real 3D surfaces.
Usage: python scripts/prepare-ecosystem-materials.py source.png
"""
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter
import numpy as np,sys
root=Path(__file__).resolve().parents[1];out=root/'public/map/3d/materials';src=Image.open(sys.argv[1]).convert('RGB');W,H=src.size
def periodic(a):
 a=a.copy();n=a.shape[0]
 for k in range(24):
  weight=(1-k/24)**2*.5;l=a[:,k].copy();r=a[:,n-1-k].copy();a[:,k]=l*(1-weight)+r*weight;a[:,n-1-k]=r*(1-weight)+l*weight
 for k in range(24):
  weight=(1-k/24)**2*.5;t=a[k].copy();b=a[n-1-k].copy();a[k]=t*(1-weight)+b*weight;a[n-1-k]=b*(1-weight)+t*weight
 return a
for name,x,y in [('woodland-floor',0,0),('coastal-sediment',1,0),('snow-crust',0,1),('bark',1,1)]:
 im=src.crop((int(x*W/2)+3,int(y*H/2)+3,int((x+1)*W/2)-3,int((y+1)*H/2)-3)).resize((512,512),Image.Resampling.LANCZOS)
 raw=np.asarray(im).astype('float32');luma=raw@np.array([.2126,.7152,.0722])
 if name=='bark':
  chroma=(raw-luma[...,None])*.65;raw=168+(luma[...,None]-luma.mean())*.85+chroma
  h=128+(gaussian_filter(luma,.6,mode='wrap')-luma.mean())*1.05;Image.fromarray(np.clip(periodic(h[...,None])[:,:,0],0,255).astype('uint8'),'L').save(out/'bark-height.png',optimize=True)
 a=np.clip(periodic(raw),0,255).astype('uint8');Image.fromarray(a,'RGB').save(out/(name+'.webp'),quality=92)
 print(name,'mean-luma',float((a@np.array([.2126,.7152,.0722])).mean()/255))
