import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {refinePineNeedles} from './src/scene-nature-assets'
export function test(input,cap){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(input.position,3))
 g.setAttribute('color',new THREE.Float32BufferAttribute(input.color,input.color.length/(input.position.length/3)))
 g.setIndex(input.index)
 g.computeBoundingBox()
 const high=refinePineNeedles(g),medium=refinePineNeedles(g,cap)
 if(!high||!medium)throw Error('Unrecognized source canopy topology')
 const summary=(m)=>{
  m.computeBoundingBox();const p=m.attributes.position
  let minArea=Infinity,finite=true
  for(let i=0;i<m.index.count;i+=3){
   const v=k=>new THREE.Vector3().fromBufferAttribute(p,m.index.getX(i+k))
   const area=v(1).sub(v(0)).cross(v(2).sub(v(0))).length()
   minArea=Math.min(minArea,area);finite=finite&&Number.isFinite(area)
  }
  let margin=Infinity
  for(let k=0;k<3;k++)margin=Math.min(margin,m.boundingBox.min.getComponent(k)-g.boundingBox.min.getComponent(k),g.boundingBox.max.getComponent(k)-m.boundingBox.max.getComponent(k))
  return {triangles:m.index.count/3,minArea,finite,margin,span:m.boundingBox.getSize(new THREE.Vector3()).toArray(),originalSpan:g.boundingBox.getSize(new THREE.Vector3()).toArray()}
 }
 return {high:summary(high),medium:summary(medium)}
}
`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}}
new Function('require','module','exports',code)(require,mod,mod.exports)
function load(name){
 const b=readFileSync(new URL('../public/map/3d/nature/'+name,import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n)
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],w={SCALAR:1,VEC3:3,VEC4:4}[a.type],z={5126:4,5123:2,5125:4}[a.componentType],offset=(v.byteOffset??0)+(a.byteOffset??0);return Array.from({length:a.count*w},(_,k)=>a.componentType===5126?bin.readFloatLE(offset+k*z):a.componentType===5123?bin.readUInt16LE(offset+k*z):bin.readUInt32LE(offset+k*z))}
 return j.meshes.filter(m=>m.name.includes('needle')).map(m=>{const p=m.primitives[0];return {position:read(p.attributes.POSITION),color:read(p.attributes.COLOR_0),index:read(p.indices)}})
}
const high=load('nature-needles.glb'),medium=load('nature-pines-medium.glb')
assert.equal(high.length,3);assert.equal(medium.length,3)
for(let i=0;i<3;i++){
 const cap=medium[i].index.length/3,r=mod.exports.test(high[i],cap)
 assert.equal(r.high.triangles,high[i].index.length/3)
 assert.ok(r.medium.triangles<=cap)
 for(const s of [r.high,r.medium]){assert.ok(s.finite&&s.minArea>1e-12);assert.ok(s.margin>=-1e-6);assert.ok(s.span.every((v,j)=>v>=s.originalSpan[j]*.86))}
 console.log(JSON.stringify({tree:i+1,cap,...r}))
}
console.log('PASS source-derived layered needle fans, bounded identical high triangle count and medium budget.')

