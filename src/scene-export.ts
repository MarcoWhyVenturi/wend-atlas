import * as THREE from 'three'
export type StudyExport={buffer:ArrayBuffer;tracks:number}
/** Freeze the actual displayed geometry and sample its articulated transforms.
 * Runtime procedural deformation (e.g. cloth vertices) is a still pose in GLB;
 * no unrelated terrain assets, camera, lights or application state are exported. */
export async function exportStudy(model:THREE.Group,animate:((t:number)=>void)|null,currentTime:number):Promise<StudyExport>{
 const src:THREE.Object3D[]=[];model.traverse(o=>src.push(o))
 const saved=src.map(o=>({p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}))
 const restore=()=>{if(animate)animate(currentTime);src.forEach((o,i)=>{o.position.copy(saved[i].p);o.quaternion.copy(saved[i].q);o.scale.copy(saved[i].s)});model.updateMatrixWorld(true)}
 let copy:THREE.Group|null=null;const copied:THREE.Object3D[]=[];const ownedGeometries:THREE.BufferGeometry[]=[]
 const clips:THREE.AnimationClip[]=[]
 try{
   if(animate)animate(0)
   copy=model.clone(true);copy.traverse(o=>{const i=copied.length;copied.push(o);o.name=(o.name||'part').replace(/[^a-zA-Z0-9_-]/g,'-')+'-'+i
     if(o instanceof THREE.Mesh){o.geometry=o.geometry.clone();ownedGeometries.push(o.geometry)}
   })
   if(animate){
     const duration=3,fps=24,n=duration*fps,times=Array.from({length:n+1},(_,i)=>i/fps)
     const samples=src.map(()=>({positions:[] as number[],quaternions:[] as number[],scales:[] as number[]}))
     for(const t of times){animate(t);src.forEach((o,i)=>{const s=samples[i],q=o.quaternion;const prev=s.quaternions.length-4,sign=prev>=0&&(s.quaternions[prev]*q.x+s.quaternions[prev+1]*q.y+s.quaternions[prev+2]*q.z+s.quaternions[prev+3]*q.w)<0?-1:1;s.positions.push(o.position.x,o.position.y,o.position.z);s.quaternions.push(q.x*sign,q.y*sign,q.z*sign,q.w*sign);s.scales.push(o.scale.x,o.scale.y,o.scale.z)})}
     const tracks:THREE.KeyframeTrack[]=[]
     const changes=(a:number[],stride:number)=>a.some((v,i)=>i>=stride&&Math.abs(v-a[i%stride])>1e-5)
     for(const [i,s] of samples.entries()){
       const name=copied[i].name
       if(changes(s.positions,3))tracks.push(new THREE.VectorKeyframeTrack(name+'.position',times,s.positions))
       if(changes(s.quaternions,4))tracks.push(new THREE.QuaternionKeyframeTrack(name+'.quaternion',times,s.quaternions))
       if(changes(s.scales,3))tracks.push(new THREE.VectorKeyframeTrack(name+'.scale',times,s.scales))
     }
     if(tracks.length)clips.push(new THREE.AnimationClip('WEND articulation study',duration,tracks))
   }
 }finally{restore()}
 if(!copy)throw Error('No model')
 try{
   const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js')
   const output=await new GLTFExporter().parseAsync(copy,{binary:true,animations:clips,onlyVisible:true,maxTextureSize:1024,trs:true})
   if(!(output instanceof ArrayBuffer)||output.byteLength<20)throw Error('Binary glTF export failed')
   return {buffer:output,tracks:clips[0]?.tracks.length??0}
 }finally{ownedGeometries.forEach(g=>g.dispose())}
}
