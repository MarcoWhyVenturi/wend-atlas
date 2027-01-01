"""Independent raster check of generated free-travel routes."""
from pathlib import Path
import json, hashlib, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT=Path(__file__).resolve().parents[1]
data=json.loads((ROOT/'src/free-travel-network.json').read_text(encoding='utf-8'))
source=json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf-8'))
labels={e['id']:e for e in source['labels']}
layer=next(e for e in source['layers'] if e['id']=='roads')
roads=ROOT/'public'/layer['src']; elevation=ROOT/'public/map/3d/elevation-v4.png'
assert hashlib.sha256(roads.read_bytes()).hexdigest()==data['source']['roads']
assert hashlib.sha256(elevation.read_bytes()).hexdigest()==data['source']['elevation']
c=Image.new('RGBA',(4608,2411))
c.paste(Image.open(roads),(layer['x'],layer['y']))
road=np.asarray(c.resize((2400,1256),Image.Resampling.LANCZOS))[:,:,3]>45
sea=np.asarray(Image.open(elevation))[:,:,1]<=190
seed=np.zeros_like(sea)
seed[0,:]=seed[-1,:]=seed[:,0]=seed[:,-1]=True
ocean=ndi.binary_propagation(seed&sea,mask=sea)
counts={'sea':0,'land':0};segments=0;checks=0
for r in data['links']:
    mode=r['mode'];mask=ocean if mode=='sea' else road
    h,w=mask.shape
    pts=np.asarray(r['points'])
    assert len(pts)>1 and np.isfinite(pts).all()
    xy=np.rint(pts*[w-1,h-1]).astype(int)
    assert mask[xy[:,1],xy[:,0]].all(),r
    # Confirm source place association, not a long fabricated access road.
    for id,p in [(r['from'],xy[0]),(r['to'],xy[-1])]:
        original=np.rint(np.asarray(labels[id]['xy'])*[w-1,h-1])
        assert np.linalg.norm(original-p)<=(25 if mode=='sea' else 10)+.01,(mode,id,original,p)
    for a,b in zip(xy,xy[1:]):
        # Independent exact cell traversal: segment intersections with
        # pixel boundaries, then an interior point of every crossed cell.
        delta=b-a
        t={0.,1.}
        for n in np.abs(delta):
            if n:t.update((j+.5)/n for j in range(n))
        t=sorted(t); sample=[0.]+[(u+v)/2 for u,v in zip(t,t[1:])]+[1.]
        path=np.floor(a+np.asarray(sample)[:,None]*delta+.5).astype(int)
        assert mask[path[:,1],path[:,0]].all(),(mode,r['from'],r['to'],a,b)
        if mode=='sea':
            d=np.diff(path,axis=0); k=np.where((d[:,0]!=0)&(d[:,1]!=0))[0]
            assert (mask[path[k,1],path[k+1,0]]&mask[path[k+1,1],path[k,0]]).all()
        segments+=1;checks+=len(path)
    counts[mode]+=1
print(json.dumps({'raster_verified_links':counts,'segments':segments,'samples':checks,'ocean_inland_lakes_excluded':True},indent=2))
