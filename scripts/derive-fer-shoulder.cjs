/* Sculpt a restrained natural Fer shoulder without changing any source anchor,
 * river, shore, or geography outside the local terrain treatment. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{PNG}=require(process.env.WEND_PNGJS||'pngjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'public','map','3d'),read=f=>PNG.sync.read(fs.readFileSync(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=path.join(dir,'eroded-relief-v7.png'),old=read(source),geo=read(path.join(dir,'geography.png')),atlas=JSON.parse(fs.readFileSync(path.join(root,'src','atlas-public.json'))),p=atlas.labels.find(p=>p.id==='psd-146'),W=old.width,H=old.height,WW=120,WH=120*2411/4608;
const next=new PNG({width:W,height:H});old.data.copy(next.data);
const at=(m,x,y,c)=>x<0||x>1||y<0||y>1?0:m.data[(Math.round(y*(m.height-1))*m.width+Math.round(x*(m.width-1)))*4+c];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const [cx,cy]=p.xy, R=1.65, height=.325, ix=Math.round(cx*(W-1)),iy=Math.round(cy*(H-1)),dxMax=Math.ceil(R/WW*W),dyMax=Math.ceil(R/WH*H);
let changed=0,maxDelta=0,maxFill=0,maxCut=0,protectedMax=0;
for(let j=iy-dyMax;j<=iy+dyMax;j++)for(let i=ix-dxMax;i<=ix+dxMax;i++){
 const x=i/(W-1),y=j/(H-1),dx=(x-cx)*WW,dy=(y-cy)*WH,dist=Math.hypot(dx,dy),k=(j*W+i)*4,raw=old.data[k]*256+old.data[k+1],z=raw/65535*4.5;
 if(dist>=R||old.data[k+2]<128)continue;
 let buffer=1;
 // The surrounding land and river mask are sampled in a ring. Both source
 // land and water remain bit-identical; within the buffer fade smoothly.
 for(let a=0;a<16;a++)for(const rad of [.10,.22,.34]){
   const qx=x+Math.cos(a*Math.PI/8)*rad/WW,qy=y+Math.sin(a*Math.PI/8)*rad/WH;
   if(at(old,qx,qy,2)<128||at(geo,qx,qy,0)>44)buffer=Math.min(buffer,smooth(.10,.34,rad));
 }
 const weight=(1-smooth(.72,R,dist))*buffer;
 // Gentle higher shoulder at the city center; keep existing natural
 // ridge beyond the edge, and grade the approach rather than raise a block.
 const target=height+.017*Math.sin(dx*4+dy*3),delta=(target-z)*weight,enc=Math.round(Math.max(0,Math.min(4.5,z+delta))*65535/4.5);
 if(enc!==raw){next.data[k]=enc>>8;next.data[k+1]=enc&255;changed++;const dd=(enc-raw)*4.5/65535;maxDelta=Math.max(maxDelta,Math.abs(dd));maxFill=Math.max(maxFill,dd);maxCut=Math.max(maxCut,-dd);if(!buffer||dist>=R)protectedMax=Math.max(protectedMax,Math.abs(dd))}
}
if(changed<100||protectedMax!==0)throw Error('Fer protected shelf failed');
const target=path.join(dir,'eroded-relief-v8.png');fs.writeFileSync(target,PNG.sync.write(next));const meta={source:path.basename(source),sourceSha256:hash(source),detailSha256:hash(target),anchor:p.xy,radiusWorld:R,changedPixels:changed,maxDelta,maxFill,maxCut,protectedMaxDelta:protectedMax,method:'local sculpted shoulder beneath Fer fortification, exact source outer region geography and shoreline fixed'};
fs.writeFileSync(path.join(dir,'relief-v8-provenance.json'),JSON.stringify(meta,null,2)+'\n');console.log(meta);
