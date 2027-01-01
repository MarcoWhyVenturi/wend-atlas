/** Geometry-facing wildlife quality gate: check actual skinned edges and hoof
 * plane orientation, not just bone trajectories or the lowest point. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const candidate=process.argv.find(a=>a.startsWith('--candidate='))?.slice(12)
const species=['horse','stag','wolf','boar','camel','bear','snowcat']
const caps={horse:[.007,.016],stag:[.020,.035],wolf:[.011,.018],boar:[.009,.010],camel:[.012,.018],bear:[.013,.020],snowcat:[.035,.030]}
const meshFile=(s,lod)=>candidate?candidate+'/'+s+'-'+lod+'.glb':new URL('../public/map/3d/rigged/'+s+'-'+lod+'.glb',import.meta.url)
function parse(b){const n=b.readUInt32LE(12),off=20+n,m=b.readUInt32LE(off);return {doc:JSON.parse(b.subarray(20,off)),bin:b.subarray(off+8,off+8+m)}}
async function load(doc,bin){
 const d=structuredClone(doc);delete d.materials;delete d.images;delete d.textures
 for(const m of d.meshes)for(const p of m.primitives)delete p.material
 const j=Buffer.from(JSON.stringify(d)),pad=(4-j.length%4)%4,header=Buffer.alloc(20),chunk=Buffer.alloc(8)
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+j.length+pad+bin.length,8);header.writeUInt32LE(j.length+pad,12);header.writeUInt32LE(0x4e4f534a,16)
 chunk.writeUInt32LE(bin.length);chunk.writeUInt32LE(0x004e4942,4)
 const all=Buffer.concat([header,j,Buffer.alloc(pad,32),chunk,bin]);return new GLTFLoader().parseAsync(all.buffer.slice(all.byteOffset,all.byteOffset+all.length),'')
}
const body=n=>/^(root|hips|spine|chest)/i.test(n),leg=n=>/^(front|rear|clavicle)/i.test(n)
function probe(mesh){
 const v=mesh.geometry.getAttribute('position'),i=mesh.geometry.getAttribute('skinIndex'),w=mesh.geometry.getAttribute('skinWeight'),idx=mesh.geometry.getIndex()
 const names=mesh.skeleton.bones.map(b=>b.name),domin=new Uint16Array(v.count),points=new Float64Array(v.count*3),p=new THREE.Vector3(),q=new THREE.Vector3()
 let hmin=Infinity,hmax=-Infinity
 for(let k=0;k<v.count;k++){
  let sum=0,max=-1,dom=0
  for(let a=0;a<4;a++){const joint=i.getComponent(k,a),weight=w.getComponent(k,a);assert(Number.isFinite(weight)&&weight>=0&&joint<names.length);sum+=weight;if(weight>max){max=weight;dom=joint}}
  assert(Math.abs(sum-1)<.003,'skin weights sum')
  domin[k]=dom;hmin=Math.min(hmin,v.getY(k));hmax=Math.max(hmax,v.getY(k))
 }
 assert(idx,'indexed source geometry')
 const edges=[],seen=new Set(),tol=Math.max((hmax-hmin)*.0005,1e-6)
 for(let k=0;k<idx.count;k+=3){
  const a=idx.getX(k),b=idx.getX(k+1),c=idx.getX(k+2)
  for(let [x,y] of [[a,b],[b,c],[c,a]]){
   if(x>y)[x,y]=[y,x];const id=x*v.count+y;if(seen.has(id))continue;seen.add(id)
   p.fromBufferAttribute(v,x);q.fromBufferAttribute(v,y);const d=p.distanceTo(q);if(d<tol)continue
   const nx=names[domin[x]],ny=names[domin[y]]
   edges.push({x:x*3,y:y*3,d,b:body(nx)||body(ny),l:leg(nx)||leg(ny)})
  }
 }
 return {mesh,edges,points,p}
}
function strain(ps){
 let nb=0,nl=0,badB=0,badL=0
 for(const {mesh,edges,points,p} of ps){
  const count=mesh.geometry.getAttribute('position').count
  for(let k=0;k<count;k++){mesh.getVertexPosition(k,p);points[k*3]=p.x;points[k*3+1]=p.y;points[k*3+2]=p.z}
  for(const e of edges){const ratio=Math.hypot(points[e.x]-points[e.y],points[e.x+1]-points[e.y+1],points[e.x+2]-points[e.y+2])/e.d;assert(Number.isFinite(ratio));const bad=ratio<.4||ratio>2.2;if(e.b){nb++;badB+=bad?1:0}if(e.l){nl++;badL+=bad?1:0}}
 }
 return {body:badB/nb,leg:badL/nl}
}
function hoofSamples(scene){
 const meshes=[];scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
 return ['front','rear'].flatMap(l=>['L','R'].map(side=>{
  const out=[],volume=[]
  for(const m of meshes){const p=m.geometry.getAttribute('position'),j=m.geometry.getAttribute('skinIndex'),w=m.geometry.getAttribute('skinWeight'),bones=m.skeleton.bones;
   const ids=new Set(bones.flatMap((b,i)=>new RegExp('^'+l+'(?:Foot|Toe)[._]?'+side+'$','i').test(b.name)?[i]:[])),list=[]
   let low=Infinity;for(let k=0;k<p.count;k++){let score=0;for(let a=0;a<4;a++)if(ids.has(j.getComponent(k,a)))score+=w.getComponent(k,a);if(score>.65){list.push(k);low=Math.min(low,p.getY(k))}}
   const selected=list.filter(k=>p.getY(k)<low+.015);if(selected.length)out.push({mesh:m,ids:selected});const shell=list.filter(k=>p.getY(k)<low+.09);if(shell.length)volume.push({mesh:m,ids:shell})
  }
  assert(out.reduce((n,s)=>n+s.ids.length,0)>12,'adequate source hoof plane vertices');return {sole:out,volume}
 }))
}
function hoofPlane(samples){
 const pts=[],p=new THREE.Vector3()
 for(const s of samples)for(const i of s.ids){s.mesh.getVertexPosition(i,p).applyMatrix4(s.mesh.matrixWorld);pts.push(p.clone())}
 const center=new THREE.Vector3();for(const v of pts)center.add(v);center.multiplyScalar(1/pts.length)
 let xx=0,xz=0,zz=0,xy=0,zy=0
 for(const v of pts){v.sub(center);xx+=v.x*v.x;xz+=v.x*v.z;zz+=v.z*v.z;xy+=v.x*v.y;zy+=v.z*v.y}
 const det=xx*zz-xz*xz;if(det<1e-12)return 90
 return THREE.MathUtils.radToDeg(Math.atan(Math.hypot((xy*zz-zy*xz)/det,(zy*xx-xy*xz)/det)))
}
function hoofClearance(hooves,phase,clip,lod){
 const p=new THREE.Vector3(),sets=hooves.map(h=>{const pts=[],box=new THREE.Box3();for(const s of h.volume)for(const i of s.ids){s.mesh.getVertexPosition(i,p).applyMatrix4(s.mesh.matrixWorld);box.expandByPoint(p);pts.push(p.clone())}return {pts,box}})
 for(let x=0;x<4;x++)for(let y=x+1;y<4;y++){const a=sets[x],b=sets[y],depth=new THREE.Vector3().copy(a.box.max).min(b.box.max).sub(new THREE.Vector3().copy(a.box.min).max(b.box.min));if(Math.min(depth.x,depth.y,depth.z)<=.015)continue
  let min=Infinity;for(const u of a.pts)for(const v of b.pts)min=Math.min(min,u.distanceTo(v))
  assert(min>.004,JSON.stringify({horse:lod,clip,phase,hooves:[x,y],severeOverlap:depth.toArray(),closestSurface:min}))
 }
}
for(const s of species){
 const {doc,bin}=parse(fs.readFileSync(meshFile(s,'study')));assert.equal(doc.extras?.wendAnatomicalSkin,1);const g=await load(doc,bin),scene=g.scene;scene.updateMatrixWorld(true)
 const ps=[];scene.traverse(o=>{if(o.isSkinnedMesh)ps.push(probe(o))});const mx=new THREE.AnimationMixer(scene),run=g.animations.find(a=>a.name==='run');assert(run)
 const action=mx.clipAction(run).play(),worst={body:0,leg:0}
 for(let f=0;f<24;f++){mx.setTime(f/24*run.duration);scene.updateMatrixWorld(true);const v=strain(ps);worst.body=Math.max(worst.body,v.body);worst.leg=Math.max(worst.leg,v.leg)}
 action.stop()
 assert(worst.body<caps[s][0]&&worst.leg<caps[s][1],JSON.stringify({species:s,excessiveSkinDeformation:worst,limits:caps[s]}))
 console.log(s,'skin strain',JSON.stringify(worst))
}
for(const lod of ['map','study']){
 const {doc,bin}=parse(fs.readFileSync(meshFile('horse',lod)));const g=await load(doc,bin),scene=g.scene;scene.updateMatrixWorld(true);const hs=hoofSamples(scene),mx=new THREE.AnimationMixer(scene)
 for(const name of ['walk','trot','run','canter']){
  const clip=g.animations.find(a=>a.name===name),contact=doc.extras.wendGaitContacts[name],angles=[],center=[];const ac=mx.clipAction(clip).play()
  for(let f=0;f<48;f++){const phase=f/48;mx.setTime(phase*clip.duration);scene.updateMatrixWorld(true);hoofClearance(hs,phase,name,lod)
   hs.forEach((h,i)=>{const u=((phase-contact.footfalls[i])%1+1)%1;if(u<contact.duty){const a=hoofPlane(h.sole);angles.push(a);if(u>contact.duty*.25&&u<contact.duty*.75)center.push(a)}})
  }
  ac.stop();const mean=angles.reduce((a,b)=>a+b,0)/angles.length,max=Math.max(...angles),mid=Math.max(...center)
  assert(mean<15&&max<30&&mid<22,JSON.stringify({horse:lod,clip:name,mean,max,mid}))
  console.log('horse',lod,name,'hoof plane angle',JSON.stringify({mean,max,mid}))
 }
}
console.log('Verified actual skin deformation and horse hoof support alignment.')
