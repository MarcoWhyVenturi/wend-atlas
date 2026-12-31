#!/usr/bin/env python3
"""Source-audited false water components in the northern Staver terrain.
Four painted snowy conifer stands and one snowy bank were mistaken for water.
Only those five connected components are recovered. The genuine inland lakes,
actual sea, source raster, river channels and every other pixel remain exact.
"""
from pathlib import Path
from PIL import Image
from collections import deque
from hashlib import sha256
import json
ROOT=Path(__file__).resolve().parents[1]; M=ROOT/'public/map/3d'
oldmask=M/'elevation-v2.png'; oldrel=M/'eroded-relief-v15.png'; oldgeo=M/'geography-v2.png'
orig=Image.open(oldmask).convert('RGB'); rel=Image.open(oldrel).convert('RGB'); geo=Image.open(oldgeo).convert('RGB'); w,h=orig.size;fw,fh=rel.size
assert (w,h,fw,fh)==(1200,628,2400,1256)
D=((1,0),(-1,0),(0,1),(0,-1))
# Explicit seeds, component extents and counts from comparison with author's artwork.
PATCHES=[('west-conifers',(614,118),105,(608,118,620,129),True),('karve-west-conifers',(713,118),80,(712,118,724,125),True),('zerut-north-conifers',(657,145),79,(652,145,663,153),True),('east-staver-conifers',(773,149),67,(770,149,780,156),True),('karve-snowbank',(734,116),40,(733,116,739,122),False)]
# True lakes are protected by exact unchanged pixels outside these components.
def component(seed):
 assert orig.getpixel(seed)[1]<=190
 found={seed};q=deque([seed])
 while q:
  x,y=q.popleft()
  for dx,dy in D:
   p=x+dx,y+dy
   if 0<=p[0]<w and 0<=p[1]<h and p not in found and orig.getpixel(p)[1]<=190:found.add(p);q.append(p)
 return found
def fill(points,boundary,value,minimum=0):
 ring={q for x,y in points for dx,dy in D if (q:=(x+dx,y+dy)) not in points and boundary(q)};assert ring
 avg=sum(value(q) for q in ring)/len(ring);values={p:avg for p in points}
 for _ in range(180):
  update={}
  for x,y in sorted(points):
   ns=[values[q] if q in values else value(q) for dx,dy in D if (q:=(x+dx,y+dy)) in values or q in ring];update[x,y]=sum(ns)/len(ns) if ns else values[x,y]
  values=update
 return {p:max(minimum,z) for p,z in values.items()}
mask=orig.copy();newrel=rel.copy();newgeo=geo.copy();native=set();detail=set();report=[]
nearest=lambda x,y:(round(x*(w-1)/(fw-1)),round(y*(h-1)/(fh-1)))
height=lambda q:(rel.getpixel(q)[0]*256+rel.getpixel(q)[1])/65535*4.5
for name,seed,count,bounds,forest in PATCHES:
 cells=component(seed);x0,y0,x1,y1=bounds;assert len(cells)==count and (min(x for x,y in cells),min(y for x,y in cells),max(x for x,y in cells),max(y for x,y in cells))==bounds and not cells&native
 native.update(cells);coarse=fill(cells,lambda q:orig.getpixel(q)[1]>190,lambda q:orig.getpixel(q)[0]);boundary={p for p in cells if any((p[0]+dx,p[1]+dy) not in cells for dx,dy in D)}
 for p in cells:
  # A crown silhouette indicates woodland, not terrain height. Compact gradient
  # remains within its painted forest extent; the snowbank is not a forest.
  depth=min(abs(p[0]-q[0])+abs(p[1]-q[1]) for q in boundary);forest_hint=min(200,120+depth*22) if forest else 0
  mask.putpixel(p,(min(76,round(coarse[p])) if forest else round(coarse[p]),255,forest_hint))
 fine={(x,y) for x in range(2*x0-2,2*x1+4) for y in range(2*y0-2,2*y1+4) if nearest(x,y) in cells};assert len(fine)==4*count and not fine&detail and all(geo.getpixel(q)[0]==0 for q in fine);detail.update(fine)
 z=fill(fine,lambda q:orig.getpixel(nearest(*q))[1]>190,height,.035);snow=fill(fine,lambda q:orig.getpixel(nearest(*q))[1]>190,lambda q:geo.getpixel(q)[1],145 if forest else 155)
 for p in fine:
  f=round(z[p]/4.5*65535);newrel.putpixel(p,(f>>8,f&255,255));r,g,b=geo.getpixel(p);newgeo.putpixel(p,(r,round(snow[p]),b))
 report.append({'id':name,'seed':list(seed),'bounds':list(bounds),'nativeCells':count,'detailCells':len(fine),'forestGuideRestored':forest,'heightRange':[min(z.values()),max(z.values())]})
assert len(native)==371 and len(detail)==1484
maskpath=M/'elevation-v3.png';relpath=M/'eroded-relief-v16.png';geopath=M/'geography-v3.png';mask.save(maskpath,optimize=True);newrel.save(relpath,optimize=True);newgeo.save(geopath,optimize=True)
assert { (i%w,i//w) for i,(a,b) in enumerate(zip(orig.get_flattened_data(),mask.get_flattened_data())) if a!=b }==native
assert { (i%fw,i//fw) for i,(a,b) in enumerate(zip(rel.get_flattened_data(),newrel.get_flattened_data())) if a!=b }==detail
assert all((i%fw,i//fw) in detail and a[0]==b[0] and a[2]==b[2] for i,(a,b) in enumerate(zip(geo.get_flattened_data(),newgeo.get_flattened_data())) if a!=b)
sha=lambda p:sha256(p.read_bytes()).hexdigest();prov={'sourceMapSha256':sha(M.parent/'original.webp'),'terrainSha256':sha(M.parent/'terrain.webp'),'roadSha256':sha(M.parent/'roads.png'),'sourceMask':oldmask.name,'sourceMaskSha256':sha(oldmask),'mask':maskpath.name,'maskSha256':sha(maskpath),'sourceRelief':oldrel.name,'sourceReliefSha256':sha(oldrel),'detail':relpath.name,'detailSha256':sha(relpath),'sourceGeography':oldgeo.name,'sourceGeographySha256':sha(oldgeo),'geography':geopath.name,'geographySha256':sha(geopath),'nativeChanged':len(native),'detailChanged':len(detail),'forestCells':sum(c['nativeCells'] for c in report if c['forestGuideRestored']),'changedOutsideComponent':0,'riverPixelsChanged':0,'patches':report}
(M/'relief-v16-provenance.json').write_text(json.dumps(prov,indent=2)+'\n',encoding='utf8');print(json.dumps(prov,indent=2))
