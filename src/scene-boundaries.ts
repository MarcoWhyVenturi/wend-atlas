import * as THREE from 'three'
import boundaryData from './boundary-lines.json'

/** A 3D cartographic annotation, derived only from the original border dots.
 * The source 2D layer remains intact. Both ribbons follow the heightfield. */
export function createBoundaryLines(width:number,height:number,elevation:(x:number,y:number)=>number){
 const group=new THREE.Group();group.name='Relief-draped political boundary linework'
 const points=boundaryData.points,edges=boundaryData.edges
 // Match the same triangular interpolation as the visible relief mesh.
 const gx=800,gz=Math.round(gx*height/width)
 const surface=(x:number,z:number)=>{
   const xx=THREE.MathUtils.clamp(x,0,1)*gx,zz=THREE.MathUtils.clamp(z,0,1)*gz
   const i=Math.min(gx-1,Math.floor(xx)),j=Math.min(gz-1,Math.floor(zz)),u=xx-i,v=zz-j
   const a=elevation(i/gx,j/gz),b=elevation(i/gx,(j+1)/gz),e=elevation((i+1)/gx,j/gz),c=elevation((i+1)/gx,(j+1)/gz)
   const coarse=u+v<=1?a+(e-a)*u+(b-a)*v:c+(b-c)*(1-u)+(e-c)*(1-v);return Math.max(coarse,elevation(x,z))
 }
 function makeRibbon(halfWidth:number,lift:number,color:string,order:number){
   const positions:number[]=[]
   const at=(x:number,z:number)=>[(x-.5)*width,surface(x,z)+lift,(z-.5)*height]
   const tri=(a:number[],b:number[],c:number[])=>positions.push(...a,...b,...c)
   for(const [ia,ib] of edges){
     const a=points[ia],b=points[ib],dx=(b[0]-a[0])*width,dz=(b[1]-a[1])*height,len=Math.hypot(dx,dz)
     if(len<1e-7)continue
     const ox=-dz/len*halfWidth/width,oz=dx/len*halfWidth/height,steps=Math.max(2,Math.ceil(len/.044))
     for(let i=0;i<steps;i++){
       const t=i/steps,u=(i+1)/steps,ax=THREE.MathUtils.lerp(a[0],b[0],t),ay=THREE.MathUtils.lerp(a[1],b[1],t),bx=THREE.MathUtils.lerp(a[0],b[0],u),by=THREE.MathUtils.lerp(a[1],b[1],u)
       const p=at(ax+ox,ay+oz),q=at(ax-ox,ay-oz),r=at(bx+ox,by+oz),s=at(bx-ox,by-oz)
       tri(p,q,r);tri(q,s,r)
     }
   }
   // Rounded joined ends are geometry, never a baked, blurred dot texture.
   for(const [x,z] of points){
     const center=at(x,z)
     for(let j=0;j<8;j++){const a=j*Math.PI/4,b=(j+1)*Math.PI/4;tri(center,at(x+Math.cos(a)*halfWidth/width,z+Math.sin(a)*halfWidth/height),at(x+Math.cos(b)*halfWidth/width,z+Math.sin(b)*halfWidth/height))}
   }
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeBoundingSphere()
   const material=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
   const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=order;group.add(mesh);return mesh
 }
 const shadow=makeRibbon(.036,.063,'#39302a',4),core=makeRibbon(.014,.076,'#986e59',5)
 return {group,count:edges.length,dispose(){for(const mesh of [shadow,core]){mesh.geometry.dispose();mesh.material.dispose()}group.removeFromParent()}}
}
