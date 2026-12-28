#!/usr/bin/env python3
"""Budgeted source-derived interior leaf clusters, behind the original outer leaf planes.
Inputs: packed CC0 broadleaf GLB, destination GLB. Surface geometry uses the
same source leaf atlas UVs; exact source leaf centers determine all volumes.
"""
from pathlib import Path
import json, struct, sys, numpy as np
p=Path(sys.argv[1]);dst=Path(sys.argv[2]);b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);size=struct.unpack_from('<I',b,20+n)[0];binary=bytearray(b[28+n:28+n+size])
def read(index):
 a=j['accessors'][index];v=j['bufferViews'][a['bufferView']];w={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
 return np.frombuffer(binary,dtype=dt,count=a['count']*w,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,w).copy()
mesh=next(m for m in j['meshes'] if m['name']=='broadleaf-foliage');prim=mesh['primitives'][0]
pos=read(prim['attributes']['POSITION']);norm=read(prim['attributes']['NORMAL']);uv=read(prim['attributes']['TEXCOORD_0']);ix=read(prim['indices']).ravel()
assert len(ix)==6200*6
centres=pos[ix.reshape(-1,6)].mean(axis=1)
cells=np.floor(centres/.085).astype(int)
unique,inv,count=np.unique(cells,axis=0,return_inverse=True,return_counts=True)
clusters=np.flatnonzero(count>=16)
clusters=clusters[np.argsort(count[clusters])[-92:]]
print('interior groups',len(clusters),'source sampled leaves represented',count[clusters].sum())
# Fill the measured inner cloud using layered, crossed compound-leaf cards
# from the actual source atlas. These are not camera-facing billboards:
# fixed spatial orientations intersect each other from all viewing angles.
rng=np.random.default_rng(47);pv=[];nv=[];tv=[];iv=[]
rect=np.array([[.525,.045],[.86,.045],[.86,.658],[.525,.658]],dtype=float)
for c in clusters:
 pts=centres[inv==c];center=pts.mean(0);extent=np.maximum(.027,np.minimum(.075,(pts.max(0)-pts.min(0))*.65+.018))
 for i in range(12):
  # Twelve distributed branch planes within the sampled original foliage cloud.
  a=2*np.pi*(i/12+rng.uniform(-.045,.045));tilt=rng.uniform(-.95,.95)
  axis=np.array([np.cos(a)*np.cos(tilt),np.sin(tilt),np.sin(a)*np.cos(tilt)])
  side=np.array([-np.sin(a),0,np.cos(a)]);normal=np.cross(side,axis);normal/=np.linalg.norm(normal)
  origin=center+rng.uniform(-.30,.30,3)*extent
  length=float(np.mean(extent))*2.25*rng.uniform(.92,1.13)
  width=length*.61
  base=len(pos)+len(pv)
  pv.extend([origin-axis*length*.5-side*width*.5,origin-axis*length*.5+side*width*.5,origin+axis*length*.5+side*width*.5,origin+axis*length*.5-side*width*.5])
  nv.extend([normal]*4);tv.extend(rect);iv.extend([base,base+1,base+2,base,base+2,base+3])
pos=np.vstack([pos,pv]).astype('<f4');norm=np.vstack([norm,nv]).astype('<f4');uv=np.vstack([uv,tv]).astype('<f4');ix=np.concatenate([ix,iv]).astype('<u2')
assert len(pos)<65536
def add(array,typ,component,target,minimum=False):
 while len(binary)%4:binary.append(0)
 view=len(j['bufferViews']);payload=array.tobytes();j['bufferViews'].append({'buffer':0,'byteOffset':len(binary),'byteLength':len(payload),'target':target});binary.extend(payload)
 index=len(j['accessors']);entry={'bufferView':view,'componentType':component,'count':len(array),'type':typ}
 if minimum:entry['min']=array.min(0).tolist();entry['max']=array.max(0).tolist()
 j['accessors'].append(entry);return index
prim['attributes']={'POSITION':add(pos,'VEC3',5126,34962,True),'NORMAL':add(norm,'VEC3',5126,34962),'TEXCOORD_0':add(uv,'VEC2',5126,34962)}
prim['indices']=add(ix,'SCALAR',5123,34963)
j['materials'][2]['alphaCutoff']=.50
j['asset']['extras']['interiorCanopy']='Crossed source-textured compound-leaf surfaces fill measured interior foliage gaps; no tree location changes.'
while len(binary)%4:binary.append(0)
j['buffers'][0]['byteLength']=len(binary)
data=json.dumps(j,separators=(',',':')).encode();data+=b' '*((-len(data))%4);out=struct.pack('<4sII',b'glTF',2,12+8+len(data)+8+len(binary))+struct.pack('<I4s',len(data),b'JSON')+data+struct.pack('<I4s',len(binary),b'BIN\0')+binary;dst.write_bytes(out)
print('triangles',4400+len(ix)//3,'bytes',len(out))
