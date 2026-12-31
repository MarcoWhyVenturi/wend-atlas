import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {settlementModel} from './src/scene-architecture'
import {triumvirateLayouts,fitTriumviratePlacement} from './src/triumvirate-layout'
import {createNativeTownTerrace} from './src/scene-native-town-terrace'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const points=(obj)=>{obj.updateMatrixWorld(true);const ps=[],v=new THREE.Vector3();let tris=0;obj.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);ps.push(v.toArray())}}});return {ps,tris}}
 return Object.entries(triumvirateLayouts).map(([id,l])=>{
 const model=settlementModel('capital',id);model.scale.multiplyScalar(1.48)
 const before=points(model),studio=settlementModel('capital',id);studio.scale.multiplyScalar(1.48)
 fitTriumviratePlacement(model,id);const after=points(model);fitTriumviratePlacement(model,id);const repeat=points(model)
 const ground=createNativeTownTerrace(id,.5,.5,120,120,(x,z)=>.30-(x-.5)*6);const surface=points(ground.group);ground.dispose()
 return {id,...l,before,after,repeat,untouched:JSON.stringify(points(studio))===JSON.stringify(before),surface}
 })
}`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}};let all;try{new Function('require','module','exports',code)(require,mod,mod.exports);all=mod.exports.collect()}finally{delete globalThis.document}
for(const d of all){assert.equal(d.after.tris,d.before.tris);assert.deepEqual(d.after,d.repeat);assert.ok(d.untouched&&d.surface.tris>0)
const contains=([x,,z])=>d.outline.every(([a,b],i)=>{const[c,e]=d.outline[(i+1)%d.outline.length];return(c-a)*(z-b)-(e-b)*(x-a)>=-1e-6})
for(let i=0;i<d.before.ps.length;i++){const p=d.before.ps[i],q=d.after.ps[i];assert.ok(Math.abs(q[0]-p[0]-d.shift[0])<1e-7&&Math.abs(q[1]-p[1])<1e-7&&Math.abs(q[2]-p[2]-d.shift[1])<1e-7);assert.ok(contains(q),'Projected point outside dry foundation '+d.id)}}
if(process.argv.includes('--json'))console.log(JSON.stringify(all))
else for(const d of all)console.log(d.id+': '+d.after.tris+' unchanged original triangles, dry survey placement.')
