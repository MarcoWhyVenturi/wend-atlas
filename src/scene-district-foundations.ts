import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'

export type DistrictFooting={x:number;z:number;top:number;w:number;d:number;rotation:number;tint:THREE.Color}
type Terrain={width:number;height:number;elevation:(x:number,y:number)=>number}

/** Sample the same triangular displayed terrain grid as scene-terrain, rather
 * than its untriangulated continuous underlying height samples. */
export function districtSurface(t:Terrain,x:number,z:number){
 const sx=800,sz=Math.round(sx*t.height/t.width)
 const gx=THREE.MathUtils.clamp(x/t.width+.5,0,1)*sx,gz=THREE.MathUtils.clamp(z/t.height+.5,0,1)*sz
 const i=Math.min(sx-1,Math.floor(gx)),j=Math.min(sz-1,Math.floor(gz)),u=gx-i,v=gz-j
 const a=t.elevation(i/sx,j/sz),b=t.elevation(i/sx,(j+1)/sz),c=t.elevation((i+1)/sx,j/sz),d=t.elevation((i+1)/sx,(j+1)/sz)
 return u+v<=1?a+(c-a)*u+(b-a)*v:d+(b-d)*(1-u)+(c-d)*(1-v)
}

/** Real shallow stone retaining footings, with each short vertical wall
 * segment buried into the rendered local terrain. Original house base,
 * extent, orientation and all roads/terrain geometry stay intact. */
export function createDistrictFoundations(feet:DistrictFooting[],terrain:Terrain){
 if(!feet.length)return null
 const P:number[]=[],C:number[]=[],U:number[]=[]
 let supportSamples=0,maxBottomGap=-Infinity
 function push(p:THREE.Vector3,c:THREE.Color,u:number,v:number){P.push(p.x,p.y,p.z);C.push(c.r,c.g,c.b);U.push(u,v)}
 function face(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,colors:THREE.Color[],uvs:number[][],side=false){
  const points=[a,b,c];for(const i of side?[0,2,1]:[0,1,2])push(points[i],colors[i],...uvs[i] as [number,number])
 }
 for(const f of feet){
  const sn=Math.sin(f.rotation),cs=Math.cos(f.rotation)
  const pt=(x:number,z:number,y:number)=>new THREE.Vector3(f.x+x*cs+z*sn,y,f.z-x*sn+z*cs)
  const hx=f.w*.5,hz=f.d*.5
  // This order gives upward top faces; side faces reverse the winding.
  const corners=[[-hx,-hz],[-hx,hz],[hx,hz],[hx,-hz]]
  const tint=f.tint.clone(),lip=tint.clone().multiplyScalar(1.10)
  let distance=0
  for(let s=0;s<4;s++){
   const a=corners[s],b=corners[(s+1)%4],length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.ceil(length/.022))
   const sample=(k:number)=>{
    const c=k/n,x=THREE.MathUtils.lerp(a[0],b[0],c),z=THREE.MathUtils.lerp(a[1],b[1],c)
    const top=pt(x,z,f.top),ground=districtSurface(terrain,top.x,top.z)
    const bottom=pt(x,z,Math.min(f.top-.014,ground-.016))
    const seam=pt(x,z,f.top-.010)
    supportSamples++;maxBottomGap=Math.max(maxBottomGap,bottom.y-ground)
    return {top,bottom,seam,u:(distance+length*c)*13}
   }
   let prev=sample(0)
   for(let k=1;k<=n;k++){
    const next=sample(k),grain=.91+.09*Math.sin((f.x+f.z)*43.72+s*2.36+k*1.7),upper=tint.clone().multiplyScalar(grain),lower=upper.clone().multiplyScalar(.82),edge=lip.clone().multiplyScalar(grain)
    for(let probe=1;probe<8;probe++){
     const bottom=prev.bottom.clone().lerp(next.bottom,probe/8)
     supportSamples++;maxBottomGap=Math.max(maxBottomGap,bottom.y-districtSurface(terrain,bottom.x,bottom.z))
    }
    const v=(p:THREE.Vector3)=>p.y*13
    // Face outward, from the lower to the upper edge.
    face(prev.bottom,prev.seam,next.seam,[lower,upper,upper],[[prev.u,v(prev.bottom)],[prev.u,v(prev.seam)],[next.u,v(next.seam)]],true)
    face(prev.bottom,next.seam,next.bottom,[lower,upper,lower],[[prev.u,v(prev.bottom)],[next.u,v(next.seam)],[next.u,v(next.bottom)]],true)
    face(prev.seam,prev.top,next.top,[upper,edge,edge],[[prev.u,v(prev.seam)],[prev.u,v(prev.top)],[next.u,v(next.top)]],true)
    face(prev.seam,next.top,next.seam,[upper,edge,upper],[[prev.u,v(prev.seam)],[next.u,v(next.top)],[next.u,v(next.seam)]],true)
    prev=next
   }
   distance+=length
  }
  const q=corners.map(([x,z])=>pt(x,z,f.top))
  face(q[0],q[1],q[2],[lip,lip,lip],[[0,0],[0,f.d*13],[f.w*13,f.d*13]])
  face(q[0],q[2],q[3],[lip,lip,lip],[[0,0],[f.w*13,f.d*13],[f.w*13,0]])
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geometry.computeVertexNormals();geometry.computeBoundingSphere()
 const authored=getArchitecturalSurface('stone')
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:authored?.map??null,bumpMap:authored?.bumpMap??null,bumpScale:.0015,roughness:.96,metalness:0})
 const mesh=new THREE.Mesh(geometry,mat);mesh.name='Grounded regional stone district footings';mesh.receiveShadow=true
 return {mesh,samples:supportSamples,maxBottomGap,count:feet.length,triangles:P.length/9,dispose(){geometry.dispose();mat.dispose();mesh.removeFromParent()}}
}
