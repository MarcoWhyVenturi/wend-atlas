from PIL import Image
from pathlib import Path
import numpy as np,json
from scipy.ndimage import map_coordinates,gaussian_filter1d
root=Path(__file__).resolve().parents[1];m=root/'public/map'
R=np.asarray(Image.open(m/'3d/eroded-relief-v18.png')); h,w=R.shape[:2];z=(R[:,:,0].astype(float)*256+R[:,:,1])*4.5/65535
A=np.asarray(Image.open(m/'roads.png'))[:,:,3]
lay=next(x for x in json.loads((m/'layers.json').read_text()) if x['id']=='roads')
x=np.arange(round(.535*4608),round(.590*4608)); ys=[]
for i in x:
 j=np.arange(round(.182*2411),round(.212*2411))
 p=A[j-lay['y'],i-lay['x']].astype(float)
 good=p>=70
 if good.any():ys.append(np.sum(j[good]*p[good])/np.sum(p[good]))
 else:ys.append(np.nan)
valid=np.isfinite(ys); print('valid',valid.sum(),len(x))
y=np.interp(x,x[valid],np.array(ys)[valid]);y=gaussian_filter1d(y,2)
u=x/4608;v=y/2411;ww=120;wh=120*2411/4608
def terrain(Z,u,v):
 gx=u*800;gy=v*round(800*wh/ww);i=np.floor(gx);j=np.floor(gy);a=gx-i;b=gy-j
 def sam(i,j):return map_coordinates(Z,[j/round(800*wh/ww)*(h-1),i/800*(w-1)],order=1,mode='nearest')
 p=sam(i,j);q=sam(i+1,j);s=sam(i,j+1);r=sam(i+1,j+1)
 return np.where(a+b<=1,p+(q-p)*a+(s-p)*b,r+(s-r)*(1-a)+(q-r)*(1-b))
e=terrain(z,u,v)
for i in range(0,len(u),8):print(round(u[i],5),round(v[i],5),round(e[i],3))
d=np.r_[0,np.cumsum(np.hypot(np.diff(u)*ww,np.diff(v)*wh))]
for window in [4,8,16]:
 grade=np.abs(e[2*window:]-e[:-2*window])/(d[2*window:]-d[:-2*window]);print(window,'max',grade.max(),'p90',np.quantile(grade,.9),'x',u[np.argmax(grade)+window],'over1',np.sum(grade>1))

from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from hashlib import sha256
import sys
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'art-proof'/'road-v19';out.mkdir(exist_ok=True,parents=True)
G=np.asarray(Image.open(m/'3d/geography-v4.png')); P=np.asarray(Image.open(m/'3d/road-profile.png')); wet=(R[:,:,2]<128)|(G[:,:,0]>44)
dx=ww/(w-1);dy=wh/(h-1)
wetD=distance_transform_edt(~wet,sampling=(dy,dx))
labels=json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'];glyphs=json.loads((root/'src/settlement-glyphs.json').read_text());bridges=json.loads((root/'src/bridge-anchors.json').read_text(encoding='utf8'))['anchors']
print('nearest',sorted([(np.hypot((l['xy'][0]-.55)*ww,(l['xy'][1]-.202)*wh),l.get('name',l['id']),l['xy']) for l in labels if l['kind'] in ('capital','city','settlement','fortress','landmark','historic-site')])[:5])
def smooth(a,b,x):
 q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
yy,xx=np.mgrid[round(.185*(h-1)):round(.22*(h-1)),round(.535*(w-1)):round(.58*(w-1))];X=xx/(w-1);Y=yy/(h-1)
tree=cKDTree(np.column_stack((u*ww,v*wh)));near,ind=tree.query(np.column_stack((X.ravel()*ww,Y.ravel()*wh)))
near=near.reshape(X.shape);ind=ind.reshape(X.shape)
ok=(~wet[yy,xx])&(wetD[yy,xx]>=.34)
for l in labels:
 if l['kind'] in ('capital','city','settlement','fortress','landmark','historic-site'):
  q=l['xy'];ok&=np.hypot((X-q[0])*ww,(Y-q[1])*wh)>=1.25
for b in bridges:
 q=b['xy'];ok&=np.hypot((X-q[0])*ww,(Y-q[1])*wh)>=1.05
for a,b,c,d0 in glyphs.values():
 ok&=np.hypot(np.maximum.reduce([a-X,np.zeros_like(X),X-a-c])*ww,np.maximum.reduce([b-Y,np.zeros_like(Y),Y-b-d0])*wh)>=.30
# Window fade makes correction vanish beyond the audited mountain ascent.
f=smooth(.542,.548,u)*(1-smooth(.567,.575,u))
def metric(heights,window,region):
 g=np.abs(heights[2*window:]-heights[:-2*window])/(d[2*window:]-d[:-2*window]);g=g[region[window:-window]]
 return [float(g.max()),float(np.quantile(g,.9)),float(g.mean())]
