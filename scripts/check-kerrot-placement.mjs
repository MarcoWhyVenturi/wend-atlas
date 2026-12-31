import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {settlementModel,kerrotMapModel} from './src/scene-architecture'
import {kerrotShift,kerrotOutline,kerrotApproach,kerrotZoneIds,fitKerrotLevels,kerrotClearance} from './src/kerrot-layout'
import {createNativeTownTerrace} from './src/scene-native-town-terrace'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const points=(obj)=>{obj.updateMatrixWorld(true);const ps=[],v=new THREE.Vector3();let tris=0;obj.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);ps.push(v.toArray())}}});return {ps,tris}}
 const old=settlementModel('city','psd-132');old.scale.multiplyScalar(1.34);const before=points(old)
 const map=kerrotMapModel(),city=points(map),rep=points(kerrotMapModel()),studio=settlementModel('city','psd-132');studio.scale.multiplyScalar(1.34)
 const ground=createNativeTownTerrace('psd-132',.5,.5,120,120,(x,z)=>.65+(x-.5)*14-(z-.5)*12);const surface=points(ground.group),top=ground.top,tops=ground.districtTops
 fitKerrotLevels(map,top,tops);const fitted=points(map),offsets=Object.fromEntries(kerrotZoneIds.map(id=>[id,map.getObjectByName('kerrot-ward-'+id).position.y]));fitKerrotLevels(map,top,tops);const fittedAgain=points(map),fresh=points(kerrotMapModel())
 ground.dispose()
 return {outline:kerrotOutline,shift:kerrotShift,approach:kerrotApproach,city,repeat:rep,studio:before,fittedAgain:JSON.stringify(fittedAgain)===JSON.stringify(fitted),freshUnchanged:JSON.stringify(fresh)===JSON.stringify(city),tops,offsets,clearance:[kerrotClearance(-.55,.55),kerrotClearance(-.80,.45),kerrotClearance(.1,.03),kerrotClearance(1,1)],studioUnchanged:JSON.stringify(before)===JSON.stringify(points(studio)),surface,top,archetype:map.userData.modelArchetype,lanterns:map.userData.lanternAnchors?.length,footprint:map.userData.footprint}
}`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}};let d;try{new Function('require','module','exports',code)(require,mod,mod.exports);d=mod.exports.collect()}finally{delete globalThis.document}
assert.equal(d.studio.tris,47979);assert.ok(d.studioUnchanged&&d.archetype==='kerrot-river-market'&&d.city.tris>10000&&d.lanterns>0);assert.deepEqual(d.city,d.repeat);assert.ok(d.fittedAgain&&d.freshUnchanged);assert.equal(Object.keys(d.tops).length,3);assert.ok(new Set(Object.values(d.tops)).size===3);for(const[id,y]of Object.entries(d.offsets))assert.ok(Math.abs(y-(d.tops[id]-d.top))<1e-10);assert.deepEqual(d.clearance,[true,true,true,false])
const contains=([x,,z])=>d.outline.every(([a,b],i)=>{const [c,e]=d.outline[(i+1)%d.outline.length];return (c-a)*(z-b)-(e-b)*(x-a)>=-1e-6})
const bad=d.city.ps.filter(p=>!contains(p));assert.equal(bad.length,0,'Projected vertex outside dry city footprint: '+JSON.stringify(bad.slice(0,10)))
if(process.argv.includes('--json'))console.log(JSON.stringify(d))
else console.log('Kerrot: '+d.city.tris+' terrain-fitted market triangles, '+d.studio.tris+' original studio triangles unchanged.')
