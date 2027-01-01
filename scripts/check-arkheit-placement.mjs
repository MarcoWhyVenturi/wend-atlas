import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {settlementModel,preloadArkheitGate} from './src/scene-architecture'
import {arkheitCore,arkheitQuay,arkheitPiers,arkheitRoad,arkheitQuayLink,arkheitPierLinks,fitArkheitPlacement} from './src/arkheit-layout'
import {createArkheitTerraces} from './src/scene-arkheit-terraces'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.ProgressEvent=class ProgressEvent{constructor(type,o){this.type=type;Object.assign(this,o)}}
const originalFetch=globalThis.fetch;globalThis.fetch=async input=>{const u=typeof input==='string'?input:input.url;if(u?.includes('arkheit-river-gate.glb'))return new Response(require('node:fs').readFileSync('public/map/3d/landmarks/arkheit-river-gate.glb'));return originalFetch(input)}
function collect(o){o.updateMatrixWorld(true);const ps=[],v=new THREE.Vector3();let tris=0;o.traverse(m=>{if(!(m instanceof THREE.Mesh))return;const p=m.geometry.getAttribute('position');tris+=(m.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);ps.push(v.toArray())}});return {ps,tris}}
export function inspect(authored){const o=settlementModel('capital','psd-137',authored),before=collect(o);o.scale.multiplyScalar(1.48);const ground=createArkheitTerraces(.5,.5,120,120,()=>.06);fitArkheitPlacement(o,ground.districtTops);const after=collect(o);fitArkheitPlacement(o,ground.districtTops);const repeat=collect(o);const core=collect(o.getObjectByName('Arkheit dry source core')),quay=o.getObjectByName('arkheit-quayside'),piers=arkheitPiers.map(p=>({...p,...collect(o.getObjectByName(p.id))}));const survey={core:arkheitCore,quay:arkheitQuay,road:arkheitRoad,quayLink:arkheitQuayLink,pierLinks:arkheitPierLinks};const support=collect(ground.group);ground.dispose();return {authored,before,after,repeat,core,quay:quay?collect(quay):null,piers,support,survey}}
export {preloadArkheitGate}
`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}}
new Function('require','module','exports',code)(require,mod,mod.exports)
const fallback=mod.exports.inspect(false);assert(await mod.exports.preloadArkheitGate(),'Actual authored GLB should decode');const authored=mod.exports.inspect(true)
const expected=['9fdcad57bcfd9764c22748c4de996e09d033e477682abc7a71e9ad6bf6545600','e97616760913db1233be896cd9222aa4824e74804ef9cb8e0ce3bcd83de91391']
const contains=(p,o)=>o.every(([a,b],i)=>{const[c,d]=o[(i+1)%o.length];return(c-a)*(p[2]-b)-(d-b)*(p[0]-a)>=-1e-6})
for(const [i,d] of [fallback,authored].entries()){
 const points=d.before.ps.map(p=>p.map(x=>Math.round(x*1e6)).join(',')).sort()
 const hash=createHash('sha256').update(points.join('\n')).digest('hex')
 assert.equal(hash,expected[i]);assert.equal(d.before.tris,i?42118:23910);assert.equal(d.after.tris,d.before.tris);assert.deepEqual(d.after,d.repeat)
 assert(d.core.ps.every(p=>contains(p,d.survey.core.outline)));if(d.quay)assert(d.quay.ps.every(p=>contains(p,d.survey.quay.outline)))
 assert.equal(d.piers.length,3);for(const p of d.piers)assert.equal(p.tris,632);assert(d.support.tris>0)
}
if(process.argv.includes('--json'))console.log(JSON.stringify([fallback,authored]));else console.log('Arkheit: original fallback and authored studio vertex hashes exact; all dry city/quay vertices inside surveyed polygons; three intact piers.')
