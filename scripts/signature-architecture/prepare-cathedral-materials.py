"""Prepare miniature material tints and normal maps from existing WEND materials.
No external imagery or new illustration is introduced. Usage: python script.py OUTPUT_DIR
"""
from pathlib import Path
from PIL import Image
import numpy as np,sys
src=Path(__file__).resolve().parents[2]/'public/map/3d/materials/architecture';out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
for name,base,tint in [('stone','stone',(.34,.38,.39)),('stone-trim','stone',(.50,.50,.44)),('stone-shadow','stone',(.20,.24,.26)),('slate','slate',(.14,.19,.235)),('slate-light','slate',(.20,.25,.29)),('slate-dark','slate',(.105,.13,.16))]:
 im=Image.open(src/(base+'.webp')).convert('RGB');im.thumbnail((512,512),Image.Resampling.LANCZOS);g=np.asarray(im,dtype=float).mean(2)/255
 rgb=np.clip((.54+.82*g[:,:,None])*np.array(tint)[None,None,:]*255,0,255).astype('uint8')
 Image.fromarray(rgb).save(out/(name+'-albedo.jpg'),quality=93)
for name in ['stone','slate']:
 h=np.asarray(Image.open(src/(name+'-height.png')).convert('L').resize((512,512)),dtype=float)/255
 dy,dx=np.gradient(h);v=np.stack([-dx*2.2,dy*2.2,np.ones_like(dx)],axis=2);v/=np.linalg.norm(v,axis=2)[...,None]
 Image.fromarray(np.clip((v*.5+.5)*255,0,255).astype('uint8')).save(out/(name+'-normal.png'))
