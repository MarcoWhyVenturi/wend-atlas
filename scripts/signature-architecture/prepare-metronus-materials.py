"""Warm sandstone and terracotta variants derived from existing WEND materials."""
from pathlib import Path
from PIL import Image
import numpy as np,sys,subprocess
root=Path(__file__).resolve().parents[2];src=root/'public/map/3d/materials/architecture';out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(Path(__file__).with_name('prepare-cathedral-materials.py')),str(out)],check=True)
for name,base,tint in [('stone','stone',(.64,.53,.39)),('stone-trim','stone',(.78,.66,.49)),('stone-shadow','stone',(.38,.30,.21)),('slate','slate',(.48,.23,.125)),('slate-light','slate',(.62,.31,.17)),('slate-dark','slate',(.35,.16,.085))]:
 im=Image.open(src/(base+'.webp')).convert('RGB');im.thumbnail((512,512),Image.Resampling.LANCZOS);g=np.asarray(im,dtype=float).mean(2)/255
 rgb=np.clip((.54+.82*g[:,:,None])*np.array(tint)[None,None,:]*255,0,255).astype('uint8');Image.fromarray(rgb).save(out/(name+'-albedo.jpg'),quality=93)
