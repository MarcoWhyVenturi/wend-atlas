import * as THREE from 'three'
import {getArchitecturalSurface,getBridgeSurface} from './scene-architecture'

export type FieldShelter={x:number;y:number;z:number;angle:number;color:THREE.Color;warm:boolean}
type V=[number,number,number]
type Batch={position:number[];uv:number[];color:number[]}
const batch=():Batch=>({position:[],uv:[],color:[]})
const hash=(x:number,z:number)=>Math.abs(Math.imul(Math.round(x*1e4),2654435761)^Math.imul(Math.round(z*1e4),1597334677))

/** Regional farm details occupy exactly the old shelter footprint. They are
 * batched by surface rather than duplicating a draw call per little barn. */
export function createFieldShelters(sheds:FieldShelter[],surface:(x:number,z:number)=>number){
 const wall=batch(),roof=batch(),variants=new Set<string>(),bounds:{x:number;z:number;radius:number;kind:string;maxGap:number}[]=[]
 const group=new THREE.Group();group.name='Weathered regional field shelters'
 for(const p of sheds){
   const k=hash(p.x,p.z)%3,warm=p.warm,ct=Math.cos(p.angle),st=Math.sin(p.angle)
   const kind=(warm?'warm-':'woodland-')+['gable','offset-gable','lean-to'][k];variants.add(kind)
   const transform=(x:number,z:number):[number,number]=>[p.x+x*ct+z*st,p.z-x*st+z*ct]
   const ground=(x:number,z:number)=>surface(...transform(x,z))
   let foot=p.y-.05
   for(const x of [-.065,0,.065])for(const z of [-.075,0,.075])foot=Math.max(foot,ground(x,z)+.008)
   const B=foot+.009,high=B+(k===2?.128:.146),low=B+.090,mid=k===1?.020:0
   const left=k===2?high:low,right=low,apex=k===2?left:high
   const oak=new THREE.Color(warm?'#b49264':'#8d7253'),wood=p.color.clone().lerp(oak,.70),edge=new THREE.Color(warm?'#6e4c32':'#594532'),plaster=new THREE.Color(warm?'#ceb08a':'#a79b80'),dark=new THREE.Color('#2f2923')
   const roofColor=new THREE.Color(warm?(k===1?'#b06b44':'#bd8054'):(k===1?'#575d54':'#726044'))
   let radius=0,maxGap=-Infinity
   const tri=(dst:Batch,col:THREE.Color,a:V,b:V,c:V,horizontal=false)=>{
     const shade=[a,b,c]
     for(const [x,y,z] of shade){
       const [xx,zz]=transform(x,z);dst.position.push(xx,y,zz);radius=Math.max(radius,Math.hypot(x,z))
       dst.uv.push(horizontal?x/.13:(Math.abs(a[0]-b[0])+Math.abs(a[0]-c[0])>.001?x:z)/.13,horizontal?z/.15:(y-B)/.13)
       dst.color.push(col.r,col.g,col.b)
     }
   }
   const quad=(dst:Batch,col:THREE.Color,a:V,b:V,c:V,d:V,horizontal=false)=>{tri(dst,col,a,b,c,horizontal);tri(dst,col,a,c,d,horizontal)}
   const box=(dst:Batch,col:THREE.Color,x:number,y:number,z:number,w:number,h:number,d:number)=>{
     const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2
     quad(dst,col,[a,c,g],[b,c,g],[b,e,g],[a,e,g])
     quad(dst,col,[b,c,f],[a,c,f],[a,e,f],[b,e,f])
     quad(dst,col,[a,c,f],[a,c,g],[a,e,g],[a,e,f])
     quad(dst,col,[b,c,g],[b,c,f],[b,e,f],[b,e,g])
     quad(dst,col,[a,e,f],[a,e,g],[b,e,g],[b,e,f],true)
     quad(dst,col,[a,c,g],[a,c,f],[b,c,f],[b,c,g],true)
   }
   const stone=new THREE.Color(warm?'#8b7862':'#716b60')
   // Retaining skirt samples the actual terrain along all four walls.
   // A shed cannot float on a locally sloping field, and the crop remains.
   const corners:[number,number][]=[[-.065,-.075],[-.065,.075],[.065,.075],[.065,-.075]]
   for(let j=0;j<4;j++){
     const a=corners[j],b=corners[(j+1)%4]
     const n=8,at=(t:number):[number,number]=>[THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)]
     for(let i=0;i<n;i++){
       const l=at(i/n),r=at((i+1)/n);let g0=Math.min(B,ground(...l)-.006),g1=Math.min(B,ground(...r)-.006),gap=-Infinity
       for(let q=0;q<=8;q++){const v=at((i+q/8)/n);gap=Math.max(gap,THREE.MathUtils.lerp(g0,g1,q/8)-ground(...v))}
       // Lower the segment if interpolation crosses a native terrain triangle.
       const margin=Math.max(0,gap+.004);g0-=margin;g1-=margin;maxGap=Math.max(maxGap,gap-margin)
       quad(wall,stone,[l[0],g0,l[1]],[r[0],g1,r[1]],[r[0],B,r[1]],[l[0],B,l[1]])
     }
   }
   // Walls are a timber shelter or a warmer plaster-and-frame structure.
   const body=k===1?plaster:wood
   box(wall,body,0,(B+low)/2,0,.126,low-B,.146)
   const fillGable=(z:number,front:boolean)=>{
     if(k===2){const a:V=[-.063,low,z],b:V=[.063,low,z],c:V=[-.063,left,z];tri(wall,body,a,front?b:c,front?c:b)}
     else{const a:V=[-.063,low,z],b:V=[.063,low,z],c:V=[mid,apex,z];tri(wall,body,a,front?b:c,front?c:b)}
   }
   fillGable(.073,true);fillGable(-.073,false)
   if(k===2)quad(wall,body,[-.063,low,-.073],[-.063,low,.073],[-.063,left,.073],[-.063,left,-.073])
   // Dark framing at the corners, eaves and sill; a real inset-looking wide
   // double barn door and shutters read at the closest map zoom.
   for(const sign of [-1,1]){
     for(const z of [-.073,.073])box(wall,edge,sign*.061,(B+low)/2,z,.008,low-B,.007)
     box(wall,edge,0,B+.005,sign*.074,.128,.011,.005)
     box(wall,edge,0,low-.003,sign*.074,.128,.008,.005)
     box(wall,edge,sign*.064,B+.006,0,.006,.012,.146)
     box(wall,dark,sign*.064,B+.054,-.015,.003,.021,.027)
     for(const z of [-.030,.001])box(wall,edge,sign*.065,B+.054,z,.004,.025,.006)
   }
   box(wall,dark,0,B+.037,.074,.061,.071,.005)
   for(const s of [-1,1]){
     box(wall,wood.clone().multiplyScalar(.76),s*.016,B+.036,.077,.028,.065,.004)
     box(wall,edge,s*.016,B+.052,.080,.025,.005,.002)
     box(wall,edge,s*.016,B+.021,.080,.025,.005,.002)
     box(wall,dark,s*.006,B+.037,.081,.003,.004,.002)
   }
   box(wall,edge,0,B+.073,.077,.068,.006,.006)
   if(k!==1)for(const z of [-.045,-.015,.015,.045])for(const side of [-1,1])box(wall,wood.clone().multiplyScalar(.84),side*.064,B+.037,z,.003,.071,.003)
   // Thin weathered roof surfaces, with irregular courses rather than a
   // solid flat red block; all overhangs stay inside the old .17 x .176 roof.
   const spans=k===2?[[-.083,.083,left+.006,right+.006]]:[[-.083,mid,left+.006,apex+.006],[mid,.083,apex+.006,right+.006]]
   for(const [a,b,y0,y1] of spans){
     const at=(x:number)=>THREE.MathUtils.lerp(y0,y1,(x-a)/(b-a))
     quad(roof,roofColor,[a,y0,-.087],[a,y0,.087],[b,y1,.087],[b,y1,-.087],true)
     // Thin underside and end faces give the eaves a real silhouette.
     quad(roof,edge,[a,y0-.004,.087],[a,y0-.004,-.087],[a,y0,-.087],[a,y0,.087])
     for(const z of [-.087,.087]){
       const A:V=[a,y0-.004,z],B0:V=[b,y1-.004,z],C:V=[b,y1,z],D:V=[a,y0,z]
       quad(roof,edge,...(z>0?[A,B0,C,D]:[B0,A,D,C]) as [V,V,V,V])
     }
     for(let i=1;i<4;i++){const x=THREE.MathUtils.lerp(a,b,i/4),d=.0018,l=x-d,r=x+d
       quad(roof,roofColor.clone().multiplyScalar(i%2?.84:1.18),[l,at(l)+.001,-.086],[l,at(l)+.001,.086],[r,at(r)+.001,.086],[r,at(r)+.001,-.086],true)}
   }
   if(k!==2)box(roof,roofColor.clone().multiplyScalar(1.13),mid,apex+.008,0,.009,.006,.174)
   bounds.push({x:p.x,z:p.z,radius,kind,maxGap})
 }
 const wood=getBridgeSurface('wood'),slate=getArchitecturalSurface('slate')
 const build=(src:Batch,name:string,material:THREE.MeshStandardMaterial)=>{
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(src.position,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(src.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(src.color,3));g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,material);m.name=name;m.castShadow=m.receiveShadow=true;group.add(m);return m
 }
 const walls=build(wall,'Field shelter walls, frames and footings',new THREE.MeshStandardMaterial({vertexColors:true,map:wood.map,bumpMap:wood.bumpMap,bumpScale:.0015,roughness:.96,side:THREE.DoubleSide}))
 const roofs=build(roof,'Weathered field shelter roof courses',new THREE.MeshStandardMaterial({vertexColors:true,map:slate?.map??null,bumpMap:slate?.bumpMap??null,bumpScale:.0015,roughness:.94,side:THREE.DoubleSide}))
 return {group,count:sheds.length,variants:variants.size,bounds,triangles:(wall.position.length+roof.position.length)/9,dispose(){for(const m of [walls,roofs]){m.geometry.dispose();m.material.dispose()}}}
}
