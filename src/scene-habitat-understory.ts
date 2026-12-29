import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
type Biome='meadow'|'woodland'|'boreal-winter'
const rngFor=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
const TAU=Math.PI*2
function pigment(g:THREE.BufferGeometry,color:string){const n=g.getAttribute('position').count,c=new THREE.Color(color),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g}
function combine(parts:THREE.BufferGeometry[]){const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());return g}
function flower(petalColor:string){
 const pieces:THREE.BufferGeometry[]=[],r=rngFor(5671)
 const stem=new THREE.CylinderGeometry(.010,.016,.62,5);stem.translate(0,.31,0);pieces.push(pigment(stem,'#577044'));stem.dispose()
 for(let i=0;i<4;i++){
  const a=i*2.39,h=.16+i*.105,len=.17+r()*.06;const leaf=new THREE.SphereGeometry(1,5,3);leaf.scale(.043,.024,len*.54);leaf.rotateX(-.22);leaf.rotateY(a);leaf.translate(Math.sin(a)*len*.46,h,Math.cos(a)*len*.46);pieces.push(pigment(leaf,'#607847'));leaf.dispose()
 }
 for(let k=0;k<7;k++){
  const a=k*TAU/7,petal=new THREE.SphereGeometry(1,5,3);petal.scale(.068,.021,.126);petal.rotateY(a);petal.translate(Math.sin(a)*.102,.65+.008*Math.sin(k),Math.cos(a)*.102);pieces.push(pigment(petal,petalColor));petal.dispose()
 }
 const centre=new THREE.SphereGeometry(1,7,4);centre.scale(.066,.043,.066);centre.translate(0,.672,0);pieces.push(pigment(centre,'#b09240'));centre.dispose()
 return combine(pieces)
}
function fern(){
 const p:number[]=[],c:number[]=[];const r=rngFor(82731)
 const push=(a:THREE.Vector3,b:THREE.Vector3,d:THREE.Vector3,color:string)=>{const tint=new THREE.Color(color);for(const q of [a,b,d]){p.push(...q.toArray());c.push(tint.r,tint.g,tint.b)}}
 for(let i=0;i<6;i++){
  const a=i*TAU/6+.15*r(),direction=V(Math.cos(a),0,Math.sin(a)),side=V(-Math.sin(a),0,Math.cos(a)),length=.37+r()*.16;
  const point=(t:number)=>direction.clone().multiplyScalar(length*t).add(V(0,.47*Math.sin(t*1.6)*(1-.33*t),0));
  for(let k=1;k<=7;k++){
   const t=k/8,root=point(t),tip=point(t+.10),mid=root.clone().lerp(tip,.50),width=.08*Math.sin(t*Math.PI)*(.75+r()*.25)
   for(const sign of [-1,1]){
    const leaf=mid.clone().addScaledVector(side,sign*width).addScaledVector(direction,.018),ridge=mid.clone().add(V(0,.020,0));
    push(root,leaf,ridge,'#527347');push(leaf,tip,ridge,'#6d8c4f');push(root,ridge,tip,'#405c36')
   }
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
function mushroom(){
 const p:THREE.BufferGeometry[]=[],stem=new THREE.CylinderGeometry(.045,.058,.28,9);stem.translate(0,.14,0);p.push(pigment(stem,'#cabd97'));stem.dispose()
 const cap=new THREE.SphereGeometry(1,10,6,0,TAU,0,Math.PI*.61);cap.scale(.19,.115,.19);cap.translate(0,.28,0);p.push(pigment(cap,'#897343'));cap.dispose()
 const under=new THREE.CylinderGeometry(.18,.14,.025,10);under.translate(0,.255,0);p.push(pigment(under,'#c4b28c'));under.dispose()
 return combine(p)
}
function winterTwigs(){
 const p:THREE.BufferGeometry[]=[]
 for(let i=0;i<5;i++){const a=i*2.4,tip=V(Math.cos(a)*.15,.42+i*.04,Math.sin(a)*.15),start=V(0,0,0),d=tip.clone().sub(start),g=new THREE.CylinderGeometry(.004,.012,d.length(),5);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate(tip.x/2,tip.y/2,tip.z/2);p.push(pigment(g,'#746d52'));g.dispose()}
 return combine(p)
}
/** The same true plant shapes are also used as sparse close-map flora. */
export function createRegionalUnderstoryModels(){return [flower('#e2d9b0'),flower('#b3a0c9'),fern(),winterTwigs()]}
/** Close habitat microflora: true instanced plant shapes; no card textures,
 * no named species introduced into canon. Central hoof space stays clear. */
export function createHabitatUnderstory(radius:number,biome:Biome,height:(x:number,z:number)=>number){
 const r=rngFor(83721),group=new THREE.Group(),dummy=new THREE.Object3D(),wind={value:0};
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,side:THREE.DoubleSide})
 material.onBeforeCompile=shader=>{shader.uniforms.understoryWind=wind;shader.vertexShader='uniform float understoryWind;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float phase=instanceMatrix[3].x*5.4+instanceMatrix[3].z*3.1;
 transformed.x+=sin(understoryWind*1.1+phase)*position.y*position.y*.045;
 transformed.z+=cos(understoryWind*.8+phase)*position.y*.025;
 #endif`)}
 const models=biome==='meadow'?[flower('#e2d9b0'),flower('#b3a0c9')]:biome==='woodland'?[fern(),mushroom()]:[winterTwigs()]
 const counts=biome==='meadow'?[160,75]:biome==='woodland'?[88,44]:[72]
 const meshes:THREE.InstancedMesh[]=[]
 models.forEach((g,i)=>{
  const mesh=new THREE.InstancedMesh(g,material,counts[i]);mesh.name='Habitat · actual native understory'
  for(let k=0;k<mesh.count;k++){const cluster=Math.floor(k/5),a=cluster*2.399+r()*.32,d=radius*(1.19+4.05*r()),x=Math.cos(a)*d,z=Math.sin(a)*d;
   const scale=radius*(.095+r()*.13)*(biome==='woodland'&&i===0?1.50:1);
   dummy.position.set(x,height(x,z)+radius*.001,z);dummy.scale.setScalar(scale);dummy.rotation.set(0,r()*TAU,0);dummy.updateMatrix();mesh.setMatrixAt(k,dummy.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);meshes.push(mesh)
 })
 return {group,count:counts.reduce((a,b)=>a+b,0),update(t:number){wind.value=t},dispose(){group.removeFromParent();meshes.forEach(m=>m.dispose());models.forEach(g=>g.dispose());material.dispose()}}
}
