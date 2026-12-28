import * as THREE from 'three'
import boundaryData from './boundary-lines.json'
type Climate={dry:number;ash:number;cold:number}
type Place={xy:number[];kind:string;id:string}
type Options={width:number;height:number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>string;climate:(x:number,y:number)=>Climate;clearSurface:(x:number,y:number)=>boolean;places:Place[]}

/** Small, interpretive cultivated landscapes near documented settlements.
 * No new towns, ownership, trade routes, or crop lore are established. */
export function createFarmland(o:Options){
 const rng=(()=>{let n=367911;return()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296}})()
 const {width:W,height:H}=o,group=new THREE.Group();group.name='Interpretive rural field plots near existing settlements'
 const gx=800,gz=Math.round(gx*H/W)
 function surface(x:number,y:number){
   const xx=THREE.MathUtils.clamp(x,0,1)*gx,zz=THREE.MathUtils.clamp(y,0,1)*gz,i=Math.min(gx-1,Math.floor(xx)),j=Math.min(gz-1,Math.floor(zz)),u=xx-i,v=zz-j
   const a=o.elevation(i/gx,j/gz),b=o.elevation(i/gx,(j+1)/gz),e=o.elevation((i+1)/gx,j/gz),c=o.elevation((i+1)/gx,(j+1)/gz)
   return u+v<=1?a+(e-a)*u+(b-a)*v:c+(b-c)*(1-u)+(e-c)*(1-v)
 }
 const city=o.places.filter(p=>['city','capital','settlement'].includes(p.kind)&&!['psd-134','psd-135'].includes(p.id))
 const plots:{x:number;y:number;radius:number}[]=[]
 const base:number[]=[],baseColor:number[]=[],row:number[]=[],rowColor:number[]=[]
 const posts:{x:number;y:number;z:number;size:number;color:THREE.Color}[]=[],rails:{a:THREE.Vector3;b:THREE.Vector3;color:THREE.Color}[]=[],hay:{x:number;y:number;z:number;angle:number;color:THREE.Color}[]=[],sheds:{x:number;y:number;z:number;angle:number;color:THREE.Color}[]=[]
 const dist=(x:number,y:number,a:number,b:number)=>Math.hypot((x-a)*W,(y-b)*H)
 const tint=(color:string)=>new THREE.Color(color)
 const colors=[
   ['#7f8251','#697442'],['#ab9560','#85774e'],['#8b7955','#68593d'],
   ['#9c9a60','#777b4c'],['#5d7449','#4d673e']
 ]
 for(const p of city){
   const [cx,cy]=p.xy,cl=o.climate(cx,cy)
   if(cl.cold>.43||cl.ash>.26||cl.dry>.66)continue
   let accepted=0;const start=rng()*Math.PI*2
   for(let i=0;i<24&&accepted<(p.kind==='capital'?4:3);i++){
     const a=start+i*2.39996,d=1.02+rng()*1.46,x=cx+Math.cos(a)*d/W,y=cy+Math.sin(a)*d/H
     const w=.39+rng()*.43,h=.29+rng()*.30,radius=Math.hypot(w,h)*.53,theta=a*.63+rng()*.7,ct=Math.cos(theta),st=Math.sin(theta)
     const taper=(rng()-.5)*.27,curve=(rng()-.5)*.09
     const uv=(u:number,v:number)=>{const uu=u*(1+taper*v/h),vv=v+curve*(u/w)*(u/w);return [x+(uu*ct-vv*st)/W,y+(uu*st+vv*ct)/H]}
     const samples=[];let valid=true
     for(const u of [-w*.5,0,w*.5])for(const v of [-h*.5,0,h*.5]){
       const [xx,yy]=uv(u,v);samples.push(surface(xx,yy));const c=o.climate(xx,yy)
       if(o.region(xx,yy)!=='plains'||o.clearSurface(xx,yy)||c.ash>.27||c.cold>.45||c.dry>.69||
          city.some(s=>dist(xx,yy,s.xy[0],s.xy[1])<.76)||
          boundaryData.points.some(b=>dist(xx,yy,b[0],b[1])<.14))valid=false
     }
     if(!valid||Math.max(...samples)-Math.min(...samples)>.18||plots.some(q=>dist(x,y,q.x,q.y)<radius+q.radius+.065))continue
     plots.push({x,y,radius});accepted++
     const palette=colors[Math.floor(rng()*colors.length)],mul=.89+rng()*.21,soil=tint(palette[0]).multiplyScalar(mul),furrow=tint(palette[1]).multiplyScalar(mul)
     const point=(u:number,v:number,lift:number)=>{const [xx,yy]=uv(u,v);return [(xx-.5)*W,surface(xx,yy)+lift,(yy-.5)*H]}
     const face=(positions:number[],colorArray:number[],col:THREE.Color,a:number[],b:number[],c:number[])=>{positions.push(...a,...b,...c);for(let k=0;k<3;k++)colorArray.push(col.r,col.g,col.b)}
     const quad=(positions:number[],colorArray:number[],col:THREE.Color,u0:number,u1:number,v0:number,v1:number,lift:number)=>{
       const a=point(u0,v0,lift),b=point(u1,v0,lift),c=point(u0,v1,lift),d=point(u1,v1,lift);face(positions,colorArray,col,a,c,b);face(positions,colorArray,col,b,c,d)
     }
     // Subdivide the small patch so it follows the rendered triangular terrain.
     for(let j=0;j<5;j++)for(let k=0;k<6;k++){
       const u0=-w/2+k*w/6,u1=u0+w/6,v0=-h/2+j*h/5,v1=v0+h/5
       const shade=soil.clone().multiplyScalar(.95+rng()*.10);quad(base,baseColor,shade,u0,u1,v0,v1,.018)
     }
     // A subset of plots has an irregular timber enclosure with a visible gate.
     // All details remain inside the same validated agricultural footprint.
     const wood=tint('#5d4932').multiplyScalar(.88+rng()*.33)
     if(rng()>.31){
       const corners=[[-w*.47,-h*.46],[w*.47,-h*.46],[w*.47,h*.46],[-w*.47,h*.46]]
       for(let side=0;side<4;side++){
         const a=corners[side],b=corners[(side+1)%4],n=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.10))
         let previous:THREE.Vector3|null=null
         for(let k=0;k<=n;k++){
           const u=THREE.MathUtils.lerp(a[0],b[0],k/n),v=THREE.MathUtils.lerp(a[1],b[1],k/n),p0=point(u,v,.041),p1=new THREE.Vector3(...p0 as [number,number,number])
           posts.push({x:p1.x,y:p1.y,z:p1.z,size:.79+rng()*.41,color:wood.clone().multiplyScalar(.86+rng()*.25)})
           if(previous&&!(side===1&&k===Math.ceil(n/2))){rails.push({a:previous,b:p1,color:wood});}
           previous=p1
         }
       }
     }
     // Small hay bales and a few weathered field shelters are decorative, never
     // new settlement records. Keep clear of roads, water, boundaries and cities.
     if(palette[0]==='#ab9560'||palette[0]==='#9c9a60')for(let k=0;k<2;k++){
       const pp=point(w*.28,h*(k*.22-.16),.038);hay.push({x:pp[0],y:pp[1],z:pp[2],angle:a+k*.19,color:tint('#bd9a51').multiplyScalar(.9+rng()*.2)})
     }
     if(accepted===1&&rng()>.38){const pp=point(-w*.25,-h*.26,.06);sheds.push({x:pp[0],y:pp[1],z:pp[2],angle:theta,color:tint(cl.dry>.40?'#9b7650':'#75624a')})}
     const nr=Math.max(4,Math.round(w/.052))
     for(let k=0;k<nr;k++){
       const u=-w/2+(k+.5)*w/nr,strip=Math.min(.014,w/nr*.28)
       for(let j=0;j<6;j++){const v0=-h*.46+j*h*.92/6,v1=v0+h*.92/6;quad(row,rowColor,furrow,u-strip,u+strip,v0,v1,.025)}
     }
   }
 }
 function mesh(positions:number[],colors:number[],name:string){
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere()
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.name=name;group.add(m);return m
 }
 const ground=mesh(base,baseColor,'Colored field patches'),furrows=mesh(row,rowColor,'Terrain-following crop rows')
 const obj=new THREE.Object3D(),matRural=new THREE.MeshStandardMaterial({color:'#fff',roughness:.92})
 const postMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(.011,.014,.073,6),matRural,posts.length)
 posts.forEach((p,i)=>{obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,0,0);obj.scale.set(p.size,p.size,p.size);obj.updateMatrix();postMesh.setMatrixAt(i,obj.matrix);postMesh.setColorAt(i,p.color)})
 postMesh.name='Decorative field fence posts';group.add(postMesh)
 const railMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.012,.012,1),matRural,rails.length)
 rails.forEach((r,i)=>{const d=r.b.clone().sub(r.a);obj.position.copy(r.a).add(r.b).multiplyScalar(.5);obj.position.y+=.005;obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.clone().normalize());obj.scale.set(1,1,d.length());obj.updateMatrix();railMesh.setMatrixAt(i,obj.matrix);railMesh.setColorAt(i,r.color)})
 railMesh.name='Weathered timber field rails';group.add(railMesh)
 const baleMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(.033,.035,.067,10),matRural,hay.length)
 hay.forEach((p,i)=>{obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,p.angle,Math.PI/2);obj.scale.set(1,1,1);obj.updateMatrix();baleMesh.setMatrixAt(i,obj.matrix);baleMesh.setColorAt(i,p.color)})
 baleMesh.name='Small interpretive bundles of hay';group.add(baleMesh)
 const shedWalls=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.10,.15),matRural,sheds.length)
 const roofGeo=new THREE.BufferGeometry();roofGeo.setAttribute('position',new THREE.Float32BufferAttribute([- .085,0,-.088,.085,0,-.088,0,.060,-.088,-.085,0,.088,0,.060,.088,.085,0,.088,-.085,0,-.088,0,.060,-.088,-.085,0,.088,0,.060,-.088,0,.060,.088,-.085,0,.088,.085,0,-.088,.085,0,.088,0,.060,-.088,0,.060,-.088,.085,0,.088,0,.060,.088],3));{const v=roofGeo.attributes.position;for(let i=0;i<v.count;i+=3){const x=v.getX(i+1),y=v.getY(i+1),z=v.getZ(i+1);v.setXYZ(i+1,v.getX(i+2),v.getY(i+2),v.getZ(i+2));v.setXYZ(i+2,x,y,z)}}roofGeo.computeVertexNormals()
 const shedRoofs=new THREE.InstancedMesh(roofGeo,matRural,sheds.length)
 sheds.forEach((p,i)=>{obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,p.angle,0);obj.scale.set(1,1,1);obj.updateMatrix();shedWalls.setMatrixAt(i,obj.matrix);shedWalls.setColorAt(i,p.color);obj.position.y+=.052;obj.updateMatrix();shedRoofs.setMatrixAt(i,obj.matrix);shedRoofs.setColorAt(i,tint('#5a3b2b'))})
 shedWalls.name='Small field shelter walls';shedRoofs.name='Small pitched field shelter roofs';group.add(shedWalls,shedRoofs)
 for(const m of [postMesh,railMesh,baleMesh,shedWalls,shedRoofs])m.computeBoundingSphere()

 return {group,count:plots.length,details:posts.length+rails.length+hay.length+sheds.length,dispose(){for(const m of [ground,furrows]){m.geometry.dispose();m.material.dispose()}for(const m of [postMesh,railMesh,baleMesh,shedWalls,shedRoofs]){m.geometry.dispose();m.dispose()}matRural.dispose();group.removeFromParent()}}
}
