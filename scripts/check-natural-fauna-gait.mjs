/** Verify final rendered skeletal values without a GPU or loading textures. */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const settings={
 horse:[1.06,.64,[0,.5,.77,.27],.65,.46,.51,.34,[.35,.46,0,.13]],
 stag:[1.04,.61,[0,.5,.80,.30],.63,.45,.56,.34,[.32,.46,0,.12]],
 wolf:[1.08,.67,[0,.5,.76,.26],.62,.47,.50,.35,[.42,.29,0,.13]],
 boar:[.89,.69,[0,.5,.70,.20],.54,.48,.54,.42,[.34,.45,0,.13]],
 camel:[1.4,.66,[0,.5,.92,.42],.86,.47,.70,.37,[.36,.48,0,.16]],
 bear:[1.35,.73,[0,.5,.72,.22],.82,.62,.68,.45,[.35,.45,0,.11]],
 snowcat:[1.28,.73,[0,.5,.78,.28],.70,.47,.60,.35,[.50,.36,0,.14]],
};
const names=['frontToeL','frontToeR','rearToeL','rearToeR'],mod=v=>((v%1)+1)%1;
const baseline=process.argv.find(a=>a.startsWith('--baseline='))?.split('=')[1],candidate=process.argv.find(a=>a.startsWith('--candidate='))?.slice(12);
function parse(buf){const len=buf.readUInt32LE(12),off=20+len,n=buf.readUInt32LE(off);return {doc:JSON.parse(buf.subarray(20,off)),bin:buf.subarray(off+8,off+8+n)}}
async function loadWithoutTextures(doc,bin){const d=structuredClone(doc);delete d.images;delete d.textures;delete d.materials;for(const m of d.meshes)for(const p of m.primitives)delete p.material;const j=Buffer.from(JSON.stringify(d)),pad=(4-j.length%4)%4;const h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+j.length+pad+8+bin.length,8);h.writeUInt32LE(j.length+pad,12);h.writeUInt32LE(0x4e4f534a,16);const b=Buffer.alloc(8);b.writeUInt32LE(bin.length);b.writeUInt32LE(0x004e4942,4);const out=Buffer.concat([h,j,Buffer.alloc(pad,32),b,bin]);return new GLTFLoader().parseAsync(out.buffer.slice(out.byteOffset,out.byteOffset+out.length),'')}
function footSamples(scene,h){const meshes=[];scene.traverse(x=>{if(x.isSkinnedMesh)meshes.push(x)});return names.map(name=>{const toe=scene.getObjectByName(name),parts=new Set([toe,toe.parent,toe.parent.parent]),samples=[];for(const mesh of meshes){const i=mesh.geometry.getAttribute('skinIndex'),w=mesh.geometry.getAttribute('skinWeight'),ids=new Set(mesh.skeleton.bones.flatMap((b,n)=>parts.has(b)?[n]:[]));const p=new THREE.Vector3(),low=[];for(let j=0;j<i.count;j++){let score=0;for(let k=0;k<4;k++)if(ids.has(i.getComponent(j,k)))score+=w.getComponent(j,k);if(score>.55){mesh.getVertexPosition(j,p).applyMatrix4(mesh.matrixWorld);low.push([j,p.y])}}const min=Math.min(...low.map(x=>x[1])),a=low.filter(x=>x[1]<=min+.04*h).sort((a,b)=>a[1]-b[1]),count=Math.min(26,a.length);if(count)samples.push({mesh,ids:Array.from({length:count},(_,n)=>a[Math.floor(n*a.length/count)][0])})}assert(samples.length,name);return {toe,samples}})}
function sole(leg){let y=Infinity;const p=new THREE.Vector3();for(const s of leg.samples)for(const i of s.ids){s.mesh.getVertexPosition(i,p).applyMatrix4(s.mesh.matrixWorld);y=Math.min(y,p.y)}return y}
for(const [species,[walk,walkDuty,footfall,trot,trotDuty,run,runDuty,runOffsets]] of Object.entries(settings))for(const lod of ['map','study']){
 const file='public/map/3d/rigged/'+species+'-'+lod+'.glb',raw=fs.readFileSync(candidate?candidate+'/'+species+'-'+lod+'.glb':new URL('../'+file,import.meta.url)),{doc,bin}=parse(raw);assert.equal(doc.extras.wendNaturalGait,1);assert.equal(doc.extras.wendContactGait,3);assert.equal(doc.extras.wendAnatomicalSkin,1);
 if(baseline){const old=parse(execFileSync('git',['show',baseline+':'+file],{maxBuffer:15000000}));// Only source JOINTS_0 and WEIGHTS_0 were intentionally repaired.
 // Verify every other original byte, including source geometry and texture.
 const ranges=[];for(const mesh of old.doc.meshes)for(const p of mesh.primitives)for(const key of ['JOINTS_0','WEIGHTS_0']){
  const a=old.doc.accessors[p.attributes[key]],v=old.doc.bufferViews[a.bufferView],width=4*({5121:1,5123:2,5126:4}[a.componentType]),start=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??width;
  if(stride===width)ranges.push([start,start+a.count*width]);else for(let i=0;i<a.count;i++)ranges.push([start+i*stride,start+i*stride+width]);
 }ranges.sort((a,b)=>a[0]-b[0]);let pos=0;for(const [a,b] of ranges){if(a>pos)assert(bin.subarray(pos,a).equals(old.bin.subarray(pos,a)),file+' bytes outside skin weights');pos=Math.max(pos,b)}assert(bin.subarray(pos,old.bin.length).equals(old.bin.subarray(pos)),file+' trailing original bytes');for(const k of ['nodes','skins','meshes','images','textures','materials'])assert.deepEqual(doc[k],old.doc[k],file+' '+k);for(const a of old.doc.animations.filter(a=>!['walk','run','canter','idle'].includes(a.name)))assert.deepEqual(doc.animations.find(b=>b.name===a.name),a,file+' '+a.name+' source clip');}
 const gltf=await loadWithoutTextures(doc,bin),scene=gltf.scene;scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(scene),h=box.max.y-box.min.y,ground=box.min.y,feet=footSamples(scene,h),mx=new THREE.AnimationMixer(scene),results={};
 const gaits=[['walk',walk,walkDuty,footfall],['trot',trot,trotDuty,species==='camel'?[0,.5,.94,.44]:species==='bear'?[0,.5,.72,.22]:[0,.5,.5,0]],['run',run,runDuty,runOffsets]];
 if(species==='horse')gaits.push(['canter',.76,.42,[.23,.45,.23,0]]);
 for(const [name,duration,duty,offsets] of gaits){
  const contact=doc.extras.wendGaitContacts[name];assert.equal(contact.duty,duty);assert.deepEqual(contact.footfalls,offsets);assert(contact.nominalSpeed>0);
  const clip=gltf.animations.find(a=>a.name===name);assert(clip);assert(Math.abs(clip.duration-duration)<1e-5);
  for(const t of clip.tracks){const n=t.getValueSize(),last=t.values.length-n,a=t.values.slice(0,n),b=t.values.slice(last);if(n===4)assert(Math.abs(a.reduce((sum,v,j)=>sum+v*b[j],0))>.99999);else assert(a.every((v,j)=>Math.abs(v-b[j])<1e-6));}
  const action=mx.clipAction(clip).play(),contacts=[],lifts=[],flight=[],series=feet.map(()=>[]);
  for(let i=0;i<96;i++){const phase=i/96;mx.setTime(phase*clip.duration);scene.updateMatrixWorld(true);const ys=[];feet.forEach((f,k)=>{const u=mod(phase-offsets[k]),y=(sole(f)-ground)/h,z=f.toe.getWorldPosition(new THREE.Vector3()).z/h;assert(Number.isFinite(y)&&Number.isFinite(z));series[k].push({u,z});ys.push(y);if(u<duty)contacts.push(Math.abs(y));else lifts.push(y)});if(offsets.every(x=>mod(phase-x)>=duty))flight.push(Math.min(...ys))}
  action.stop();
  const mean=contacts.reduce((a,b)=>a+b,0)/contacts.length,max=Math.max(...contacts),lift=Math.max(...lifts);
  const stanceLinearity=series.map(s=>{const a=s.filter(x=>x.u<duty).sort((x,y)=>x.u-y.u),first=a[0],last=a.at(-1),slope=(last.z-first.z)/(last.u-first.u);assert(slope<-.18);return a.reduce((sum,p)=>sum+Math.abs(p.z-first.z-slope*(p.u-first.u)),0)/a.length});
  const meanSlideLineError=stanceLinearity.reduce((a,b)=>a+b,0)/4;
  assert(mean<.025,[species,lod,name,'mean sole error',mean]);assert(max<.105,[species,lod,name,'max sole error',max]);assert(lift>.025,[species,lod,name,'lift',lift]);assert(meanSlideLineError<(name==='run'||name==='canter'?.022:.015),[species,lod,name,'nonlinear stance',meanSlideLineError]);
  if(name==='run'||name==='canter'){assert(Math.max(...flight)>.018,[species,lod,name,'no measured suspension',flight]);assert(flight.filter(y=>y>.004).length>=Math.floor(flight.length*.55),[species,lod,name,'grounded flight',flight]);}
  if(name==='trot'&&species!=='bear'&&species!=='camel')assert(Math.max(...flight)>.001,[species,lod,name,'no trotting airborne phase']);
  if(name==='walk'||(species==='bear'||species==='camel')&&name==='trot')assert.equal(flight.length,0,[species,lod,name,'walking lost all contact']);
  results[name]={duration,meanSoleError:mean,maxSoleError:max,peakSwingLift:lift,meanSlideLineError,suspensionFrames:flight.length,peakSuspension:Math.max(0,...flight),nominalSpeed:contact.nominalSpeed};
 }

 const idle=gltf.animations.find(a=>a.name==='idle'),idleLength={horse:3.2,stag:3.6,wolf:3.1,boar:2.7,camel:4,bear:3.7,snowcat:3.45}[species];
 assert(Math.abs(idle.duration-idleLength)<1e-5);
 const idleAction=mx.clipAction(idle).play(),idleErrors=[],idleAnchors=feet.map(()=>[]);
 for(let i=0;i<96;i++){mx.setTime(i/96*idle.duration);scene.updateMatrixWorld(true);feet.forEach((f,k)=>{idleErrors.push(Math.abs(sole(f)-ground)/h);const p=f.toe.getWorldPosition(new THREE.Vector3());idleAnchors[k].push([p.x/h,p.z/h])})}
 idleAction.stop();
 const anchorSpread=idleAnchors.map(a=>Math.max(...a.map(p=>Math.hypot(p[0]-a[0][0],p[1]-a[0][1])))),idleMean=idleErrors.reduce((a,b)=>a+b,0)/idleErrors.length,idleMax=Math.max(...idleErrors);
 assert(idleMean<.02&&idleMax<.085,[species,lod,'idle ground',idleMean,idleMax]);
 assert(Math.max(...anchorSpread)<.045,[species,lod,'idle paws slide',anchorSpread]);
 results.idle={duration:idleLength,meanSoleError:idleMean,maxSoleError:idleMax,maxAnchorSpread:Math.max(...anchorSpread)};

 console.log(JSON.stringify({species,lod,results}));
}
