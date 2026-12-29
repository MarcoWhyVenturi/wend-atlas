/* Bounded grading for the existing, traced highland roads. The authored 2D map,
 * road alpha, settlements, coastal and river cells, and arid formations remain
 * unchanged. Only the derived 16-bit relief is edited inside narrow corridors. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{PNG}=require(process.env.WEND_PNGJS||'pngjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'public','map','3d'),read=f=>PNG.sync.read(fs.readFileSync(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=path.join(dir,'eroded-relief-v8.png'),old=read(source),geo=read(path.join(dir,'geography.png')),guide=read(path.join(dir,'elevation.png')),pal=read(path.join(dir,'regional-palette.png')),roadsPath=path.join(root,'public','map','roads.png'),roads=read(roadsPath),layers=JSON.parse(fs.readFileSync(path.join(root,'public','map','layers.json'))),roadLayer=layers.find(l=>l.id==='roads'),atlas=JSON.parse(fs.readFileSync(path.join(root,'src','atlas-public.json')));
const W=old.width,H=old.height,N=W*H,WW=120,WH=120*2411/4608,stepX=WW/(W-1),stepY=WH/(H-1),height=new Float32Array(N),roadDist=new Float32Array(N),waterDist=new Float32Array(N),guideA=new Float32Array(N),desert=new Float32Array(N);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const at=(m,x,y,c)=>x<0||x>1||y<0||y>1?0:m.data[(Math.round(y*(m.height-1))*m.width+Math.round(x*(m.width-1)))*4+c];
const anchors=atlas.labels.filter(p=>['capital','city','settlement','fortress','landmark','historic-site'].includes(p.kind));
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,x=i/(W-1),y=j/(H-1),rX=(x*4608-roadLayer.x)/roadLayer.width,rY=(y*2411-roadLayer.y)/roadLayer.height;
 height[k]=(old.data[k*4]*256+old.data[k*4+1])/65535*4.5;roadDist[k]=at(roads,rX,rY,3)>40?0:1e6;waterDist[k]=(old.data[k*4+2]<128||at(geo,x,y,0)>44)?0:1e6;guideA[k]=at(guide,x,y,0)/255;desert[k]=at(pal,x,y,0)/255}
function distanceField(D){const d=Math.hypot(stepX,stepY);for(let j=0;j<H;j++)for(let i=0;i<W;i++){let k=j*W+i,v=D[k];if(i)v=Math.min(v,D[k-1]+stepX);if(j){v=Math.min(v,D[k-W]+stepY);if(i)v=Math.min(v,D[k-W-1]+d);if(i<W-1)v=Math.min(v,D[k-W+1]+d)}D[k]=v}
 for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;let v=D[k];if(i<W-1)v=Math.min(v,D[k+1]+stepX);if(j<H-1){v=Math.min(v,D[k+W]+stepY);if(i)v=Math.min(v,D[k+W-1]+d);if(i<W-1)v=Math.min(v,D[k+W+1]+d)}D[k]=v}}
distanceField(roadDist);distanceField(waterDist);
// A separable local low-pass of the actual surface, never a replacement map.
function blur(src,r){const tmp=new Float32Array(N),out=new Float32Array(N);for(let j=0;j<H;j++){let sum=0;for(let i=-r;i<=r;i++)sum+=src[j*W+Math.max(0,Math.min(W-1,i))];for(let i=0;i<W;i++){tmp[j*W+i]=sum/(2*r+1);sum+=src[j*W+Math.min(W-1,i+r+1)]-src[j*W+Math.max(0,i-r)]}}
 for(let i=0;i<W;i++){let sum=0;for(let j=-r;j<=r;j++)sum+=tmp[Math.max(0,Math.min(H-1,j))*W+i];for(let j=0;j<H;j++){out[j*W+i]=sum/(2*r+1);sum+=tmp[Math.min(H-1,j+r+1)*W+i]-tmp[Math.max(0,j-r)*W+i]}}return out}
const broad=blur(blur(height,6),5),detail=blur(height,3),next=new PNG({width:W,height:H});old.data.copy(next.data);const finalHeight=height.slice(),protectedMask=new Uint8Array(N),eligible=new Uint8Array(N),candidates=[];
const slope=(f,k)=>Math.hypot((f[k+1]-f[k-1])/(2*stepX),(f[k+W]-f[k-W])/(2*stepY));
let changed=0,maxCut=0,maxFill=0,maxProtected=0,protectedCount=0;
for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i,x=i/(W-1),y=j/(H-1),z=height[k],d=roadDist[k];
 let anchor=999;if(d<.65&&waterDist[k]>.43&&guideA[k]>.21&&desert[k]<.48)for(const p of anchors)anchor=Math.min(anchor,Math.hypot((x-p.xy[0])*WW,(y-p.xy[1])*WH));
 const protectedZone=(old.data[k*4+2]<128||waterDist[k]<.43||d>=.62||guideA[k]<.23||desert[k]>=.48||anchor<1.12)
 if(protectedZone){protectedMask[k]=1;protectedCount++;continue}
 const w=(1-smooth(.13,.62,d))*smooth(.23,.48,guideA[k])*smooth(.43,.79,waterDist[k])*smooth(1.12,1.73,anchor)*smooth(.35,.85,z)*(1-smooth(.30,.48,desert[k]));
 const local=height[k]*.1+detail[k]*.20+broad[k]*.70;
 // Preserve the silhouette beyond the corridor; grade high relief, with a
 // slightly cut roadbed but no invented route, canyon, or raised bridge.
 const cutBias=.032*smooth(.4,1.35,slope(height,k))*(1-smooth(.02,.32,d))
 const delta=Math.max(-.295,Math.min(.13,(local-z-cutBias)*w));
 const enc=Math.round(Math.max(0,Math.min(4.5,z+delta))*65535/4.5),oldEnc=old.data[k*4]*256+old.data[k*4+1];
 if(enc!==oldEnc){next.data[k*4]=enc>>8;next.data[k*4+1]=enc&255;finalHeight[k]=enc*4.5/65535;changed++;maxCut=Math.max(maxCut,z-finalHeight[k]);maxFill=Math.max(maxFill,finalHeight[k]-z)}
 if(d<.075&&w>.35){eligible[k]=1;if(Math.abs(delta)>.08)candidates.push({x,y,delta,slope:slope(height,k)})}
}
let before=0,after=0,samples=0;const b=[],a=[];
for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(protectedMask[k])maxProtected=Math.max(maxProtected,Math.abs(finalHeight[k]-height[k]));if(eligible[k]){const p=slope(height,k),q=slope(finalHeight,k);before+=p;after+=q;b.push(p);a.push(q);samples++}}
const quant=(arr,q)=>arr.sort((x,y)=>x-y)[Math.floor((arr.length-1)*q)];
const points=[];for(const p of candidates.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))){if(points.every(q=>Math.hypot((p.x-q.x)*WW,(p.y-q.y)*WH)>5)){points.push(p);if(points.length===6)break}}
if(changed<100||maxProtected>0||maxCut>.296||maxFill>.131||!samples||after>=before)throw Error(JSON.stringify({changed,maxProtected,maxCut,maxFill,samples,before,after}));
const target=path.join(dir,'eroded-relief-v9.png');fs.writeFileSync(target,PNG.sync.write(next));
const meta={source:path.basename(source),sourceSha256:hash(source),detailSha256:hash(target),roadSha256:hash(roadsPath),changedPixels:changed,protectedPixels:protectedCount,protectedMaxDelta:maxProtected,maxCut,maxFill,roadSamples:samples,meanSlopeBefore:before/samples,meanSlopeAfter:after/samples,p90SlopeBefore:quant(b,.9),p90SlopeAfter:quant(a,.9),representativePoints:points,method:'bounded local smoothing of highland relief along registered road alpha, exact protected water land mask settlements and Honar arid regions; original map and road geometry unchanged'};
fs.writeFileSync(path.join(dir,'relief-v9-provenance.json'),JSON.stringify(meta,null,2)+'\n');console.log(meta);