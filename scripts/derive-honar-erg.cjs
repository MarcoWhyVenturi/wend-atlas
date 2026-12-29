/* Sculpt an asymmetric erg into the already registered Honar desert.
 * Derivation changes only eligible existing land pixels outside water/road/
 * settlement buffers. It does not move source map features or create oases. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{PNG}=require(process.env.WEND_PNGJS||'pngjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'public','map','3d'),read=f=>PNG.sync.read(fs.readFileSync(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=path.join(dir,'eroded-relief-v10.png'),old=read(source),guide=read(path.join(dir,'elevation.png')),pal=read(path.join(dir,'regional-palette.png')),geo=read(path.join(dir,'geography.png')),roadFile=path.join(root,'public','map','roads.png'),roads=read(roadFile),layers=JSON.parse(fs.readFileSync(path.join(root,'public','map','layers.json'))),road=layers.find(l=>l.id==='roads'),atlas=JSON.parse(fs.readFileSync(path.join(root,'src','atlas-public.json')));
const W=old.width,H=old.height,N=W*H,WW=120,WH=120*2411/4608,step=WW/(W-1),D=new Float32Array(N),allowed=new Uint8Array(N);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},fract=x=>x-Math.floor(x);
const at=(m,x,y,c)=>x<0||x>1||y<0||y>1?0:m.data[(Math.round(y*(m.height-1))*m.width+Math.round(x*(m.width-1)))*4+c];
const anchors=atlas.labels.filter(p=>['capital','city','settlement','fortress','landmark','historic-site','minor-water'].includes(p.kind)&&p.xy[0]>.08&&p.xy[0]<.3&&p.xy[1]>.60);
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,x=i/(W-1),y=j/(H-1),rx=(x*4608-road.x)/road.width,ry=(y*2411-road.y)/road.height;D[k]=(old.data[k*4+2]<128||at(geo,x,y,0)>44||at(roads,rx,ry,3)>22)?0:1e6}
const diag=Math.SQRT2;for(let j=0;j<H;j++)for(let i=0;i<W;i++){let k=j*W+i,v=D[k];if(i)v=Math.min(v,D[k-1]+1);if(j){v=Math.min(v,D[k-W]+1);if(i)v=Math.min(v,D[k-W-1]+diag);if(i<W-1)v=Math.min(v,D[k-W+1]+diag)}D[k]=v}
for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){let k=j*W+i,v=D[k];if(i<W-1)v=Math.min(v,D[k+1]+1);if(j<H-1){v=Math.min(v,D[k+W]+1);if(i)v=Math.min(v,D[k+W-1]+diag);if(i<W-1)v=Math.min(v,D[k+W+1]+diag)}D[k]=v}
const next=new PNG({width:W,height:H});old.data.copy(next.data);let changed=0,maxDelta=0,maxCut=0,maxFill=0,protectedPixels=0,maxProtected=0,eligible=0;
const samples=[];
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const k=j*W+i,x=i/(W-1),y=j/(H-1),idx=k*4,raw=old.data[idx]*256+old.data[idx+1],z=raw*4.5/65535,dry=at(pal,x,y,0)/255,ash=at(pal,x,y,1)/255,cold=at(pal,x,y,2)/255,dist=D[k]*step;
 if(x<.11||x>.275||y<.70||y>.93||dry<.54||ash>.25||cold>.25||dist<.39||z>.91||old.data[idx+2]<128){protectedPixels++;continue}
 const anchor=anchors.reduce((v,p)=>Math.min(v,Math.hypot((x-p.xy[0])*WW,(y-p.xy[1])*WH)),990);
 if(anchor<1.10){protectedPixels++;continue}
 const mask=smooth(.11,.143,x)*(1-smooth(.247,.275,x))*smooth(.70,.765,y)*(1-smooth(.895,.93,y))*smooth(.54,.81,dry)*(1-smooth(.62,.91,z))*smooth(.39,.82,dist)*smooth(1.10,1.85,anchor)*(1-smooth(.12,.25,ash))*(1-smooth(.12,.25,cold));
 if(mask<=0){protectedPixels++;continue}allowed[k]=1;eligible++;
 const X=x*WW,Y=y*WH,a=X*.91+Y*.42,b=Y*.91-X*.42,phase=fract(a*.49+.20*Math.sin(b*.45)+.12*Math.sin(b*.99+a*.13));
 // Long gentler windward slope and short lee-side slip face; natural
 // interrupted fields rather than evenly repeated sinusoidal hills.
 const dune=smooth(.05,.69,phase)*(1-smooth(.70,.985,phase));
 const patch=.55+.23*Math.sin(b*.61+a*.14)+.17*Math.sin(a*.29-b*.32);
 const secondary=.5+.5*Math.sin(a*6.6+b*.63+Math.sin(b*1.1)*1.2);
 const delta=((.24+.16*patch)*dune+.036*secondary-.023)*mask;
 const enc=Math.round(Math.max(0,Math.min(4.5,z+delta))*65535/4.5);
 if(enc!==raw){next.data[idx]=enc>>8;next.data[idx+1]=enc&255;changed++;const dd=(enc-raw)*4.5/65535;maxDelta=Math.max(maxDelta,Math.abs(dd));maxCut=Math.max(maxCut,-dd);maxFill=Math.max(maxFill,dd);if(mask>.64&&dd>.17)samples.push({x,y,delta:dd})}
}
for(let k=0;k<N;k++){const idx=k*4;if(!allowed[k])maxProtected=Math.max(maxProtected,Math.abs(old.data[idx]*256+old.data[idx+1]-next.data[idx]*256-next.data[idx+1]));if(old.data[idx+2]!==next.data[idx+2]||old.data[idx+3]!==next.data[idx+3])throw Error('Changed source geometry mask')}
if(changed<100||maxProtected!==0||maxDelta>.41||maxCut>.025||!samples.length)throw Error(JSON.stringify({changed,maxProtected,maxDelta,maxCut,eligible,samples:samples.length}));
const target=path.join(dir,'eroded-relief-v11.png');fs.writeFileSync(target,PNG.sync.write(next));const representative=[];for(const s of samples.sort((a,b)=>b.delta-a.delta)){if(representative.every(q=>Math.hypot((q.x-s.x)*WW,(q.y-s.y)*WH)>1.8)){representative.push(s);if(representative.length===5)break}}
const meta={source:path.basename(source),sourceSha256:hash(source),detailSha256:hash(target),roadSha256:hash(roadFile),changedPixels:changed,protectedPixels,eligiblePixels:eligible,protectedMaxDelta:maxProtected,maxDelta,maxFill,maxCut,representative,method:'asymmetric windward and lee-side dune ridges on existing arid land; exact protected water, road, city and source map masks'};
fs.writeFileSync(path.join(dir,'relief-v11-provenance.json'),JSON.stringify(meta,null,2)+'\n');console.log(meta);

