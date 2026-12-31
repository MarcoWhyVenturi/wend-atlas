import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {settlementModel} from './src/scene-architecture'
import {karveShift,karveMapScale,karveOutline,karveApproach,karvePierBase,karvePierScale,karvePierX,karvePierCenters,fitKarvePlacement} from './src/karve-layout'
import {createNativeTownTerrace} from './src/scene-native-town-terrace'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const model=settlementModel('capital','psd-173');model.scale.multiplyScalar(1.48)
 const points=(obj)=>{obj.updateMatrixWorld(true);const ps=[],piers={},v=new THREE.Vector3();let tris=0;obj.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;const name=o.parent.name.startsWith('karve-pier-')?o.parent.name:'';const out=name?(piers[name]??=[]):ps;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);out.push(v.toArray())}}});return {ps,piers,tris}}
 const before=points(model),studio=settlementModel('capital','psd-173');studio.scale.multiplyScalar(1.48)
 const ground=createNativeTownTerrace('psd-173',.5,.5,120,120,()=>.10),top=ground.top,surface=points(ground.group)
 model.position.y=top;fitKarvePlacement(model,top);const after=points(model);fitKarvePlacement(model,top);const repeated=points(model),untouched=JSON.stringify(points(studio))===JSON.stringify(before)
 ground.dispose()
 return {scale:karveMapScale,shift:karveShift,outline:karveOutline,approach:karveApproach,pierBase:karvePierBase,pierScale:karvePierScale,pierX:karvePierX,pierCenters:karvePierCenters,before,after,repeated,untouched,top,surface}
}`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}};let d;try{new Function('require','module','exports',code)(require,mod,mod.exports);d=mod.exports.collect()}finally{delete globalThis.document}
assert.equal(d.before.tris,30456);assert.equal(d.after.tris,d.before.tris);assert.deepEqual(d.after,d.repeated);assert.ok(d.untouched&&d.surface.tris>0);assert.equal(Object.keys(d.after.piers).length,3)
const contains=([x,,z])=>d.outline.every(([a,b],i)=>{const [c,e]=d.outline[(i+1)%d.outline.length];return (c-a)*(z-b)-(e-b)*(x-a)>=-1e-6})
for(let i=0;i<d.before.ps.length;i++){const p=d.before.ps[i],q=d.after.ps[i];assert.ok(Math.abs(q[0]-p[0]*d.scale-d.shift[0])<1e-7&&Math.abs(q[1]-p[1]*d.scale-d.top)<1e-7&&Math.abs(q[2]-p[2]*d.scale-d.shift[1])<1e-7);assert.ok(contains(q),'Projected point outside dry foundation')}
if(process.argv.includes('--json'))console.log(JSON.stringify(d))
else console.log('Karve: original '+d.after.tris+' triangles, 3 independent map-only piers and unchanged studio.')
