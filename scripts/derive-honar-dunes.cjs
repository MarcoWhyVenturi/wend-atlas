/* Reproducible Honar dune heightfield. Requires pngjs (set WEND_PNGJS
 * to an installed copy when using the authoring workstation). */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{PNG}=require(process.env.WEND_PNGJS||'pngjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'public','map','3d');
const read=f=>PNG.sync.read(fs.readFileSync(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=path.join(dir,'eroded-relief-v6.png'),old=read(source),pal=read(path.join(dir,'regional-palette.png')),geo=read(path.join(dir,'geography.png')),roads=read(path.join(root,'public','map','roads.png')),layers=JSON.parse(fs.readFileSync(path.join(root,'public','map','layers.json'))),road=layers.find(l=>l.id==='roads'),atlas=JSON.parse(fs.readFileSync(path.join(root,'src','atlas-public.json')));
const W=old.width,H=old.height,N=W*H,WW=120,WH=120*2411/4608,step=WW/(W-1),D=new Float32Array(N);
const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const at=(m,x,y,c)=>x<0||x>1||y<0||y>1?0:m.data[(Math.round(y*(m.height-1))*m.width+Math.round(x*(m.width-1)))*4+c];
const anchors=atlas.labels.filter(p=>['capital','city','settlement','landmark','historic-site'].includes(p.kind)&&p.xy[0]>.08&&p.xy[0]<.3&&p.xy[1]>.60);
let protectedPixels=0;
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,x=i/(W-1),y=j/(H-1),rx=(x*4608-road.x)/road.width,ry=(y*2411-road.y)/road.height;D[k]=(old.data[k*4+2]<128||at(geo,x,y,0)>44||at(roads,rx,ry,3)>22)?0:1e6}
const diag=Math.SQRT2;for(let j=0;j<H;j++)for(let i=0;i<W;i++){let k=j*W+i,v=D[k];if(i)v=Math.min(v,D[k-1]+1);if(j){v=Math.min(v,D[k-W]+1);if(i)v=Math.min(v,D[k-W-1]+diag);if(i<W-1)v=Math.min(v,D[k-W+1]+diag)}D[k]=v}
for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){let k=j*W+i,v=D[k];if(i<W-1)v=Math.min(v,D[k+1]+1);if(j<H-1){v=Math.min(v,D[k+W]+1);if(i)v=Math.min(v,D[k+W-1]+diag);if(i<W-1)v=Math.min(v,D[k+W+1]+diag)}D[k]=v}
const next=new PNG({width:W,height:H});old.data.copy(next.data);
let changed=0,maxDelta=0,maxProtected=0;
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,x=i/(W-1),y=j/(H-1),idx=k*4,raw=old.data[idx]*256+old.data[idx+1],z=raw/65535*4.5;
 const dry=at(pal,x,y,0)/255,ash=at(pal,x,y,1)/255,cold=at(pal,x,y,2)/255,dist=D[k]*step;
 const anchor=anchors.reduce((v,p)=>Math.min(v,Math.hypot((x-p.xy[0])*WW,(y-p.xy[1])*WH)),990);
 const mask=smooth(.105,.135,x)*(1-smooth(.245,.275,x))*smooth(.645,.71,y)*(1-smooth(.91,.95,y))*smooth(.48,.86,dry)*(1-smooth(.40,.78,z))*smooth(.32,.65,dist)*smooth(.9,1.50,anchor)*(1-smooth(.12,.3,ash))*(1-smooth(.12,.3,cold));
 const X=x*WW,Y=y*WH,a=X*.91+Y*.42,b=Y*.91-X*.42;
 // Wind-driven, asymmetric crescents with broad lee slopes and a second
 // subtle ridge scale. Erosion feathers out at registered water/road edges.
 const warp=.35*Math.sin(b*.66)+.23*Math.sin(b*1.25+a*.24);
 const wave=.5+.5*Math.sin(a*2.75+warp*3.4+Math.sin(b*.31)*.7);
 const crest=Math.pow(wave,2.15),dune=.21*crest+.035*(.5+.5*Math.sin(a*5.9+b*.7));
 if(mask<=0){protectedPixels++;continue}
 const enc=Math.min(65535,Math.round((z+dune*mask)*65535/4.5));
 if(enc!==raw){next.data[idx]=enc>>8;next.data[idx+1]=enc&255;changed++;maxDelta=Math.max(maxDelta,(enc-raw)*4.5/65535);if(dist<=.32||anchor<=.9||dry<=.48||old.data[idx+2]<128)maxProtected=Math.max(maxProtected,(enc-raw)*4.5/65535)}
}
if(changed<100||maxProtected>0)throw Error('Relief protection failed');
const target=path.join(dir,'eroded-relief-v7.png');fs.writeFileSync(target,PNG.sync.write(next));
const meta={source:path.basename(source),sourceSha256:hash(source),detailSha256:hash(target),changedPixels:changed,maxDelta,protectedPixels,protectedMaxDelta:maxProtected,method:'asymmetric wind-shaped dune fields masked by source arid climate and protected land/water/road/settlement buffers; no map anchors or shorelines changed'};
fs.writeFileSync(path.join(dir,'relief-v7-provenance.json'),JSON.stringify(meta,null,2)+'\n');console.log(meta);