region=(u>=.544)&(u<=.571)
print('before',[(j,metric(e,j,region)) for j in [4,8,16]])
best=None
for sigma in [18,24,30,36]:
 for width in [.38,.52,.68]:
  delta=(gaussian_filter1d(e,sigma,mode='nearest')-e)*f
  blend=(1-smooth(.12,width,near))*smooth(.34,.58,wetD[yy,xx])*ok
  C=z.copy();C[yy,xx]=np.maximum(.035,z[yy,xx]+delta[ind]*blend)
  C[yy,xx]=np.where(blend>0,C[yy,xx],z[yy,xx])
  enc=np.round(np.clip(C,0,4.5)/4.5*65535).astype(np.uint16);old=R[:,:,0].astype(np.uint16)*256+R[:,:,1];changed=enc!=old
  C=enc.astype(float)*4.5/65535;new=terrain(C,u,v)
  values=[metric(new,j,region) for j in [4,8,16]]
  score=sum(vv[0]*.7+vv[1]*.3 for vv in values)
  print('trial',sigma,width,values,'pixels',changed.sum(),'max dz',np.max(np.abs(C-z)))
  if best is None or score<best[0]:best=(score,sigma,width,enc,changed,values)
score,sigma,width,enc,changed,values=best
print('SELECTED',sigma,width, values,'pixels',changed.sum())
assert not (changed&wet).any()
# Validate exact protection on all nonzero changes.
assert not changed[yy,xx][~ok].any()
Q=R.copy();Q[:,:,0]=(enc>>8).astype(np.uint8);Q[:,:,1]=(enc&255).astype(np.uint8)
assert np.array_equal(Q[:,:,2:],R[:,:,2:])
assert np.array_equal(Q[~changed],R[~changed])
Image.fromarray(Q).save(out/'candidate-relief.png')
report={'sourceCenterline':{'valid':int(valid.sum()),'samples':len(x),'coverage':float(valid.mean()),'region':[.544,.571]},'before':{str(j):metric(e,j,region) for j in [4,8,16]},'after':{str(j):val for j,val in zip([4,8,16],values)},'sigma':sigma,'width':width,'changedPixels':int(changed.sum()),'maxChange':float(np.max(np.abs(enc.astype(float)*4.5/65535-z)))}
(out/'candidate.json').write_text(json.dumps(report,indent=2))

Q=np.asarray(Image.open(out/'candidate-relief.png'))
Z=(Q[:,:,0].astype(float)*256+Q[:,:,1])*4.5/65535
P=np.asarray(Image.open(m/'3d/road-profile.png'));G=np.asarray(Image.open(m/'3d/geography-v4.png'))
print('P shape',P.shape)
if P.ndim==3:P=P[:,:,0]
yy,xx=np.where(P>=195);valid=(xx>=4)&(yy>=4)&(xx<w-4)&(yy<h-4)&(R[yy,xx,2]>=128)&(G[yy,xx,0]<=44)
xx=xx[valid];yy=yy[valid];U=xx/(w-1);V=yy/(h-1);a=np.rint(U*4608-lay['x']).astype(int);b=np.rint(V*2411-lay['y']).astype(int);ok=(a>=0)&(b>=0)&(a<A.shape[1])&(b<A.shape[0]);ok[ok]=A[b[ok],a[ok]]>=40
xx=xx[ok];yy=yy[ok]
directions=np.array([(1,0),(0,1),(1,1),(-1,1),(2,1),(1,2),(-2,1),(-1,2)])
scores=[]
for a,b in directions:scores.append(np.minimum(P[yy+b,xx+a],P[yy-b,xx-a]).astype(int)+np.minimum(P[yy+2*b,xx+2*a],P[yy-2*b,xx-2*a]).astype(int))
ab=directions[np.argmax(scores,axis=0)];a,b=ab.T
ok=(R[yy+b,xx+a,2]>=128)&(R[yy-b,xx-a,2]>=128)&(G[yy+b,xx+a,0]<=44)&(G[yy-b,xx-a,0]<=44)
xx=xx[ok];yy=yy[ok];a=a[ok];b=b[ok];dist=2*np.hypot(a/(w-1)*ww,b/(h-1)*wh)
def grades(Z):return np.abs(terrain(Z,(xx+a)/(w-1),(yy+b)/(h-1))-terrain(Z,(xx-a)/(w-1),(yy-b)/(h-1)))/dist
g0,g1=grades(z),grades(Z)
def summarize(g):return dict(n=len(g),max=float(g.max()),p99=float(np.quantile(g,.99)),over1=int(np.sum(g>1)))
print('global',summarize(g0),summarize(g1))
affected=np.abs(g1-g0)>1e-8
print('affected',summarize(g0[affected]),summarize(g1[affected]))
report=json.loads((out/'candidate.json').read_text());report['globalCore']={'before':summarize(g0),'after':summarize(g1)};report['affectedCore']={'before':summarize(g0[affected]),'after':summarize(g1[affected])}
(out/'candidate.json').write_text(json.dumps(report,indent=2))


