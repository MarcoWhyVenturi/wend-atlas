"""Derive illustrative bridge anchors strictly from atlas road/river intersections.

The schematic bridge architecture is interpretive, not a new lore claim.
Requires Pillow, NumPy and SciPy; checked-in result is used by the renderer.
"""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
chart = json.loads((ROOT / 'src/atlas-public.json').read_text(encoding='utf-8'))
layer = next(x for x in chart['layers'] if x['id'] == 'roads')
road_path = ROOT / 'public' / layer['src']
geo_path = ROOT / 'public/map/3d/geography.png'
geo = Image.open(geo_path)
w, h = geo.size
road = Image.new('RGBA', (4608, 2411))
road.paste(Image.open(road_path), (layer['x'], layer['y']))
road = road.resize((w, h), Image.Resampling.LANCZOS)
roads = np.asarray(road)[:, :, 3] > 84
rivers = np.asarray(geo)[:, :, 0] > 84
overlap = roads & rivers
labels, _ = ndi.label(ndi.binary_dilation(overlap, iterations=3))
bridges = []
for i, sl in enumerate(ndi.find_objects(labels), 1):
    if sl is None:
        continue
    yy, xx = np.nonzero(overlap[sl] & (labels[sl] == i))
    yy, xx = yy + sl[0].start, xx + sl[1].start
    if len(xx) < 3:
        continue
    cx, cy = xx.mean(), yy.mean()
    radius = 17
    y0, y1 = max(0, int(cy-radius)), min(h, int(cy+radius)+1)
    x0, x1 = max(0, int(cx-radius)), min(w, int(cx+radius)+1)
    ys, xs = np.nonzero(roads[y0:y1, x0:x1])
    xs, ys = xs+x0-cx, ys+y0-cy
    near = np.hypot(xs, ys) < radius
    cov = np.cov(np.column_stack([xs[near], ys[near]]).T)
    eig, basis = np.linalg.eigh(cov)
    if eig[1] / max(.01, eig[0]) < 4:
        continue
    axis = basis[:, -1]
    if axis[0] < 0:
        axis = -axis
    t = np.column_stack([xx-cx, yy-cy]) @ axis
    center = np.array([cx, cy]) + axis * (t.min()+t.max())/2
    bridges.append({
        'id': f'crossing-{i:02d}',
        'xy': [round(float(center[0]/w), 7), round(float(center[1]/h), 7)],
        'axis': [round(float(v), 6) for v in axis],
        'spanPixels': round(float(t.max()-t.min()+1), 2),
        'overlapPixels': int(len(xx))
    })
out = {'source': 'source geography / reconstructed road linework; interpretive bridges',
       'sourceSha256': {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in [road_path, geo_path]},
       'maskWidth': w, 'maskHeight': h, 'anchors': bridges}
(ROOT / 'src/bridge-anchors.json').write_text(json.dumps(out, indent=2) + '\n', encoding='utf-8')
print(f'{len(bridges)} actual intersections')
