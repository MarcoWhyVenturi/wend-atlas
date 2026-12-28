"""Derive WEND regional PBR modules from the existing authored surface assets."""
from PIL import Image
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[2];src=ROOT/'public/map/3d/materials';import sys
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
specs={'masonry':('architecture/stone.webp',(166,137,104)), 'trim':('architecture/stone.webp',(199,169,128)),'slate':('architecture/slate.webp',(82,90,79)), 'slate_warm':('architecture/slate.webp',(131,66,40)), 'oak':('bark.webp',(80,56,40)), 'plaster':('architecture/paving.webp',(204,180,143)), 'paving':('architecture/paving.webp',(159,135,103))}
for label,(fname,color) in specs.items():
 raw=np.asarray(Image.open(src/fname).convert('RGB').resize((512,512)),dtype=np.float32);lum=raw@np.array([.2126,.7152,.0722]);factor=np.clip((lum/lum.mean())**.82,.55,1.43)
 Image.fromarray(np.clip(factor[:,:,None]*np.array(color)[None,None,:],0,255).astype('uint8')).save(out/(label+'.png'))
 hfile=src/('architecture/stone-height.png' if label in ('masonry','trim') else 'architecture/slate-height.png' if label.startswith('slate') else 'bark-height.png' if label=='oak' else 'architecture/paving-height.png')
 h=np.asarray(Image.open(hfile).convert('L').resize((512,512)),dtype=np.float32)/255;dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*2.8;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*2.8
 n=np.stack([-dx,dy,np.ones_like(dx)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 Image.fromarray(np.clip((n*.5+.5)*255,0,255).astype('uint8')).save(out/(label+'-normal.png'))

# Optional original Asaliy civic palette, preserving all existing surface frequencies.
if len(sys.argv)>2 and sys.argv[2]=="asaliy":
 for label,target in [('masonry',(167,151,117)),('trim',(207,189,149)),('slate',(71,88,101)),('slate_warm',(92,105,113)),('paving',(143,132,108))]:
  path=out/(label+'.png');rgb=np.asarray(Image.open(path).convert('RGB'),dtype=np.float32);lum=rgb@np.array([.2126,.7152,.0722]);factor=lum/lum.mean();Image.fromarray(np.clip(factor[:,:,None]*np.array(target)[None,None,:],0,255).astype('uint8')).save(path)
