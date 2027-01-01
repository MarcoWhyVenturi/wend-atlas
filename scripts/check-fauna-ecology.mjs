import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild');
const code=buildSync({entryPoints:[root+'src/scene-fauna-motion.ts'],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}};
new Function('require','module','exports',code)(require,mod,mod.exports);
const {planWildlife,wildlifePose,wildlifeGait,habitatAllows,faunaProfiles}=mod.exports;
// Check actual fallback geometry, not just its nominal metadata. The existing
// detailed silhouettes must be used for both legacy species, grounded and
// consistently sized across coat and antler variations.
const fallbackCode=buildSync({entryPoints:[root+'src/scene-fauna-silhouettes.ts'],bundle:true,platform:'node',format:'cjs',packages:'external',write:false,logLevel:'silent'}).outputFiles[0].text,fallbackMod={exports:{}};
new Function('require','module','exports',fallbackCode)(require,fallbackMod,fallbackMod.exports);
const {faunaMapFallback}=fallbackMod.exports,{Box3}=require('three');
for(const [species,profile] of Object.entries(faunaProfiles))for(let index=0;index<4;index++){
 const model=faunaMapFallback(species,index),bounds=new Box3().setFromObject(model.root);
 assert.ok(Math.abs(bounds.min.y)<1e-6,`${species} fallback ground`);
 assert.ok(Math.abs(bounds.max.y-profile.height)<1e-6,`${species} fallback height`);
 assert.equal(model.legs.length,4,`${species} fallback leg articulation`);
 if(species==='horse'||species==='stag'){
  const original=model.root.children[0];assert.ok(original.children.length>=7,`${species} original detailed articulation`);
  model.animate(1,.2);assert.notEqual(model.tail.rotation.z,0,`${species} original secondary animation`);
 }
}

