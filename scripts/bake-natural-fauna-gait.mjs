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
 boar:{walk:.89,duty:.69,stride:.34,lift:.036,footfall:[0,.50,.70,.20],roll:.027,bob:.009,shift:.008,lower:.100,head:.013,tail:.030,run:.54,runOffsets:[-.02,.02,.04,-.02],runBob:.66},
 camel:{walk:1.40,duty:.66,stride:.46,lift:.075,footfall:[0,.50,.92,.42],roll:.052,bob:.011,shift:.014,lower:.041,head:.030,tail:.035,run:.70,runOffsets:[.00,.035,.09,-.05],runBob:.70},
 bear:{walk:1.35,duty:.73,stride:.34,lift:.034,footfall:[0,.50,.72,.22],roll:.043,bob:.013,shift:.014,lower:.054,head:.025,tail:.015,run:.68,runOffsets:[.00,.035,.02,-.04],runBob:.64},
 snowcat:{walk:1.28,duty:.73,stride:.43,lift:.043,footfall:[0,.50,.78,.28],roll:.022,bob:.008,shift:.006,lower:.040,head:.012,tail:.105,run:.60,runOffsets:[-.02,.02,-.035,.035],runBob:.80}
};
// Contact-order profiles (LF, RF, LH, RH). These are authored approximations
// of observed biological gaits, not a claim of motion-capture from the animals.
// Slow canids/felids register the rear paw in the preceding front track.
// Bears run-walk at intermediate speed; camels pace; both need lateral sway.
// Fast horses and deer use transverse gallop, felids and wolves rotary gallop.
const trotProfiles={horse:[.65,.46,.59,.112],stag:[.63,.45,.51,.12],wolf:[.62,.47,.61,.088],boar:[.54,.48,.45,.060],camel:[.86,.47,.63,.102],bear:[.82,.62,.48,.057],snowcat:[.70,.47,.58,.082]};
const intermediateOffsets={camel:[0,.5,.94,.44],bear:[0,.5,.72,.22]};
const fastProfiles={
 horse:{duty:.32,footfall:[.35,.46,.0,.13],stride:.67,lift:.22,lower:.055,pitch:.065,spine:.026,bob:.045},
 stag:{duty:.30,footfall:[.32,.46,0,.12],stride:.59,lift:.23,lower:.050,pitch:.065,spine:.065,bob:.052},
 wolf:{duty:.30,footfall:[.42,.29,0,.13],stride:.72,lift:.17,lower:.030,pitch:.055,spine:.15,bob:.053},
 boar:{duty:.37,footfall:[.34,.45,0,.13],stride:.55,lift:.11,lower:.105,pitch:.036,spine:.043,bob:.036},
 camel:{duty:.34,footfall:[.36,.48,0,.16],stride:.74,lift:.19,lower:.052,pitch:.037,spine:.029,bob:.045},
 bear:{duty:.43,footfall:[.35,.45,0,.11],stride:.63,lift:.105,lower:.075,pitch:.042,spine:.07,bob:.032},
 snowcat:{duty:.27,footfall:[.50,.36,0,.14],stride:.63,lift:.20,lower:.065,pitch:.064,spine:.24,bob:.050}
};
const canterProfile={duty:.39,footfall:[.23,.45,.23,0],stride:.60,lift:.15,lower:.033,pitch:.063,spine:.035,bob:.035};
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
function ccd(leg,target,original,height){
 const p=V(),e=V(),a=V(),b=V(),axis=V(),q=Q(),parent=Q(),delta=Q(),base=Q();
 // Prefer the major bending joints over delicate toe links. Absolute rotation
 // bounds preserve the native knee/hock bend and prevent a folded-back joint.
 const use=leg.chain;
 for(let pass=0;pass<10;pass++){
  if(leg.toe.getWorldPosition(e).distanceTo(target)<height*.002)break;
  for(const joint of use){
   joint.getWorldPosition(p);leg.toe.getWorldPosition(e);a.copy(e).sub(p);b.copy(target).sub(p);
   if(a.lengthSq()<1e-9||b.lengthSq()<1e-9)continue;a.normalize();b.normalize();
   let angle=Math.acos(clamp(a.dot(b),-1,1));if(angle<1e-5)continue;
   axis.crossVectors(a,b);if(axis.lengthSq()<1e-8)continue;axis.normalize();
   // Avoid twisting hoof/paw joints sideways with aggressive 3D adjustments.
   joint.parent.getWorldQuaternion(parent).invert();axis.applyQuaternion(parent);
   delta.setFromAxisAngle(axis,Math.min(angle*.8,.20));q.copy(joint.quaternion).premultiply(delta).normalize();
   base.copy(original.get(joint));const total=base.angleTo(q),limit=/Foot|Leg[LR]_0[456]|Horselink/i.test(joint.name)?.46:.88;if(total>limit)q.copy(base).slerp(q,limit/total);
   joint.quaternion.copy(q);joint.updateMatrixWorld(true);
  }
 }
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
 const duration=walk?p.walk:canter?p.canter:p.run,frames=60;
 const cfg=fast?{...p,...(canter?canterProfile:fastProfiles[species])}:p;
 const tracks=sampler.items.map(x=>({...x,values:[]}));
 // Record every authored channel and any limb joint that IK adjusts.
 for(const leg of legs)for(const node of leg.chain)if(!tracks.some(x=>x.node===node&&x.property==='quaternion'))tracks.push({node,property:'quaternion',values:[]});
 const stride=Math.min(cfg.stride*height,...info.map(f=>f.sweep*(cfg.strideCap??(fast?1.48:.96))));
 const metric={duration,nominalSpeed:stride/(cfg.duty*duration*height),footfalls:cfg.footfall,duty:cfg.duty,sourceDuty:info.map(a=>+a.duty.toFixed(3)),stride:+(stride/height).toFixed(3),support:[],swing:[],suspension:[]};
 // Bind-world distal references keep the digit facing the ground instead of
 // following a rotated source quaternion when the leg is fully loaded.
 sampler.reset();scene.updateMatrixWorld(true);
 const toeBase=legs.map(leg=>leg.toe.getWorldQuaternion(Q()));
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
  scene.updateMatrixWorld(true);
  const shift=(left-right)*.5,grounded=states.some(u=>u<cfg.duty);
  // Air phase: rise smoothly away from the nearest contact boundary.  During
  // stance the loaded hip/shoulder compresses and advances over the contact.
  const air=grounded?0:Math.min(...states.map(u=>Math.min(u-cfg.duty,1-u)));
  const elevation=cfg.bob*height*(fast?Math.min(1,air/.085):Math.min(1,air/.010))+(air>0&&!fast?.012*height*Math.min(1,air/.008):0);
  const nativeY=root.getWorldPosition(V()).y;
  const bodyY=fast?rootAvg-height*cfg.lower+elevation+(nativeY-rootAvg)*.26-.013*height*Math.min(1.5,fore+hind):
     rootAvg-height*cfg.lower+Math.cos(phase*TAU*2+.3)*height*cfg.bob+elevation;
  translateWorld(root,V(shift*cfg.shift*height,bodyY-root.getWorldPosition(V()).y,0));
  worldRotate(root,V(0,0,1),-shift*cfg.roll*(fast?.64:1));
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
  legs.forEach((leg,i)=>{
   const u=states[i],f=info[i],isStance=u<cfg.duty,swing=clamp((u-cfg.duty)/(1-cfg.duty),0,1);
   const v=-(1-cfg.duty)/cfg.duty;
   const h=swing*swing*(3-2*swing)+v*(2*swing*swing*swing-3*swing*swing+swing);
   const z=f.center+stride*(isStance?.5-u/cfg.duty:-.5+h);
   // Toe clearance is highest in early recovery, with a relaxed reach and
   // a low approach to the floor. No instant half-cycle direction reversal.
   const clearance=Math.sin(Math.PI*swing)**2*(1+.30*Math.cos(Math.PI*swing));
   const lift=isStance?0:height*cfg.lift*clearance+elevation*(fast?.44:.92);
   const desiredY=ground+lift;
   const original=new Map(leg.chain.map(j=>[j,j.quaternion.clone()]));
   const loaded=isStance?Math.sin(Math.PI*u/cfg.duty)**.65:0;
   for(let pass=0;pass<6;pass++){
    const now=leg.toe.getWorldPosition(V()),correction=desiredY-sole(leg);
    ccd(leg,V(f.x,now.y+correction,z),original,height);
    // The toe pivot itself has no downstream endpoint; orient it after CCD.
    // Loaded paw/hoof needs a stable contact angle. Blend from the native
    // recovery pose at both ends of stance, so the heel can release naturally.
    if(loaded>0){
     const local=leg.toe.parent.getWorldQuaternion(Q()).invert().multiply(toeBase[i]);
     leg.toe.quaternion.slerp(local,loaded*.22).normalize();leg.toe.updateMatrixWorld(true);
    }
   }
   const pos=leg.toe.getWorldPosition(V()),actual=sole(leg);
   samples[i].push({phase,u,stance:isStance,sole:(actual-ground)/height,z:pos.z/height,target:z/height,lift:lift/height});
  });
  if(!grounded)metric.suspension.push({phase,min:Math.min(...samples.map(a=>a.at(-1).sole))});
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
 const samples=[];
 for(let frame=0;frame<frames;frame++){
  const phase=frame/frames;sampler.reset();sampler.apply(phase*clip.duration);
  root.position.x=bind.get(root).p.x;root.position.z=bind.get(root).p.z;scene.updateMatrixWorld(true);
  const nativeY=root.getWorldPosition(V()).y,breath=Math.sin(phase*TAU)*.004*height,lower=Math.max(.018,p.lower*.65)*height;
  translateWorld(root,V(Math.sin(phase*TAU-.7)*p.shift*.34*height,(avgY-nativeY)*.38-lower+breath,0));
  if(species==='snowcat')trailSnowcatTail(scene,phase,false);
  // The native head, ears and jaw clips are sampled at their original
  // normalized phase. Only the foot chains are inverse-kinematically planted.
  legs.forEach((leg,i)=>{
   const original=new Map(leg.chain.map(j=>[j,j.quaternion.clone()])),anchor=anchors[i];
   for(let pass=0;pass<6;pass++){
    const now=leg.toe.getWorldPosition(V());ccd(leg,V(anchor.x,now.y+ground-sole(leg),anchor.z),original,height);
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
  const tr=trotProfiles[species],trotProfile={...p,walk:tr[0],duty:tr[1],stride:tr[2],lift:tr[3],footfall:intermediateOffsets[species]??[0,.5,.5,0],bob:p.bob*1.32,roll:p.roll*(species==='camel'?1.35:species==='bear'?.92:.70),strideCap:1.04};
  const trot={name:'trot',channels:[],samplers:[]},bakedTrot=buildClip(scene,gltf.animations.find(c=>c.name==='walk'),'walk',trotProfile,bind,root,legs,height,ground,species);
  bin=inject(doc,bin,trot,bakedTrot);doc.animations.push(trot);metrics.trot=bakedTrot.metric;
  console.log(JSON.stringify({species,lod,metrics}));assert(bin.subarray(0,original.length).equals(original));
  doc.extras={...doc.extras,wendNaturalGait:1,wendContactGait:2,wendGaitContacts:Object.fromEntries(Object.entries(metrics).filter(([name])=>name!=='idle').map(([name,m])=>[name,{footfalls:m.footfalls,duty:m.duty,nominalSpeed:m.nominalSpeed}]))};
  if(!dry)fs.writeFileSync(file,pack(doc,bin));
 }
}
