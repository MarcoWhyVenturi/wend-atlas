#!/usr/bin/env python3
"""Build a registered cross-section ONLY from original road alpha.
This is 3D material detail, not a new road, and the illustrated layer remains byte-identical."""
from pathlib import Path
from PIL import Image
import json,hashlib
import numpy as np
from scipy.ndimage import distance_transform_edt,maximum_filter,gaussian_filter
ROOT=Path(__file__).resolve().parents[1]
atlas=json.loads((ROOT/'src/atlas-public.json').read_text())
layer=next(l for l in atlas['layers'] if l['id']=='roads')
source=ROOT/'public'/layer['src'];alpha=Image.open(source).convert('RGBA').getchannel('A')
canvas=Image.new('L',(4608,2411));canvas.paste(alpha,(layer['x'],layer['y']))
a=np.asarray(canvas.resize((2400,1256),Image.Resampling.BILINEAR),dtype=np.float32)/255
mask=a>.12;d=distance_transform_edt(mask);maxd=maximum_filter(d,size=11)
profile=np.where(mask,np.clip((d-.65)/np.maximum(.4,maxd-.65),0,1),0)
profile=gaussian_filter(profile,.45)*mask
out=ROOT/'public/map/3d/road-profile.png';Image.fromarray(np.round(profile*255).astype(np.uint8),'L').save(out,optimize=True)
manifest={'source':layer['src'],'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'derived_sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':[2400,1256],'mapping':{'x':layer['x'],'y':layer['y'],'width':layer['width'],'height':layer['height']},'method':'Registered original alpha -> internal distance / local maximum; 3D road rut material only.'}
(ROOT/'public/map/3d/road-profile-provenance.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(manifest,indent=2))
