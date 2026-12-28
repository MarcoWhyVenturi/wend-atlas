"""Trace illustrative caravan routes along the atlas's existing road alpha mask.

No new canonical trade corridors are asserted; movement is decorative.
Requires Pillow, NumPy, SciPy. The generated data is checked in.
"""
from pathlib import Path
from heapq import heappop, heappush
import hashlib
import json
import math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
chart = json.loads((ROOT / 'src/atlas-public.json').read_text(encoding='utf-8'))
layer = next(x for x in chart['layers'] if x['id'] == 'roads')
road_path = ROOT / 'public' / layer['src']
w, h = 2400, 1256
road = Image.new('RGBA', (4608, 2411))
road.paste(Image.open(road_path), (layer['x'], layer['y']))
alpha = np.asarray(road.resize((w, h), Image.Resampling.LANCZOS))[:, :, 3]
mask = alpha > 45
centerdist = ndi.distance_transform_edt(mask)
nearest = ndi.distance_transform_edt(~mask, return_distances=False, return_indices=True)
labels, _ = ndi.label(mask, structure=np.ones((3,3)))
places = {x['name']: x for x in chart['labels']}
pairs = [('Vigerval','Kerrot'), ('Eskop','Verd'), ('Kerrot','Lok Igan'),
         ('Rineilan','Liton'), ('Arkheit','Astravar'), ('Seismit','Nafaret'),
         ('Asaliy','Emaritt'), ('Samora','Ferenz'), ('Revirrium','Osgrove'),
         ('Karve Lattun','Helziver'), ('Rizerial','Hvella'), ('Metronus','Ulgenton')]
steps = [(dy, dx, math.hypot(dy,dx)) for dy in [-1,0,1] for dx in [-1,0,1] if dy or dx]
def anchor(place):
    x,y=place['xy']; iy,ix=round(y*(h-1)),round(x*(w-1))
    ny,nx=nearest[:,iy,ix]
    return int(ny),int(nx)

def route(start, target):
    if labels[start]!=labels[target] or not labels[start]:
        return []
    heap=[(math.dist(start,target),0,start)]
    costs={start:0}; parents={}
    while heap:
        _,g,p=heappop(heap)
        if g>costs[p]+1e-9: continue
        if p==target:
            path=[p]
            while p!=start: p=parents[p];path.append(p)
            return path[::-1]
        iy,ix=p
        for dy,dx,step in steps:
            ny,nx=iy+dy,ix+dx
            if not (0<=ny<h and 0<=nx<w and mask[ny,nx]): continue
            at=(ny,nx)
            new=g+step*(1+.9/(.6+centerdist[at]))
            if new<costs.get(at,float('inf')):
                costs[at]=new; parents[at]=p
                heappush(heap,(new+math.dist(at,target),new,at))
    return []

out=[]
for i,(a,b) in enumerate(pairs):
    start,target=anchor(places[a]),anchor(places[b])
    points=route(start,target)
    if len(points)<20:
        continue
    # Keep all pixel steps; small averaging only when a segment remains
    # strictly in the original road. This prevents paths cutting corners.
    xy=np.array([(x,y) for y,x in points],float)
    for j in range(2,len(xy)-2):
        candidate=np.mean(xy[j-2:j+3],axis=0)
        if mask[round(candidate[1]),round(candidate[0])]:
            xy[j]=candidate
    # Downsample only if the whole straight segment remains near the source road.
    keep=[0]; i0=0
    while i0<len(xy)-1:
        i1=min(i0+5,len(xy)-1)
        while i1>i0+1:
            samples=np.linspace(xy[i0],xy[i1],i1-i0+2)
            if all(mask[round(y),round(x)] for x,y in samples):break
            i1-=1
        keep.append(i1);i0=i1
    xy=xy[keep]
    normalized=[[round(float(x/(w-1)),7),round(float(y/(h-1)),7)]for x,y in xy]
    out.append({'id':f'caravan-{i+1:02d}','from':places[a]['id'],'to':places[b]['id'],'points':normalized})
    print(a,b,len(points),len(normalized))
result={'source':'interpretive caravan animations follow existing reconstructed roads; not canonical trade claims','roadSha256':hashlib.sha256(road_path.read_bytes()).hexdigest(),'routes':out}
(ROOT/'src/caravan-routes.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8')
print(len(out),'routes')
