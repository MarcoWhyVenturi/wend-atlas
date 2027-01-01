import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url)),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const source=`
import * as THREE from 'three'
import {createDistrictFoundations,districtSurface} from './src/scene-district-foundations'
export function inspect(){
 const terrain={width:120,height:80,elevation:(x,y)=>.4+(x-.5)*14+(y-.5)*9+.031*Math.sin(x*1200+y*900)}
 const feet=[{x:0,z:0,top:.49,w:.18,d:.24,rotation:.52,tint:new THREE.Color('#b4ac99')},{x:1.23,z:-.72,top:.62,w:.21,d:.19,rotation:-1.45,tint:new THREE.Color('#a99d80')}]
 const output=[]
 for(const f of feet){
  const r=createDistrictFoundations([f],terrain),p=r.mesh.geometry.getAttribute('position'),n=r.mesh.geometry.getAttribute('normal')
  let invalid=0,minArea=Infinity,bottomGap=-Infinity,sideCount=0,topCount=0,maxFootprint=0
  const cs=Math.cos(f.rotation),sn=Math.sin(f.rotation)
  for(let i=0;i<p.count;i+=3){
   const a=new THREE.Vector3().fromBufferAttribute(p,i),b=new THREE.Vector3().fromBufferAttribute(p,i+1),c=new THREE.Vector3().fromBufferAttribute(p,i+2)
   const ctr=a.clone().add(b).add(c).multiplyScalar(1/3),norm=new THREE.Vector3().fromBufferAttribute(n,i)
   minArea=Math.min(minArea,b.clone().sub(a).cross(c.clone().sub(a)).length())
   if(norm.y>.99){topCount++;if(Math.abs(ctr.y-f.top)>1e-6)invalid++}
   else{sideCount++;if((ctr.x-f.x)*norm.x+(ctr.z-f.z)*norm.z<=0)invalid++}
   for(const q of [a,b,c]){
    const x=(q.x-f.x)*cs-(q.z-f.z)*sn,z=(q.x-f.x)*sn+(q.z-f.z)*cs
    maxFootprint=Math.max(maxFootprint,Math.abs(x)-f.w/2,Math.abs(z)-f.d/2)
    if(q.y<f.top-.012){bottomGap=Math.max(bottomGap,q.y-districtSurface(terrain,q.x,q.z))}
   }
   // A pair of buried vertices are the exact sampled bottom edge; probe
   // the entire interpolated segment against the actual terrain surface.
   const below=[a,b,c].filter(q=>q.y<f.top-.012)
   if(below.length===2)for(let j=1;j<8;j++){
    const q=below[0].clone().lerp(below[1],j/8)
    bottomGap=Math.max(bottomGap,q.y-districtSurface(terrain,q.x,q.z))
   }
  }
  output.push({invalid,minArea,bottomGap,sideCount,topCount,maxFootprint,samples:r.samples,triangles:r.triangles});r.dispose()
 }
 return output
}`
const compiled=buildSync({stdin:{contents:source,resolveDir:root},bundle:true,platform:'node',format:'esm',write:false}).outputFiles[0].text
const {inspect}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))
for(const r of inspect()){
 assert.ok(r.invalid===0&&r.minArea>1e-7&&r.topCount===2&&r.sideCount>30,JSON.stringify(r))
 assert.ok(r.bottomGap<.000001&&r.maxFootprint<1e-6,JSON.stringify(r))
 assert.ok(r.samples>20&&r.triangles<250,JSON.stringify(r))
 console.log(JSON.stringify(r))
}
console.log('PASS rotated footings, outward walls, exact unchanged top/outline, continuous buried terrain contact.')
