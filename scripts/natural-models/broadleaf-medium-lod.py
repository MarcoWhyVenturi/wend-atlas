#!/usr/bin/env python3
"""Generate an independent medium-distance LOD from the exact high-detail CC0
broadleaf source, preserving UVs and source positions. Retain a spatially
balanced subset of the outer leaf and inner compound-leaf cards, not a billboard.
"""
from pathlib import Path
import json,struct,sys,numpy as np,copy
src=Path(sys.argv[1]);dest=Path(sys.argv[2]);raw=src.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);bn=struct.unpack_from('<I',raw,20+n)[0];binary=raw[28+n:28+n+bn]
def read(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];w={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(binary,dtype=d,count=a['count']*w,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).copy().reshape(-1,w)
leaf=next(m for m in j['meshes'] if m['name']=='broadleaf-foliage')['primitives'][0];pos=read(leaf['attributes']['POSITION']);normal=read(leaf['attributes']['NORMAL']);uv=read(leaf['attributes']['TEXCOORD_0']);ix=read(leaf['indices']).reshape(-1,6)
assert len(ix)==7304
centers=pos[ix].mean(axis=1);rng=np.random.default_rng(470048);picked=[]
for lo,hi,limit in [(0,6200,2000),(6200,len(ix),550)]:
 cells=np.floor(centers[lo:hi]/.06).astype(int);bins={}
 for offset in rng.permutation(hi-lo):
  k=tuple(cells[offset]);bins.setdefault(k,[]).append(lo+int(offset))
 # Distribute the budget round-robin across the entire actual canopy.
 ordered=list(bins.values());rng.shuffle(ordered)
 for row in range(max(map(len,ordered))):
  for bucket in ordered:
   if row<len(bucket):
    picked.append(bucket[row])
    if len(picked)>= (limit if lo==0 else 2000+limit):break
  if len(picked)>= (limit if lo==0 else 2000+limit):break
verts=[];norms=[];uvs=[];indices=[]
for i in picked:
 f=ix[i];unique,reorder=np.unique(f,return_inverse=True);assert len(unique)==4
 # Widen individual actual leaf surfaces to compensate for fewer leaf cards.
 q=pos[unique];center=q.mean(axis=0);q=center+(q-center)*(1.39 if i<6200 else 1.22)
 k=len(verts);verts.extend(q);norms.extend(normal[unique]);uvs.extend(uv[unique]);indices.extend(k+reorder)
medium={'POSITION':np.asarray(verts,dtype='<f4'),'NORMAL':np.asarray(norms,dtype='<f4'),'TEXCOORD_0':np.asarray(uvs,dtype='<f4'),'indices':np.asarray(indices,dtype='<u2')}
out=copy.deepcopy(j);out['bufferViews']=[];out['accessors']=[];buf=bytearray()
def put(payload,target=None):
 while len(buf)%4:buf.append(0)
 v={'buffer':0,'byteOffset':len(buf),'byteLength':len(payload)}
 if target:v['target']=target
 out['bufferViews'].append(v);buf.extend(payload);return len(out['bufferViews'])-1
def accessor(arr,kind,comp,target,extents=False):
 v=put(arr.tobytes(),target);a={'bufferView':v,'componentType':comp,'count':len(arr),'type':kind}
 if extents:a['min']=arr.min(0).tolist();a['max']=arr.max(0).tolist()
 out['accessors'].append(a);return len(out['accessors'])-1
for m0,m1 in zip(j['meshes'],out['meshes']):
 p0=m0['primitives'][0];p1=m1['primitives'][0]
 for k,i in p0['attributes'].items():
  a=j['accessors'][i];x=medium[k] if m0['name']=='broadleaf-foliage' else read(i);p1['attributes'][k]=accessor(x,a['type'],a['componentType'],34962,k=='POSITION')
 i=p0['indices'];a=j['accessors'][i];x=medium['indices'] if m0['name']=='broadleaf-foliage' else read(i).ravel();p1['indices']=accessor(x,'SCALAR',5123 if m0['name']=='broadleaf-foliage' else a['componentType'],34963)
for img0,img1 in zip(j['images'],out['images']):
 v=j['bufferViews'][img0['bufferView']];off=v.get('byteOffset',0);img1['bufferView']=put(binary[off:off+v['byteLength']])
out['asset']['extras']['lod']='Medium distance: spatially balanced exact source leaf cards (2550), widened to preserve silhouette; same scale and texture.'
while len(buf)%4:buf.append(0)
out['buffers'][0]['byteLength']=len(buf);data=json.dumps(out,separators=(',',':')).encode();data+=b' '*((-len(data))%4)
result=struct.pack('<4sII',b'glTF',2,12+8+len(data)+8+len(buf))+struct.pack('<I4s',len(data),b'JSON')+data+struct.pack('<I4s',len(buf),b'BIN\0')+buf;dest.write_bytes(result)
print('medium',len(picked),'cards, triangles',4400+len(indices)//3,'size',len(result))
