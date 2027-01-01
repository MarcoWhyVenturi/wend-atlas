import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {buildDistrictVariant} from './src/scene-district-variety'
export function inspect(){
 const names=['stone','trim','wood','paving','dark','glass','iron','plaster','roof','warm roof','snow']
 const m=new Map(names.map(name=>[name,new THREE.MeshStandardMaterial({name})]))
 return ['Stone croft','Hipped-roof hall','Northern snow croft','Northern timber hall','Honar terrace house','Honar arcaded hall'].map(kind=>{
  const result=buildDistrictVariant(kind,m),b=new THREE.Box3()
  let triangles=0,smallest=Infinity,finite=true
  for(const p of result.parts){
   p.geometry.computeBoundingBox();b.union(p.geometry.boundingBox)
   const a=p.geometry.getAttribute('position'),u=p.geometry.getAttribute('uv'),n=p.geometry.getAttribute('normal')
   finite=finite&&a.count===n.count&&a.count===u.count&&m.get(p.material.name)===p.material
   for(let i=0;i<a.count;i+=3){
    const q=k=>new THREE.Vector3().fromBufferAttribute(a,i+k)
    const area=q(1).sub(q(0)).cross(q(2).sub(q(0))).length()
    smallest=Math.min(smallest,area);finite=finite&&Number.isFinite(area);triangles++
   }
  }
  return {kind,triangles,smallest,finite,min:b.min.toArray(),max:b.max.toArray(),size:result.size.toArray(),parts:result.parts.map(p=>p.material.name)}
 })
}
`
const compiled=buildSync({stdin:{contents:source,resolveDir:root},bundle:true,platform:'node',format:'esm',write:false}).outputFiles[0].text
const {inspect}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))
const records=inspect()
for(const r of records){
 assert.ok(r.finite&&r.smallest>1e-8&&r.triangles>700&&r.triangles<(r.kind.startsWith('Honar')?3300:3000),JSON.stringify(r))
 assert.ok(Math.abs(r.min[1])<1e-6&&Math.abs(r.min[0]+r.max[0])<1e-6&&Math.abs(r.min[2]+r.max[2])<1e-6)
 assert.ok(r.size.every(x=>x>.5&&x<1.6))
 for(const k of ['stone','trim','wood','paving','dark','glass','iron'])assert.ok(r.parts.includes(k),k)
 console.log(JSON.stringify(r))
}
assert.ok(records[0].parts.includes('warm roof')&&records[1].parts.includes('roof')&&records[1].parts.includes('plaster'))
assert.notEqual(records[0].triangles,records[1].triangles)
assert.ok(records.slice(2,4).every(r=>r.parts.includes('snow')&&r.parts.includes('roof')&&r.parts.includes('glass')))
assert.notEqual(records[2].triangles,records[3].triangles)
assert.ok(records[4].parts.includes('plaster')&&!records[4].parts.includes('warm roof')&&records[5].parts.includes('warm roof'))
assert.notEqual(records[4].triangles,records[5].triangles)
console.log('PASS six distinct original terrain-scaled district silhouettes, finite geometry and reused materials.')
