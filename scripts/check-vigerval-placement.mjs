import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {settlementModel} from './src/scene-architecture'
import {vigervalShift,vigervalMapScale,vigervalOutline,vigervalApproach,fitVigervalPlacement} from './src/vigerval-layout'
import {createVigervalPlatform} from './src/scene-vigerval-platform'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const model=settlementModel('city','psd-131');model.scale.multiplyScalar(1.34)
 const points=(obj)=>{obj.updateMatrixWorld(true);const ps=[],v=new THREE.Vector3();let tris=0;obj.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);ps.push(v.toArray())}}});return {ps,tris}}
 const before=points(model),lanterns=JSON.stringify(model.userData.lanternAnchors),studio=settlementModel('city','psd-131');studio.scale.multiplyScalar(1.34)
 fitVigervalPlacement(model);const after=points(model),adjustedLanterns=JSON.stringify(model.userData.lanternAnchors);fitVigervalPlacement(model);const repeated=points(model)
 const clone=points(studio),untouched=JSON.stringify(clone)===JSON.stringify(before)&&JSON.stringify(studio.userData.lanternAnchors)===lanterns
 const ground=createVigervalPlatform(.5,.5,120,120,(x,z)=>1.2-(z-.5)*80,()=>true,model.scale.x);const surface=points(ground.group);const top=ground.top;ground.dispose()
 return {scale:vigervalMapScale,shift:vigervalShift,outline:vigervalOutline,approach:vigervalApproach,before,after,repeated,untouched,lanternAdjusted:lanterns!==adjustedLanterns,top,surface}
}`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}};const originalDocument=globalThis.document;let d;try{new Function('require','module','exports',code)(require,mod,mod.exports);d=mod.exports.collect()}finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument}
assert.equal(d.before.tris,83540);assert.equal(d.after.tris,d.before.tris);assert.deepEqual(d.after,d.repeated);assert.ok(d.untouched&&d.lanternAdjusted&&d.surface.tris>0)
const contains=([x,,z])=>d.outline.every(([a,b],i)=>{const [c,e]=d.outline[(i+1)%d.outline.length];return (c-a)*(z-b)-(e-b)*(x-a)>=-1e-7})
for(let i=0;i<d.before.ps.length;i++){const p=d.before.ps[i],q=d.after.ps[i];assert.ok(Math.abs(q[0]-p[0]*d.scale-d.shift[0])<1e-7&&Math.abs(q[1]-p[1]*d.scale)<1e-7&&Math.abs(q[2]-p[2]*d.scale-d.shift[1])<1e-7,'Map-only rigid adjustment changed geometry');assert.ok(contains(q),'Projected point outside dry foundation')}
if(process.argv.includes('--json'))console.log(JSON.stringify({scale:d.scale,shift:d.shift,outline:d.outline,approach:d.approach,points:d.after.ps,triangles:d.after.tris,surface:d.surface.ps,top:d.top}))
else console.log('Vigerval: all '+d.after.ps.length+' original fallback mesh vertices retained, '+d.after.tris+' triangles; dry map-only fit, real retaining terrain, unchanged studio clones.')
