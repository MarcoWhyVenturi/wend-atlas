from pathlib import Path
from PIL import Image
from collections import deque
from hashlib import sha256
import json
ROOT=Path(__file__).resolve().parents[1];M=ROOT/'public/map/3d'
oldmask=M/'elevation-v3.png';oldrel=M/'eroded-relief-v16.png';oldgeo=M/'geography-v3.png'
orig=Image.open(oldmask).convert('RGB');rel=Image.open(oldrel).convert('RGB');geo=Image.open(oldgeo).convert('RGB')
w,h=orig.size;fw,fh=rel.size;assert (w,h,fw,fh)==(1200,628,2400,1256)
source=Image.open(M.parent/'terrain.webp').convert('RGB')
native=source.resize((w,h),Image.Resampling.BOX);fineSource=source.resize((fw,fh),Image.Resampling.BOX)
D=((1,0),(-1,0),(0,1),(0,-1))
# The author-painted white/blue snowfield has bright red and green channels.
# Dark sea/river pixels stay out; the disconnected northeast mainland snowfield
# is not part of this correction. The exact connected component is documented.
def sourceDry(p):
 r,g,b=native.getpixel(p);return r>=95 and g>=105 and b>=r*.88
candidates={(x,y) for y in range(105,154) for x in range(544,598) if orig.getpixel((x,y))[1]<=190 and sourceDry((x,y))}
seed=(576,125);assert seed in candidates
C={seed};q=deque([seed])
while q:
 x,y=q.popleft()
 for dx,dy in D:
  p=(x+dx,y+dy)
  if p in candidates and p not in C:C.add(p);q.append(p)
assert len(C)==443 and (min(x for x,y in C),min(y for x,y in C),max(x for x,y in C),max(y for x,y in C))==(561,110,594,138)
# Six isolated bright pixels immediately beside the peninsula's established dry rim.
extras={(563,108),(574,112),(558,122),(562,110),(560,119),(563,123)}
assert extras<=candidates and not C&extras
cells=C|extras;assert len(cells)==449
def fill(points,boundary,value,minimum=0):
 ring={q for x,y in points for dx,dy in D if (q:=(x+dx,y+dy)) not in points and boundary(q)};assert ring
 avg=sum(value(q) for q in ring)/len(ring);values={p:avg for p in points}
 for _ in range(220):
  update={}
  for x,y in sorted(points):
   ns=[values[q] if q in values else value(q) for dx,dy in D if (q:=(x+dx,y+dy)) in values or q in ring];update[x,y]=sum(ns)/len(ns) if ns else values[x,y]
  values=update
 return {p:max(minimum,z) for p,z in values.items()}
coarse=fill(cells,lambda q:orig.getpixel(q)[1]>190,lambda q:orig.getpixel(q)[0])
newMask=orig.copy()
for p in cells:newMask.putpixel(p,(round(coarse[p]),255,0))
nearest=lambda x,y:(round(x*(w-1)/(fw-1)),round(y*(h-1)/(fh-1)))
fine={(x,y) for x in range(1114,1191) for y in range(212,280) if nearest(x,y) in cells};assert len(fine)==4*len(cells)
height=lambda q:(rel.getpixel(q)[0]*256+rel.getpixel(q)[1])/65535*4.5
heights=fill(fine,lambda q:orig.getpixel(nearest(*q))[1]>190,height,.025)
# The previous classifier flattened all of the old dry rim to sea level.
# Restore a very low, rounded coastal plain, blending exactly to that rim;
# never reshape any original dry or ocean sample.
edge={p for p in fine if any((p[0]+dx,p[1]+dy) not in fine for dx,dy in D)}
distance={p:0 for p in edge};queue=deque(edge)
while queue:
 x,y=queue.popleft()
 for dx,dy in D:
  p=(x+dx,y+dy)
  if p in fine and p not in distance:distance[p]=distance[(x,y)]+1;queue.append(p)
for p in fine:heights[p]+=min(.075,.006*distance[p])
snow=fill(fine,lambda q:orig.getpixel(nearest(*q))[1]>190,lambda q:geo.getpixel(q)[1],100)
newRel=rel.copy();newGeo=geo.copy()
for p in fine:
 z=round(heights[p]/4.5*65535);newRel.putpixel(p,(z>>8,z&255,255))
 r,g,b=geo.getpixel(p);rr,gg,bb=fineSource.getpixel(p)
 # A genuinely pale, cold source pixel is snow even when all nearby values
 # were formerly water. Warm shore pixels use only the interpolated hint.
 hint=max(snow[p],min(230,max(100,(gg-75)*2.4)) if bb>=rr*.98 else 100)
 newGeo.putpixel(p,(r,round(hint),b))
outMask=M/'elevation-v4.png';outRel=M/'eroded-relief-v17.png';outGeo=M/'geography-v4.png'
newMask.save(outMask,optimize=True);newRel.save(outRel,optimize=True);newGeo.save(outGeo,optimize=True)
assert {(i%w,i//w) for i,(a,b) in enumerate(zip(orig.get_flattened_data(),newMask.get_flattened_data())) if a!=b}==cells
assert {(i%fw,i//fw) for i,(a,b) in enumerate(zip(rel.get_flattened_data(),newRel.get_flattened_data())) if a!=b}==fine
assert all((i%fw,i//fw) in fine and a[0]==b[0] and a[2]==b[2] for i,(a,b) in enumerate(zip(geo.get_flattened_data(),newGeo.get_flattened_data())) if a!=b)
sha=lambda p:sha256(p.read_bytes()).hexdigest()
prov={'sourceMapSha256':sha(M.parent/'original.webp'),'terrainSha256':sha(M.parent/'terrain.webp'),'roadSha256':sha(M.parent/'roads.png'),'sourceMask':oldmask.name,'sourceMaskSha256':sha(oldmask),'mask':outMask.name,'maskSha256':sha(outMask),'sourceRelief':oldrel.name,'sourceReliefSha256':sha(oldrel),'detail':outRel.name,'detailSha256':sha(outRel),'sourceGeography':oldgeo.name,'sourceGeographySha256':sha(oldgeo),'geography':outGeo.name,'geographySha256':sha(outGeo),'nativeChanged':len(cells),'detailChanged':len(fine),'changedOutsideComponent':0,'riverPixelsChanged':0,'componentSeed':list(seed),'componentCells':len(C),'isolatedRimCells':sorted(extras),'bounds':[558,108,594,138],'sourceColorThreshold':[95,105,.88],'heightRange':[min(heights.values()),max(heights.values())],'reason':'A large continuous pale snowfield on the original Karve Lattun peninsula was erroneously classified as ocean. Only bright source-verified snow and dry rim cells are restored, with original coastline water, river and road layers unchanged.'}
(M/'relief-v17-provenance.json').write_text(json.dumps(prov,indent=2)+'\n',encoding='utf8');print(json.dumps(prov,indent=2))
