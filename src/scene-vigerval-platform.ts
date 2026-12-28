import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
type Point=[number,number]
/** The original Vigerval footprint spans a steep mountain shoulder. Retain
 * geography and exact anchor while giving the existing fortified city an
 * actual terrain-conforming masonry substructure rather than burying towers. */
export function createVigervalPlatform(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number,land:(x:number,y:number)=>boolean,scale:number){
 const outline:Point[]=[[-.64,-.48],[-.42,-.61],[.43,-.61],[.64,-.45],[.64,.47],[.23,.61],[-.23,.61],[-.64,.47]]
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 let top=sample(0,0)
 // Local samples within the exact existing core outline: do not relocate the city.
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
   const x=i*.115*scale,z=j*.112*scale;if(Math.abs(x)>.64*scale||Math.abs(z)>.60*scale)continue
   if(land(cx+x/width,cy+z/height))top=Math.max(top,sample(x,z))
 }
 top+=.055
 const group=new THREE.Group();group.name='Vigerval terrain-conforming fortified podium';group.position.set((cx-.5)*width,0,(cy-.5)*height)
 const stone=getArchitecturalSurface('stone'),pave=getArchitecturalSurface('paving')
 const wall=new THREE.MeshStandardMaterial({color:'#7a8280',map:stone?.map,bumpMap:stone?.bumpMap,bumpScale:.0048,roughness:.94,side:THREE.DoubleSide})
 const trim=new THREE.MeshStandardMaterial({color:'#8a8983',map:stone?.map,bumpMap:stone?.bumpMap,bumpScale:.0034,roughness:.92,side:THREE.DoubleSide})
 const floor=new THREE.MeshStandardMaterial({color:'#8b8980',map:pave?.map,bumpMap:pave?.bumpMap,bumpScale:.003,roughness:.96,side:THREE.DoubleSide})
 const pts=outline.map(([x,z])=>[x*scale,z*scale] as Point)
 const batches=new Map<THREE.MeshStandardMaterial,{p:number[];uv:number[]}>()
 const quad=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3,m:THREE.MeshStandardMaterial,horizontal=false)=>{
  const out=batches.get(m)??{p:[],uv:[]},v=[a,b,c,d,a,c];const side=Math.hypot(b.x-a.x,b.z-a.z)||.001
  for(let i=0;i<6;i++){const q=v[i];out.p.push(q.x,q.y,q.z);out.uv.push(horizontal?q.x/.28:(i===1||i===2||i===5?side/.24:0),horizontal?q.z/.28:q.y/.24)}
  batches.set(m,out)
 }
 const topRing=pts.map(([x,z])=>new THREE.Vector3(x,top,z))
 // The top is level under the original wall footprint. Actual terrain is
 // never altered underneath; the basement supports the city on its slope.
 for(let k=0;k<pts.length;k++){const i=(k+1)%pts.length,a=topRing[k],b=topRing[i];quad(new THREE.Vector3(0,top,0),a,b,new THREE.Vector3(0,top,0),floor,true)
  const [ax,az]=pts[k],[bx,bz]=pts[i],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),n=Math.max(3,Math.ceil(length/.13))
  const nx=dz/length,nz=-dx/length;
  for(let j=0;j<n;j++){const u=j/n,v=(j+1)/n,x0=ax+dx*u,z0=az+dz*u,x1=ax+dx*v,z1=az+dz*v;
    // Slight outward taper to foot the wall into the sampled terrain.
    const foot=.074,h0=Math.min(top-.035,sample(x0+nx*foot,z0+nz*foot)-.025),h1=Math.min(top-.035,sample(x1+nx*foot,z1+nz*foot)-.025)
    quad(new THREE.Vector3(x0+nx*foot,h0,z0+nz*foot),new THREE.Vector3(x1+nx*foot,h1,z1+nz*foot),new THREE.Vector3(x1,top-.033,z1),new THREE.Vector3(x0,top-.033,z0),wall)
    quad(new THREE.Vector3(x0+nx*.012,top-.033,z0+nz*.012),new THREE.Vector3(x1+nx*.012,top-.033,z1+nz*.012),new THREE.Vector3(x1+nx*.016,top,z1+nz*.016),new THREE.Vector3(x0+nx*.016,top,z0+nz*.016),trim)
    // Layered coping courses make the large retaining wall read as actual
    // load-bearing masonry rather than a vertical extruded block.
    for(const depth of [.18,.42,.68]){const belt=top-depth;if(belt>Math.max(h0,h1)+.055){
      quad(new THREE.Vector3(x0+nx*.020,belt-.012,z0+nz*.020),new THREE.Vector3(x1+nx*.020,belt-.012,z1+nz*.020),new THREE.Vector3(x1+nx*.024,belt+.010,z1+nz*.024),new THREE.Vector3(x0+nx*.024,belt+.010,z0+nz*.024),trim)
    }}
    // Stone courses and lower weathered plinth follow the terrain rather
    // than sit suspended. Periodic pilasters give the basement visual load.
    if(j%3===1){const mid=(u+v)*.5,x=ax+dx*mid,z=az+dz*mid,base=Math.min(top-.028,sample(x+nx*.044,z+nz*.044)-.023),h=top-base-.03;if(h>.125){
      const pier=new THREE.Mesh(new THREE.BoxGeometry(.068,h,.075),trim);pier.rotation.y=Math.atan2(nx,nz);pier.position.set(x+nx*.028,base+h*.5,z+nz*.028);pier.castShadow=pier.receiveShadow=true;group.add(pier)
    }}
  }
 }
 // Three connected switchback flights span the steep existing south face.
 // This preserves the actual gate and nearby mapped travel routes while
 // avoiding a near-vertical ladder. A small stone landing turns each flight.
 const front=.615*scale,start=top-.012,lastX=-.66*scale,lastZ=front+.50*scale,base=sample(lastX,lastZ)+.022
 const path=[{x:0,z:front+.075*scale,y:start},{x:-.66*scale,z:front+.075*scale,y:THREE.MathUtils.lerp(start,base,.32)},
  {x:-.66*scale,z:front+.28*scale,y:THREE.MathUtils.lerp(start,base,.32)},{x:.08*scale,z:front+.28*scale,y:THREE.MathUtils.lerp(start,base,.68)},
  {x:.08*scale,z:lastZ,y:THREE.MathUtils.lerp(start,base,.68)},{x:lastX,z:lastZ,y:base}]
 const landing=(x:number,y:number,z:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.205*scale,.038,.205*scale),trim);m.position.set(x,y-.019,z);m.castShadow=m.receiveShadow=true;group.add(m)}
 for(const p of path)landing(p.x,p.y,p.z)
 for(let k=0;k<path.length-1;k++){const a=path[k],b=path[k+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),theta=Math.atan2(dx,dz),n=Math.max(3,Math.ceil(len/(.063*scale)));
  for(let i=0;i<n;i++){const u=(i+.5)/n,x=a.x+dx*u,z=a.z+dz*u,y=THREE.MathUtils.lerp(a.y,b.y,u),ground=sample(x,z)-.012
    if(!land(cx+x/width,cy+z/height))continue
    const stair=new THREE.Mesh(new THREE.BoxGeometry(.182*scale,.046,len/n+.006),i%4===0?trim:wall);stair.rotation.y=theta;stair.position.set(x,y-.023,z);stair.castShadow=stair.receiveShadow=true;group.add(stair)
    // Stone spine and supporting pilasters below the stair flights.
    if(i%3===1&&y-ground>.06){const h=y-ground-.037,support=new THREE.Mesh(new THREE.BoxGeometry(.088*scale,h,.105*scale),wall);support.rotation.y=theta;support.position.set(x,ground+h*.5,z);support.castShadow=support.receiveShadow=true;group.add(support)}
    // A low stone balustrade along each side; the opening at landings stays clear.
    if(i>0&&i<n-1){for(const side of [-1,1]){const nx=Math.cos(theta)*side,nz=-Math.sin(theta)*side;const rail=new THREE.Mesh(new THREE.BoxGeometry(.023,.042,len/n+.004),trim);rail.rotation.y=theta;rail.position.set(x+nx*.091*scale,y+.021,z+nz*.091*scale);rail.castShadow=rail.receiveShadow=true;group.add(rail)}}
  }
 }
 for(const [m,b]of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const o=new THREE.Mesh(geo,m);o.castShadow=o.receiveShadow=true;group.add(o)}
 let triangles=0;group.traverse(o=>{if(o instanceof THREE.Mesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3})
 return {group,top,triangles,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});[wall,trim,floor].forEach(m=>m.dispose())}}
}
