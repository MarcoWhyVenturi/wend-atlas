"""Derive exploratory travel links from existing map masks; no new roads or sea lanes.
Requires Pillow, NumPy, SciPy. Road points trace painted road pixels; sea
points stay in the boundary-connected ocean, never inland lakes or on land.
The finite graph omits places without verified road/coast access.
"""
from pathlib import Path
from itertools import combinations
from hashlib import sha256
import json, math
import numpy as np
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
chart=json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf-8'))
labels={item['id']:item for item in chart['labels']}
road_layer=next(item for item in chart['layers'] if item['id']=='roads')
road_source=ROOT/'public'/road_layer['src']
elevation_source=ROOT/'public/map/3d/elevation-v4.png'
width,height=2400,1256
canvas=Image.new('RGBA',(4608,2411))
canvas.paste(Image.open(road_source),(road_layer['x'],road_layer['y']))
road=np.asarray(canvas.resize((width,height),Image.Resampling.LANCZOS))[:,:,3]>45
# The native elevation mask is authoritative for the rendered coastline.
sea_raw=np.asarray(Image.open(elevation_source))[:,:,1]<=190
seed=np.zeros_like(sea_raw)
seed[0,:]=seed[-1,:]=seed[:,0]=seed[:,-1]=True
ocean=ndi.binary_propagation(seed&sea_raw,mask=sea_raw)
# Documented quays/ports in existing dossiers and harbor architecture:
# psd-158 & 161 share an Indram-port archetype; psd-180 has registered jetties.
# Irvainen is deliberately NOT a destination: no returning landing party.
harbors=['psd-136','psd-137','psd-158','psd-161','psd-162','psd-163',
         'psd-164','psd-165','psd-166','psd-171','psd-173','psd-180','psd-182']
road_candidates=[e['id'] for e in chart['labels'] if e['kind'] in ('capital','city','settlement','landmark','fortress')
                 and not e['id'].startswith('supp-irvainen') and e['id']!='raven-grave-b']

# Road mask is anti-aliased and can have legitimate diagonal-only painted
# connections. Ocean diagonal steps are allowed only when both side cells
# are also ocean (no sailing through a corner).
def anchors(mask,ids,limit):
    h,w=mask.shape
    distance,nearest=ndi.distance_transform_edt(~mask,return_indices=True)
    out={}
    for id in ids:
        x,y=labels[id]['xy']
        yy,xx=round(y*(h-1)),round(x*(w-1))
        if distance[yy,xx]<=limit:
            out[id]=tuple(map(int,nearest[:,yy,xx]))
    return out

def sparse_graph(mask,strict,penalty):
    h,w=mask.shape
    node=np.full(mask.shape,-1,np.int32)
    ys,xs=np.where(mask)
    node[ys,xs]=np.arange(len(ys),dtype=np.int32)
    clearance=ndi.distance_transform_edt(mask)
    all_i=[];all_j=[];all_c=[]
    for dy,dx in ((0,1),(1,0),(1,-1),(1,1)):
        y=ys+dy;x=xs+dx
        valid=(y<h)&(x>=0)&(x<w)
        i=np.flatnonzero(valid); i=i[mask[y[i],x[i]]]
        if strict and dx and dy:
            i=i[mask[ys[i],x[i]]&mask[y[i],xs[i]]]
        j=node[y[i],x[i]]
        step=math.hypot(dx/(w-1),dy/(h-1)*(2411/4608))
        c=step*(1+penalty/(0.6+np.minimum(clearance[ys[i],xs[i]],clearance[y[i],x[i]])))
        all_i.extend((i,j));all_j.extend((j,i));all_c.extend((c,c))
    graph=coo_matrix((np.concatenate(all_c),(np.concatenate(all_i),np.concatenate(all_j))),
                    shape=(len(ys),len(ys))).tocsr()
    return graph,node,ys,xs

