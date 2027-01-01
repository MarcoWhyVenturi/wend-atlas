import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {settlementModel} from './src/scene-architecture'
import {surveyedTownLayouts,fitSurveyedTown,southernCoastalQuays} from './src/surveyed-town-layout'
import {createNativeTownTerrace} from './src/scene-native-town-terrace'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const points=(obj)=>{obj.updateMatrixWorld(true);const ps=[],v=new THREE.Vector3();let tris=0;obj.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);ps.push(v.toArray())}}});return {ps,tris}}
 return Object.entries(surveyedTownLayouts).map(([id,l])=>{
 const kind=(id==='psd-162'||id==='psd-168')?'capital':id==='psd-178'||id==='psd-171'||id==='psd-175'?'settlement':'city',factor=kind==='capital'?1.48:kind==='settlement'?1.06:1.34;const model=settlementModel(kind,id);model.scale.multiplyScalar(factor)
 const before=points(model),studio=settlementModel(kind,id);studio.scale.multiplyScalar(factor)
 fitSurveyedTown(model,id);const after=points(model);fitSurveyedTown(model,id);const repeat=points(model)
 const ground=createNativeTownTerrace(id,.5,.5,120,120,(x,z)=>.30-(x-.5)*6);const wet=ground.group.getObjectByName('Surveyed wet harbor '+id);const harbor=wet?points(wet):undefined;wet?.removeFromParent();const surface=points(ground.group);if(wet)ground.group.add(wet);ground.dispose()
 const dockName=id==='psd-162'?'cream-studio-docks':'indram-studio-docks',studioDocks=studio.getObjectByName(dockName),mapDocks=model.getObjectByName(dockName)
 return {id,...l,coastalQuays:southernCoastalQuays[id],studioDocksVisible:studioDocks?.visible,mapDocksHidden:mapDocks?!mapDocks.visible:undefined,modelScale:model.scale.x,before,after,repeat,untouched:JSON.stringify(points(studio))===JSON.stringify(before),surface,harbor,cargoProps:wet?.userData.cargoProps??0,yardProps:wet?.userData.yardProps??0}
 })
}`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}};let all;try{new Function('require','module','exports',code)(require,mod,mod.exports);all=mod.exports.collect()}finally{delete globalThis.document}
for(const d of all){assert.equal(d.after.tris,d.before.tris);assert.deepEqual(d.after,d.repeat);assert.ok(d.untouched&&d.surface.tris>0);if(d.id==='psd-158'||d.id==='psd-161'||d.id==='psd-162')assert.ok(d.studioDocksVisible&&d.mapDocksHidden);if(d.id==='psd-162')assert.equal(d.yardProps,5);if(d.coastalQuays)assert.equal(d.coastalQuays.length,2);if(d.harbor)assert.ok(d.cargoProps>=2&&d.cargoProps<=6,d.id+' dock cargo inventory')
const contains=([x,,z])=>d.outline.every(([a,b],i)=>{const[c,e]=d.outline[(i+1)%d.outline.length];return(c-a)*(z-b)-(e-b)*(x-a)>=-1e-6})
for(let i=0;i<d.before.ps.length;i++){const p=d.before.ps[i],q=d.after.ps[i];const a=d.bearing*Math.PI/180,c=Math.cos(a),s=Math.sin(a);assert.ok(Math.abs(q[0]-(p[0]*c+p[2]*s)*d.scale-d.shift[0])<1e-7&&Math.abs(q[1]-p[1]*d.scale)<1e-7&&Math.abs(q[2]-(-p[0]*s+p[2]*c)*d.scale-d.shift[1])<1e-7);assert.ok(contains(q),'Projected point outside dry foundation '+d.id)}}
if(process.argv.includes('--json'))console.log(JSON.stringify(all))
else for(const d of all)console.log(d.id+': '+d.after.tris+' unchanged original triangles, dry survey placement.')
