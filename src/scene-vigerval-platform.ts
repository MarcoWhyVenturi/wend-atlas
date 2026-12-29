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
 const group=new THREE.Group();group.name='Vigerval terrain-conforming retaining wall and east gate path';group.position.set((cx-.5)*width,0,(cy-.5)*height)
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
    // Keep only a shallow masonry skirt where the castle actually meets the cliff.
    const foot=.066,h0=Math.min(top-.035,sample(x0+nx*foot,z0+nz*foot)-.025),h1=Math.min(top-.035,sample(x1+nx*foot,z1+nz*foot)-.025);
    const masonry=.17,lower0=Math.max(h0,top-masonry),lower1=Math.max(h1,top-masonry)
    quad(new THREE.Vector3(x0+nx*.021,lower0,z0+nz*.021),new THREE.Vector3(x1+nx*.021,lower1,z1+nz*.021),new THREE.Vector3(x1,top-.033,z1),new THREE.Vector3(x0,top-.033,z0),wall)
    quad(new THREE.Vector3(x0+nx*.012,top-.033,z0+nz*.012),new THREE.Vector3(x1+nx*.012,top-.033,z1+nz*.012),new THREE.Vector3(x1+nx*.016,top,z1+nz*.016),new THREE.Vector3(x0+nx*.016,top,z0+nz*.016),trim)
    if(j%3===1){const mid=(u+v)*.5,x=ax+dx*mid,z=az+dz*mid,base=Math.max(top-masonry,Math.min(top-.028,sample(x+nx*.044,z+nz*.044)-.023)),h=top-base-.03;
      if(h>.06){const pier=new THREE.Mesh(new THREE.BoxGeometry(.068,h,.075),trim);pier.rotation.y=Math.atan2(nx,nz);pier.position.set(x+nx*.028,base+h*.5,z+nz*.028);pier.castShadow=pier.receiveShadow=true;group.add(pier)}
    }
  }
 }
 // Gate approach hugs the existing east-facing terrain shoulder and joins
 // the registered road at its actual height. It never extends across the river.
 // The left bridge remains an independent mapped crossing.
 const front=.615*scale,start=top+.008,endX=.96*scale,endZ=.495*scale,base=sample(endX,endZ)+.024
 const path=[{x:0,z:front+.060*scale,y:start},
 {x:.47*scale,z:front+.060*scale,y:THREE.MathUtils.lerp(start,base,.51)},
 {x:.76*scale,z:front+.025*scale,y:THREE.MathUtils.lerp(start,base,.84)},
 {x:endX,z:endZ,y:base}]
 // Continuous paved causeway with actual terrain-supported sides, rather
 // than isolated stair blocks or pillars. At the steepest portions narrow
 // riser lines make the access read as a ramped medieval stone stair.
 const half=.082*scale;let causewayButtresses=0;
 const pathPoint=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number},t:number)=>{
   const x=THREE.MathUtils.lerp(a.x,b.x,t),z=THREE.MathUtils.lerp(a.z,b.z,t);
   return new THREE.Vector3(x,Math.max(sample(x,z)+.024,THREE.MathUtils.lerp(a.y,b.y,t)),z)
 }
 for(let k=0;k<path.length-1;k++){
   const a=path[k],b=path[k+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len,n=Math.max(4,Math.ceil(len/.047));
   const edge=(v:THREE.Vector3,d:number,y=v.y)=>new THREE.Vector3(v.x+nx*d,y,v.z+nz*d)
   for(let i=0;i<n;i++){
     const v=pathPoint(a,b,i/n),w=pathPoint(a,b,(i+1)/n);
     if(!land(cx+(v.x+w.x)/2/width,cy+(v.z+w.z)/2/height))continue
     const l0=edge(v,-half),r0=edge(v,half),l1=edge(w,-half),r1=edge(w,half)
     quad(l0,r0,r1,l1,floor,true)
     for(const side of [-1,1]){
       const v0=edge(v,side*half),w0=edge(w,side*half),g0=Math.min(v0.y-.007,sample(v0.x,v0.z)-.019),g1=Math.min(w0.y-.007,sample(w0.x,w0.z)-.019)
       quad(new THREE.Vector3(v0.x,g0,v0.z),new THREE.Vector3(w0.x,g1,w0.z),w0,v0,wall)
       // Sloped masonry buttresses reinforce only exposed tall retaining
       // walls. They are fitted to four actual terrain samples, not repeated
       // floating pillars, and never narrow the paved gate approach.
       if(i%3===1&&i<n-1){
         const mid=v.clone().lerp(w,.5),outer=side*(half+.056*scale),inner=side*(half-.004*scale),cap=side*(half+.023*scale),tangent=new THREE.Vector2(dx/len,dz/len),footWidth=.025*scale;
         const point=(along:number,offset:number,y:number)=>new THREE.Vector3(mid.x+tangent.x*along+nx*offset,y,mid.z+tangent.y*along+nz*offset);
         const base=[point(-footWidth,inner,0),point(footWidth,inner,0),point(footWidth,outer,0),point(-footWidth,outer,0)];
         if(base.every(p=>land(cx+p.x/width,cy+p.z/height))){
           base.forEach(p=>p.y=Math.min(mid.y-.035,sample(p.x,p.z)-.022));
           const h=mid.y-Math.max(...base.map(p=>p.y));
           if(h>.105*scale){
             const roof=mid.y-.032*scale,upper=[point(-footWidth*.68,inner,roof),point(footWidth*.68,inner,roof),point(footWidth*.68,cap,roof),point(-footWidth*.68,cap,roof)];
             for(const face of [[0,1],[1,2],[2,3],[3,0]])quad(base[face[0]],base[face[1]],upper[face[1]],upper[face[0]],wall);
             quad(upper[0],upper[1],upper[2],upper[3],trim,true);causewayButtresses++;
           }
         }
       }
       // Low weathered coping, not an unscaled decorative railing.
       if(i>0&&i<n-1){const inward=side*(half-.014),outer=side*(half+.005),high=.023;
         quad(edge(v,inward),edge(w,inward),edge(w,inward,w.y+high),edge(v,inward,v.y+high),trim)
         quad(edge(v,outer,v.y+high),edge(w,outer,w.y+high),edge(w,inward,w.y+high),edge(v,inward,v.y+high),trim,true)
         quad(edge(v,outer),edge(w,outer),edge(w,outer,w.y+high),edge(v,outer,v.y+high),trim)
       }
     }
     if((Math.abs(w.y-v.y)>.014||i%3===0)&&i>0){const u=pathPoint(a,b,Math.min(1,i/n+.22/n)),lift=.0035;
       quad(edge(v,-half+.014,v.y+lift),edge(v,half-.014,v.y+lift),edge(u,half-.014,u.y+lift),edge(u,-half+.014,u.y+lift),trim,true)
     }
   }
 }
 // Seamless turn landings close the angled segments in the access path.
 for(let i=0;i<path.length;i++){
   const p=path[i],y=Math.max(p.y,sample(p.x,p.z)+.024);
   const m=new THREE.Mesh(new THREE.BoxGeometry(half*2.05,.022,half*2.05),floor);m.position.set(p.x,y-.011,p.z);m.castShadow=m.receiveShadow=true;group.add(m)
 }
 for(const [m,b]of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const o=new THREE.Mesh(geo,m);o.castShadow=o.receiveShadow=true;group.add(o)}
 let triangles=0;group.traverse(o=>{if(o instanceof THREE.Mesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3})
 return {group,top,triangles,causewayButtresses,masonryDepth:.17,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});[wall,trim,floor].forEach(m=>m.dispose())}}
}