def line_ok(mask,a,b,strict):
    # Raster cell centres have integer coordinates. Split the segment at
    # every half-pixel boundary and sample each open interval; this is an
    # exact cell traversal, not an approximate sample count that could miss
    # a narrow corner. At a road's diagonal touching corner the two painted
    # cells suffice; ocean requires both neighbouring side cells too.
    y,x=a; yy,xx=b
    dy,dx=abs(yy-y),abs(xx-x)
    boundaries=[0.,1.]
    if dy:boundaries.extend((i+.5)/dy for i in range(dy))
    if dx:boundaries.extend((i+.5)/dx for i in range(dx))
    t=np.unique(boundaries)
    centers=np.r_[0.,(t[:-1]+t[1:])*.5,1.]
    p=np.floor(np.column_stack((y+(yy-y)*centers,x+(xx-x)*centers))+.5).astype(int)
    if not mask[p[:,0],p[:,1]].all():return False
    if strict:
        d=np.diff(p,axis=0)
        k=np.where((d[:,0]!=0)&(d[:,1]!=0))[0]
        if len(k) and not (mask[p[k,0],p[k+1,1]]&mask[p[k+1,0],p[k,1]]).all():return False
    return True

def simplify(path,mask,strict):
    # Greedy raster-verified line of sight; longer sea segments are safe.
    # Bounded search keeps route generation quick even on winding roads.
    j=0;out=[path[0]];stride=96 if strict else 32
    while j<len(path)-1:
        k=min(len(path)-1,j+stride)
        while k>j+1 and not line_ok(mask,path[j],path[k],strict):k-=1
        assert line_ok(mask,path[j],path[k],strict)
        out.append(path[k]);j=k
    return out

def generate(mask,ids,limit,mode):
    strict=mode=='sea';penalty=.14 if strict else .9
    h,w=mask.shape
    a=anchors(mask,ids,limit);keys=sorted(a)
    graph,node,ys,xs=sparse_graph(mask,strict,penalty)
    ai=[node[a[k]] for k in keys]
    distances,pred=dijkstra(graph,indices=ai,return_predecessors=True)
    # The complete sea graph permits direct exploratory courses; the road
    # graph keeps edges which do not bypass another mapped point on the same
    # traced path. A spanning fallback maintains every connected component.
    pairs=[]; paths={}
    for i,j in combinations(range(len(keys)),2):
        d=distances[i,ai[j]]
        if not np.isfinite(d):continue
        v=ai[j];pp=[v]
        while v!=ai[i]:
            v=int(pred[i,v]);assert v>=0;pp.append(v)
        pp=np.asarray(pp[::-1])
        path=list(zip(ys[pp].tolist(),xs[pp].tolist()))
        nearby=False
        if not strict:
            for k in range(len(keys)):
                if k in (i,j):continue
                y,x=a[keys[k]]
                if np.any((ys[pp]-y)**2+(xs[pp]-x)**2<=6**2):
                    nearby=True;break
        pairs.append((float(d),i,j,nearby))
        paths[(i,j)]=path
    # Always preserve connectivity even when the shortest route passes two
    # very close anchors. Deterministic tie order uses the sorted IDs.
    parent=list(range(len(keys)))
    def root(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]];i=parent[i]
        return i
    keep=set()
    for d,i,j,nearby in sorted(pairs):
        p,q=root(i),root(j)
        if p!=q:parent[q]=p;keep.add((i,j))
        if strict or not nearby:keep.add((i,j))
    result=[]
    for i,j in sorted(keep):
        path=simplify(paths[(i,j)],mask,strict)
        points=[[round(x/(w-1),7),round(y/(h-1),7)] for y,x in path]
        if len(points)<2:continue
        # The displayed distance describes the displayed path, not an
        # invented scale in kilometres, nor a fictional travel time.
        result.append({'from':keys[i],'to':keys[j],'mode':mode,'points':points})
    print(mode,'eligible anchors',len(keys),'routed edges',len(result),'points',sum(len(r['points']) for r in result),flush=True)
    return result

links=generate(road,road_candidates,10,'land')+generate(ocean,harbors,25,'sea')
out={'source':{'roads':sha256(road_source.read_bytes()).hexdigest(),'elevation':sha256(elevation_source.read_bytes()).hexdigest(),
               'method':'Painted road mask and boundary-connected ocean; exploratory map distances, no asserted sea lanes or travel times.'},
     'links':links}
(ROOT/'src/free-travel-network.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8')
print('Completed',len(links),'links',flush=True)
