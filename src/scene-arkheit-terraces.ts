import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
import {arkheitCore,arkheitQuay,arkheitPiers,arkheitRoad,arkheitQuayLink,arkheitPierLinks,arkheitPierPoint} from './arkheit-layout'
type Point=[number,number]
type Vertex=[number,number,number]
export function createArkheitTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 const group=new THREE.Group();group.name='Arkheit source-registered harbor works';group.position.set((cx-.5)*width,0,(cy-.5)*height)
 const stone=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving')
 const wall=new THREE.MeshStandardMaterial({color:'#81786d',map:stone?.map??null,bumpMap:stone?.bumpMap??null,bumpScale:.004,roughness:.95,side:THREE.DoubleSide})
 const floor=new THREE.MeshStandardMaterial({color:'#a09783',map:paving?.map??null,bumpMap:paving?.bumpMap??null,bumpScale:.003,roughness:.96,side:THREE.DoubleSide})
 const timber=new THREE.MeshStandardMaterial({color:'#514332',roughness:.98,side:THREE.DoubleSide})
 const batches=new Map<THREE.Material,{p:number[];uv:number[]}>()
 const tri=(a:Vertex,b:Vertex,c:Vertex,m:THREE.Material,h=false)=>{const o=batches.get(m)??{p:[],uv:[]};for(const [x,y,z] of [a,b,c]){o.p.push(x,y,z);o.uv.push(h?x/.28:(x+z)/.24,h?z/.28:y/.24)}batches.set(m,o)}
 const quad=(a:Vertex,b:Vertex,c:Vertex,d:Vertex,m:THREE.Material,h=false)=>{tri(a,b,c,m,h);tri(a,c,d,m,h)}
 const levels:Record<string,number>={};let maxExposed=0
 function platform(id:string,outline:Point[]){
   const loX=Math.min(...outline.map(p=>p[0])),hiX=Math.max(...outline.map(p=>p[0])),loZ=Math.min(...outline.map(p=>p[1])),hiZ=Math.max(...outline.map(p=>p[1]))
   const center:Point=[outline.reduce((n,q)=>n+q[0],0)/outline.length,outline.reduce((n,q)=>n+q[1],0)/outline.length]
   const inside=(x:number,z:number)=>outline.every(([a,b],i)=>{const[c,d]=outline[(i+1)%outline.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-8})
   let top=sample(...center)
   for(let x=loX;x<=hiX;x+=.020)for(let z=loZ;z<=hiZ;z+=.020)if(inside(x,z))top=Math.max(top,sample(x,z))
   const boundary:Point[]=[]
   for(let i=0;i<outline.length;i++){const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length],n=Math.ceil(Math.hypot(c-a,d-b)/.035);for(let j=0;j<n;j++){const x=THREE.MathUtils.lerp(a,c,j/n),z=THREE.MathUtils.lerp(b,d,j/n);boundary.push([x,z]);top=Math.max(top,sample(x,z))}}
   top+=.014;levels[id]=top
   for(let i=0;i<boundary.length;i++){const[x,z]=boundary[i],[u,v]=boundary[(i+1)%boundary.length],a=sample(x,z),b=sample(u,v);maxExposed=Math.max(maxExposed,top-a,top-b);tri([center[0],top,center[1]],[u,top,v],[x,top,z],floor,true);quad([x,a-.012,z],[u,b-.012,v],[u,top,v],[x,top,z],wall)}
 }
 platform('core',arkheitCore.outline);platform('quay',arkheitQuay.outline)
 function walk(points:Point[],half:number,start:number,end:number){
   const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0);let prior=0
   for(let j=0;j<lengths.length;j++){const[a,b]=points[j],[c,d]=points[j+1],len=lengths[j],dx=(c-a)/len,dz=(d-b)/len,n=Math.max(1,Math.ceil(len/.02))
     const pt=(t:number,side:number):Vertex=>{const x=a+(c-a)*t+dz*half*side,z=b+(d-b)*t-dx*half*side;return [x,Math.max(sample(x,z)+.008,THREE.MathUtils.lerp(start,end,(prior+t*len)/total)),z]}
     for(let i=0;i<n;i++){const A=pt(i/n,-1),D=pt(i/n,1),B=pt((i+1)/n,-1),C=pt((i+1)/n,1);quad(A,B,C,D,floor,true);quad([A[0],sample(A[0],A[2])-.01,A[2]],[B[0],sample(B[0],B[2])-.01,B[2]],B,A,wall);quad([D[0],sample(D[0],D[2])-.01,D[2]],D,C,[C[0],sample(C[0],C[2])-.01,C[2]],wall)}
     prior+=len
   }
 }
 walk(arkheitRoad.points,arkheitRoad.half,levels.core,sample(...arkheitRoad.points.at(-1)!)+.008)
 walk(arkheitQuayLink.points,arkheitQuayLink.half,levels.core,levels.quay)
 for(let i=0;i<arkheitPiers.length;i++){
   const p=arkheitPiers[i],link=arkheitPierLinks[i];levels[p.id]=Math.max(.024,sample(...p.center)+.007)
   walk(link.points,link.half,levels.core,levels[p.id]+.059*p.scale)
   // Original miniature posts are extended beneath the animated sea surface.
   // Only wooden piling reaches below water; the real deck remains above it.
   for(let j=0;j<4;j++)for(const side of [-1,1]){const[x,z]=arkheitPierPoint(p,p.rawX+side*.065,.40+j*.07),r=.009*p.scale,top=levels[p.id]+.024*p.scale
    const bottom=Math.min(-.19,sample(x,z)-.035)
    for(let k=0;k<8;k++){const a=k*Math.PI/4,b=(k+1)*Math.PI/4,x0=x+r*Math.cos(a),z0=z+r*Math.sin(a),x1=x+r*Math.cos(b),z1=z+r*Math.sin(b);quad([x0,bottom,z0],[x1,bottom,z1],[x1,top,z1],[x0,top,z0],timber)}
   }
 }
 let triangles=0
 for(const [m,b] of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);triangles+=b.p.length/9}
 return {group,top:levels.core,districtTops:levels,triangles,maxExposed,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});for(const m of batches.keys())m.dispose()}}
}
