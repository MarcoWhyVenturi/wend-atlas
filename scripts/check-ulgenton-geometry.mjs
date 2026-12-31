import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url)
const {buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import {settlementModel} from './src/scene-architecture'
import {ulgentonTerraceOutline,ulgentonRoadApproach,ulgentonQuayWalk,ulgentonQuayBearing} from './src/ulgenton-layout'
import {createHonarHarbors} from './src/scene-honar-harbors'
import {preferredModelAnchor} from './src/settlement-placement'
import * as THREE from 'three'
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const model=settlementModel('city','psd-182');model.scale.multiplyScalar(1.34);model.updateMatrixWorld(true)
 const points=[],v=new THREE.Vector3();let tris=0
 model.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);points.push(v.toArray())}}})
 let anchorId
 const harbor=createHonarHarbors({width:120,height:120,land:(x)=>x>=.4935,elevation:(x)=>Math.max(0,(x-.4935)*10),anchor:(x,y,id)=>{anchorId=id;return{x:.5,y:.5}},places:[{id:'psd-182',xy:[.51,.51]}]})
 const piers=harbor.update({x:.5,y:.5,zoom:36},true),walks=harbor.visibleWalks,port=harbor.group.children[0],rotation=THREE.MathUtils.radToDeg(port.rotation.y)
 const disabledPiers=harbor.update({x:.5,y:.5,zoom:36},false),disabledWalks=harbor.visibleWalks;harbor.dispose()
 return {points,tris,outline:ulgentonTerraceOutline,approach:ulgentonRoadApproach,quayWalk:ulgentonQuayWalk,bearing:ulgentonQuayBearing,anchor:preferredModelAnchor('psd-182'),anchorId,piers,walks,rotation,disabledPiers,disabledWalks}
}`
const bundled=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text
const mod={exports:{}},originalDocument=globalThis.document
let d
try{new Function('require','module','exports',bundled)(require,mod,mod.exports);d=mod.exports.collect()}finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument}
assert.equal(d.tris,19286);assert.equal(d.anchorId,'psd-182');assert.deepEqual(d.anchor,[.143555+.015625/2,.615959+.027065/2]);assert.equal(d.piers,3);assert.equal(d.walks,2);assert.equal(d.rotation,d.bearing);assert.equal(d.disabledPiers,0);assert.equal(d.disabledWalks,0)
const points=new Set(d.points.map(p=>p.map(x=>x.toFixed(6)).join(',')));let low=0
for(const k of points){const [x,y,z]=k.split(',').map(Number);if(y<.035){low++;assert.ok(d.outline.every(([a,b],i)=>{const [c,e]=d.outline[(i+1)%d.outline.length];return(c-a)*(z-b)-(e-b)*(x-a)>=-1e-9}),'Unsupported lower vertex '+k)}}
if(process.argv.includes('--json'))console.log(JSON.stringify(d))
else console.log('Ulgenton: '+points.size+' actual projected points, '+low+' supported low vertices, three actual west-facing pier assemblies and two dry links, layer disable verified.')
