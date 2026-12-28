"""Warm Asaliy masonry and cold Karve slate from existing WEND material maps."""
from pathlib import Path
from PIL import Image
import numpy as np,sys,subprocess
root=Path(__file__).resolve().parents[2];src=root/'public/map/3d/materials/architecture';out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(Path(__file__).with_name('prepare-cathedral-materials.py')),str(out)],check=True)
schemes={'asaliy':[(.56,.49,.36),(.70,.62,.46),(.31,.29,.22),(.14,.20,.25),(.19,.25,.30),(.09,.14,.18)],'karve':[(.29,.34,.38),(.52,.58,.60),(.15,.20,.25),(.10,.17,.23),(.17,.25,.31),(.07,.12,.17)]}
for (name,base),tint in zip([('stone','stone'),('stone-trim','stone'),('stone-shadow','stone'),('slate','slate'),('slate-light','slate'),('slate-dark','slate')],schemes[sys.argv[1]]):
 im=Image.open(src/(base+'.webp')).convert('RGB');im.thumbnail((512,512),Image.Resampling.LANCZOS);g=np.asarray(im,dtype=float).mean(2)/255
 rgb=np.clip((.54+.82*g[:,:,None])*np.array(tint)[None,None,:]*255,0,255).astype('uint8');Image.fromarray(rgb).save(out/(name+'-albedo.jpg'),quality=93)
