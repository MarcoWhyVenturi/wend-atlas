from PIL import Image
from pathlib import Path
import json,math,statistics,sys
r=Path(__file__).resolve().parents[1];m=r/'public/map';out=Path(sys.argv[1]) if len(sys.argv)>1 else r/'art-proof'/'road-v18';out.mkdir(parents=True,exist_ok=True)
im=Image.open(m/'3d/eroded-relief-v17.png');W,H=im.size;R=im.load();G=Image.open(m/'3d/geography-v4.png').load();P=Image.open(m/'3d/road-profile.png').load();A=Image.open(m/'roads.png').load()
lay=next(l for l in json.loads((m/'layers.json').read_text()) if l['id']=='roads')
labels=json.loads((r/'src/atlas-public.json').read_text(encoding='utf8'))['labels'];glyphs=json.loads((r/'src/settlement-glyphs.json').read_text());bridges=json.loads((r/'src/bridge-anchors.json').read_text(encoding='utf8'))['anchors']
WW,WH=120,120*2411/4608;sx=800;sy=round(sx*WH/WW);dx=WW/(W-1);dy=WH/(H-1)
def z(F,i,j):
 c=F[min(W-1,max(0,i)),min(H-1,max(0,j))];return (c[0]*256+c[1])*4.5/65535
def height(F,x,y):
 a=x*(W-1);b=y*(H-1);i=int(a);j=int(b);u=a-i;v=b-j;return (1-v)*((1-u)*z(F,i,j)+u*z(F,i+1,j))+v*((1-u)*z(F,i,j+1)+u*z(F,i+1,j+1))
def terrain(F,x,y):
 gx=x*sx;gy=y*sy;i=int(gx);j=int(gy);u=gx-i;v=gy-j;a=height(F,i/sx,j/sy);b=height(F,i/sx,(j+1)/sy);e=height(F,(i+1)/sx,j/sy);c=height(F,(i+1)/sx,(j+1)/sy);return a+(e-a)*u+(b-a)*v if u+v<=1 else c+(b-c)*(1-u)+(e-c)*(1-v)
def water(i,j):return R[i,j][2]<128 or G[i,j][0]>44
def alpha(x,y):
 i,j=round(x*4608-lay['x']),round(y*2411-lay['y']);return A[i,j][3] if 0<=i<lay['width'] and 0<=j<lay['height'] else 0
dist=lambda a,b:math.hypot((a[0]-b[0])*WW,(a[1]-b[1])*WH)
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
anchors=[e['xy'] for e in labels if e['kind'] in ('capital','city','settlement','fortress','landmark','historic-site')];bridgePts=[e['xy'] for e in bridges]
def protect(x,y):return min(dist((x,y),p) for p in anchors)>=1.25 and min(dist((x,y),p) for p in bridgePts)>=1.05 and min(math.hypot(max(a-x,0,x-a-w)*WW,max(b-y,0,y-b-h)*WH) for a,b,w,h in glyphs.values())>=.30
dirs=[(1,0),(0,1),(1,1),(-1,1),(2,1),(1,2),(-2,1),(-1,2)]
def samples(cx,cy,radius):
 vals=[];ix=round(cx*(W-1));iy=round(cy*(H-1));nx=math.ceil(radius/dx);ny=math.ceil(radius/dy)
 for j in range(max(5,iy-ny),min(H-5,iy+ny+1)):
  for i in range(max(5,ix-nx),min(W-5,ix+nx+1)):
   x,y=i/(W-1),j/(H-1)
   if dist((x,y),(cx,cy))>radius or P[i,j]<195 or water(i,j) or alpha(x,y)<40:continue
   a,b=max(dirs,key=lambda ab:min(P[i+ab[0],j+ab[1]],P[i-ab[0],j-ab[1]])+min(P[i+ab[0]*2,j+ab[1]*2],P[i-ab[0]*2,j-ab[1]*2]))
   if water(i+a,j+b) or water(i-a,j-b):continue
   vals.append((x,y,a/(W-1),b/(H-1)))
 return vals
def metrics(F,S):
 vals=sorted(abs(terrain(F,x+u,y+v)-terrain(F,x-u,y-v))/dist((x+u,y+v),(x-u,y-v)) for x,y,u,v in S)
 return dict(n=len(vals),p90=vals[int(.9*(len(vals)-1))],max=vals[-1],mean=statistics.mean(vals),over1=sum(q>1 for q in vals))
