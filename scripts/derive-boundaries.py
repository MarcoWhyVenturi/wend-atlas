#!/usr/bin/env python3
"""Derive a relief-only centreline from the author's dotted boundary layer.

Every vertex is an alpha-weighted centre of an existing painted dot. Edges
join only immediately neighbouring dots (11.5 native pixels). The original
raster, layer registration and 2D chart are never rewritten. This derivation
is a geometric presentation, not an added territorial claim.
Requires Pillow, NumPy and SciPy (authoring only).
"""
from pathlib import Path
import hashlib,json
from PIL import Image
import numpy as np
from scipy.ndimage import label,center_of_mass
from scipy.spatial import cKDTree

ROOT=Path(__file__).resolve().parents[1]
source=ROOT/'public/map/borders.png'
layer=next(l for l in json.loads((ROOT/'public/map/layers.json').read_text()) if l['id']=='borders')
alpha=np.asarray(Image.open(source).convert('RGBA'))[:,:,3]
components,n=label(alpha>120)
centres=np.array(center_of_mass(alpha,components,np.arange(1,n+1)))
pairs=sorted(cKDTree(centres).query_pairs(11.5))
degree=np.zeros(n,int)
for a,b in pairs:degree[a]+=1;degree[b]+=1
assert n==873 and len(pairs)==872 and not np.any(degree==0)
data={
 'source':'public/map/borders.png','sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
 'sourceWidth':layer['width'],'sourceHeight':layer['height'],'offset':[layer['x'],layer['y']],
 'nativeMaxDistance':11.5,
 'points':[[round((layer['x']+float(x))/4608,7),round((layer['y']+float(y))/2411,7)] for y,x in centres],
 'edges':[list(pair) for pair in pairs]
}
assert data['sourceSha256']==layer['sha256']
(ROOT/'src/boundary-lines.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print(f'{n} source dots and {len(pairs)} immediately adjacent links; registered source hash unchanged.')
