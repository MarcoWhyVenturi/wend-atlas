import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import * as THREE from 'three'
// Run the actual production helper, not a second hand-written implementation.
const code=ts.transpileModule(fs.readFileSync('src/scene-static-batches.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
  .replace("'three'","'"+import.meta.resolve('three')+"'")
  .replace("'three/addons/utils/BufferGeometryUtils.js'","'"+import.meta.resolve('three/addons/utils/BufferGeometryUtils.js')+"'")
  .replace('"three"','"'+import.meta.resolve('three')+'"')
  .replace('"three/addons/utils/BufferGeometryUtils.js"','"'+import.meta.resolve('three/addons/utils/BufferGeometryUtils.js')+'"')
const {batchStaticChildren,countMeshPrimitives}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const root=new THREE.Group(),oak=new THREE.MeshStandardMaterial(),iron=new THREE.MeshStandardMaterial(),transparent=new THREE.MeshStandardMaterial({transparent:true})
const box=new THREE.BoxGeometry(1,1,1),ring=new THREE.TorusGeometry(.5,.1,8,12),sphere=new THREE.SphereGeometry(.1,8,6)
const mesh=(geometry,material,x,y,z,rx,ry,rz,sx,sy,sz)=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);m.updateMatrix();return m}
const a=mesh(box,oak,.1,.2,.3,.2,.3,.4,.4,.05,.2),b=mesh(ring,oak,-.2,.1,0,.1,.8,.2,.6,.4,.8),c=mesh(box,iron,.4,.1,0,0,.3,.2,1,.2,.1)
const t=mesh(box,transparent,0,0,0,0,0,0,1,1,1)
const wheel=new THREE.Group();wheel.position.set(.08,.06,.08);wheel.rotation.x=.8;wheel.add(mesh(ring,oak,0,0,0,0,Math.PI/2,0,1,1,1),mesh(sphere,oak,.01,.02,.03,0,0,0,.1,.2,.3));root.add(a,b,c,t,wheel)
function expanded(g,k){const attr=g.getAttribute(k),out=[];for(let i=0;i<(g.index?.count??attr.count);i++){const at=g.index?g.index.getX(i):i;for(let j=0;j<attr.itemSize;j++)out.push(attr.array[at*attr.itemSize+j])}return out}
const expected=(items)=>{const parts=items.map(m=>m.geometry.clone().applyMatrix4(m.matrix));const result=Object.fromEntries(['position','normal','uv'].map(k=>[k,parts.flatMap(g=>expanded(g,k))]));parts.forEach(g=>g.dispose());return result}
const source=countMeshPrimitives(root),priorBox=Array.from(box.attributes.position.array),priorIndex=Array.from(box.index.array),bodyExpected=expected([a,b]),wheelExpected=expected(wheel.children)
const bodyOut=batchStaticChildren(root);assert.equal(bodyOut.length,1);assert.equal(root.children.includes(wheel),true);assert.equal(root.children.includes(c),true);assert.equal(root.children.includes(t),true);assert.equal(wheel.children.length,2)
const wheelOut=batchStaticChildren(wheel);assert.equal(wheelOut.length,1);assert.equal(wheel.rotation.x,.8)
for(const k of ['position','normal','uv']){assert.deepEqual(expanded(bodyOut[0],k),bodyExpected[k]);assert.deepEqual(expanded(wheelOut[0],k),wheelExpected[k])}
const after=countMeshPrimitives(root);assert.equal(after.triangles,source.triangles);assert.equal(after.meshes,source.meshes-2);assert.deepEqual(Array.from(box.attributes.position.array),priorBox);assert.deepEqual(Array.from(box.index.array),priorIndex)
const clone=root.clone(true);const otherWheel=clone.children.find(o=>o instanceof THREE.Group);otherWheel.rotation.x=2.1;assert.equal(wheel.rotation.x,.8);assert.equal(otherWheel.children[0].geometry,wheel.children[0].geometry)
;[...bodyOut,...wheelOut,box,ring,sphere].forEach(g=>g.dispose());[oak,iron,transparent].forEach(m=>m.dispose())
console.log('Static body and wheel batching preserves every indexed position, transformed normal, UV, triangle, material and independently articulated group.')
