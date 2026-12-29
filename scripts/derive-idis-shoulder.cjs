/* Sculpt only the existing land shoulder at the Ruined Peak of Idis.
 * The original illustration shows a rocky promontory above Lake Vatuno.
 * The registered shoreline, roads, geographic mask and anchor are immutable. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{PNG}=require(process.env.WEND_PNGJS||'pngjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'public','map','3d'),read=f=>PNG.sync.read(fs.readFileSync(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=path.join(dir,'eroded-relief-v11.png'),old=read(source),geo=read(path.join(dir,'geography.png')),roadFile=path.join(root,'public','map','roads.png'),roads=read(roadFile),layers=JSON.parse(fs.readFileSync(path.join(root,'public','map','layers.json'))),road=layers.find(l=>l.id==='roads'),atlas=JSON.parse(fs.readFileSync(path.join(root,'src','atlas-public.json'))),p=atlas.labels.find(p=>p.id==='psd-183');
const W=old.width,H=old.height,WW=120,WH=120*2411/4608,N=W*H,[cx,cy]=p.xy,R=1.48;
const at=(m,x,y,c)=>x<0||x>1||y<0||y>1?0:m.data[(Math.round(y*(m.height-1))*m.width+Math.round(x*(m.width-1)))*4+c];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const next=new PNG({width:W,height:H});old.data.copy(next.data);const allowed=new Uint8Array(N);
const protectedAt=(x,y)=>at(old,x,y,2)<128||at(geo,x,y,0)>44||at(roads,(x*4608-road.x)/road.width,(y*2411-road.y)/road.height,3)>22;
let changed=0,maxDelta=0,maxCut=0,maxFill=0,maxProtected=0,centerBefore=0,centerAfter=0;
const ix=Math.round(cx*(W-1)),iy=Math.round(cy*(H-1)),nx=Math.ceil(R/WW*W),ny=Math.ceil(R/WH*H);
for(let j=iy-ny;j<=iy+ny;j++)for(let i=ix-nx;i<=ix+nx;i++){
 const x=i/(W-1),y=j/(H-1),dx=(x-cx)*WW,dy=(y-cy)*WH,dist=Math.hypot(dx,dy),k=(j*W+i)*4,enc0=old.data[k]*256+old.data[k+1],z=enc0*4.5/65535;
 if(dist>=R||protectedAt(x,y))continue;
 let buffer=1;
 for(let a=0;a<20;a++)for(const rad of [.07,.15,.24,.34]){
  if(protectedAt(x+Math.cos(a*Math.PI/10)*rad/WW,y+Math.sin(a*Math.PI/10)*rad/WH))buffer=Math.min(buffer,smooth(.05,.34,rad));
 }
 // Small asymmetric ledge, level close to the masonry and grading into
 // the existing rocky approach. Do not fabricate a new mountain.
 const ell=Math.hypot(dx*.91,dy*1.12),skirt=1-smooth(.38,1.36,ell);
 const rock=.014*Math.sin(dx*6.1+dy*3.7)*Math.sin(dy*4.3-dx*2.1);
 const target=.52+rock*smooth(.42,1.12,ell);
 const weight=skirt*buffer*(1-smooth(1.34,R,dist)),delta=.31*Math.tanh(Math.max(0,target-z)*weight/.31);
 const enc=Math.round(Math.min(4.5,z+delta)*65535/4.5);
 if(enc===enc0)continue;next.data[k]=enc>>8;next.data[k+1]=enc&255;allowed[j*W+i]=1;changed++;const dd=(enc-enc0)*4.5/65535;maxDelta=Math.max(maxDelta,Math.abs(dd));maxFill=Math.max(maxFill,dd);maxCut=Math.max(maxCut,-dd);
}
for(let k=0;k<N;k++){const i=k*4;if(!allowed[k])maxProtected=Math.max(maxProtected,Math.abs(old.data[i]*256+old.data[i+1]-next.data[i]*256-next.data[i+1]));if(old.data[i+2]!==next.data[i+2]||old.data[i+3]!==next.data[i+3])throw Error('Changed geographic mask')}
const a=(iy*W+ix)*4;centerBefore=(old.data[a]*256+old.data[a+1])*4.5/65535;centerAfter=(next.data[a]*256+next.data[a+1])*4.5/65535;
if(changed<100||maxProtected!==0||maxDelta>.31||maxCut!==0||centerAfter-centerBefore<.12)throw Error(JSON.stringify({changed,maxProtected,maxDelta,maxCut,centerBefore,centerAfter}));
const target=path.join(dir,'eroded-relief-v12.png');fs.writeFileSync(target,PNG.sync.write(next));const meta={source:path.basename(source),sourceSha256:hash(source),detailSha256:hash(target),roadSha256:hash(roadFile),anchor:p.xy,radiusWorld:R,changedPixels:changed,protectedMaxDelta:maxProtected,maxDelta,maxFill,maxCut,centerBefore,centerAfter,method:'art-referenced local shoulder at existing Idis marker; exact shoreline and roads held; no new geographical features'};
fs.writeFileSync(path.join(dir,'relief-v12-provenance.json'),JSON.stringify(meta,null,2)+'\n');console.log(meta);