candidates=json.loads((m/'3d/relief-v18-provenance.json').read_text(encoding='utf8'))['candidates'];final=im.copy();T=final.load();changes={};reports=[]
for h in candidates:
 cx,cy=h['xy'];radius=2.25;S=samples(cx,cy,1.1)
 if not S:continue
 before=metrics(T,S);ix,iy=round(cx*(W-1)),round(cy*(H-1));nx=math.ceil((radius+1.2)/dx);ny=math.ceil((radius+1.2)/dy)
 core=[];wet=[]
 for j in range(max(0,iy-ny),min(H,iy+ny+1)):
  for i in range(max(0,ix-nx),min(W,ix+nx+1)):
   d=math.hypot((i-ix)*dx,(j-iy)*dy)
   if d>radius+1.1:continue
   if water(i,j):wet.append((i,j));continue
   if P[i,j]>=150 and alpha(i/(W-1),j/(H-1))>10:core.append((i,j,P[i,j],z(T,i,j)))
 pixels=[]
 for j in range(max(1,iy-ny),min(H-1,iy+ny+1)):
  for i in range(max(1,ix-nx),min(W-1,ix+nx+1)):
   d=math.hypot((i-ix)*dx,(j-iy)*dy)
   if d>radius or water(i,j) or not protect(i/(W-1),j/(H-1)):continue
   closest=min((math.hypot((i-a)*dx,(j-b)*dy) for a,b in wet),default=999)
   if closest<.34:continue
   ns=[(math.hypot((i-a)*dx,(j-b)*dy),a,b) for a,b,*_ in core if abs(i-a)*dx<.62 and abs(j-b)*dy<.62 and math.hypot((i-a)*dx,(j-b)*dy)<.62]
   if not ns:continue
   near=min(q for q,_,_ in ns)
   if near>.46:continue
   factor=(1-smooth(.035,.46,near))*(1-smooth(radius*.52,radius,d))*smooth(.34,.58,closest)
   pixels.append((i,j,factor,ns))
 best=None
 for sigma in [.42,.62,.86]:
  targets={}
  for i,j,w,v in core:
   total=weight=0
   for a,b,p,q in core:
    ds=((a-i)*dx)**2+((b-j)*dy)**2
    if ds>(sigma*2)**2:continue
    f=(p/255)**2*math.exp(-ds/(2*sigma*sigma));total+=q*f;weight+=f
   if weight:targets[(i,j)]=max(-.60,min(.60,total/weight-v))
  for strength in [.8,1.15]:
   trial=final.copy();Q=trial.load();changed={}
   for i,j,factor,ns in pixels:
    num=sum(targets[(a,b)]*math.exp(-q*q/(2*.17*.17)) for q,a,b in ns);den=sum(math.exp(-q*q/(2*.17*.17)) for q,a,b in ns)
    delta=strength*num/den*factor;old=T[i,j];enc=round(max(0,min(4.5,z(T,i,j)+delta))/4.5*65535)
    if enc!=old[0]*256+old[1]:Q[i,j]=(enc>>8,enc&255,*old[2:]);changed[(i,j)]=Q[i,j]
   after=metrics(Q,S);score=after['p90']*.48+after['max']*.34+after['mean']*.18
   if not best or score<best[0]:best=(score,sigma,strength,after,changed)
 if not best:continue
 oldscore=before['p90']*.48+before['max']*.34+before['mean']*.18;score,sigma,strength,after,changed=best
 print(h['nearest'],'before',before,'after',after,'sigma',sigma,'strength',strength,'pixels',len(changed),'gain',oldscore-score,flush=True)
 if score<oldscore*.94 and after['max']<=before['max']*1.01 and after['p90']<=before['p90']*1.03 and after['over1']<=before['over1']:
  for (i,j),v in changed.items():T[i,j]=v;changes[(i,j)]=v
  reports.append(dict(**h,before=before,after=after,sigma=sigma,strength=strength,pixels=len(changed)))
print('ACCEPTED',len(reports),'pixels',len(changes),flush=True);final.save(out/'candidate-relief.png',optimize=True)
for (i,j),v in changes.items():assert v[2:]==R[i,j][2:] and not water(i,j) and protect(i/(W-1),j/(H-1))
(out/'candidate-grades.json').write_text(json.dumps(reports,indent=2,ensure_ascii=False),encoding='utf-8')
