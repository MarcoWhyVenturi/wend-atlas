import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
import {revirriumScale,revirriumDistricts,revirriumRoadApproaches,revirriumQuayWalk,revirriumWardWalk} from './revirrium-layout'

type Vertex=[number,number,number]
type District={id:string;x:number;z:number;w:number;d:number}
export type IndependentTerraceLayout={name:string;scale:number;districts:readonly District[];baseId:string;wallColor:string;floorColor:string;roads:readonly {id:string;points:readonly [number,number][];half:number}[];links:readonly {from:string;to?:string;points:readonly [number,number][];half:number}[]}
/** Three independent source terraces leave the original central road open.
 * Low coastal works follow the actual shore without modifying any raster. */
export function createIndependentTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number,layout:IndependentTerraceLayout){
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 const group=new THREE.Group();group.name=layout.name;group.position.set((cx-.5)*width,0,(cy-.5)*height)
 const stone=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving')
 const wall=new THREE.MeshStandardMaterial({color:layout.wallColor,map:stone?.map??null,bumpMap:stone?.bumpMap??null,bumpScale:.004,roughness:.95,side:THREE.DoubleSide})
 const floor=new THREE.MeshStandardMaterial({color:layout.floorColor,map:paving?.map??null,bumpMap:paving?.bumpMap??null,bumpScale:.003,roughness:.96,side:THREE.DoubleSide})
 const batches=new Map<THREE.Material,{p:number[];uv:number[]}>()
 const tri=(a:Vertex,b:Vertex,c:Vertex,m:THREE.Material,horizontal=false)=>{const out=batches.get(m)??{p:[],uv:[]};for(const [x,y,z] of [a,b,c]){out.p.push(x,y,z);out.uv.push(horizontal?x/.28:(x+z)/.24,horizontal?z/.28:y/.24)}batches.set(m,out)}
 const quad=(a:Vertex,b:Vertex,c:Vertex,d:Vertex,m:THREE.Material,horizontal=false)=>{tri(a,b,c,m,horizontal);tri(a,c,d,m,horizontal)}
 const districtTops:Record<string,number>={};let maxExposed=0
 for(const d of layout.districts){
   const x=d.x*layout.scale,z=d.z*layout.scale,a=x-d.w*layout.scale/2,b=x+d.w*layout.scale/2,c=z-d.d*layout.scale/2,e=z+d.d*layout.scale/2
   const nx=Math.ceil((b-a)/.012),nz=Math.ceil((e-c)/.012);let top=-Infinity
   for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)top=Math.max(top,sample(THREE.MathUtils.lerp(a,b,i/nx),THREE.MathUtils.lerp(c,e,j/nz)))
   top+=.010;districtTops[d.id]=top
   const edge=(lx:number,lz:number,rx:number,rz:number)=>{
     const n=Math.ceil(Math.hypot(rx-lx,rz-lz)/.018)
     for(let i=0;i<n;i++){
        const x0=THREE.MathUtils.lerp(lx,rx,i/n),z0=THREE.MathUtils.lerp(lz,rz,i/n),x1=THREE.MathUtils.lerp(lx,rx,(i+1)/n),z1=THREE.MathUtils.lerp(lz,rz,(i+1)/n)
        const y0=sample(x0,z0),y1=sample(x1,z1);maxExposed=Math.max(maxExposed,top-y0,top-y1)
        quad([x0,y0-.012,z0],[x1,y1-.012,z1],[x1,top,z1],[x0,top,z0],wall)
     }
   }
   edge(a,c,b,c);edge(b,c,b,e);edge(b,e,a,e);edge(a,e,a,c)
   quad([a,top,c],[a,top,e],[b,top,e],[b,top,c],floor,true)
 }
 // Connect platforms to the source road shoulders and shore without
 // crossing the existing central carriageway.
 const walkway=(points:readonly [number,number][],half:number,start:number,end:number,stepped:boolean)=>{
   const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0)
   let prior=0
   const level=(dist:number,x:number,z:number)=>Math.max(THREE.MathUtils.lerp(start,end,dist/total),sample(x,z)+.010)
   for(let j=0;j<lengths.length;j++){
     const [a,b]=points[j],[c,d]=points[j+1],len=lengths[j],dx=(c-a)/len,dz=(d-b)/len,n=Math.ceil(len/.024)
     const point=(t:number,side:number):[number,number]=>[a+(c-a)*t+dz*half*side,b+(d-b)*t-dx*half*side]
     const at=(t:number,side:number):Vertex=>{const q=point(t,side);return [q[0],level(prior+t*len,...q),q[1]]}
     for(let i=0;i<n;i++){
       const t=i/n,u=(i+1)/n,l=at(t,-1),r=at(t,1),ll=at(u,-1),rr=at(u,1)
       if(stepped){const y=Math.max(l[1],r[1],ll[1],rr[1]),next=Math.max(ll[1],rr[1]);l[1]=r[1]=ll[1]=rr[1]=y
         quad([ll[0],next,ll[2]],[rr[0],next,rr[2]],rr,ll,wall)}
       quad(l,ll,rr,r,floor,true)
       quad([l[0],sample(l[0],l[2])-.008,l[2]],[ll[0],sample(ll[0],ll[2])-.008,ll[2]],ll,l,wall)
       quad([r[0],sample(r[0],r[2])-.008,r[2]],r,rr,[rr[0],sample(rr[0],rr[2])-.008,rr[2]],wall)
     }
     prior+=len
     if(j<lengths.length-1){const [x,z]=points[j+1],y=level(prior,x,z),rad=half*1.12
       for(let k=0;k<12;k++){const a=k*Math.PI/6,b=(k+1)*Math.PI/6,x0=x+Math.cos(a)*rad,z0=z+Math.sin(a)*rad,x1=x+Math.cos(b)*rad,z1=z+Math.sin(b)*rad;tri([x,y,z],[x1,y,z1],[x0,y,z0],floor,true);quad([x0,sample(x0,z0)-.008,z0],[x1,sample(x1,z1)-.008,z1],[x1,y,z1],[x0,y,z0],wall)}
     }
   }
 }
 const surface=(id:string)=>districtTops[id]+.020*layout.scale
 for(const d of layout.roads){
    const [x,z]=d.points.at(-1)!,[px,pz]=d.points.at(-2)!,len=Math.hypot(x-px,z-pz),nx=(z-pz)/len*d.half,nz=-(x-px)/len*d.half
    const end=Math.max(sample(x-nx,z-nz),sample(x+nx,z+nz),sample(x,z))+.014
    walkway(d.points,d.half,surface(d.id),end,false)
 }
 for(const d of layout.links){const [x,z]=d.points.at(-1)!;walkway(d.points,d.half,surface(d.from),d.to?surface(d.to):Math.max(.066,sample(x,z)+.014),true)}
 let triangles=0
 for(const [m,b] of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);triangles+=b.p.length/9}
 return {group,top:districtTops[layout.baseId],triangles,maxExposed,districtTops,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});wall.dispose();floor.dispose()}}
}
export function createRevirriumTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 return createIndependentTerraces(cx,cy,width,height,elevation,{name:'Revirrium independent native terraces',scale:revirriumScale,districts:revirriumDistricts,baseId:'warehouses',wallColor:'#897761',floorColor:'#b7a387',roads:revirriumRoadApproaches.map(d=>({id:d.id,points:[[d.x0,d.z],[d.x1,d.z]],half:d.half})),links:[{from:'merchant',to:'warehouses',...revirriumWardWalk},{from:'warehouses',...revirriumQuayWalk}]})
}
export function fitIndependentLevels(model:THREE.Group,top:number,tops:Record<string,number>,config:{container:string;prefix:string;studio:string;districts:readonly District[];flag:string}){
 if(model.userData[config.flag])return
 const city=model.getObjectByName(config.container);if(!city)return
 const studio=city.getObjectByName(config.studio);if(studio)studio.visible=false
 model.userData.lanternAnchors=[];model.userData.chimneyAnchors=[]
 for(const d of config.districts){
    const piece=city.getObjectByName(config.prefix+d.id);if(!piece)continue
    piece.position.y=(tops[d.id]-top)/model.scale.y
    for(const a of piece.userData.lanternAnchors??[])model.userData.lanternAnchors.push({position:[a.position[0]+piece.position.x,a.position[1]+piece.position.y,a.position[2]+piece.position.z],priority:a.priority})
    for(const a of piece.userData.chimneyAnchors??[])model.userData.chimneyAnchors.push([a[0]+piece.position.x,a[1]+piece.position.y,a[2]+piece.position.z])
 }
 model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model,true);model.userData.atlasLift=bounds.max.y-model.position.y+.085;model.userData[config.flag]=true
}

export function fitRevirriumLevels(model:THREE.Group,top:number,tops:Record<string,number>){fitIndependentLevels(model,top,tops,{container:'revirrium-districts',prefix:'revirrium-district-',studio:'revirrium-studio-bases',districts:revirriumDistricts,flag:'revirriumGroundFitted'})}
