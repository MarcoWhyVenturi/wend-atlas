import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url)
const {buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import {settlementModel} from './src/scene-architecture'
import {revirriumDistricts,revirriumScale,revirriumRoadApproaches,revirriumQuayWalk,revirriumWardWalk,revirriumQuayBearing} from './src/revirrium-layout'
import {createRevirriumTerraces,fitRevirriumLevels} from './src/scene-revirrium-terraces'
import {createHonarHarbors} from './src/scene-honar-harbors'
import {preferredModelAnchor} from './src/settlement-placement'
import * as THREE from 'three'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const model=settlementModel('city','psd-164');model.scale.multiplyScalar(1.34);model.updateMatrixWorld(true)
 const city=model.getObjectByName('revirrium-districts')
 const geometry=(obj)=>{const points=[],v=new THREE.Vector3();let tris=0;obj.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);points.push(v.toArray())}}});return {points,tris}}
 const all=geometry(model),parts=revirriumDistricts.map(d=>({d,...geometry(city.getObjectByName('revirrium-district-'+d.id))}))
 const t=createRevirriumTerraces(.5,.5,120,120,(x,z)=>.20+Math.max(0,(.5-z)*15)+Math.max(0,(.5-x)*10))
 model.position.y=t.top;fitRevirriumLevels(model,t.top,t.districtTops)
 const levels=revirriumDistricts.map(d=>({id:d.id,expected:t.districtTops[d.id],actual:model.position.y+city.getObjectByName('revirrium-district-'+d.id).position.y*model.scale.y}))
 const cloned=settlementModel('city','psd-164'),untouched=cloned.getObjectByName('revirrium-studio-bases').visible&&revirriumDistricts.every(d=>cloned.getObjectByName('revirrium-district-'+d.id).position.y===d.studioY)
 const hidden=!city.getObjectByName('revirrium-studio-bases').visible,triangles=t.triangles,groundLevels=t.districtTops;t.dispose()
 let anchorId
 const harbor=createHonarHarbors({width:120,height:120,land:(x,y)=>x+y<=1.009,elevation:(x,y)=>Math.max(0,(1.009-x-y)*7),anchor:(x,y,id)=>{anchorId=id;return{x:.5,y:.5}},places:[{id:'psd-164',xy:[.51,.51]}]})
 const honarCount=harbor.update({x:.5,y:.5,zoom:36},true),piers=harbor.visibleRevirriumPiers,walks=harbor.visibleRevirriumWalks,rotation=THREE.MathUtils.radToDeg(harbor.group.children[0].rotation.y)
 harbor.update({x:.5,y:.5,zoom:36},false);const disabled=harbor.visibleRevirriumPiers+harbor.visibleRevirriumWalks;harbor.dispose()
 return {all,parts,scale:revirriumScale,approaches:revirriumRoadApproaches,quayWalk:revirriumQuayWalk,wardWalk:revirriumWardWalk,bearing:revirriumQuayBearing,anchor:preferredModelAnchor('psd-164'),levels,untouched,hidden,triangles,groundLevels,anchorId,honarCount,piers,walks,rotation,disabled}
}`
const bundled=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text
const mod={exports:{}},originalDocument=globalThis.document
let d
try{new Function('require','module','exports',bundled)(require,mod,mod.exports);d=mod.exports.collect()}finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument}
assert.equal(d.all.tris,20231);assert.equal(d.parts.length,3);assert.ok(d.triangles>0&&d.untouched&&d.hidden);assert.ok(d.levels.every(p=>Math.abs(p.expected-p.actual)<1e-10))
assert.deepEqual(d.anchor,[.473389+.019287/2,.733551+.030798/2])
assert.equal(d.anchorId,'psd-164');assert.equal(d.honarCount,0);assert.equal(d.piers,3);assert.equal(d.walks,2);assert.equal(d.rotation,d.bearing);assert.equal(d.disabled,0)
let low=0
for(const {d:part,points} of d.parts)for(const q of new Set(points.map(p=>p.map(x=>x.toFixed(6)).join(',')))){
 const [x,y,z]=q.split(',').map(Number);if(y<=part.studioY*d.scale+.036){low++;assert.ok(Math.abs(x-part.x*d.scale)<=part.w*d.scale/2+.00001&&Math.abs(z-part.z*d.scale)<=part.d*d.scale/2+.00001,part.id+' unsupported lower vertex '+q)}
}
if(process.argv.includes('--json'))console.log(JSON.stringify(d))
else console.log('Revirrium: '+d.all.tris+' real model triangles, '+low+' supported lower vertices, 3 independent native terraces, three separate piers and two dry links, immutable studio clone.')
