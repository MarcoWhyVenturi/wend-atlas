import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
import * as THREE from 'three'

// Compare the CPU waterline sampler against raycasts into the actual indexed
// triangles, with the same vertex/edge displacement as the water shader.
const source=ts.transpileModule(readFileSync('src/scene-water-tiles.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/(['"])three\1/,JSON.stringify(import.meta.resolve('three')))
const {createWaterTiles}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const material=new THREE.ShaderMaterial(),rayMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide})
const tiles=createWaterTiles(120,70,material)
const displacement=(x,z)=>.046*Math.sin(x*.81+z*.31)+.037*Math.cos(z*1.1-x*.53)+.017*Math.sin(x*3.3-z*1.9)
function displacedMeshes(){
 const meshes=tiles.root.children.filter(m=>m.visible).map(m=>{
  const g=m.geometry.clone(),p=g.getAttribute('position'),edge=g.getAttribute('waveEdge'),t=g.getAttribute('waveEdgeMix')
  for(let i=0;i<p.count;i++){
   const f=t.getX(i),dy=f>=0?THREE.MathUtils.lerp(displacement(edge.getX(i),edge.getY(i)),displacement(edge.getZ(i),edge.getW(i)),f):displacement(p.getX(i),p.getZ(i))
   p.setY(i,p.getY(i)+dy)
  }
  g.computeBoundingBox();g.computeBoundingSphere()
  const rendered=new THREE.Mesh(g,rayMaterial);rendered.position.y=tiles.root.position.y;rendered.updateMatrixWorld(true);return rendered
 })
 return meshes
}
const ray=new THREE.Raycaster()
let checked=0,maxError=0
function check(points,label){
 const meshes=displacedMeshes()
 for(const [x,z] of points){
  ray.set(new THREE.Vector3(x,2,z),new THREE.Vector3(0,-1,0))
  const found=ray.intersectObjects(meshes,false)
  assert.ok(found.length,label+' missing visible surface at '+x+','+z)
  const expected=found[0].point.y,got=tiles.sampleWorld(x,z,displacement),error=Math.abs(got-expected)
  maxError=Math.max(maxError,error);checked++
  assert.ok(error<.00003,label+' waterline error '+error+' at '+x+','+z)
 }
 meshes.forEach(m=>m.geometry.dispose())
}
const points=Array.from({length:80},(_,i)=>[Math.sin(i*7.123)*74,Math.cos(i*3.541)*46])
tiles.update({x:.5,y:.5,zoom:1},'high');check(points,'overview')
for(let i=0;i<8;i++)tiles.update({x:.5,y:.5,zoom:25},'high')
const seams=[]
for(let i=1;i<12;i++)for(const offset of [-.0001,.0001])for(const z of [-12.3,-3.2,1.4,12.7])seams.push([-76.8+i*12.8+offset,z])
for(let j=1;j<8;j++)for(const offset of [-.0001,.0001])for(const x of [-13.3,-4.2,1.4,11.7])seams.push([x,-49+j*12.25+offset])
check([...points,...seams],'mixed high/low seams')
tiles.dispose();material.dispose();rayMaterial.dispose()
console.log('Waterline matches the real indexed overview and detail geometry:',checked,'probes; maximum world-space error',maxError.toFixed(8))
