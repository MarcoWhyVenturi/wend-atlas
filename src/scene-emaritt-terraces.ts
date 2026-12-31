import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
import {emarittScale,emarittDistricts,emarittApproach,emarittStairs} from './emaritt-layout'

type Vertex=[number,number,number]
/** Independent retaining walls follow the real terrain without altering the
 * elevation raster, road atlas, or the native glyph position. */
export function createEmarittTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 const group=new THREE.Group();group.name='Emaritt independent native hillside terraces';group.position.set((cx-.5)*width,0,(cy-.5)*height)
 const stone=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving')
 const wall=new THREE.MeshStandardMaterial({color:'#858074',map:stone?.map,bumpMap:stone?.bumpMap,bumpScale:.004,roughness:.96,side:THREE.DoubleSide})
 const floor=new THREE.MeshStandardMaterial({color:'#a59b88',map:paving?.map,bumpMap:paving?.bumpMap,bumpScale:.003,roughness:.96,side:THREE.DoubleSide})
 const batches=new Map<THREE.Material,{p:number[];uv:number[]}>()
 const tri=(a:Vertex,b:Vertex,c:Vertex,m:THREE.Material,horizontal=false)=>{const out=batches.get(m)??{p:[],uv:[]};for(const [x,y,z] of [a,b,c]){out.p.push(x,y,z);out.uv.push(horizontal?x/.28:(x+z)/.24,horizontal?z/.28:y/.24)}batches.set(m,out)}
 const quad=(a:Vertex,b:Vertex,c:Vertex,d:Vertex,m:THREE.Material,horizontal=false)=>{tri(a,b,c,m,horizontal);tri(a,c,d,m,horizontal)}
 const districtTops:Record<string,number>={};let maxExposed=0
 for(const d of emarittDistricts){
   const x=d.x*emarittScale,z=d.z*emarittScale,a=x-d.w*emarittScale/2,b=x+d.w*emarittScale/2,c=z-d.d*emarittScale/2,e=z+d.d*emarittScale/2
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
 const yardHeight=districtTops.yard+.020*emarittScale
 // Stepped stone alleys connect each upper terrace to the low freight court.
 for(const d of emarittDistricts.slice(0,2)){
   if(d.id==='yard')continue
   const x0=d.x*emarittScale,x1=emarittStairs.lowerX[d.id]*emarittScale
   const z0=(d.z+d.d/2)*emarittScale,z1=(emarittDistricts[2].z-emarittDistricts[2].d/2)*emarittScale
   const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),nx=dz/len*emarittStairs.half,nz=-dx/len*emarittStairs.half
   const high=districtTops[d.id]+.020*emarittScale,n=6
   const edge=(t:number,side:number):[number,number]=>[THREE.MathUtils.lerp(x0,x1,t)+nx*side,THREE.MathUtils.lerp(z0,z1,t)+nz*side]
   const stepY=(t:number)=>Math.max(THREE.MathUtils.lerp(high,yardHeight,t),sample(...edge(t,-1))+.009,sample(...edge(t,1))+.009,sample(...edge(t,0))+.009)
   for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n,la=edge(t,-1),ra=edge(t,1),lb=edge(u,-1),rb=edge(u,1)
      const ya=Math.max(stepY(t),stepY(u)),yb=stepY(u),a:Vertex=[la[0],ya,la[1]],b:Vertex=[lb[0],ya,lb[1]],c:Vertex=[rb[0],ya,rb[1]],e:Vertex=[ra[0],ya,ra[1]]
      quad(a,b,c,e,floor,true)
      quad([lb[0],yb,lb[1]],[rb[0],yb,rb[1]],c,b,wall)
      quad([la[0],sample(...la)-.008,la[1]],[lb[0],sample(...lb)-.008,lb[1]],b,a,wall)
      quad([ra[0],sample(...ra)-.008,ra[1]],e,c,[rb[0],sample(...rb)-.008,rb[1]],wall)
   }
 }
 // The original Y-road remains outside the city; only its soft mouth meets
 // the small entrance approach. No foundation overlays the carriageway.
 const {x,half,start,end}=emarittApproach,n=9,l=x-half,r=x+half,bottom=Math.max(sample(l,end),sample(r,end),sample(x,end))+.009
 const at=(xx:number,t:number):Vertex=>{const z=THREE.MathUtils.lerp(start,end,t);return [xx,Math.max(THREE.MathUtils.lerp(yardHeight,bottom,t),sample(xx,z)+.009),z]}
 for(let i=0;i<n;i++){
   const a=at(l,i/n),b=at(l,(i+1)/n),c=at(r,(i+1)/n),d=at(r,i/n)
   quad(a,b,c,d,floor,true)
   quad([l,sample(l,a[2])-.008,a[2]],[l,sample(l,b[2])-.008,b[2]],b,a,wall)
   quad([r,sample(r,d[2])-.008,d[2]],d,c,[r,sample(r,c[2])-.008,c[2]],wall)
 }
 let triangles=0
 for(const [m,b] of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);triangles+=b.p.length/9}
 return {group,top:districtTops.yard,triangles,maxExposed,districtTops,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});wall.dispose();floor.dispose()}}
}

/** Only the live map instance follows the surveyed district levels. Gallery
 * clones retain the sculpted studio arrangement and immutable geometries. */
export function fitEmarittLevels(model:THREE.Group,top:number,tops:Record<string,number>){
 if(model.userData.emarittGroundFitted)return
 const city=model.getObjectByName('emaritt-mining-districts');if(!city)return
 const studio=city.getObjectByName('emaritt-studio-stairs');if(studio)studio.visible=false
 model.userData.lanternAnchors=[];model.userData.chimneyAnchors=[]
 for(const d of emarittDistricts){
    const piece=city.getObjectByName('emaritt-district-'+d.id);if(!piece)continue
    piece.position.y=(tops[d.id]-top)/model.scale.y
    for(const a of piece.userData.lanternAnchors??[])model.userData.lanternAnchors.push({position:[a.position[0]+piece.position.x,a.position[1]+piece.position.y,a.position[2]+piece.position.z],priority:a.priority})
    for(const a of piece.userData.chimneyAnchors??[])model.userData.chimneyAnchors.push([a[0]+piece.position.x,a[1]+piece.position.y,a[2]+piece.position.z])
 }
 model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model,true)
 model.userData.atlasLift=bounds.max.y-model.position.y+.085
 model.userData.emarittGroundFitted=true
}