function decodeMaskPNG(buf){
 assert.deepEqual([...buf.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 let off=8,w=0,h=0,bpp=0;const chunks=[];
 while(off+12<=buf.length){
  const n=buf.readUInt32BE(off),type=buf.subarray(off+4,off+8).toString('ascii'),start=off+8,end=start+n;
  assert.ok(end+4<=buf.length,'truncated PNG chunk');
  if(type==='IHDR'){
   w=buf.readUInt32BE(start);h=buf.readUInt32BE(start+4);
   assert.equal(buf[start+8],8,'mask must be 8-bit');
   const color=buf[start+9];assert.ok(color===2||color===6,'mask must be RGB/RGBA');
   bpp=color===2?3:4;
   assert.equal(buf[start+10],0);assert.equal(buf[start+11],0);assert.equal(buf[start+12],0,'interlaced PNG unsupported');
  }else if(type==='IDAT')chunks.push(buf.subarray(start,end));
  off=end+4;if(type==='IEND')break;
 }
 assert.ok(w>0&&h>0&&bpp&&chunks.length,'PNG missing required dimensions or data');
 const stride=w*bpp,inflated=inflateSync(Buffer.concat(chunks)),rgba=new Uint8ClampedArray(w*h*4);
 assert.equal(inflated.length,(stride+1)*h,'PNG scanline size');
 let prior=new Uint8Array(stride),curr=new Uint8Array(stride),src=0;
 const paeth=(a,b,c)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c};
 for(let y=0;y<h;y++){
  const filter=inflated[src++];assert.ok(filter<=4,'unsupported PNG row filter '+filter);
  for(let i=0;i<stride;i++){
   const a=i>=bpp?curr[i-bpp]:0,b=prior[i],c=i>=bpp?prior[i-bpp]:0;
   const pred=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):paeth(a,b,c);
   curr[i]=(inflated[src++]+pred)&255;
  }
  for(let x=0;x<w;x++){
   const p=(y*w+x)*4,i=x*bpp;rgba[p]=curr[i];rgba[p+1]=curr[i+1];rgba[p+2]=curr[i+2];rgba[p+3]=bpp===4?curr[i+3]:255;
  }
  [prior,curr]=[curr,prior];
 }
 return {rgba,w,h};
}
const read=p=>decodeMaskPNG(readFileSync(new URL('../public/map/'+p,import.meta.url)));
const mask=read('3d/elevation-v4.png'),palette=read('3d/regional-palette.png'),relief=read('3d/eroded-relief-v19.png'),geo=read('3d/geography-v4.png'),roads=read('roads.png');
const v18RoadRelief=read('3d/eroded-relief-v18.png'),priorRoadRelief=read('3d/eroded-relief-v17.png');
assert.equal(priorRoadRelief.w,relief.w);assert.equal(priorRoadRelief.h,relief.h);
const roadGradeProof=JSON.parse(readFileSync(new URL('../public/map/3d/relief-v18-provenance.json',import.meta.url),'utf8'));
let changedRoadPixels=0;
for(let i=0;i<v18RoadRelief.rgba.length;i+=4){
 assert.equal(v18RoadRelief.rgba[i+2],priorRoadRelief.rgba[i+2]);assert.equal(v18RoadRelief.rgba[i+3],priorRoadRelief.rgba[i+3]);
 if(v18RoadRelief.rgba[i]===priorRoadRelief.rgba[i]&&v18RoadRelief.rgba[i+1]===priorRoadRelief.rgba[i+1])continue;
 changedRoadPixels++;assert.ok(v18RoadRelief.rgba[i+2]>=128);const p=i/4,x=(p%relief.w)/(relief.w-1),y=Math.floor(p/relief.w)/(relief.h-1);
 assert.ok(roadGradeProof.accepted.some(h=>Math.hypot((x-h.xy[0])*120,(y-h.xy[1])*120*2411/4608)<=2.26));
}
assert.equal(changedRoadPixels,roadGradeProof.changedPixels);
const staverProof=JSON.parse(readFileSync(new URL('../public/map/3d/relief-v19-provenance.json',import.meta.url),'utf8'));
const roadAnchors=JSON.parse(readFileSync(new URL('../src/atlas-public.json',import.meta.url),'utf8')).labels.filter(e=>['capital','city','settlement','fortress','landmark','historic-site'].includes(e.kind));
const roadBridges=JSON.parse(readFileSync(new URL('../src/bridge-anchors.json',import.meta.url),'utf8')).anchors;
const roadGlyphs=Object.values(JSON.parse(readFileSync(new URL('../src/settlement-glyphs.json',import.meta.url),'utf8')));
let changedStaver=0;
for(let i=0;i<relief.rgba.length;i+=4){
 assert.equal(relief.rgba[i+2],v18RoadRelief.rgba[i+2]);assert.equal(relief.rgba[i+3],v18RoadRelief.rgba[i+3]);
 if(relief.rgba[i]===v18RoadRelief.rgba[i]&&relief.rgba[i+1]===v18RoadRelief.rgba[i+1])continue;
 const p=i/4,x=(p%relief.w)/(relief.w-1),y=Math.floor(p/relief.w)/(relief.h-1),height=a=>(a[i]*256+a[i+1])*4.5/65535;
 assert(x>=.542&&x<=.575&&y>=.185&&y<=.22);assert(relief.rgba[i+2]>=128&&geo.rgba[i]<=44);assert(Math.abs(height(relief.rgba)-height(v18RoadRelief.rgba))<.062);
 const distance=q=>Math.hypot((x-q[0])*120,(y-q[1])*120*2411/4608);
 assert(roadAnchors.every(e=>distance(e.xy)>=1.25));assert(roadBridges.every(e=>distance(e.xy)>=1.05));
 assert(roadGlyphs.every(([a,b,w,h])=>Math.hypot(Math.max(a-x,0,x-a-w)*120,Math.max(b-y,0,y-b-h)*120*2411/4608)>=.30));
 changedStaver++;
}
assert.equal(changedStaver,staverProof.changedPixels);
const layer=JSON.parse(readFileSync(new URL('../public/map/layers.json',import.meta.url),'utf8')).find(x=>x.id==='roads');
const W=120,H=120*2411/4608;
const pixel=(m,x,y,k)=>m.rgba[(Math.round(Math.max(0,Math.min(1,y))*(m.h-1))*m.w+Math.round(Math.max(0,Math.min(1,x))*(m.w-1)))*4+k];
const land=(x,y)=>x>=0&&x<=1&&y>=0&&y<=1&&pixel(mask,x,y,1)>190;
const climate=(x,y)=>({dry:pixel(palette,x,y,0)/255,ash:pixel(palette,x,y,1)/255,cold:pixel(palette,x,y,2)/255});
const region=(x,y)=>!land(x,y)?'sea':pixel(mask,x,y,0)>=77?'mountain':pixel(mask,x,y,2)>=105?'forest':'plains';
const elevation=(x,y)=>{const xx=Math.max(0,Math.min(relief.w-1,x*(relief.w-1))),yy=Math.max(0,Math.min(relief.h-1,y*(relief.h-1))),a=Math.floor(xx),b=Math.floor(yy),u=xx-a,v=yy-b;const z=(i,j)=>{const at=(Math.min(relief.h-1,j)*relief.w+Math.min(relief.w-1,i))*4;return (relief.rgba[at]*256+relief.rgba[at+1])*4.5/65535};return (1-v)*((1-u)*z(a,b)+u*z(a+1,b))+v*((1-u)*z(a,b+1)+u*z(a+1,b+1))};
const map=JSON.parse(readFileSync(new URL('../src/atlas-public.json',import.meta.url),'utf8'));
const cities=map.labels.filter(p=>['capital','city','settlement','fortress'].includes(p.kind));
const clear=(x,y)=>{if(cities.some(p=>Math.hypot((x-p.xy[0])*W,(y-p.xy[1])*H)<.60))return true;for(let i=0;i<9;i++){const a=i*Math.PI/4,dist=i===8?0:.18,xx=x+Math.cos(a)*dist/W,yy=y+Math.sin(a)*dist/H,u=Math.round(xx*4608-layer.x),v=Math.round(yy*2411-layer.y);if(pixel(geo,xx,yy,0)>56||u>=0&&u<roads.w&&v>=0&&v<roads.h&&roads.rgba[(v*roads.w+u)*4+3]>38)return true}return false};
const context={width:W,height:H,region,climate,land,elevation,clear};
const flightCode=buildSync({entryPoints:[root+'src/scene-flight.ts'],bundle:true,platform:'node',format:'cjs',packages:'external',write:false,logLevel:'silent'}).outputFiles[0].text,flightMod={exports:{}};
new Function('require','module','exports',flightCode)(require,flightMod,flightMod.exports);
const {planAvianFlights,birdScaleFactor,flightPose,avianHabitats}=flightMod.exports,flights=planAvianFlights(W,H);
const avianCounts=Object.fromEntries(['gull','raven','hawk'].map(s=>[s,flights.filter(b=>b.species===s).length]));assert.deepEqual(avianCounts,{gull:32,raven:14,hawk:2});
for(const species of Object.keys(avianCounts)){let prior=1;assert.equal(birdScaleFactor(1,species),1);for(let z=1;z<=36;z+=.1){const f=birdScaleFactor(z,species);assert.ok(f<=prior+1e-9&&f>=.53);prior=f}assert.ok(birdScaleFactor(36,species)<=.56+1e-9)}
let flightProbes=0;for(const bird of flights){for(let t=0;t<180;t+=.25){const p=flightPose(bird,t,context);assert.ok(p.x>0&&p.x<1&&p.y>0&&p.y<1&&p.clearance>=.4599&&Math.abs(p.pitch)<=.1801&&Math.abs(p.bank)<=.4001);flightProbes++}}
for(const group of [6,8,9]){const seed=avianHabitats[group],target=group===6?'mountain':'forest';assert.equal(region(seed.cx,seed.cy),target);const members=flights.filter(b=>b.group===group);let matching=0,total=0;for(const bird of members)for(let i=0;i<128;i++){const p=flightPose(bird,(i/128)*Math.PI*2/bird.speed,context);if(region(p.x,p.y)===target)matching++;total++}console.log('Regional aerial range',group,target,matching,total);assert.ok(matching/total>(group===6?.18:.50),'Avian range departs from native habitat '+group)}
console.log('Verified',flightProbes,'terrain-aware flight samples; bird counts',avianCounts,'continuous close-view scale');
const members=planWildlife(context),counts=Object.fromEntries(Object.keys(faunaProfiles).map(s=>[s,members.filter(m=>m.species===s).length]));
console.log('Native fauna habitats',counts, 'total',members.length);assert.ok(Object.values(counts).every(n=>n>0),'Every declared species needs an actual mask-verified habitat');assert.ok(members.length<=64);
let samples=0,stable=0,walking=0,burst=0,maxSpeed=0,minSep=Infinity;
for(const h of members){assert.ok(habitatAllows(h.species,region(h.cx,h.cy),climate(h.cx,h.cy),true));let prior=wildlifePose(h,0,W,H);for(let i=1;i<=1800;i++){const t=i*.2,p=wildlifePose(h,t,W,H);assert.ok(land(p.x,p.y)&&habitatAllows(h.species,region(p.x,p.y),climate(p.x,p.y)),[h.species,h.group,p.x,p.y]);assert.ok(!clear(p.x,p.y),['fauna enters roads, rivers or settled ground',h.species,h.group]);const speed=Math.hypot((p.x-prior.x)*W,(p.y-prior.y)*H)/.2;assert.ok(speed<1.8);maxSpeed=Math.max(maxSpeed,speed);const gait=wildlifeGait(h.species,p.relative,h.index);if(p.activity===0&&prior.activity===0){assert.equal(p.x,prior.x);assert.equal(p.y,prior.y);assert.ok(gait.still);stable++}if(gait.clip==='walk')walking++;if(gait.clip==='run'||gait.clip==='canter'||gait.clip==='trot')burst++;prior=p;samples++}}
for(const g of new Set(members.map(m=>m.group))){const herd=members.filter(m=>m.group===g);for(let i=0;i<200;i++){const positions=herd.map(m=>wildlifePose(m,i*1.1,W,H));for(let a=0;a<positions.length;a++)for(let b=a+1;b<positions.length;b++){const p=positions[a],q=positions[b];const sep=Math.hypot((p.x-q.x)*W,(p.y-q.y)*H);minSep=Math.min(minSep,sep);assert.ok(sep>.045,['stacked herd',g,sep])}}}
assert.ok(stable>100&&walking>100&&burst>100);console.log('Verified',samples,'native path samples;',stable,'stationary transitions;',walking,'walking;',burst,'fast strides; minimum separation',minSep.toFixed(3),'max world speed',maxSpeed.toFixed(3));
const expected={boar:['death','idle','run','sniff','trot','walk'],camel:['alert','idle','idle-chew','run','trot','walk'],bear:['idle','lie-down','roar','run','trot','walk'],snowcat:['idle','pounce','run','sit','trot','walk']};
for(const [s,clips]of Object.entries(expected))for(const lod of ['map','study']){const b=readFileSync(new URL('../public/map/3d/rigged/'+s+'-'+lod+'.glb',import.meta.url)),n=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+n));assert.equal(b.toString('ascii',0,4),'glTF');assert.ok(doc.asset.copyright.includes('CC0'));assert.deepEqual(doc.animations.map(a=>a.name).sort(),clips.sort());assert.ok(doc.skins[0].joints.length>=39);const triangles=doc.meshes.reduce((sum,m)=>sum+m.primitives.reduce((n,p)=>n+doc.accessors[p.indices].count/3,0),0);assert.ok(triangles<= (lod==='map'?8000:35000));assert.ok(doc.animations.every(a=>a.channels.length>=doc.skins[0].joints.length));console.log(s,lod,triangles,'triangles',doc.skins[0].joints.length,'joints',doc.animations.length,'rig clips',b.length,'bytes')}
if(process.argv.includes('--json'))console.log(JSON.stringify(members));
