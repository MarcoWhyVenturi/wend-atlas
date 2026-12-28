"""Dark weathered fortress masonry variants derived from existing WEND materials."""
from pathlib import Path
from PIL import Image
import numpy as np,sys,subprocess
root=Path(__file__).resolve().parents[2];src=root/'public/map/3d/materials/architecture';out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(Path(__file__).with_name('prepare-cathedral-materials.py')),str(out)],check=True)
for name,base,tint in [('stone','stone',(.38,.39,.36)),('stone-trim','stone',(.49,.46,.38)),('stone-shadow','stone',(.21,.24,.23)),('slate','slate',(.15,.18,.17)),('slate-light','slate',(.20,.22,.21)),('slate-dark','slate',(.095,.12,.13))]:
 im=Image.open(src/(base+'.webp')).convert('RGB');im.thumbnail((512,512),Image.Resampling.LANCZOS);g=np.asarray(im,dtype=float).mean(2)/255
 rgb=np.clip((.54+.82*g[:,:,None])*np.array(tint)[None,None,:]*255,0,255).astype('uint8');Image.fromarray(rgb).save(out/(name+'-albedo.jpg'),quality=93)
