from PIL import Image
from pathlib import Path
import json,math,statistics,sys
p=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]
q=Path(sys.argv[2]) if len(sys.argv)>2 else p/'public/map/3d'
im=Image.open(p/'public/map/3d/eroded-relief-v13.png');R=im.load();W,H=im.size
j=Image.open(q/'eroded-relief-v14.png');T=j.load()
g=Image.open(p/'public/map/3d/geography.png');G=g.load()
prof=Image.open(p/'public/map/3d/road-profile.png');P=prof.load()
a=Image.open(p/'public/map/roads.png');A=a.load()
layers=json.loads((p/'public/map/layers.json').read_text());road=next(l for l in layers if l['id']=='roads')
labels={e['id']:e['name'] for e in json.loads((p/'src/atlas-public.json').read_text(encoding='utf8'))['labels']}
meta=json.loads((q/'relief-v14-provenance.json').read_text());specs=meta['hotspots']
WW,WH=120,120*2411/4608; sx=800; sy=round(sx*WH/WW)
def hz(F,i,j):
 c=F[min(W-1,max(0,i)),min(H-1,max(0,j))]
 return (c[0]*256+c[1])*4.5/65535
def height(F,x,y):
 xx=x*(W-1); yy=y*(H-1); i=int(xx);j=int(yy);u=xx-i;v=yy-j
 return (1-v)*((1-u)*hz(F,i,j)+u*hz(F,i+1,j))+v*((1-u)*hz(F,i,j+1)+u*hz(F,i+1,j+1))
def base(F,x,y):
 gx=x*sx;gy=y*sy;i=int(gx);j=int(gy);u=gx-i;v=gy-j
 a=height(F,i/sx,j/sy);b=height(F,i/sx,(j+1)/sy);e=height(F,(i+1)/sx,j/sy);c=height(F,(i+1)/sx,(j+1)/sy)
 return a+(e-a)*u+(b-a)*v if u+v<=1 else c+(b-c)*(1-u)+(e-c)*(1-v)
def water(x,y):
 k=round(x*(W-1));j=round(y*(H-1))
 return R[k,j][2]<128 or G[k,j][0]>44
def alpha(x,y):
 a=round(x*4608-road['x']);b=round(y*2411-road['y'])
 if 0<=a<road['width'] and 0<=b<road['height']:return A[a,b][3]
 return 0
def fmt(vals):
 return dict(n=len(vals),mean=round(statistics.mean(vals),5),p90=round(sorted(vals)[int(.9*(len(vals)-1))],5),p99=round(sorted(vals)[int(.99*(len(vals)-1))],5),max=round(max(vals),5),over1=sum(v>1 for v in vals))
def diff(x,y,xx,yy):
 d=math.hypot((xx-x)*WW,(yy-y)*WH)
 return tuple(abs(base(F,xx,yy)-base(F,x,y))/d for F in [R,T])
routemetrics=[];allgrade=[[],[]]
for route in json.loads((p/'src/caravan-routes.json').read_text())['routes']:
 pts=route['points'];grades=[[],[]]
 for (x,y),(xx,yy) in zip(pts,pts[1:]):
  dist=math.hypot((xx-x)*WW,(yy-y)*WH);n=max(1,math.ceil(dist/.035))
  for k in range(n):
   t=(k+.5)/n;u=x+(xx-x)*t;v=y+(yy-y)*t
   if water(u,v) or alpha(u,v)<40:continue
   z=diff(x+(xx-x)*k/n,y+(yy-y)*k/n,x+(xx-x)*(k+1)/n,y+(yy-y)*(k+1)/n)
   for j in [0,1]:grades[j].append(z[j]);allgrade[j].append(z[j])
 if grades[0]:routemetrics.append(dict(id=route['id'],fromName=labels.get(route['from']),toName=labels.get(route['to']),before=fmt(grades[0]),after=fmt(grades[1])))
# Entire registered road core. Paired profile probes choose local tangent.
globalgrade=[[],[]];hot={s['name']:[[],[]] for s in specs}
for j in range(3,H-3,2):
 for i in range(3,W-3,2):
  if P[i,j]<195 or R[i,j][2]<128 or G[i,j][0]>44:continue
  x=i/(W-1);y=j/(H-1)
  if alpha(x,y)<40:continue
  dirs=[(1,0),(0,1),(1,1),(-1,1),(2,1),(1,2),(-2,1),(-1,2)]
  a,b=max(dirs,key=lambda ab:min(P[i+ab[0],j+ab[1]],P[i-ab[0],j-ab[1]])+min(P[i+ab[0]*2,j+ab[1]*2],P[i-ab[0]*2,j-ab[1]*2]))
  u,v=a/(W-1),b/(H-1)
  if any(water(x+sign*u,y+sign*v) for sign in [-1,1]):continue
  z=diff(x-u,y-v,x+u,y+v)
  for k in (0,1):globalgrade[k].append(z[k])
  for s in specs:
   cx,cy=s['center']
   if math.hypot((cx-x)*WW,(cy-y)*WH)<s['radiusWorld']:
    for k in (0,1):hot[s['name']][k].append(z[k])
out=dict(routes=routemetrics,globalTracedRoute={k:fmt(allgrade[i]) for i,k in enumerate(['before','after'])},globalCore={k:fmt(globalgrade[i]) for i,k in enumerate(['before','after'])},hotspots={name:{k:fmt(v[i]) for i,k in enumerate(['before','after'])} for name,v in hot.items() if v[0]})
print(json.dumps(out,indent=2));
if '--save' in sys.argv:(q/'grade-metrics.json').write_text(json.dumps(out,indent=2)+'\n',encoding='utf8')

