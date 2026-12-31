import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
type Point=[number,number]
export const yanteymHarborBearing=120
const yanteymScale=.87*1.34
export const yanteymDryOutline:Point[]=[[-.29,-.31],[.27,-.31],[.35,-.13],[.32,.11],[.15,.19],[-.32,.14],[-.36,-.08]]
const yanteymTerrainOutline=yanteymDryOutline.map(([x,z]):Point=>{const a=THREE.MathUtils.degToRad(yanteymHarborBearing);return [(x*Math.cos(a)+z*Math.sin(a))*yanteymScale,(-x*Math.sin(a)+z*Math.cos(a))*yanteymScale]})
/** Existing native city glyphs are separate from their printed labels.
 * These map-only foundations seat the unchanged collection models at their
 * registered graphic rather than letting the buildings occupy road pixels. */
const outlines:Record<string,Point[]>={
 'psd-140':[[-.55,-.48],[.41,-.48],[.55,-.02],[.53,.37],[.13,.49],[-.13,.49],[-.53,.37],[-.55,-.02]],
 'psd-163':yanteymTerrainOutline,
 'psd-133':[[.29,-.36],[.70,-.36],[.71,-.16],[.70,.25],[.52,.30],[.17,.30],[.17,-.16]],
 'psd-150':[[-.49,.11],[-.32,-.34],[.30,-.34],[.49,.11],[.07,.43],[-.07,.43]],
 'psd-143':[[-.43,-.44],[-.13,-.50],[.13,-.50],[.43,-.44],[.43,.345],[-.43,.345]],
 'psd-153':[[-.65,-.44],[0,-.56],[.65,-.44],[.70,.27],[.55,.55],[.43,.61],[.15,.63],[-.15,.63],[-.43,.61],[-.55,.55],[-.70,.27]],
}
export const nativeTownCoreRadius:Record<string,number>={'psd-140':.77,'psd-153':.95,'psd-163':.62,'psd-150':.67,'psd-143':.65,'psd-133':.88}
export function createNativeTownTerrace(id:string,cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 const pts=outlines[id];if(!pts)return
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 const contains=(x:number,z:number)=>pts.every(([a,b],i)=>{const [c,d]=pts[(i+1)%pts.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-9})
 const center:Point=id==='psd-133'?[pts.reduce((sum,p)=>sum+p[0],0)/pts.length,pts.reduce((sum,p)=>sum+p[1],0)/pts.length]:[0,0]
 let top=sample(...center)
 for(let z=-.66;z<=.66;z+=.025)for(let x=-.72;x<=.72;x+=.025)if(contains(x,z))top=Math.max(top,sample(x,z))
 const boundary:Point[]=[]
 for(let i=0;i<pts.length;i++){const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length],n=Math.ceil(Math.hypot(c-a,d-b)/.065);for(let j=0;j<n;j++){const x=THREE.MathUtils.lerp(a,c,j/n),z=THREE.MathUtils.lerp(b,d,j/n);boundary.push([x,z]);top=Math.max(top,sample(x,z))}}
 top+=.018
 const stone=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving'),woodland=id==='psd-140'||id==='psd-150'||id==='psd-143',coastal=id==='psd-163'
 const wall=new THREE.MeshStandardMaterial({color:woodland?'#6b7160':coastal?'#86775d':'#98836b',map:stone?.map,bumpMap:stone?.bumpMap,bumpScale:.004,roughness:.95,side:THREE.DoubleSide})
 const coping=new THREE.MeshStandardMaterial({color:woodland?'#838373':coastal?'#b8a688':'#ab9880',map:stone?.map,bumpMap:stone?.bumpMap,bumpScale:.003,roughness:.95,side:THREE.DoubleSide})
 const floor=new THREE.MeshStandardMaterial({color:woodland?'#787b6a':coastal?'#a39578':'#9c8d76',map:paving?.map,bumpMap:paving?.bumpMap,bumpScale:.003,roughness:.96,side:THREE.DoubleSide})
 const group=new THREE.Group();group.name='Source-registered town retaining terrace '+id;group.position.set((cx-.5)*width,0,(cy-.5)*height)
 type Vertex=[number,number,number]
 const batches=new Map<THREE.MeshStandardMaterial,{p:number[];uv:number[]}>()
 const tri=(a:Vertex,b:Vertex,c:Vertex,m:THREE.MeshStandardMaterial,horizontal=false)=>{const out=batches.get(m)??{p:[],uv:[]};for(const [x,y,z]of[a,b,c]){out.p.push(x,y,z);out.uv.push(horizontal?x/.28:(x+z)/.24,horizontal?z/.28:y/.24)}batches.set(m,out)}
 const quad=(a:Vertex,b:Vertex,c:Vertex,d:Vertex,m:THREE.MeshStandardMaterial)=>{tri(a,b,c,m);tri(a,c,d,m)}
 let maxExposed=0
 for(let i=0;i<boundary.length;i++){
   const [x,z]=boundary[i],[u,v]=boundary[(i+1)%boundary.length],base=Math.min(top-.025,sample(x,z)-.025),next=Math.min(top-.025,sample(u,v)-.025),rim=top-.023
   maxExposed=Math.max(maxExposed,top-sample(x,z),top-sample(u,v))
   tri([center[0],top,center[1]],[u,top,v],[x,top,z],floor,true)
   quad([x,base,z],[u,next,v],[u,rim,v],[x,rim,z],wall)
   quad([x,rim,z],[u,rim,v],[u,top,v],[x,top,z],coping)
 }
 // Nafaret's market gate overlooks the original road junction. A short
 // masonry staircase descends to the existing ground without moving that road.
 if(id==='psd-143'){
   const x=.077,start=.345,end=.432,steps=4
   const bottom=Math.max(sample(-x,end),sample(x,end),sample(0,end))+.009
   for(let i=0;i<steps;i++){
     const z0=THREE.MathUtils.lerp(start,end,i/steps),z1=THREE.MathUtils.lerp(start,end,(i+1)/steps)
     const y0=THREE.MathUtils.lerp(top,bottom,i/steps),y1=THREE.MathUtils.lerp(top,bottom,(i+1)/steps)
     const a=sample(-x,z0)-.008,b=sample(x,z0)-.008,c=sample(x,z1)-.008,d=sample(-x,z1)-.008
     tri([-x,y0,z0],[x,y0,z1],[x,y0,z0],floor,true);tri([-x,y0,z0],[-x,y0,z1],[x,y0,z1],floor,true)
     quad([-x,y1,z1],[x,y1,z1],[x,y0,z1],[-x,y0,z1],coping)
     quad([-x,a,z0],[-x,d,z1],[-x,y0,z1],[-x,y0,z0],wall)
     quad([x,b,z0],[x,y0,z0],[x,y0,z1],[x,c,z1],wall)
   }
 }
 // The dry terrace is east of Eskop's road. An engraved stone stair
 // links the small square to the untouched curve of the original track.
 if(id==='psd-133'){
   const half=.077,start=.17,end=.025,steps=4
   const bottom=Math.max(sample(end,-half),sample(end,half),sample(end,0))+.009
   for(let i=0;i<steps;i++){
     const x0=THREE.MathUtils.lerp(start,end,i/steps),x1=THREE.MathUtils.lerp(start,end,(i+1)/steps)
     const y0=THREE.MathUtils.lerp(top,bottom,i/steps),y1=THREE.MathUtils.lerp(top,bottom,(i+1)/steps)
     const a=sample(x0,-half)-.008,b=sample(x0,half)-.008,c=sample(x1,half)-.008,d=sample(x1,-half)-.008
     tri([x0,y0,-half],[x1,y0,-half],[x1,y0,half],floor,true);tri([x0,y0,-half],[x1,y0,half],[x0,y0,half],floor,true)
     quad([x1,y1,-half],[x1,y1,half],[x1,y0,half],[x1,y0,-half],coping)
     quad([x0,a,-half],[x1,d,-half],[x1,y0,-half],[x0,y0,-half],wall)
     quad([x0,b,half],[x0,y0,half],[x1,y0,half],[x1,c,half],wall)
   }
 }
 let triangles=0
 for(const [m,b]of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);triangles+=b.p.length/9}
 return {group,top,triangles,maxExposed,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});[wall,coping,floor].forEach(m=>m.dispose())}}
}