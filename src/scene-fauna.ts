import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import {faunaProfiles,type LandFaunaSpecies} from './scene-fauna-motion'

/** Skinned PBR wildlife, optimized in Blender from CC0 Grab3D source assets.
 * See docs/FAUNA-ASSET-PROVENANCE.md. Map loads the 10k-triangle LOD; inspection
 * loads the 50k LOD independently. Original 2D mode and low-detail stand-ins
 * remain functional even when a GLB cannot be fetched. */
export type FaunaSpecies=LandFaunaSpecies|'hawk'|'raven'|'gull'
export const isAvian=(s:FaunaSpecies)=>s==='hawk'||s==='raven'||s==='gull'
export type FaunaQuality='map'|'study'
export type FaunaClip='walk'|'run'|'idle'|'canter'|'trot'|'look-around'|'howl'|'jump'|'browse'|'sniff'
type Loaded={gltf:GLTF;buffer:ArrayBuffer}
const cache=new Map<string,Loaded>(),pending=new Map<string,Promise<Loaded|null>>(),failed=new Set<string>()
const key=(s:FaunaSpecies,q:FaunaQuality)=>s+'-'+q
export function faunaReady(s:FaunaSpecies,q:FaunaQuality){return cache.has(key(s,q))}
export function faunaFailed(s:FaunaSpecies,q:FaunaQuality){return failed.has(key(s,q))}
export function preloadFauna(s:FaunaSpecies,q:FaunaQuality):Promise<Loaded|null>{
 const k=key(s,q),hit=cache.get(k);if(hit)return Promise.resolve(hit);const inflight=pending.get(k);if(inflight)return inflight
 const url=new URL('map/3d/rigged/'+k+'.glb',document.baseURI).href
 const task=fetch(url).then(r=>{if(!r.ok)throw Error('Fauna '+r.status);return r.arrayBuffer()}).then(async buffer=>{
   const gltf=await new GLTFLoader().parseAsync(buffer,url.substring(0,url.lastIndexOf('/')+1));const source={gltf,buffer};cache.set(k,source);return source
 }).catch(e=>{console.warn('WEND fauna fallback',k,e);failed.add(k);return null}).finally(()=>pending.delete(k));pending.set(k,task);return task
}
export function getFaunaSource(s:FaunaSpecies,q:FaunaQuality){return cache.get(key(s,q))}
export function createRiggedFauna(s:FaunaSpecies,index:number,q:FaunaQuality='map'){
 const source=cache.get(key(s,q));if(!source)return null
 const model=clone(source.gltf.scene) as THREE.Group,root=new THREE.Group(),bones:THREE.Bone[]=[],materials:THREE.Material[]=[]
 const avian=isAvian(s),naturalGait=Boolean(source.gltf.parser.json.extras?.wendNaturalGait);model.updateMatrixWorld(true)
 const rawBounds=new THREE.Box3().setFromObject(model),rawHeight=Math.max(.01,rawBounds.max.y-rawBounds.min.y)
 // World scale is deliberately independent from the studio viewer. At a
 // close map zoom, deer/horse should be visibly shorter than nearby trees.
 const targetHeight=avian?.18:faunaProfiles[s as LandFaunaSpecies].height
 const scale=avian?.40:q==='map'?targetHeight/rawHeight:s==='horse'?.42:s==='stag'?.35:.40
 model.scale.setScalar(scale);model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model)
 model.position.y=-bounds.min.y;const baseY=model.position.y;root.add(model);root.name='WEND '+s;root.userData.riggedFauna=s;root.userData.faunaLOD=q;if(q==='map'&&!avian)root.userData.nominalMapHeight=targetHeight
 const palette=s==='horse'?['#f5e6d5','#e5d0b6','#d1c5bd','#f3eee7']:s==='stag'?['#fff3e2','#e8d7c6','#f3eee4']:s==='wolf'?['#f0f0e9','#e3ddd4','#ffffff']:['#ffffff','#e8dfd3','#f2ede6']
 model.traverse(o=>{if(o instanceof THREE.Bone)bones.push(o);if(o instanceof THREE.SkinnedMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;const adapt=(source:THREE.Material)=>{const m=source.clone() as THREE.MeshStandardMaterial;m.roughness=avian?Math.max(.48,m.roughness):.78;m.metalness=0;m.side=THREE.DoubleSide;if(!avian)m.color.set(q==='study'&&index===0?(s==='horse'?'#e7dfd6':s==='wolf'?'#e5e6dd':s==='snowcat'?'#f1eee5':'#ffffff'):palette[index%palette.length]);if(!avian&&m.map&&m.map.anisotropy<4){m.map.anisotropy=4;m.map.needsUpdate=true}materials.push(m);return m};o.material=Array.isArray(o.material)?o.material.map(adapt):adapt(o.material)}})
 // Sample real skinned sole vertices, not invisible helper pivots. This keeps
 // walk/idle/browsing planted and prevents ground penetration during a run.
 const footSamples:{mesh:THREE.SkinnedMesh;ids:number[]}[]=[];model.traverse(o=>{if(o instanceof THREE.SkinnedMesh){const a=o.geometry.getAttribute('position'),low=o.geometry.boundingBox??(o.geometry.computeBoundingBox(),o.geometry.boundingBox!),c:number[]=[];for(let i=0;i<a.count;i++)if(a.getY(i)<low.min.y+.065)c.push(i);const n=Math.min(q==='map'?32:72,c.length);footSamples.push({mesh:o,ids:Array.from({length:n},(_,i)=>c[Math.floor(i*c.length/n)])})}});const groundInverse=new THREE.Matrix4(),footV=new THREE.Vector3();
 function plant(){if(avian&&['fly','glide','bank turn','take off','land','flap wings'].includes(selected)){model.position.y=baseY;root.userData.groundError=0;return}model.position.y=baseY;root.updateWorldMatrix(true,false);root.updateMatrixWorld(true);groundInverse.copy(root.matrixWorld).invert();let min=Infinity;for(const sample of footSamples){const mat=new THREE.Matrix4().multiplyMatrices(groundInverse,sample.mesh.matrixWorld);for(const i of sample.ids){sample.mesh.getVertexPosition(i,footV).applyMatrix4(mat);min=Math.min(min,footV.y)}}if(Number.isFinite(min)){const onGround=!['run','canter','jump','pounce'].includes(selected)&&!(selected==='trot'&&!avian&&s!=='bear'&&s!=='camel');const correction=onGround?min:Math.min(0,min);model.position.y=baseY-THREE.MathUtils.clamp(correction,-.18,.18);root.userData.groundError=Number((min-(baseY-model.position.y)).toFixed(4));model.updateMatrixWorld(true)}}

 // Study-only, geometry-bound sole probes for contact occlusion. Use vertices
 // influenced by each individual toe/ankle rather than the projection of the
 // helper bone or one lowest vertex anywhere on the model.
 const studyContacts:{mesh:THREE.SkinnedMesh;ids:number[]}[][]=[];
 if(q==='study'&&!avian){
  root.updateMatrixWorld(true);
  for(const toeName of ['frontToeL','frontToeR','rearToeL','rearToeR']){
   const toe=model.getObjectByName(toeName),contact:{mesh:THREE.SkinnedMesh;ids:number[]}[]=[];
   if(toe){const distal=new Set([toe,toe.parent,toe.parent?.parent]);model.traverse(o=>{if(o instanceof THREE.SkinnedMesh){
    const skin=o.geometry.getAttribute('skinIndex'),weight=o.geometry.getAttribute('skinWeight');if(!skin||!weight)return;
    const ids=new Set(o.skeleton.bones.flatMap((b,i)=>distal.has(b)?[i]:[])),c:{i:number;y:number}[]=[],v=new THREE.Vector3();
    for(let i=0;i<skin.count;i++){let w=0;for(let k=0;k<4;k++)if(ids.has(skin.getComponent(i,k)))w+=weight.getComponent(i,k);if(w<.55)continue;o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);c.push({i,y:v.y})}
    if(!c.length)return;const low=Math.min(...c.map(a=>a.y)),foot=c.filter(a=>a.y<=low+rawHeight*scale*.045).sort((a,b)=>a.y-b.y),n=Math.min(18,foot.length);
    if(n)contact.push({mesh:o,ids:Array.from({length:n},(_,i)=>foot[Math.floor(i*foot.length/n)].i)})
   }})}
   studyContacts.push(contact)
  }
 }
 function sampleLandContacts(){
  if(!studyContacts.length)return [];
  root.updateWorldMatrix(true,true);
  const points:THREE.Vector3[]=[],v=new THREE.Vector3(),tol=rawHeight*scale*.025;
  for(const group of studyContacts){
   let low=Infinity;const candidates:THREE.Vector3[]=[];
   for(const sample of group)for(const i of sample.ids){sample.mesh.getVertexPosition(i,v).applyMatrix4(sample.mesh.matrixWorld);low=Math.min(low,v.y);candidates.push(v.clone())}
   if(!candidates.length)continue;const p=new THREE.Vector3();let n=0;
   for(const c of candidates)if(c.y<=low+tol){p.add(c);n++}
   p.multiplyScalar(1/Math.max(1,n));p.y=low;points.push(p)
  }
  return points
 }

 const mixer=new THREE.AnimationMixer(model),clips=source.gltf.animations.map(sourceClip=>{const clip=sourceClip.clone();for(const tr of clip.tracks){if((/^root\.position$/i.test(tr.name)&&!(!avian&&['walk','trot','run','canter','idle'].includes(clip.name.toLowerCase())&&naturalGait))||(avian&&s==='raven'&&/^hips\.position$/i.test(tr.name))){const bone=model.getObjectByName(tr.name.slice(0,-9))??model.getObjectByName('root');if(bone)for(let k=0;k<tr.values.length;k+=3){tr.values[k]=bone.position.x;tr.values[k+2]=bone.position.z}}}return clip}),actions=new Map<string,THREE.AnimationAction>()
 for(const clip of clips){const a=mixer.clipAction(clip);a.setLoop(THREE.LoopRepeat,Infinity);actions.set(clip.name.toLowerCase(),a)}
 let selected=avian?'fly':'walk',last=0,transition=0,clockOffset=index*.07,mapPhase=index*.071;const choose=(n:string)=>actions.has(n)?n:(actions.has('walk')?'walk':clips[0].name.toLowerCase())
 let action=actions.get(choose(selected))!;action.play();action.setEffectiveWeight(1)
 // The baked footfall table is tied to each GLB. At a gait change choose the
 // nearest actual support configuration, not merely the same percentage of
 // two different cycles (which otherwise blends a loaded hoof into swing).
 const contacts=source.gltf.parser.json.extras?.wendGaitContacts as Record<string,{duty:number;footfalls:number[]}>|undefined
 const loopPhase=(v:number)=>((v%1)+1)%1
 function matchLandPhase(a:string,b:string,phase:number){
  const from=contacts?.[a],to=contacts?.[b];if(!from||!to)return phase
  const status=(p:number,d:{duty:number;footfalls:number[]})=>d.footfalls.map(x=>loopPhase(p-x))
  const old=status(phase,from);let best=phase,min=Infinity
  for(let i=0;i<48;i++){const test=i/48,now=status(test,to),score=old.reduce((sum,u,j)=>{
    const v=now[j],on=u<from.duty,nextOn=v<to.duty
    const travel=on?u/from.duty:(u-from.duty)/(1-from.duty),arrival=nextOn?v/to.duty:(v-to.duty)/(1-to.duty)
    return sum+(on===nextOn?Math.abs(travel-arrival)*.28:1.0)
  },0)+Math.abs(loopPhase(test-phase+.5)-.5)*.26
  if(score<min){min=score;best=test}}
  return best
 }

 function setClip(n:string,fade=.24){n=choose(n);if(n===selected)return;const next=actions.get(n)!,priorDuration=action.getClip().duration,phase=((action.time%priorDuration)+priorDuration)%priorDuration/priorDuration;next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();if(!avian&&['walk','trot','run','canter'].includes(n)&&['walk','trot','run','canter'].includes(selected))next.time=matchLandPhase(selected,n,phase)*next.getClip().duration;if(fade>0)next.crossFadeFrom(action,fade,false);else action.stop();action=next;selected=n;transition=fade;clockOffset=-last;mapPhase=next.time}
 // Animation clocks are independent per individual; direct sampling remains
 // deterministic for gallery replay, while strategy movement uses clip changes.
 function animate(t:number,phase=0,requested?:string,rate=1){
   if(requested)setClip(requested,avian?(q==='study'?0:.28):.38)
   const dt=t-last;if(dt<0)clockOffset=-t;last=t
   // Both gallery and map share the dt-based locomotion clock, allowing
   // seamless clip changes while the map uses pace from actual travel.
   if(!avian){
     const pace=THREE.MathUtils.clamp(rate,.035,1.67),elapsed=dt<0?0:Math.min(dt,2.0)
     action.setEffectiveTimeScale(pace)
     if(dt>=0&&dt<.25&&transition>0){mixer.update(elapsed);transition=Math.max(0,transition-elapsed);mapPhase=action.time}
     else{if(dt<0)mapPhase=q==='study'?t*pace:index*.07;else mapPhase+=elapsed*pace;for(const a of actions.values())if(a!==action)a.stop();action.play();action.setEffectiveWeight(1);const dur=action.getClip().duration;action.time=((mapPhase%dur)+dur)%dur;mixer.update(0);transition=0}
     root.userData.mapGait=selected;root.userData.mapPace=pace;root.userData.naturalGait=naturalGait;plant();return
   }
   // Preserve the exact airborne clip clock through the end of a crossfade.
   // Jumping to a separate global phase here used to snap the wing pose.
   const elapsed=dt<0?0:Math.min(dt,2);
   if(dt>=0&&dt<.25&&transition>0){mixer.update(elapsed);transition=Math.max(0,transition-elapsed);mapPhase=action.time}
   else{if(dt<0)mapPhase=q==='study'?t:index*.071;else mapPhase+=elapsed;for(const a of actions.values())if(a!==action)a.stop();action.play();action.setEffectiveWeight(1);const dur=action.getClip().duration;action.time=((mapPhase%dur)+dur)%dur;mixer.update(0);transition=0}plant()
 }
 animate(0,index*.37)
 return {root,legs:[],tail:new THREE.Group(),animate,bones,sampleLandContacts,clips:clips.map(c=>c.name.toLowerCase()),setClip,dispose:()=>{mixer.stopAllAction();mixer.uncacheRoot(model);materials.forEach(m=>m.dispose())}}
}
