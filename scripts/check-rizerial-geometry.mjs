import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
// Use Vite's installed esbuild (no additional package) to exercise the
// actual production models, grouping and fit functions in a headless test.
const root=fileURLToPath(new URL('../',import.meta.url))
const require=createRequire(import.meta.url)
const viteRequire=createRequire(import.meta.resolve('vite'))
const {buildSync}=viteRequire('esbuild')
const source=`
import {settlementModel} from './src/scene-architecture'
import {rizerialDistricts,rizerialScale,rizerialRoadApproaches} from './src/rizerial-layout'
import {createRizerialTerraces,fitRizerialLevels} from './src/scene-rizerial-terraces'
import * as THREE from 'three'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const model=settlementModel('city','psd-179');model.scale.multiplyScalar(1.34);model.updateMatrixWorld(true)
 const city=model.getObjectByName('rizerial-districts')
 const geometry=(obj)=>{const points=[],v=new THREE.Vector3();let tris=0;obj.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);points.push(v.toArray())}}});return {points,tris}}
 const all=geometry(model),parts=rizerialDistricts.map(d=>({d,...geometry(city.getObjectByName('rizerial-district-'+d.id))}))
 const ground=createRizerialTerraces(.5,.5,120,120,(x,z)=>1.1+Math.max(0,(.5-z)*90)+Math.max(0,(x-.5)*.4))
 model.position.y=ground.top;fitRizerialLevels(model,ground.top,ground.districtTops)
 const levels=rizerialDistricts.map(d=>({id:d.id,expected:ground.districtTops[d.id],actual:model.position.y+city.getObjectByName('rizerial-district-'+d.id).position.y*model.scale.y}))
 const cloned=settlementModel('city','psd-179');const untouched=cloned.getObjectByName('rizerial-studio-stairs').visible&&rizerialDistricts.every(d=>cloned.getObjectByName('rizerial-district-'+d.id).position.y===d.studioY)
 const mapStairsHidden=!city.getObjectByName('rizerial-studio-stairs').visible,triangles=ground.triangles,groundLevels=ground.districtTops
 ground.dispose()
 return {all,parts,scale:rizerialScale,approaches:rizerialRoadApproaches,levels,untouched,mapStairsHidden,triangles,groundLevels}
}`
const bundled=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text
const mod={exports:{}}
const originalDocument=globalThis.document
let d
try{new Function('require','module','exports',bundled)(require,mod,mod.exports);d=mod.exports.collect()}finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument}
assert.equal(d.parts.length,2);assert.ok(d.triangles>0&&d.untouched&&d.mapStairsHidden)
assert.ok(Math.abs(d.groundLevels.academy-d.groundLevels.reading)>.0001)
assert.ok(d.levels.every(p=>Math.abs(p.expected-p.actual)<1e-10),'Each map district is independently seated')
assert.equal(d.all.tris,29756,'Unexpected studio mesh count')
let low=0
for(const {d:part,points} of d.parts){
 const pts=new Set(points.map(p=>p.map(x=>x.toFixed(6)).join(',')))
 for(const k of pts){const [x,y,z]=k.split(',').map(Number);if(y<=part.studioY*d.scale+.036){low++;assert.ok(Math.abs(x-part.x*d.scale)<=part.w*d.scale/2+.00001&&Math.abs(z-part.z*d.scale)<=part.d*d.scale/2+.00001,part.id+' unsupported lower vertex '+k)}}
}
if(process.argv.includes('--json'))console.log(JSON.stringify(d))
else console.log('Rizerial: two independently fitted terraces, '+low+' supported low vertices, immutable studio clone, '+d.all.tris+' actual model triangles.')
