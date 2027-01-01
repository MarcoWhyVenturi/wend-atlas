import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {createDistricts} from './src/scene-districts'
const ctx=new Proxy({},{get:(o,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document={createElement:()=>({width:128,height:128,getContext:()=>ctx}),baseURI:'http://localhost/'}
export function collect(){
 const result=[]
 for(const rough of [false,true]){
  const W=120,H=120,wx=x=>(x-.5)*W,wz=y=>(y-.5)*H
  const roadDistance=(x,y)=>Math.abs(wx(x)-.82)
  const water=(x,y)=>wx(x)>1.2&&wz(y)>.7
  const dryBlocked=(x,y)=>wx(x)<-.55&&wz(y)>.65
  const land=(x,y)=>!water(x,y)
  const clearSurface=(x,y)=>roadDistance(x,y)<.29||dryBlocked(x,y)||water(x,y)
  const roadAccess=(x,y)=>land(x,y)&&!dryBlocked(x,y)
  const elevation=(x,y)=>.40+.05*wx(x)+.04*wz(y)+(rough?Math.max(0,wz(y)-.2)*.71:0)
  const terrain={width:W,height:H,land,elevation,clearSurface,roadDistance,roadAccess,climate:()=>({cold:0,dry:0,ash:0}),anchor:(x,y)=>({x,y})}
  const d=createDistricts([{id:'psd-145',kind:'capital',xy:[.5,.5]}],terrain)
  const stats=d.update({x:.5,y:.5,zoom:10},true,0)
  let vertices=0,exceptions=0,invalid=0,alphaMin=1,alphaMax=0,maxHeightError=0,meshCount=0,maxGrade=0
  d.group.traverse(o=>{
   if(!(o instanceof THREE.Mesh)||o.name!=='Feathered terrain-following settlement lane')return
   meshCount++;const p=o.geometry.attributes.position,c=o.geometry.attributes.color
   if(!o.material.transparent||o.material.depthWrite||c.itemSize!==4)throw Error('invalid feathering')
   for(let i=0;i<p.count;i++){
    const x=p.getX(i)/W+.5,y=p.getZ(i)/H+.5;
    if(!land(x,y)||dryBlocked(x,y)||clearSurface(x,y)&&!(roadAccess(x,y)&&roadDistance(x,y)<=.36))invalid++;
    if(clearSurface(x,y))exceptions++;
    maxHeightError=Math.max(maxHeightError,Math.abs(p.getY(i)-elevation(x,y)-.019));
    vertices++;alphaMin=Math.min(alphaMin,c.getW(i));alphaMax=Math.max(alphaMax,c.getW(i))
   }
   for(let i=0;i<p.count;i+=3)for(const [a,b] of [[i,i+1],[i+1,i+2],[i+2,i]]){
    const h=Math.hypot(p.getX(a)-p.getX(b),p.getZ(a)-p.getZ(b));
    if(h>.004)maxGrade=Math.max(maxGrade,Math.abs(p.getY(a)-p.getY(b))/h)
   }
  })
  result.push({rough,stats,vertices,exceptions,invalid,alphaMin,alphaMax,maxHeightError,maxGrade,meshCount});d.dispose()
 }
 return result
}`
const code=buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text,mod={exports:{}}
let all;try{new Function('require','module','exports',code)(require,mod,mod.exports);all=mod.exports.collect()}finally{delete globalThis.document}
for(const d of all){
 assert.ok(d.stats.total>0&&d.stats.lanes>0&&d.meshCount===1,'expected visible geometry')
 assert.equal(d.invalid,0,'lane crossed blocked ground')
 assert.ok(d.maxHeightError<1e-6,'lane not draped on relief')
 assert.equal(d.alphaMin,0);assert.ok(d.alphaMax>.5&&d.alphaMax<.84)
 assert.ok(d.maxGrade<=.87,'cliff or excessive crossfall')
 console.log(JSON.stringify(d))
}
assert.ok(all[0].stats.links>0&&all[0].exceptions>0,'real road join')
console.log('PASS feathered local paths, land and road-only clearance, constrained relief, genuine road joins.')

