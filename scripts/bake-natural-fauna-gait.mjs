/**
 * Bake species-specific, in-place quadruped locomotion into the existing GLBs.
 * No geometry, texture, skin or existing non-locomotion sampler except planted idle is rewritten.
 * Run once against the original licensed rigs; --dry-run reports measurements.
 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const DIR=new URL('../public/map/3d/rigged/',import.meta.url);
const opts={
 horse:{walk:1.06,duty:.64,stride:.43,lift:.065,footfall:[0,.50,.77,.27],roll:.035,bob:.012,shift:.008,lower:.043,head:.028,tail:.055,run:.51,runOffsets:[0,.00,.00,.00],runBob:.94,canter:.76},
 stag:{walk:1.04,duty:.61,stride:.39,lift:.095,footfall:[0,.50,.80,.30],roll:.022,bob:.013,shift:.005,lower:.035,head:.035,tail:.045,run:.56,runOffsets:[0,.024,-.025,.015],runBob:.98},
 wolf:{walk:1.08,duty:.67,stride:.44,lift:.044,footfall:[0,.50,.76,.26],roll:.020,bob:.009,shift:.006,lower:.027,head:.018,tail:.080,run:.50,runOffsets:[.015,-.015,.030,-.025],runBob:.78},
 boar:{walk:.89,duty:.69,stride:.34,lift:.036,footfall:[0,.50,.70,.20],roll:.027,bob:.009,shift:.008,lower:.145,head:.013,tail:.030,run:.54,runOffsets:[-.02,.02,.04,-.02],runBob:.66},
 camel:{walk:1.40,duty:.66,stride:.46,lift:.075,footfall:[0,.50,.92,.42],roll:.052,bob:.011,shift:.014,lower:.041,head:.030,tail:.035,run:.70,runOffsets:[.00,.035,.09,-.05],runBob:.70},
 bear:{walk:1.35,duty:.73,stride:.34,lift:.034,footfall:[0,.50,.72,.22],roll:.043,bob:.013,shift:.014,lower:.054,head:.025,tail:.015,run:.68,runOffsets:[.00,.035,.02,-.04],runBob:.64},
 snowcat:{walk:1.28,duty:.73,stride:.40,lift:.043,footfall:[0,.50,.78,.28],roll:.022,bob:.008,shift:.006,lower:.052,head:.012,tail:.105,run:.60,runOffsets:[-.02,.02,-.035,.035],runBob:.80}
};
// Contact-order profiles (LF, RF, LH, RH). These are authored approximations
// of observed biological gaits, not a claim of motion-capture from the animals.
// Slow canids/felids register the rear paw in the preceding front track.
// Bears run-walk at intermediate speed; camels pace; both need lateral sway.
// Fast horses and deer use transverse gallop, felids and wolves rotary gallop.
const trotProfiles={horse:[.65,.46,.445,.103],stag:[.63,.45,.51,.12],wolf:[.62,.47,.61,.088],boar:[.54,.48,.39,.048],camel:[.86,.47,.50,.085],bear:[.82,.62,.42,.049],snowcat:[.70,.47,.405,.068]};
const intermediateOffsets={camel:[0,.5,.94,.44],bear:[0,.5,.72,.22]};
const fastProfiles={
 horse:{duty:.34,footfall:[.35,.46,.0,.13],stride:.46,lift:.14,lower:.045,pitch:.045,spine:.018,bob:.030},
 stag:{duty:.34,footfall:[.32,.46,0,.12],stride:.46,lift:.15,lower:.045,pitch:.045,spine:.028,bob:.034},
 wolf:{duty:.35,footfall:[.42,.29,0,.13],stride:.52,lift:.10,lower:.025,pitch:.035,spine:.055,bob:.030},
 boar:{duty:.42,footfall:[.34,.45,0,.13],stride:.34,lift:.052,lower:.123,pitch:.022,spine:.016,bob:.018},
 camel:{duty:.37,footfall:[.36,.48,0,.16],stride:.55,lift:.12,lower:.043,pitch:.025,spine:.018,bob:.023},
 bear:{duty:.45,footfall:[.35,.45,0,.11],stride:.34,lift:.052,lower:.082,pitch:.025,spine:.025,bob:.018},
 snowcat:{duty:.35,footfall:[.50,.36,0,.14],stride:.50,lift:.11,lower:.045,pitch:.035,spine:.075,bob:.030}
};
const canterProfile={duty:.42,footfall:[.23,.45,.23,0],stride:.49,lift:.10,lower:.035,pitch:.038,spine:.020,bob:.023};
const footNames=['frontToeL','frontToeR','rearToeL','rearToeR'];
const mod=v=>((v%1)+1)%1, TAU=Math.PI*2;
const clamp=THREE.MathUtils.clamp;
const V=(...a)=>new THREE.Vector3(...a),Q=()=>new THREE.Quaternion();
function unpack(b){assert.equal(b.toString('ascii',0,4),'glTF');const n=b.readUInt32LE(12);const doc=JSON.parse(b.subarray(20,20+n));const off=20+n,len=b.readUInt32LE(off);return {doc,bin:Buffer.from(b.subarray(off+8,off+8+len))}}
function pack(doc,bin){const js=Buffer.from(JSON.stringify(doc));const padding=(4-js.length%4)%4,tail=(4-bin.length%4)%4;const out=Buffer.alloc(20+js.length+padding+8+bin.length+tail);out.write('glTF',0);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(js.length+padding,12);out.writeUInt32LE(0x4e4f534a,16);js.copy(out,20);out.fill(32,20+js.length,20+js.length+padding);let o=20+js.length+padding;out.writeUInt32LE(bin.length+tail,o);out.writeUInt32LE(0x004e4942,o+4);bin.copy(out,o+8);return out}
async function cpuScene(doc,bin){const d=structuredClone(doc);delete d.materials;delete d.images;delete d.textures;for(const m of d.meshes)for(const p of m.primitives)delete p.material;const b=pack(d,bin);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')}
function getNode(root,name){return root.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))}
function worldRotate(node,axis,angle){if(!node||Math.abs(angle)<1e-7)return;const p=node.parent?.getWorldQuaternion(Q())??Q();const local=axis.clone().applyQuaternion(p.invert());node.quaternion.premultiply(Q().setFromAxisAngle(local,angle)).normalize();node.updateMatrixWorld(true)}
// Aim a native tail link with a minimal world-space rotation, retaining
// original bind lengths and skin weights; the tip trails rather than forming
// a tight forward curl during the snow leopard's balancing gait.
function trailSnowcatTail(scene,phase,fast){
 const names=['tail_01','tail1','tail2','tail4','tail_05','tail_06'];
 const dirs=fast?[-.06,-.12,-.02,.13,.27]:[-.31,-.23,.03,.25,.44];
 for(let i=0;i<names.length-1;i++){
  const n=scene.getObjectByName(names[i]),child=scene.getObjectByName(names[i+1]);if(!n||!child)continue;
  const a=child.getWorldPosition(V()).sub(n.getWorldPosition(V())).normalize(),b=V(Math.sin(phase*TAU-i*.42)*(.09+i*.025),dirs[i]+Math.sin(phase*TAU-i*.42)*.055,-1).normalize();
  const delta=Q().setFromUnitVectors(a,b),axis=V(delta.x,delta.y,delta.z),length=axis.length();if(length<1e-8)continue;
  worldRotate(n,axis.multiplyScalar(1/length),2*Math.atan2(length,delta.w)*.86)
 }
}
function translateWorld(node,delta){const mat=node.parent.matrixWorld.clone().invert();const a=V().setFromMatrixPosition(node.matrixWorld).applyMatrix4(mat),b=V().setFromMatrixPosition(node.matrixWorld).add(delta).applyMatrix4(mat);node.position.add(b.sub(a));node.updateMatrixWorld(true)}
function prepareSampler(scene,clip,bind){
 const items=clip.tracks.map(t=>{const dot=t.name.lastIndexOf('.'),node=scene.getObjectByName(t.name.slice(0,dot)),property=t.name.slice(dot+1);return {node,property,interp:t.createInterpolant()}}).filter(x=>x.node);
 const apply=(time,subset)=>{for(const o of items){if(subset&&!subset.has(o.node))continue;const a=o.interp.evaluate(clamp(time,0,clip.duration));o.node[o.property].fromArray(a)}};
 const reset=()=>{for(const [n,b] of bind){n.position.copy(b.p);n.quaternion.copy(b.q);n.scale.copy(b.s)}};
 return {apply,reset,items};
}
function getLegs(scene,height){
 const meshes=[];scene.traverse(x=>{if(x.isSkinnedMesh)meshes.push(x)});
 const legs=footNames.map(name=>{
  const toe=scene.getObjectByName(name);assert(toe,name);const chain=[];let n=toe.parent;
  while(n?.isBone&&/^(?:front|rear|clavicle)/i.test(n.name)){chain.push(n);n=n.parent}
  assert(chain.length>=3,name+' chain');
  const members=new Set([toe,...chain]),distal=new Set([toe,...chain.slice(0,2)]);
  const lists=[];for(const mesh of meshes){
   const skin=mesh.geometry.getAttribute('skinIndex'),weight=mesh.geometry.getAttribute('skinWeight'),pos=mesh.geometry.getAttribute('position');if(!skin||!weight)continue;
   const distalIds=new Set(mesh.skeleton.bones.flatMap((b,i)=>distal.has(b)?[i]:[])),c=[],v=V();
   for(let i=0;i<skin.count;i++){let w=0;for(let k=0;k<4;k++)if(distalIds.has(skin.getComponent(i,k)))w+=weight.getComponent(i,k);if(w<.55)continue;mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);c.push([i,v.y])}
   if(c.length){const min=Math.min(...c.map(z=>z[1])),low=c.filter(z=>z[1]<=min+.045*height).sort((a,b)=>a[1]-b[1]);const count=Math.min(20,low.length);lists.push({mesh,ids:Array.from({length:count},(_,i)=>low[Math.floor(i*low.length/count)][0])})}
  }
  assert(lists.length,name+' sole geometry');
  return {toe,chain,members,lists};
 });
 return legs;
}
const temp=V();
function sole(leg){let min=Infinity;for(const {mesh,ids} of leg.lists)for(const i of ids){mesh.getVertexPosition(i,temp).applyMatrix4(mesh.matrixWorld);min=Math.min(min,temp.y)}return min}
const deg=Math.PI/180,wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function jointLimit(name,chain,index,species){
 const n=name.toLowerCase(),front=n.startsWith('front')||n.startsWith('clavicle'),prox=index===chain.length-1;
 if(/clavicle/.test(n))return chain.some(q=>/frontupr/i.test(q.name))?[-10,10]:[-34,34];
 if(/leg[lr]_01/i.test(n))return [-9,9];
 if(/upr|rearleg[lr]_02/i.test(n))return [-34,34];
 if(/foot/i.test(n))return species==='horse'?[-34,34]:[-18,18];
 if(/leg[lr]_05|leg[lr]_06/i.test(n))return [-18,18];
 if(/frontleg[lr]_04/i.test(n))return [-8,62]; // equine carpal joint
 if(/rearleg[lr]_04/i.test(n))return [-16,18]; // equine fetlock carrier
 if(/lwr/i.test(n)){
  if(species==='bear'&&front&&/frontlwrl/i.test(n))return [-40,38];
  if(prox)return [-32,32];
  // Stifle flexes backwards, elbow bends in the opposite direction.
  return front?[-52,11]:[-11,52];
 }
 if(/horselink/i.test(n))return front?(species==='horse'?[-14,22]:[-20,38]):[-45,12];
 return [-14,14]
}
function hingePose(leg,pose,bind,species){
 // Start from stable anatomical rest. Keep only a modest sagittal component
 // of the native source animation as a seed, never its twist or roll.
 const data=new Map();
 for(let i=leg.chain.length-1;i>=0;i--){
  const joint=leg.chain[i],q=bind.get(joint).q,axis=V(1,0,0).applyQuaternion(joint.parent.getWorldQuaternion(Q()).invert()).normalize();
  const delta=joint.quaternion.clone().multiply(q.clone().invert()).normalize();
  const raw=wrapAngle(2*Math.atan2(delta.x*axis.x+delta.y*axis.y+delta.z*axis.z,delta.w));
  const [lo,hi]=jointLimit(joint.name,leg.chain,i,species).map(x=>x*deg);
  const a=clamp(raw*.38,lo,hi);data.set(joint,{q:q.clone(),axis,a,lo,hi});
  joint.quaternion.copy(Q().setFromAxisAngle(axis,a).multiply(q)).normalize();joint.updateMatrixWorld(true);
 }
 // A leaf toe cannot solve endpoint position. Retain natural resting orientation
 // instead of letting an independent keyframe curl the paw backwards.
 leg.toe.quaternion.copy(bind.get(leg.toe).q);leg.toe.updateMatrixWorld(true);
 return data;
}
function hoofPitch(u,duty){
 if(u<duty){const t=u/duty;if(t<.18)return -.08*(1-t/.18);if(t>.78)return .17*(t-.78)/.22;return 0}
 const t=(u-duty)/(1-duty),keys=[[0,.17],[.25,.32],[.57,.10],[.86,-.11],[1,-.08]];
 let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],v=clamp((t-a[0])/(b[0]-a[0]),0,1),e=v*v*(3-2*v);
 return a[1]+(b[1]-a[1])*e
}
function alignHoof(leg,data,control){
 if(!control)return 0;
 const hoof=control.node,target=control.target;
 let err=0;
 // Distribute a limited correction over the rigid hoof joint and two short
 // fetlock carriers. The carpal/stifle bend stays in the real joint.
 const joints=[hoof,...leg.chain.slice(leg.chain.indexOf(hoof)+1).filter(n=>/leg[lr]_0[56]|horselink/i.test(n.name)).slice(0,2)];
 for(let i=0;i<joints.length;i++){
  const joint=joints[i],d=data.get(joint);if(!d)continue;
  const actual=hoof.getWorldQuaternion(Q()),q=target.clone().multiply(actual.invert());
  err=wrapAngle(2*Math.atan2(q.x,q.w));
  d.a=clamp(d.a+err*(i===0?.80:.65),d.lo,d.hi);
  joint.quaternion.copy(Q().setFromAxisAngle(d.axis,d.a).multiply(d.q)).normalize();joint.updateMatrixWorld(true);
 }
 const current=target.clone().multiply(hoof.getWorldQuaternion(Q()).invert());
 return Math.abs(wrapAngle(2*Math.atan2(current.x,current.w)))
}
function hingeIK(leg,target,data,height,hoofControl=null){
 const pivot=V(),end=V(),a=V(),b=V();
 for(let pass=0;pass<24;pass++){
  leg.toe.getWorldPosition(end);
  if(Math.hypot(end.y-target.y,end.z-target.z)<height*.003&&(!hoofControl||alignHoof(leg,data,hoofControl)<.035))break;
  // Large proximal and mid-leg joints take the movement before delicate
  // fetlock/hoof/paw joints. All motion remains in the sagittal plane.
  for(const joint of [...leg.chain].reverse()){
   if(hoofControl&&joint===hoofControl.node)continue;
   const d=data.get(joint);joint.getWorldPosition(pivot);leg.toe.getWorldPosition(end);
   a.copy(end).sub(pivot);b.copy(target).sub(pivot);
   const turn=Math.atan2(a.y*b.z-a.z*b.y,a.y*b.y+a.z*b.z);
   if(!Number.isFinite(turn))continue;
   const delicate=/foot|leg[lr]_05|leg[lr]_06|horselink/i.test(joint.name);
   d.a=clamp(d.a+clamp(turn*(delicate?.42:.75),-.08,.08),d.lo,d.hi);
   joint.quaternion.copy(Q().setFromAxisAngle(d.axis,d.a).multiply(d.q)).normalize();joint.updateMatrixWorld(true)
  }
  alignHoof(leg,data,hoofControl)
 }
}
function softenTorso(bind,root){
 // Native rigs reuse generic animation templates with large axial bends.
 // Preserve the sculpted mass; keep only subtle chest/pelvis motion and
 // allow no scale deformation in the source pose.
 for(const [n,b] of bind){
  if(!n.isBone)continue;
  n.scale.copy(b.s)
  if(n===root){n.quaternion.slerp(b.q,.78);continue}
  if(/^(?:front|rear|clavicle)/i.test(n.name))continue;
  if(/^(?:hips|chest|spine)/i.test(n.name)){n.quaternion.slerp(b.q,.88);n.position.lerp(b.p,.92)}
  else if(/^(?:head|neck|jaw)/i.test(n.name)){n.quaternion.slerp(b.q,.72);n.position.lerp(b.p,.90)}
  else if(/^tail/i.test(n.name)){n.quaternion.slerp(b.q,.45);n.position.lerp(b.p,.88)}
 }
 root.updateMatrixWorld(true)
}
function describeNative(scene,sampler,root,bind,legs,clip,height){
 const n=96,series=legs.map(()=>[]),rootYs=[];
 for(let i=0;i<n;i++){
  sampler.reset();sampler.apply(i/n*clip.duration);root.position.x=bind.get(root).p.x;root.position.z=bind.get(root).p.z;scene.updateMatrixWorld(true);
  rootYs.push(root.getWorldPosition(V()).y);
  legs.forEach((leg,k)=>series[k].push({p:leg.toe.getWorldPosition(V()),sole:sole(leg)}));
 }
 const info=series.map(samples=>{
  let forward=0,back=0;for(let i=1;i<n;i++){if(samples[i].p.z>samples[forward].p.z)forward=i;if(samples[i].p.z<samples[back].p.z)back=i}
  const nativeDuty=mod((back-forward)/n),sweep=samples[forward].p.z-samples[back].p.z;
  const planted=samples.filter((_,i)=>mod((i-forward)/n)<nativeDuty);
  const minSole=Math.min(...planted.map(x=>x.sole));
  return {start:forward/n,duty:nativeDuty,sweep,center:(samples[forward].p.z+samples[back].p.z)*.5,x:planted.reduce((n,x)=>n+x.p.x,0)/planted.length,minSole};
 });
 return {info,rootAvg:rootYs.reduce((a,b)=>a+b,0)/rootYs.length};
}
function buildClip(scene,clip,name,p,bind,root,legs,height,ground,species){
 const sampler=prepareSampler(scene,clip,bind);
 const {info,rootAvg}=describeNative(scene,sampler,root,bind,legs,clip,height);
 const walk=name==='walk',canter=name==='canter',fast=!walk;
 const duration=walk?p.walk:canter?p.canter:p.run,frames=species==='boar'?120:60;
 const cfg=fast?{...p,...(canter?canterProfile:fastProfiles[species])}:p;
 const tracks=sampler.items.map(x=>({...x,values:[]}));
 // Record every authored channel and any limb joint that IK adjusts.
 for(const leg of legs)for(const node of leg.chain)if(!tracks.some(x=>x.node===node&&x.property==='quaternion'))tracks.push({node,property:'quaternion',values:[]});
 if(species==='bear')for(const leg of legs.slice(0,2)){const node=leg.chain.at(-1);if(!tracks.some(x=>x.node===node&&x.property==='position'))tracks.push({node,property:'position',values:[]})}

 const stride=Math.min(cfg.stride*height,...info.map(f=>f.sweep*(cfg.strideCap??(fast?1.48:.96))));
 const metric={duration,nominalSpeed:stride/(cfg.duty*duration*height),footfalls:cfg.footfall,duty:cfg.duty,sourceDuty:info.map(a=>+a.duty.toFixed(3)),stride:+(stride/height).toFixed(3),support:[],swing:[],suspension:[]};
 // Bind-world distal references keep the digit facing the ground instead of
 // following a rotated source quaternion when the leg is fully loaded.
 sampler.reset();scene.updateMatrixWorld(true);
 const hoofRefs=legs.map(leg=>{
  if(species!=='horse')return null;
  const node=leg.chain.find(n=>/foot/i.test(n.name));if(!node)return null;
  const pts=[];for(const {mesh,ids} of leg.lists)for(const id of ids)pts.push(mesh.getVertexPosition(id,V()).applyMatrix4(mesh.matrixWorld));
  // Fit the bottom sample's small longitudinal slope. Bind hoof shell
  // shapes are asymmetric; only a subtle neutral correction is permitted.
  const mz=pts.reduce((sum,v)=>sum+v.z,0)/pts.length,my=pts.reduce((sum,v)=>sum+v.y,0)/pts.length;
  const den=pts.reduce((sum,v)=>sum+(v.z-mz)**2,0),slope=pts.reduce((sum,v)=>sum+(v.z-mz)*(v.y-my),0)/Math.max(1e-8,den);
  return {node,q:node.getWorldQuaternion(Q()),pitch:clamp(Math.atan(slope),-.12,.12)}
 });
 const samples=Array.from({length:4},()=>[]);
 for(let frame=0;frame<frames;frame++){
  const phase=frame/frames;
  sampler.reset();sampler.apply(phase*clip.duration);
  // Keep the original root orientation, but replace the shared, mechanical
  // lateral sway and exagerated repetitive body bob with species-specific weight.
  root.position.x=bind.get(root).p.x;root.position.z=bind.get(root).p.z;scene.updateMatrixWorld(true);
  const states=legs.map((_,i)=>mod(phase-cfg.footfall[i]));
  let left=0,right=0,fore=0,hind=0;
  for(let i=0;i<4;i++){
   const u=states[i],load=u<cfg.duty?Math.sin(Math.PI*u/cfg.duty)**.72:0;
   if(i%2===0)left+=load;else right+=load;if(i<2)fore+=load;else hind+=load;
   const f=info[i],native=u<cfg.duty?f.start+f.duty*u/cfg.duty:f.start+f.duty+(1-f.duty)*(u-cfg.duty)/(1-cfg.duty);
   sampler.apply(mod(native)*clip.duration,legs[i].members);
  }
  softenTorso(bind,root);scene.updateMatrixWorld(true);
  const shift=(left-right)*.5,grounded=states.some(u=>u<cfg.duty);
  // Air phase: rise smoothly away from the nearest contact boundary.  During
  // stance the loaded hip/shoulder compresses and advances over the contact.
  const air=grounded?0:Math.min(...states.map(u=>Math.min(u-cfg.duty,1-u)));
  const elevation=cfg.bob*height*(fast?Math.min(1,air/.085):Math.min(1,air/.010))+(air>0&&!fast?.012*height*Math.min(1,air/.008):0);
  const nativeY=root.getWorldPosition(V()).y;
  const bodyY=fast?rootAvg-height*cfg.lower+elevation+(nativeY-rootAvg)*.26-.013*height*Math.min(1.5,fore+hind):
     rootAvg-height*cfg.lower+Math.cos(phase*TAU*2+.3)*height*cfg.bob+elevation;
  translateWorld(root,V(shift*cfg.shift*height,bodyY-root.getWorldPosition(V()).y,0));
  worldRotate(root,V(0,0,1),-shift*cfg.roll*(fast?.35:.65));
  const chest=scene.getObjectByName('chest'),hips=scene.getObjectByName('hips'),neck=scene.getObjectByName('neck_01')??scene.getObjectByName('neck1'),head=scene.getObjectByName('head'),tail=scene.getObjectByName('tail1')??scene.getObjectByName('tail_01')??scene.getObjectByName('tail2');
  if(fast){
   // Rotary gallops open the axial skeleton after hind thrust and gather it
   // after forelimb support.  Ungulates keep a firmer trunk than carnivores.
   const axial=Math.cos((phase-.09)*TAU)*cfg.spine;
   worldRotate(root,V(1,0,0),(hind-fore)*cfg.pitch*.55);
   worldRotate(chest,V(1,0,0),axial*.42);
   worldRotate(hips,V(1,0,0),-axial*.48);
   const spine=scene.getObjectByName('spine2')??scene.getObjectByName('spine_02');
   worldRotate(spine,V(1,0,0),axial*.24);
   worldRotate(neck,V(1,0,0),-(hind-fore)*cfg.pitch*.28);
   worldRotate(head,V(1,0,0),-axial*.15);
   worldRotate(tail,V(1,0,0),-axial*(species==='snowcat'?.70:.26));
   worldRotate(tail,V(0,1,0),Math.sin(phase*TAU-.65)*cfg.tail*.70);
   if(species==='horse'||species==='stag'||species==='camel'){
    const pitch=species==='horse'?.15:species==='stag'?.075:.10;
    const links=['neck_01','neck_02','neck1','neck2'].map(n=>scene.getObjectByName(n)).filter(Boolean);
    for(const n of new Set(links))worldRotate(n,V(1,0,0),pitch/links.length);
    worldRotate(head,V(1,0,0),-pitch*.32)
   }
  }else{
   worldRotate(chest,V(0,1,0),Math.sin(phase*TAU)*cfg.roll*.65);
   worldRotate(hips,V(0,1,0),-Math.sin(phase*TAU)*cfg.roll*.61);
   const pitch=(hind-fore)*(species==='bear'?.024:species==='camel'?.027:species==='horse'?.026:.015);
   worldRotate(root,V(1,0,0),pitch);
   worldRotate(chest,V(1,0,0),pitch*.22);
   worldRotate(neck,V(1,0,0),Math.sin(phase*TAU*2+.6)*cfg.head*.88-pitch*.55);
   worldRotate(head,V(1,0,0),Math.sin(phase*TAU*2+1.4)*cfg.head*.48-pitch*.35);
   worldRotate(tail,V(0,1,0),Math.sin(phase*TAU-.65)*cfg.tail);
  }
  if(species==='snowcat')trailSnowcatTail(scene,phase,fast);
  if(species==='wolf'&&!fast)worldRotate(tail,V(1,0,0),-.13);
  const plans=legs.map((leg,i)=>{
   const u=states[i],f=info[i],isStance=u<cfg.duty,swing=clamp((u-cfg.duty)/(1-cfg.duty),0,1);
   const v=-(1-cfg.duty)/cfg.duty;
   const h=swing*swing*(3-2*swing)+v*(2*swing*swing*swing-3*swing*swing+swing);
   // Same-side fore and rear hoof tracks are naturally offset. Preserve the
   // stride's stance velocity and reserve a little fore/hind clearance.
   const spacing=species==='horse'?(name==='run'?.043:.030):0;
   const centerOffset=(i<2?spacing:-spacing)*height;
   const z=f.center+centerOffset+stride*(isStance?.5-u/cfg.duty:-.5+h);
   const clearance=Math.sin(Math.PI*swing)**2*(1+.30*Math.cos(Math.PI*swing));
   const lift=isStance?0:height*cfg.lift*clearance+elevation*(fast?.44:.92);
   const hinges=hingePose(leg,null,bind,species),href=hoofRefs[i],hoof=href?{node:href.node,target:Q().setFromAxisAngle(V(1,0,0),href.pitch+hoofPitch(u,cfg.duty)).multiply(href.q)}:null;
   return {leg,i,u,f,isStance,z,lift,desiredY:ground+lift,hinges,hoof}
  });
  if(species==='horse')for(const i of [0,1]){
   const a=plans[i],b=plans[i+2],dy=Math.abs(a.lift-b.lift)/height;
   // Do not move a supporting hoof to avoid another foot. Only shorten the
   // gathering/recovery path of the free hoof unless both are airborne.
   // The threshold relaxes when they have ample vertical separation.
   const gap=height*(name==='run'?.155:.125*(1-Math.min(1,dy/.105))+.015),overlap=gap-(a.z-b.z);
   if(overlap>0&&(!a.isStance||!b.isStance)){
    if(a.isStance)b.z-=overlap;
    else if(b.isStance)a.z+=overlap;
    else{a.z+=overlap*.5;b.z-=overlap*.5}
   }
  }
  function solvePlan(plan,passes=7){
   const {leg,f,z,desiredY,hinges,hoof}=plan;
   for(let pass=0;pass<passes;pass++){
    const now=leg.toe.getWorldPosition(V()),correction=desiredY-sole(leg);
    hingeIK(leg,V(f.x,now.y+correction,z),hinges,height,hoof)
   }
  }
  for(const plan of plans)solvePlan(plan);
  if(species==='bear'&&grounded){
   // Grounded running-walk support is asymmetrical on the source bear.
   // Rebalance the torso by the small weighted signed residual, not by
   // over-extending an elbow to chase a ground-contact metric.
   let err=0,weight=0;const front={e:0,w:0},rear={e:0,w:0};
   for(const plan of plans)if(plan.isStance){const w=.25+.75*Math.sin(Math.PI*plan.u/cfg.duty),e=sole(plan.leg)-ground,g=plan.i<2?front:rear;err+=e*w;weight+=w;g.e+=e*w;g.w+=w}
   const adjust=clamp(-err/Math.max(.01,weight)*.85,-.025*height,.025*height);
   const pitch=front.w&&rear.w?clamp((front.e/front.w-rear.e/rear.w)/height*.44,-.026,.026):0;
   if(Math.abs(adjust)>.001*height||Math.abs(pitch)>.002){translateWorld(root,V(0,adjust,0));worldRotate(root,V(1,0,0),pitch);for(const plan of plans)solvePlan(plan,5)}
  }
  if(species==='bear'){
   // In the naturally asymmetrical source bear, the left forelimb is
   // longer in extension than its opposite. Scapular elevation along
   // the rib cage is a genuine mammalian shoulder-girdle degree of freedom.
   // A small slide avoids forcing the wrist or elbow past its hinge limit.
   for(const plan of plans.slice(0,2)){
    const residual=sole(plan.leg)-plan.desiredY,amount=clamp(-residual*.95-.002*height,0,.055*height);
    if(amount>0){translateWorld(plan.leg.chain.at(-1),V(0,amount,0));solvePlan(plan,3)}
   }
  }
  for(const plan of plans){const {leg,i,u,isStance,z,lift}=plan,pos=leg.toe.getWorldPosition(V()),actual=sole(leg);samples[i].push({phase,u,stance:isStance,sole:(actual-ground)/height,z:pos.z/height,target:z/height,lift:lift/height})}
  if(!grounded){
   // Short-legged boars cannot tuck every hoof as far as a long-legged
   // ungulate. Raise the whole center of mass smoothly during the genuine
   // all-feet-off interval rather than overbending the short joints.
   if(species==='boar'||species==='bear'){
    const current=Math.min(...samples.map(a=>a.at(-1).sole)),w=Math.min(1,air/(fast?.026:.004)),ease=w*w*(3-2*w);
    const extra=Math.min(species==='bear'?.135:fast?.070:.100,Math.max(0,(fast?.038:.030)-current))*ease;
    if(extra>0){translateWorld(root,V(0,extra*height,0));for(const a of samples)a.at(-1).sole+=extra}
   }
   metric.suspension.push({phase,min:Math.min(...samples.map(a=>a.at(-1).sole))})
  }
  for(const track of tracks){const a=track.node[track.property].toArray();if(track.property==='quaternion'&&track.values.length&&a.reduce((n,v,j)=>n+v*track.values[track.values.length-4+j],0)<0)for(let i=0;i<a.length;i++)a[i]*=-1;track.values.push(...a)}
 }
 // Loop is exactly periodic, eliminating the hold/jump in source endpoints.
 for(const track of tracks){const n=track.property==='quaternion'?4:3,a=track.values.slice(0,n);if(n===4&&a.reduce((v,y,j)=>v+y*track.values[track.values.length-n+j],0)<0)for(let j=0;j<n;j++)a[j]*=-1;track.values.push(...a)}
 sampler.reset();scene.updateMatrixWorld(true);
 {
  const supported=samples.flat().filter(x=>x.stance),swing=samples.flat().filter(x=>!x.stance);
  metric.support={frames:supported.length,meanSoleError:supported.reduce((n,x)=>n+Math.abs(x.sole),0)/supported.length,maxSoleError:Math.max(...supported.map(x=>Math.abs(x.sole))),meanZError:supported.reduce((n,x)=>n+Math.abs(x.z-x.target),0)/supported.length,maxZError:Math.max(...supported.map(x=>Math.abs(x.z-x.target)))};
  metric.swing={peakLift:Math.max(...swing.map(x=>x.sole)),minimum:Math.min(...swing.map(x=>x.sole))};
 }
 return {tracks,times:Array.from({length:frames+1},(_,i)=>i/frames*duration),metric};
}

const idleDuration={horse:3.2,stag:3.6,wolf:3.1,boar:2.7,camel:4.0,bear:3.7,snowcat:3.45};
function buildIdleClip(scene,clip,p,bind,root,legs,height,ground,species){
 const sampler=prepareSampler(scene,clip,bind),duration=idleDuration[species],frames=48,tracks=sampler.items.map(x=>({...x,values:[]}));
 for(const leg of legs)for(const node of leg.chain)if(!tracks.some(x=>x.node===node&&x.property==='quaternion'))tracks.push({node,property:'quaternion',values:[]});
 // Freeze only horizontal paw anchors, not the body/head/ears/tail. The
 // median of the original quiet stance preserves each animal's asymmetry.
 const native=legs.map(()=>[]),ys=[];
 for(let i=0;i<96;i++){
  sampler.reset();sampler.apply(i/96*clip.duration);root.position.x=bind.get(root).p.x;root.position.z=bind.get(root).p.z;scene.updateMatrixWorld(true);
  ys.push(root.getWorldPosition(V()).y);legs.forEach((f,k)=>native[k].push(f.toe.getWorldPosition(V())));
 }
 const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)],avgY=ys.reduce((a,b)=>a+b,0)/ys.length;
 const anchors=native.map(a=>V(median(a.map(v=>v.x)),0,median(a.map(v=>v.z))));
 sampler.reset();scene.updateMatrixWorld(true);
 const idleHoof=legs.map(leg=>{const node=species==='horse'?leg.chain.find(n=>/foot/i.test(n.name)):null;return node?{node,target:node.getWorldQuaternion(Q())}:null});

 const samples=[];
 for(let frame=0;frame<frames;frame++){
  const phase=frame/frames;sampler.reset();sampler.apply(phase*clip.duration);
  root.position.x=bind.get(root).p.x;root.position.z=bind.get(root).p.z;scene.updateMatrixWorld(true);
  softenTorso(bind,root);scene.updateMatrixWorld(true);
  const nativeY=root.getWorldPosition(V()).y,breath=Math.sin(phase*TAU)*.004*height,lower=(species==='boar'?.111:Math.max(.018,p.lower*.65))*height;
  translateWorld(root,V(Math.sin(phase*TAU-.7)*p.shift*.34*height,(avgY-nativeY)*.38-lower+breath,0));
  if(species==='snowcat')trailSnowcatTail(scene,phase,false);
  // The native head, ears and jaw clips are sampled at their original
  // normalized phase. Only the foot chains are inverse-kinematically planted.
  legs.forEach((leg,i)=>{
   const hinges=hingePose(leg,null,bind,species),anchor=anchors[i];
   for(let pass=0;pass<6;pass++){
    const now=leg.toe.getWorldPosition(V());hingeIK(leg,V(anchor.x,now.y+ground-sole(leg),anchor.z),hinges,height,idleHoof[i]);
   }
   const pos=leg.toe.getWorldPosition(V());samples.push({groundError:Math.abs(sole(leg)-ground)/height,anchorError:Math.hypot(pos.x-anchor.x,pos.z-anchor.z)/height});
  });
  for(const t of tracks){const a=t.node[t.property].toArray();if(t.property==='quaternion'&&t.values.length&&a.reduce((n,v,j)=>n+v*t.values[t.values.length-4+j],0)<0)for(let i=0;i<a.length;i++)a[i]*=-1;t.values.push(...a)}
 }
 for(const t of tracks){const n=t.property==='quaternion'?4:3,a=t.values.slice(0,n);if(n===4&&a.reduce((v,y,j)=>v+y*t.values[t.values.length-n+j],0)<0)for(let j=0;j<n;j++)a[j]*=-1;t.values.push(...a)}
 sampler.reset();scene.updateMatrixWorld(true);
 return {tracks,times:Array.from({length:frames+1},(_,i)=>i/frames*duration),metric:{duration,frames:samples.length,meanSoleError:samples.reduce((n,x)=>n+x.groundError,0)/samples.length,maxSoleError:Math.max(...samples.map(x=>x.groundError)),meanAnchorError:samples.reduce((n,x)=>n+x.anchorError,0)/samples.length,maxAnchorError:Math.max(...samples.map(x=>x.anchorError))}};
}

function inject(doc,original,animation,baked){
 const extra=[];let offset=original.length;function accessor(values,type){
  const data=Buffer.alloc(values.length*4);values.forEach((v,i)=>data.writeFloatLE(v,i*4));const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length});extra.push(data);offset+=data.length;
  const n=type==='SCALAR'?1:type==='VEC4'?4:3,idx=doc.accessors.length;
  doc.accessors.push({bufferView:view,componentType:5126,count:values.length/n,type,...(type==='SCALAR'?{min:[values[0]],max:[values.at(-1)]}:{})});return idx;
 }
 const input=accessor(baked.times,'SCALAR'),samplers=[],channels=[];
 for(const t of baked.tracks){
  const idx=doc.nodes.findIndex(n=>THREE.PropertyBinding.sanitizeNodeName(n.name??'')===t.node.name);assert(idx>=0,t.node.name);
  const type=t.property==='quaternion'?'VEC4':'VEC3',output=accessor(t.values,type);
  channels.push({sampler:samplers.length,target:{node:idx,path:t.property==='quaternion'?'rotation':t.property==='position'?'translation':t.property}});samplers.push({input,output,interpolation:'LINEAR'});
 }
 animation.channels=channels;animation.samplers=samplers;doc.buffers[0].byteLength=offset;return Buffer.concat([original,...extra]);
}
const outputDir=process.argv.find(x=>x.startsWith('--out='))?.slice(6);if(outputDir)fs.mkdirSync(outputDir,{recursive:true});
const dry=process.argv.includes('--dry-run'),only=process.argv.find(x=>x.startsWith('--species='))?.split('=')[1],lodOnly=process.argv.find(x=>x.startsWith('--lod='))?.split('=')[1],baseline=process.argv.find(x=>x.startsWith('--baseline='))?.split('=')[1];
for(const [species,p] of Object.entries(opts)){
 if(only&&species!==only)continue;
 for(const lod of ['map','study']){
  if(lodOnly&&lodOnly!==lod)continue;
  const file=new URL(species+'-'+lod+'.glb',DIR),{doc,bin:original}=unpack(baseline?execFileSync('git',['show',baseline+':public/map/3d/rigged/'+species+'-'+lod+'.glb'],{maxBuffer:15000000}):fs.readFileSync(file));
  assert(!doc.extras?.wendNaturalGait,'Already baked; restore original GLB from Git before regenerating.');
  let bin=original;const gltf=await cpuScene(doc,bin),scene=gltf.scene;scene.updateMatrixWorld(true);
  const bb=new THREE.Box3().setFromObject(scene),height=bb.max.y-bb.min.y,ground=bb.min.y,root=scene.getObjectByName('root');
  const bind=new Map();scene.traverse(n=>bind.set(n,{p:n.position.clone(),q:n.quaternion.clone(),s:n.scale.clone()}));
  const legs=getLegs(scene,height), metrics={};
  for(const a of doc.animations){if(!['walk','run','canter'].includes(a.name))continue;const clip=gltf.animations.find(c=>c.name==='walk'),baked=buildClip(scene,clip,a.name,p,bind,root,legs,height,ground,species);
   bin=inject(doc,bin,a,baked);metrics[a.name]=baked.metric;
  }
  const nativeIdle=gltf.animations.find(c=>c.name==='idle'),idle=buildIdleClip(scene,nativeIdle,p,bind,root,legs,height,ground,species);
  bin=inject(doc,bin,doc.animations.find(a=>a.name==='idle'),idle);metrics.idle=idle.metric;
  const tr=trotProfiles[species],trotProfile={...p,lower:species==='boar'?.160:species==='bear'?.066:p.lower,walk:tr[0],duty:tr[1],stride:tr[2],lift:tr[3],footfall:intermediateOffsets[species]??[0,.5,.5,0],bob:p.bob*1.32,roll:p.roll*(species==='camel'?1.35:species==='bear'?.92:.70),strideCap:1.04};
  const trot={name:'trot',channels:[],samplers:[]},bakedTrot=buildClip(scene,gltf.animations.find(c=>c.name==='walk'),'walk',trotProfile,bind,root,legs,height,ground,species);
  bin=inject(doc,bin,trot,bakedTrot);doc.animations.push(trot);metrics.trot=bakedTrot.metric;
  console.log(JSON.stringify({species,lod,metrics}));assert(bin.subarray(0,original.length).equals(original));
  doc.extras={...doc.extras,wendNaturalGait:1,wendContactGait:3,wendGaitContacts:Object.fromEntries(Object.entries(metrics).filter(([name])=>name!=='idle').map(([name,m])=>[name,{footfalls:m.footfalls,duty:m.duty,nominalSpeed:m.nominalSpeed}]))};
  if(!dry)fs.writeFileSync(outputDir?outputDir+'/'+species+'-'+lod+'.glb':file,pack(doc,bin));
 }
}
