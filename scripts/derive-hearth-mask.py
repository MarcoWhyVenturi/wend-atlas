#!/usr/bin/env python3
"""Restore the source-confirmed Cold Hearth snowfield in derived 3D masks.
Original cartography is immutable. No lake or river is removed from the source.
The mislabeled, isolated 229-pixel component is identified from the village glyph;
other water bodies remain byte-for-byte intact. Local harmonic height interpolation
uses only surrounding dry samples, without changing any existing dry sample.
"""
from pathlib import Path
from PIL import Image
from collections import deque
from hashlib import sha256
import json, math
ROOT=Path(__file__).resolve().parents[1]; M=ROOT/'public/map/3d'
source=M/'elevation.png'; oldrel=M/'eroded-relief-v14.png'; orig=Image.open(source).convert('RGB'); rel=Image.open(oldrel).convert('RGB'); geo=Image.open(M/'geography.png').convert('RGB')
w,h=orig.size; fw,fh=rel.size
assert (w,h,fw,fh)==(1200,628,2400,1256)
glyph=json.loads((ROOT/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-176']; ax,ay=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2
seed=(round(ax*(w-1)),round(ay*(h-1)));assert orig.getpixel(seed)[1]<=190
D=((1,0),(-1,0),(0,1),(0,-1)); component={seed}; frontier=deque([seed])
while frontier:
 x,y=frontier.popleft()
 for dx,dy in D:
  p=x+dx,y+dy
  if 0<=p[0]<w and 0<=p[1]<h and p not in component and orig.getpixel(p)[1]<=190:component.add(p);frontier.append(p)
assert len(component)==229 and (min(x for x,y in component),min(y for x,y in component),max(x for x,y in component),max(y for x,y in component))==(635,120,657,133)
# Coarse dry boundary: interpolated source height and woodland hint; avoid treating a lake's value as a terrain guide.
def fill(points,boundary,value,minimum):
 ring={q for x,y in points for dx,dy in D if (q:=(x+dx,y+dy)) not in points and boundary(q)}
 assert ring
 avg=sum(value(q) for q in ring)/len(ring); values={p:avg for p in points}
 for _ in range(260):
  update={}
  for x,y in sorted(points):
   ns=[values[q] if q in values else value(q) for dx,dy in D if (q:=(x+dx,y+dy)) in values or q in ring]
   update[x,y]=sum(ns)/len(ns) if ns else values[x,y]
  values=update
 return {p:max(minimum,z) for p,z in values.items()}
coarse=fill(component,lambda q:orig.getpixel(q)[1]>190,lambda q:orig.getpixel(q)[0],0)
forest=fill(component,lambda q:orig.getpixel(q)[1]>190,lambda q:orig.getpixel(q)[2],0)
mask=orig.copy()
for q in component:mask.putpixel(q,(round(coarse[q]),255,round(forest[q])))
# Nearest source-registered texel, matching the browser's native coordinate convention.
nearest=lambda x,y:(round(x*(w-1)/(fw-1)),round(y*(h-1)/(fh-1)))
points={(x,y) for y in range(238,270) for x in range(1268,1320) if nearest(x,y) in component}
assert len(points) in range(900,940) and all(geo.getpixel(q)[0]==0 for q in points)
height=lambda q:(rel.getpixel(q)[0]*256+rel.getpixel(q)[1])/65535*4.5
fine=fill(points,lambda q:orig.getpixel(nearest(*q))[1]>190, height,.035)
# Snow guide was also zeroed by the original wet classifier. Interpolate
# the existing snow hint across exactly the same component. Preserve source
# river and other guide channels unmodified.
snow=fill(points,lambda q:orig.getpixel(nearest(*q))[1]>190,lambda q:geo.getpixel(q)[1],0)
newgeo=geo.copy()
for q,v in snow.items():
 r,g,b=geo.getpixel(q);newgeo.putpixel(q,(r,round(v),b))
geoout=M/'geography-v2.png';newgeo.save(geoout,optimize=True)
assert all(geo.getpixel(q)[0]==newgeo.getpixel(q)[0] and geo.getpixel(q)[2]==newgeo.getpixel(q)[2] for q in points)
assert all(a==b for i,(a,b) in enumerate(zip(geo.get_flattened_data(),newgeo.get_flattened_data())) if (i%fw,i//fw) not in points)
result=rel.copy()
for q,z in fine.items():
 n=round(z/4.5*65535);result.putpixel(q,(n>>8,n&255,255))
maskpath=M/'elevation-v2.png';detailpath=M/'eroded-relief-v15.png';mask.save(maskpath,optimize=True);result.save(detailpath,optimize=True)
# Exact outside-component preservation, checked against full decoded images.
assert sum(a!=b for a,b in zip(orig.get_flattened_data(),mask.get_flattened_data()))==len(component)
assert sum(a!=b for a,b in zip(rel.get_flattened_data(),result.get_flattened_data()))==len(points)
sha=lambda p:sha256(p.read_bytes()).hexdigest()
prov={'sourceMap':'map/original.webp','sourceMapSha256':sha(M.parent/'original.webp'),'terrainSha256':sha(M.parent/'terrain.webp'),'sourceMask':source.name,'sourceMaskSha256':sha(source),'correctedMask':maskpath.name,'correctedMaskSha256':sha(maskpath),'sourceRelief':oldrel.name,'sourceReliefSha256':sha(oldrel),'detail':detailpath.name,'detailSha256':sha(detailpath),'geographySha256':sha(M/'geography.png'),'correctedGeography':geoout.name,'correctedGeographySha256':sha(geoout),'snowHintRange':[min(snow.values()),max(snow.values())],'roadSha256':sha(M.parent/'roads.png'),'entry':'psd-176','glyph':glyph,'seed':list(seed),'componentBounds':[635,120,657,133],'nativeChanged':len(component),'detailChanged':len(points),'detailHeightRange':[min(fine.values()),max(fine.values())],'changedOutsideComponent':0,'riverPixelsChanged':0,'reason':'The official artwork shows an inland snowfield and a village glyph, not a lake. The source-derived classifier erroneously marked that single isolated component as water.'}
(M/'relief-v15-provenance.json').write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(prov,indent=2))
