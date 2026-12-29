/* Derive only two local terrain benches beneath existing mountain towns.
 * The original map, road raster, coast, river and all other terrain stay exact. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{PNG}=require(process.env.WEND_PNGJS||'pngjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'public','map','3d'),read=f=>PNG.sync.read(fs.readFileSync(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=path.join(dir,'eroded-relief-v9.png'),old=read(source),geo=read(path.join(dir,'geography.png')),atlas=JSON.parse(fs.readFileSync(path.join(root,'src','atlas-public.json'))),road=path.join(root,'public','map','roads.png'),W=old.width,H=old.height,WW=120,WH=120*2411/4608,N=W*H;
const next=new PNG({width:W,height:H});old.data.copy(next.data);const modified=new Uint8Array(N);
const at=(m,x,y,c)=>x<0||x>1||y<0||y>1?0:m.data[(Math.round(y*(m.height-1))*m.width+Math.round(x*(m.width-1)))*4+c];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const zAt=(m,x,y)=>(at(m,x,y,0)*256+at(m,x,y,1))*4.5/65535;
const specs=[['psd-144',1.10,1.92],['psd-177',1.39,1.63]],cities=[];
for(const [id,level,R] of specs){
 const p=atlas.labels.find(p=>p.id===id),[cx,cy]=p.xy,ix=Math.round(cx*(W-1)),iy=Math.round(cy*(H-1)),mx=Math.ceil(R/WW*W),my=Math.ceil(R/WH*H);
 let changed=0,maxFill=0,maxCut=0,blocked=0;
 for(let j=iy-my;j<=iy+my;j++)for(let i=ix-mx;i<=ix+mx;i++){
  const x=i/(W-1),y=j/(H-1),dx=(x-cx)*WW,dz=(y-cy)*WH,k=(j*W+i)*4;
  const d=Math.pow(Math.pow(Math.abs(dx),6)+Math.pow(Math.abs(dz),6),1/6);
  if(d>=R||old.data[k+2]<128||at(geo,x,y,0)>44)continue;
  let buffer=1;
  for(let a=0;a<16;a++)for(const rad of [.10,.20,.32]){
   const qx=x+Math.cos(a*Math.PI/8)*rad/WW,qy=y+Math.sin(a*Math.PI/8)*rad/WH;
   if(at(old,qx,qy,2)<128||at(geo,qx,qy,0)>44)buffer=Math.min(buffer,smooth(.10,.32,rad));
  }
  if(buffer===0){blocked++;continue}
  const raw=old.data[k]*256+old.data[k+1],z=raw*4.5/65535,t=1-smooth(.72,R,d),target=level+.004*Math.sin(dx*5)*Math.cos(dz*4),delta=(target-z)*t*buffer;
  const enc=Math.round(Math.max(0,Math.min(4.5,z+delta))*65535/4.5);
  if(enc!==raw){next.data[k]=enc>>8;next.data[k+1]=enc&255;modified[k/4]=1;changed++;maxFill=Math.max(maxFill,(enc-raw)*4.5/65535);maxCut=Math.max(maxCut,(raw-enc)*4.5/65535)}
 }
 const center=zAt(next,cx,cy),before=[],after=[];
 for(let dz=-.59;dz<=.5901;dz+=.118)for(let dx=-.65;dx<=.6501;dx+=.13){
  before.push(zAt(old,cx+dx/WW,cy+dz/WH));after.push(zAt(next,cx+dx/WW,cy+dz/WH))
 }
 const span=a=>Math.max(...a)-Math.min(...a),maxContact=Math.max(...after.map(z=>Math.abs(z-center)));
 if(changed<100||maxContact>.035||span(after)>=span(before)||Math.max(maxCut,maxFill)>1.4)throw Error(JSON.stringify({id,changed,maxContact,maxCut,maxFill,before:span(before),after:span(after)}));
 cities.push({id,anchor:p.xy,level,outerRadius:R,changed,maxFill,maxCut,bufferedPixels:blocked,footprintSamples:after.length,footprintRangeBefore:span(before),footprintRangeAfter:span(after),maxContactDelta:maxContact});
}
let protectedCount=0,maxProtected=0;for(let k=0;k<N;k++){
 if(!modified[k]){protectedCount++;maxProtected=Math.max(maxProtected,Math.abs(old.data[k*4]*256+old.data[k*4+1]-next.data[k*4]*256-next.data[k*4+1]))}
 if(old.data[k*4+2]!==next.data[k*4+2]||old.data[k*4+3]!==next.data[k*4+3])throw Error('geography changed');
}
if(maxProtected!==0)throw Error('protected relief differs');
const target=path.join(dir,'eroded-relief-v10.png');fs.writeFileSync(target,PNG.sync.write(next));const meta={source:path.basename(source),sourceSha256:hash(source),detailSha256:hash(target),roadSha256:hash(road),protectedCount,maxProtected,cities,method:'bounded rounded-square mountain town benches with smooth radial transitions and protected land/water/river cells; source anchors and roads unchanged'};
fs.writeFileSync(path.join(dir,'relief-v10-provenance.json'),JSON.stringify(meta,null,2)+'\n');console.log(meta);

