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
   const material=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
   const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=order;group.add(mesh);return mesh
 }
 const shadow=makeRibbon(.029,.036,'#46272b',4),core=makeRibbon(.013,.041,'#aa5047',5)
 // The close view uses a registered, projected cartographic annotation on
 // the actual terrain surface. This avoids a floating ribbon over high-LOD
 // cliffs while keeping the exact 872 source edges and distant geometry.
 const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=Math.round(canvas.width*height/width)
 const ctx=canvas.getContext('2d')!;ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.lineCap='round';ctx.lineJoin='round'
 function draw(color:string,lineWidth:number){
  ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.beginPath()
  for(const [ia,ib] of edges){const a=points[ia],b=points[ib];ctx.moveTo(a[0]*canvas.width,a[1]*canvas.height);ctx.lineTo(b[0]*canvas.width,b[1]*canvas.height)}
  ctx.stroke()
 }
 // A thin red-ink connector and stronger dots at the exact original
 // author points read as a political annotation, not an ochre dirt trail.
 draw('#ff0000',1.45);draw('#ffff00',.72)
 // Independent blue channel lets the shader suppress dots on steep cliffs
 // where projected circles would otherwise stretch into bright streaks.
 ctx.globalCompositeOperation='lighter';ctx.fillStyle='#0000ff';ctx.beginPath()
 for(const [x,y] of points){ctx.moveTo(x*canvas.width+.82,y*canvas.height);ctx.arc(x*canvas.width,y*canvas.height,.82,0,Math.PI*2)}
 ctx.fill();ctx.globalCompositeOperation='source-over'
 const projection=new THREE.CanvasTexture(canvas);projection.flipY=false;projection.colorSpace=THREE.NoColorSpace;projection.minFilter=THREE.LinearMipmapLinearFilter;projection.magFilter=THREE.LinearFilter;projection.anisotropy=4
 function setZoom(zoom:number,enabled:boolean){
  const blend=THREE.MathUtils.smoothstep(zoom,6.5,10.5)
  const geomAlpha=enabled?1-blend:0;shadow.visible=core.visible=geomAlpha>.004;shadow.material.opacity=geomAlpha*.91;core.material.opacity=geomAlpha*.96
  return enabled?blend:0
 }
 return {group,count:edges.length,projection,setZoom,dispose(){projection.dispose();for(const mesh of [shadow,core]){mesh.geometry.dispose();mesh.material.dispose()}group.removeFromParent()}}
}
