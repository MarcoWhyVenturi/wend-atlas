import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)), require=createRequire(import.meta.url)
const {buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`import {settlementModel} from './src/scene-architecture';import {hearthPad,hearthApproach,hearthScale} from './src/hearth-layout';import {createNativeTownTerrace} from './src/scene-native-town-terrace';import * as THREE from 'three';
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'};
export function collect(){const model=settlementModel('settlement','psd-176');model.scale.multiplyScalar(1.06);model.updateMatrixWorld(true);const v=new THREE.Vector3(),points=[];let tris=0;model.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);points.push(v.toArray())}}});const terrace=createNativeTownTerrace('psd-176',.5,.5,120,120,()=>.1);const terrainTriangles=terrace.triangles,top=terrace.top;terrace.dispose();return {points,tris,scale:hearthScale,pad:hearthPad,approach:hearthApproach,terrainTriangles,top}}`
const bundled=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text
const mod={exports:{}},old=globalThis.document;let result;try{new Function('require','module','exports',bundled)(require,mod,mod.exports);result=mod.exports.collect()}finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
assert.equal(result.tris,15413);assert.ok(result.terrainTriangles>0&&Math.abs(result.top-.11)<1e-9)
const unique=new Set(result.points.map(p=>p.map(v=>v.toFixed(6)).join(',')));let low=0;for(const k of unique){const [x,y,z]=k.split(',').map(Number);if(y<=.04){low++;const p=result.pad,s=result.scale;assert.ok(Math.abs(x-p.x*s)<=p.w*s/2+.00001&&Math.abs(z-p.z*s)<=p.d*s/2+.00001,'Unsupported village vertex '+k)}}
assert.ok(low>0)
if(process.argv.includes('--json'))console.log(JSON.stringify(result));else console.log('Cold Hearth: '+result.tris+' real studio triangles, '+low+' supported lower vertices, '+result.terrainTriangles+' map terrace triangles.')
