from pathlib import Path
from PIL import Image
import json, math, hashlib, statistics, sys
ROOT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[2]) if len(sys.argv)>2 else ROOT/'public/map/3d'
OUT.mkdir(exist_ok=True)
D=ROOT/'public/map/3d'
SRC=D/'eroded-relief-v13.png'
img=Image.open(SRC); old=img.load(); next=img.copy(); dst=next.load(); W,H=img.size
G=Image.open(D/'geography.png').load();P=Image.open(D/'road-profile.png').load(); PAL=Image.open(D/'regional-palette.png');PA=PAL.load()
WW,WH=120,120*2411/4608; stepx=WW/(W-1);stepy=WH/(H-1)
def smooth(a,b,v):
 t=max(0.,min(1.,(v-a)/(b-a)));return t*t*(3.-2.*t)
def z(i,j):
 c=old[i,j];return (c[0]*256+c[1])*4.5/65535
def water(i,j):return old[i,j][2]<128 or G[i,j][0]>44
def dist(a,b):return math.hypot((a[0]-b[0])*WW,(a[1]-b[1])*WH)
def hsh(p):return hashlib.sha256(p.read_bytes()).hexdigest()
atlas=json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf8'))
anchors=[e['xy'] for e in atlas['labels'] if e['kind'] in ('capital','city','settlement','fortress','landmark','historic-site')]
bridges=[e['xy'] for e in json.loads((ROOT/'src/bridge-anchors.json').read_text(encoding='utf8'))['anchors']]
# Fixed independent road-core locations selected from measured dry grade audit.
# Axes came from PCA of the registered road profile, not new geographic paths.
SPECS=[
 ('karve-secondary-rise',.5631253,.202212,.999,.051,1.72),
 ('east-staver-secondary',.6115048,.2223108,.707,.707,1.20),
]
changed={};reports=[]
for name,cx,cy,u,v,length in SPECS:
 norm=math.hypot(u,v);u/=norm;v/=norm
 ix=round(cx*(W-1));iy=round(cy*(H-1));rad=math.ceil((length+.72)/min(stepx,stepy))
 B=.075; nb=int(length/B); bins={k:[] for k in range(-nb,nb+1)};core=[];allwater=[]
 for j in range(iy-rad,iy+rad+1):
  for i in range(ix-rad,ix+rad+1):
   x,y=(i/(W-1)-cx)*WW,(j/(H-1)-cy)*WH
   s=x*u+y*v;t=-x*v+y*u
   if water(i,j):allwater.append((i,j));continue
   if abs(s)>length+.12 or abs(t)>.60 or P[i,j]<138:continue
   k=round(s/B)
   if k not in bins:continue
   bins[k].append((z(i,j),P[i,j],t));core.append((i,j,s,t))
 # Use registered line center to sample a longitudinal profile. Interpolate
 # across only short raster gaps, never across source water.
 mid={}
 for k,vals in bins.items():
  if vals:
   best=max(q[1] for q in vals); vals=[q for q in vals if q[1]>=best-38]
   mid[k]=sum(q[0]*q[1] for q in vals)/sum(q[1] for q in vals)
 keys=sorted(mid)
 if len(keys)<12:continue
 for k in range(keys[0],keys[-1]+1):
  if k in mid:continue
  lo=max(a for a in keys if a<k); hi=min(a for a in keys if a>k)
  if hi-lo<=4:mid[k]=mid[lo]+(mid[hi]-mid[lo])*(k-lo)/(hi-lo)
 # Smooth a curve and blend a chord where a sharp elevation crest or dip
 # demands slope redistribution. The profile remains registered in XY.
 target={}
 for k in sorted(mid):
  vals=[(h,math.exp(-((q-k)*B/.56)**2/2)) for q,h in mid.items() if abs(q-k)*B<=1.4]
  g=sum(h*w for h,w in vals)/sum(w for h,w in vals)
  lo,hi=max(keys[0],k-12),min(keys[-1],k+12)
  chord=mid.get(lo,g)+(mid.get(hi,g)-mid.get(lo,g))*(k-lo)/max(1,hi-lo)
  target[k]=.64*g+.36*chord
 rawdelta={k:max(-.46,min(.46,target[k]-mid[k])) for k in target}
 if name=='karve-secondary-rise':rawdelta={k:min(0.0,d)*smooth(-.95,-.30,k*B)*0.75 for k,d in rawdelta.items()}
 # Evaluate smooth kernel on a narrow roadbed. Existing centerline drives nearest
 # point; edges of the grade taper into native mountain without a terrace lip.
 nchange=0;maxcut=maxfill=0.
 for j in range(iy-rad,iy+rad+1):
  for i in range(ix-rad,ix+rad+1):
   if water(i,j):continue
   x,y=(i/(W-1)-cx)*WW,(j/(H-1)-cy)*WH
   s=x*u+y*v;t=-x*v+y*u
   qx,qy=i/(W-1),j/(H-1)
   if abs(s)>length or abs(t)>1.02:continue
   da=min(dist((qx,qy),a) for a in anchors)
   db=min(dist((qx,qy),a) for a in bridges)
   if da<1.30 or db<1.0:continue
   if PA[round(qx*(PAL.width-1)),round(qy*(PAL.height-1))][0]>=122:continue
   # exact nearest-water clearance; protection radius is measured in world units.
   dry=min((math.hypot((i-a)*stepx,(j-b)*stepy) for a,b in allwater),default=999)
   if dry<.36:continue
   k=math.floor(s/B); f=s/B-k
   if k not in rawdelta or k+1 not in rawdelta:continue
   near=[(a,b) for a,b,ss,tt in core if abs(ss-s)<.21]
   if not near:continue
   d=min(math.hypot((i-a)*stepx,(j-b)*stepy) for a,b in near)
   if d>.48:continue
   weight=(1-smooth(.065,.48,d))*(1-smooth(length*.57,length,abs(s)))*smooth(.36,.62,dry)*smooth(1.30,1.85,da)*smooth(1.0,1.45,db)
   delta=((1-f)*rawdelta[k]+f*rawdelta[k+1])*weight
   oldenc=old[i,j][0]*256+old[i,j][1];enc=round(max(0,min(4.5,z(i,j)+delta))/4.5*65535)
   if enc==oldenc:continue
   # Overlapping hotspot support is not expected; keep stronger bounded edit.
   if (i,j) in changed and abs(changed[(i,j)])>=abs((enc-oldenc)*4.5/65535):continue
   c=old[i,j];dst[i,j]=(enc>>8,enc&255,c[2],c[3]);changed[(i,j)]=(enc-oldenc)*4.5/65535;nchange+=1
   maxcut=max(maxcut,-changed[(i,j)]);maxfill=max(maxfill,changed[(i,j)])
 reports.append(dict(name=name,center=[cx,cy],axis=[u,v],radiusWorld=length,samples=len(core),changed=nchange,maxCut=maxcut,maxFill=maxfill,profileBins=len(mid)))
 print(reports[-1],flush=True)
assert changed
out=OUT/'eroded-relief-v14.png';next.save(out,optimize=True)
# Full exact check of mask/geography and all untouched source height pixels.
for j in range(H):
 for i in range(W):
  a,b=old[i,j],dst[i,j]
  assert a[2:]==b[2:]
  if (i,j) not in changed:assert a==b
  else:assert not water(i,j)
meta=dict(source=SRC.name,sourceSha256=hsh(SRC),detailSha256=hsh(out),roadSha256=hsh(ROOT/'public/map/roads.png'),profileSha256=hsh(D/'road-profile.png'),geographySha256=hsh(D/'geography.png'),protectedMaxDelta=0,changedPixels=len(changed),maxCut=max(-v for v in changed.values()),maxFill=max(changed.values()),hotspots=reports,method='bounded longitudinal grade profile based on original road core PCA, tapered narrow road corridor and exact bridge/settlement/water protection, XY untouched')
(OUT/'relief-v14-provenance.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf8')

import subprocess
# Verify clearance from every changed pixel independently of local support.
minA=minB=minW=999.;maxP=0
for i,j in changed:
 q=(i/(W-1),j/(H-1))
 minA=min(minA,min(dist(q,a) for a in anchors))
 minB=min(minB,min(dist(q,a) for a in bridges))
 maxP=max(maxP,PA[round(q[0]*(PAL.width-1)),round(q[1]*(PAL.height-1))][0])
 for a in range(max(0,i-13),min(W,i+14)):
  for b in range(max(0,j-13),min(H,j+14)):
   if water(a,b):minW=min(minW,dist(q,(a/(W-1),b/(H-1))))
assert minA>=1.3 and minB>=1 and minW>=.36 and maxP<122
meta['independentProtection']={'changedPixels':len(changed),'minTownClearance':minA,'minBridgeClearance':minB,'minNearWaterClearance':minW,'maxRegionalPaletteR':maxP,'exactMaskAndAlpha':True}
meta['gradeAudit']=json.loads(subprocess.check_output([sys.executable,str(ROOT/'scripts/measure-road-grades-v14.py'),str(ROOT),str(OUT)],encoding='utf8'))
meta['bridgeAnchorsSha256']=hsh(ROOT/'src/bridge-anchors.json')
meta['caravanRoutesSha256']=hsh(ROOT/'src/caravan-routes.json')
meta['karveProfileStrength']=.75
meta['rejectedRegions']=['Samora west ridge (no measured improvement)','Revirrium approach (worse steepest sample)','Rifus north approach (marginal improvement near a settlement)','Loda and Vigerval crossing retained']
meta['method']='bounded dry longitudinal road profiles; Karve cut-only above existing v13 coastal approach, East Staver crest redistributed; exact XY and masked geography retained'
(OUT/'relief-v14-provenance.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf8')
print(json.dumps(meta,indent=2),flush=True)


