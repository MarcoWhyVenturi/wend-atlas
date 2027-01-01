import {createArkheitTerraces} from './scene-arkheit-terraces'
import {surveyedTownLayouts,surveyedHarborPiers,southernCoastalQuays} from './surveyed-town-layout'
import {triumvirateLayouts} from './triumvirate-layout'
import {createKerrotTerraces} from './scene-kerrot-terraces'
import {karveOutline,karveShift,karveApproach,karvePierBase,karvePierScale,karvePierX,karvePierCenters} from './karve-layout'
import {metronusOutline,metronusApproach,metronusShift} from './metronus-layout'
import {seismitOutline,seismitApproach,seismitShift} from './seismit-layout'
import {createHelziverTerraces} from './scene-helziver-terraces'
import {hearthScale,hearthPad,hearthApproach} from './hearth-layout'
import {createIndependentTerraces} from './scene-revirrium-terraces'
import {createOsgroveTerraces} from './scene-osgrove-terraces'
import {createRizerialTerraces} from './scene-rizerial-terraces'
import {createHvellaTerraces} from './scene-hvella-terraces'
import {createRevirriumTerraces} from './scene-revirrium-terraces'
import {ulgentonTerraceOutline,ulgentonRoadApproach,ulgentonQuayWalk} from './ulgenton-layout'
import {createEmarittTerraces} from './scene-emaritt-terraces'
import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
type Point=[number,number]
type HarborPoint=(t:number,w:number)=>Point
// Cargo is placed on the existing surveyed deck, not on an invented shore.
// Keep the centre clear and use the existing two batched timber materials.
function loadHarborDeck(shapes:Map<THREE.Material,number[]>,at:HarborPoint,length:number,half:number,y:number,ordinal:number,boards:THREE.Material,beams:THREE.Material){
 const append=(source:THREE.BufferGeometry,m:THREE.Material,p:Point,height:number)=>{const g=source.index?source.toNonIndexed():source;g.translate(p[0],height,p[1]);const v=g.getAttribute('position'),a=shapes.get(m)??[];for(let k=0;k<v.count;k++)a.push(v.getX(k),v.getY(k),v.getZ(k));shapes.set(m,a);g.dispose();if(g!==source)source.dispose()}
 const box=(p:Point,level:number,w:number,h:number,d:number,m:THREE.Material)=>append(new THREE.BoxGeometry(w,h,d),m,p,level)
 const side=ordinal%2===0?1:-1,offset=side*half*.55,size=half*.66,barrelR=half*.30
 const crate=at(length*.32,offset),crateH=size*.92
 box(crate,y+crateH*.5,size,crateH,size,boards)
 // Dark frame and two timber lid battens; all inside the crate footprint.
 for(const dx of [-1,1])box([crate[0]+dx*size*.40,crate[1]],y+crateH+.001,size*.13,.003,size,beams)
 if(half>=.055&&ordinal%2===0)box(crate,y+crateH+size*.32,size*.69,size*.64,size*.69,beams)
 const barrel=at(length*.66,-offset),h=barrelR*2.5
 append(new THREE.CylinderGeometry(barrelR*.86,barrelR,h,9),boards,barrel,y+h*.5)
 for(const t of [.22,.78])append(new THREE.CylinderGeometry(barrelR*.96,barrelR*.96,h*.09,9),beams,barrel,y+h*t)
 return 2+(half>=.055&&ordinal%2===0?1:0)
}

export const yanteymHarborBearing=120
const yanteymScale=.87*1.34
export const yanteymDryOutline:Point[]=[[-.29,-.31],[.27,-.31],[.35,-.13],[.32,.11],[.15,.19],[-.32,.14],[-.36,-.08]]
const yanteymTerrainOutline=yanteymDryOutline.map(([x,z]):Point=>{const a=THREE.MathUtils.degToRad(yanteymHarborBearing);return [(x*Math.cos(a)+z*Math.sin(a))*yanteymScale,(-x*Math.sin(a)+z*Math.cos(a))*yanteymScale]})
/** Existing native city glyphs are separate from their printed labels.
 * These map-only foundations seat the unchanged collection models at their
 * registered graphic rather than letting the buildings occupy road pixels. */
const outlines:Record<string,Point[]>={
 ...Object.fromEntries(Object.entries({...triumvirateLayouts,...surveyedTownLayouts}).map(([id,l])=>[id,l.outline])),
 'psd-141':seismitOutline,
 'psd-181':metronusOutline,
 'psd-173':karveOutline,
 'psd-140':[[-.55,-.48],[.41,-.48],[.55,-.02],[.53,.37],[.13,.49],[-.13,.49],[-.53,.37],[-.55,-.02]],
 'psd-163':yanteymTerrainOutline,
 'psd-139':[[-.29,-.25],[.29,-.25],[.29,.18],[-.29,.18]],
 'psd-182':ulgentonTerraceOutline,
 'psd-154':[[-.41,-.42],[.41,-.42],[.43,-.20],[.42,.20],[-.41,.20]],
 'psd-170':[[-.42,-.42],[.43,-.42],[.46,-.19],[.38,.03],[.13,.12],[-.37,.14],[-.43,-.07]],
 'psd-160':[[-.40,-.42],[.40,-.42],[.44,-.13],[.40,.22],[.18,.24],[-.055,.235],[-.215,.075],[-.41,-.15]],
 'psd-133':[[.29,-.36],[.70,-.36],[.71,-.16],[.70,.25],[.52,.30],[.17,.30],[.17,-.16]],
 'psd-150':[[-.49,.11],[-.32,-.34],[.30,-.34],[.49,.11],[.07,.43],[-.07,.43]],
 'psd-143':[[-.43,-.44],[-.13,-.50],[.13,-.50],[.43,-.44],[.43,.345],[-.43,.345]],
 'psd-153':[[-.65,-.44],[0,-.56],[.65,-.44],[.70,.27],[.55,.55],[.43,.61],[.15,.63],[-.15,.63],[-.43,.61],[-.55,.55],[-.70,.27]],
}
export const nativeTownCoreRadius:Record<string,number>={'psd-140':.77,'psd-153':.95,'psd-163':.62,'psd-150':.67,'psd-143':.65,'psd-133':.88,'psd-160':.69,'psd-170':.67,'psd-154':.65,'psd-144':.66,'psd-182':.70,'psd-139':.43,'psd-164':.90,'psd-180':.64,'psd-179':.92,'psd-165':.62,'psd-176':.65,'psd-177':.62,'psd-141':1.24,'psd-181':1.40,'psd-173':1.18,'psd-132':.92,'psd-145':1.10,'psd-146':1.55,'psd-147':1.33,'psd-138':1.05,'psd-151':1.03,'psd-178':.86,'psd-137':2.20,'psd-161':1.18,'psd-162':1.55,'psd-171':.46,'psd-175':.48,'psd-155':1.56,'psd-157':1.17,'psd-158':1.4,'psd-168':1.48}
export function createNativeTownTerrace(id:string,cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 if(id==='psd-137')return createArkheitTerraces(cx,cy,width,height,elevation)
 if(id==='psd-132')return createKerrotTerraces(cx,cy,width,height,elevation)
 if(id==='psd-177')return createHelziverTerraces(cx,cy,width,height,elevation)
 if(id==='psd-176')return createIndependentTerraces(cx,cy,width,height,elevation,{name:'Cold Hearth dry village terrace',scale:hearthScale,districts:[hearthPad],baseId:hearthPad.id,wallColor:'#85877e',floorColor:'#a7aea6',roads:[hearthApproach],links:[]})
 if(id==='psd-165')return createOsgroveTerraces(cx,cy,width,height,elevation)
 if(id==='psd-179')return createRizerialTerraces(cx,cy,width,height,elevation)
 if(id==='psd-180')return createHvellaTerraces(cx,cy,width,height,elevation)
 if(id==='psd-164')return createRevirriumTerraces(cx,cy,width,height,elevation)
 if(id==='psd-144')return createEmarittTerraces(cx,cy,width,height,elevation)
 const pts=outlines[id];if(!pts)return
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 const contains=(x:number,z:number)=>pts.every(([a,b],i)=>{const [c,d]=pts[(i+1)%pts.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-9})
 const surveyed=triumvirateLayouts[id]??surveyedTownLayouts[id]
 const junction=['psd-155','psd-157','psd-158','psd-168'].includes(id)
 const center:Point=junction?[pts.reduce((sum,p)=>sum+p[0],0)/pts.length,pts.reduce((sum,p)=>sum+p[1],0)/pts.length]:surveyed?surveyed.shift:id==='psd-173'?karveShift:id==='psd-181'?metronusShift:id==='psd-141'?seismitShift:id==='psd-133'?[pts.reduce((sum,p)=>sum+p[0],0)/pts.length,pts.reduce((sum,p)=>sum+p[1],0)/pts.length]:[0,0]
 let top=sample(...center)
 for(let z=surveyed?Math.min(...pts.map(p=>p[1])):id==='psd-173'?-.83:id==='psd-181'?-1.36:id==='psd-141'?-1.17:-.66;z<=(surveyed?Math.max(...pts.map(p=>p[1])):.66);z+=.025)for(let x=surveyed?Math.min(...pts.map(p=>p[0])):id==='psd-181'?-1.17:-.72;x<=(surveyed?Math.max(...pts.map(p=>p[0])):id==='psd-173'?1.05:id==='psd-141'?.98:.72);x+=.025)if(contains(x,z))top=Math.max(top,sample(x,z))
 const boundary:Point[]=[]
 for(let i=0;i<pts.length;i++){const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length],n=Math.ceil(Math.hypot(c-a,d-b)/.065);for(let j=0;j<n;j++){const x=THREE.MathUtils.lerp(a,c,j/n),z=THREE.MathUtils.lerp(b,d,j/n);boundary.push([x,z]);top=Math.max(top,sample(x,z))}}
 top+=.018
 const stone=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving'),woodland=id==='psd-175'||id==='psd-178'||id==='psd-139'||id==='psd-140'||id==='psd-150'||id==='psd-143'||id==='psd-170',coastal=id==='psd-162'||id==='psd-171'||id==='psd-161'||id==='psd-138'||id==='psd-181'||id==='psd-163'||id==='psd-154'||id==='psd-182'
 const wall=new THREE.MeshStandardMaterial({color:id==='psd-173'?'#7e8888':id==='psd-178'?'#807c64':woodland?'#6b7160':coastal?'#86775d':'#98836b',map:stone?.map,bumpMap:stone?.bumpMap,bumpScale:.004,roughness:.95,side:THREE.DoubleSide})
 const coping=new THREE.MeshStandardMaterial({color:id==='psd-173'?'#a9b5b6':id==='psd-178'?'#a7a58b':woodland?'#838373':coastal?'#b8a688':'#ab9880',map:stone?.map,bumpMap:stone?.bumpMap,bumpScale:.003,roughness:.95,side:THREE.DoubleSide})
 const floor=new THREE.MeshStandardMaterial({color:id==='psd-173'?'#929d9f':id==='psd-178'?'#b1ac95':woodland?'#787b6a':coastal?'#a39578':'#9c8d76',map:paving?.map,bumpMap:paving?.bumpMap,bumpScale:.003,roughness:.96,side:THREE.DoubleSide})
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
 // Individually surveyed capital approaches. Existing road cores stay
 // clear; the bends follow the dry shoulder with real masonry supports.
 if(surveyed?.approach){
   const {points,half}=surveyed.approach,legs=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1])),total=legs.reduce((a,b)=>a+b,0),end=points[points.length-1],toe=sample(...end)+.010
   let prior=0
   const level=(x:number,z:number,d:number)=>Math.max(sample(x,z)+.010,THREE.MathUtils.lerp(top,toe,d/total))
   for(let j=0;j<legs.length;j++){
     const [a,b]=points[j],[c,d]=points[j+1],len=legs[j],dx=(c-a)/len,dz=(d-b)/len,n=Math.ceil(len/.023)
     const point=(t:number,side:number):Point=>[a+(c-a)*t+dz*half*side,b+(d-b)*t-dx*half*side]
     for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,l=point(t,-1),r=point(t,1),ll=point(u,-1),rr=point(u,1)
       const A:Vertex=[l[0],level(...l,prior+t*len),l[1]],B:Vertex=[ll[0],level(...ll,prior+u*len),ll[1]],C:Vertex=[rr[0],level(...rr,prior+u*len),rr[1]],D:Vertex=[r[0],level(...r,prior+t*len),r[1]]
       tri(A,B,C,floor,true);tri(A,C,D,floor,true)
       quad([l[0],sample(...l)-.010,l[1]],[ll[0],sample(...ll)-.010,ll[1]],B,A,wall);quad([r[0],sample(...r)-.010,r[1]],D,C,[rr[0],sample(...rr)-.010,rr[1]],wall)
     }
     prior+=len
     if(j<legs.length-1){const [x,z]=points[j+1],y=level(x,z,prior);for(let k=0;k<12;k++){const a=k*Math.PI/6,b=(k+1)*Math.PI/6,x0=x+Math.cos(a)*half,z0=z+Math.sin(a)*half,x1=x+Math.cos(b)*half,z1=z+Math.sin(b)*half;tri([x,y,z],[x1,y,z1],[x0,y,z0],floor,true);quad([x0,sample(x0,z0)-.010,z0],[x1,sample(x1,z1)-.010,z1],[x1,y,z1],[x0,y,z0],wall)}}
   }
 }
 // Seismit and Metronus meet their source junctions with a narrow
 // terrain-following approach, never flattening or redrawing the route.
 if(id==='psd-141'||id==='psd-181'||id==='psd-173'){
   const {x,half,start,end}=id==='psd-173'?karveApproach:id==='psd-181'?metronusApproach:seismitApproach,n=15,bottom=Math.max(sample(x-half,end),sample(x+half,end),sample(x,end))+.009
   const at=(a:number,t:number):Vertex=>{const z=THREE.MathUtils.lerp(start,end,t),toe=id==='psd-181'?sample(a,end)+.009:bottom;return [a,Math.max(THREE.MathUtils.lerp(top,toe,t),sample(a,z)+.009),z]}
   for(let i=0;i<n;i++){
      const a=at(x-half,i/n),b=at(x+half,i/n),c=at(x+half,(i+1)/n),d=at(x-half,(i+1)/n)
      tri(a,c,b,floor,true);tri(a,d,c,floor,true)
      quad([a[0],sample(a[0],a[2])-.008,a[2]],[d[0],sample(d[0],d[2])-.008,d[2]],d,a,wall)
      quad([b[0],sample(b[0],b[2])-.008,b[2]],b,c,[c[0],sample(c[0],c[2])-.008,c[2]],wall)
   }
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
 // The two source-registered inland gates connect to lightly sloped,
 // terrain-following stone approaches; no timber landing on dry grass.
 if(id==='psd-160'||id==='psd-170'||id==='psd-154'||id==='psd-182'||id==='psd-139'){
   const center=id==='psd-139'?.025:id==='psd-182'?ulgentonRoadApproach.x:id==='psd-160'?.0606:id==='psd-154'?.0303:.0385,half=.060,start=id==='psd-139'?.180:id==='psd-182'?ulgentonRoadApproach.start:id==='psd-160'?.235:id==='psd-154'?.200:.120,end=id==='psd-139'?.320:id==='psd-182'?ulgentonRoadApproach.end:id==='psd-160'?.465:id==='psd-154'?.430:.340,n=10
   const bottom=Math.max(sample(center-half,end),sample(center+half,end),sample(center,end))+.009
   const at=(x:number,t:number):Vertex=>{const z=THREE.MathUtils.lerp(start,end,t),y=Math.max(THREE.MathUtils.lerp(top,bottom,t),sample(x,z)+.009);return [x,y,z]}
   for(let i=0;i<n;i++){
     const l0=at(center-half,i/n),r0=at(center+half,i/n),l1=at(center-half,(i+1)/n),r1=at(center+half,(i+1)/n)
     tri(l0,r1,r0,floor,true);tri(l0,l1,r1,floor,true)
     quad([l0[0],sample(l0[0],l0[2])-.008,l0[2]],[l1[0],sample(l1[0],l1[2])-.008,l1[2]],l1,l0,wall)
     quad([r0[0],sample(r0[0],r0[2])-.008,r0[2]],r0,r1,[r1[0],sample(r1[0],r1[2])-.008,r1[2]],wall)
   }
 }

 // Ulgenton's seaward gate descends along the dry western shore to the
 // real center timber quay. The stepped bend avoids an abrupt cliff drop.
 if(id==='psd-182'){
   const {points,half}=ulgentonQuayWalk,legs=[0,1].map(i=>Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1])),total=legs[0]+legs[1]
   const [ex,ez]=points[2],bottom=Math.max(.066,sample(ex,ez)+.012)
   const level=(distance:number,x:number,z:number)=>Math.max(THREE.MathUtils.lerp(top,bottom,distance/total),sample(x,z)+.012)
   for(let j=0;j<2;j++){
      const [a,b]=points[j],[c,d]=points[j+1],len=legs[j],dx=(c-a)/len,dz=(d-b)/len,n=Math.ceil(len/.027),base=j===0?0:legs[0]
      const point=(t:number,side:number):Point=>[a+(c-a)*t+dz*half*side,b+(d-b)*t-dx*half*side]
      for(let i=0;i<n;i++){
         const v=i/n,w=(i+1)/n,l=point(v,-1),r=point(v,1),ll=point(w,-1),rr=point(w,1)
         const y=Math.max(level(base+v*len,...l),level(base+v*len,...r),level(base+w*len,...ll),level(base+w*len,...rr)),next=level(base+w*len,...point(w,0))
         const a:Vertex=[l[0],y,l[1]],b:Vertex=[ll[0],y,ll[1]],c:Vertex=[rr[0],y,rr[1]],d:Vertex=[r[0],y,r[1]]
         tri(a,b,c,floor,true);tri(a,c,d,floor,true)
         quad([ll[0],next,ll[1]],[rr[0],next,rr[1]],c,b,wall)
         quad([l[0],sample(...l)-.008,l[1]],[ll[0],sample(...ll)-.008,ll[1]],b,a,wall)
         quad([r[0],sample(...r)-.008,r[1]],d,c,[rr[0],sample(...rr)-.008,rr[1]],wall)
      }
   }
   const [x,z]=points[1],y=level(legs[0],x,z),rad=half*1.15
   for(let j=0;j<12;j++){
     const a=j*Math.PI/6,b=(j+1)*Math.PI/6,x0=x+Math.cos(a)*rad,z0=z+Math.sin(a)*rad,x1=x+Math.cos(b)*rad,z1=z+Math.sin(b)*rad
     tri([x,y,z],[x1,y,z1],[x0,y,z0],floor,true)
     quad([x0,sample(x0,z0)-.008,z0],[x1,sample(x1,z1)-.008,z1],[x1,y,z1],[x0,y,z0],wall)
   }
 }
 if(id==='psd-173'){
   const deck=karvePierBase+.0595*karvePierScale
   const piling=new THREE.MeshStandardMaterial({color:'#543d30',roughness:.96,side:THREE.DoubleSide})
   for(const z of karvePierCenters){
     const half=.052,start=-.113,end=-.169,steps=3
     for(let i=0;i<steps;i++){
       const a=THREE.MathUtils.lerp(start,end,i/steps),b=THREE.MathUtils.lerp(start,end,(i+1)/steps),y=THREE.MathUtils.lerp(top,deck,(i+1)/steps)
       tri([a,y,z-half],[b,y,z-half],[b,y,z+half],floor,true);tri([a,y,z-half],[b,y,z+half],[a,y,z+half],floor,true)
       quad([a,y,z-half],[a,y,z+half],[a,THREE.MathUtils.lerp(top,deck,i/steps),z+half],[a,THREE.MathUtils.lerp(top,deck,i/steps),z-half],coping)
       for(const edge of [z-half,z+half])quad([a,sample(a,edge)-.008,edge],[b,sample(b,edge)-.008,edge],[b,y,edge],[a,y,edge],wall)
     }
     for(let p=.396;p<=.64;p+=.075)for(const side of [-1,1]){
       const x=karvePierX-(p-.354)*karvePierScale,zz=z+side*.06*karvePierScale,rad=.009*karvePierScale
       for(let k=0;k<8;k++){const a=k*Math.PI/4,b=(k+1)*Math.PI/4,x0=x+rad*Math.cos(a),z0=zz+rad*Math.sin(a),x1=x+rad*Math.cos(b),z1=zz+rad*Math.sin(b);quad([x0,-.18,z0],[x1,-.18,z1],[x1,karvePierBase+.025,z1],[x0,karvePierBase+.025,z0],piling)}
     }
   }
 }
 // Virminyon's coastal walls remain on dry ground. Two separate, mapped
 // quays descend to timber landings; the deck supports are the only wet work.
 const harbor=new THREE.Group();harbor.name='Surveyed wet harbor '+id;harbor.userData.cargoProps=0;const harborMaterials:THREE.Material[]=[]
 if(id==='psd-161'||id==='psd-162'||id==='psd-171'){
   const pierSpecs=surveyedHarborPiers[id];
   const deckY=.075,half=id==='psd-171'?.043:.060,boards=new THREE.MeshStandardMaterial({color:'#8c6a47',roughness:.93}),beams=new THREE.MeshStandardMaterial({color:'#4f3929',roughness:.97});harborMaterials.push(boards,beams)
   const shapes=new Map<THREE.Material,number[]>();
   function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);const v=g.getAttribute('position'),a=shapes.get(m)??[];for(let k=0;k<v.count;k++)a.push(v.getX(k),v.getY(k),v.getZ(k));shapes.set(m,a);g.dispose()}
   for(const [ordinal,{z,start,root,end,fromDeck}] of pierSpecs.entries()){const startLevel=fromDeck?deckY:top;
     const n=Math.max(5,Math.ceil(Math.abs(root-start)/.032));for(let j=0;j<n;j++){const a=THREE.MathUtils.lerp(start,root,j/n),b=THREE.MathUtils.lerp(start,root,(j+1)/n),y=THREE.MathUtils.lerp(startLevel,deckY,(j+1)/n),prior=THREE.MathUtils.lerp(startLevel,deckY,j/n);const h=Math.max(y,sample(b,z-half)+.009,sample(b,z+half)+.009),old=Math.max(prior,sample(a,z-half)+.009,sample(a,z+half)+.009);
       tri([a,h,z-half],[b,h,z-half],[b,h,z+half],floor,true);tri([a,h,z-half],[b,h,z+half],[a,h,z+half],floor,true);quad([a,old,z-half],[a,h,z-half],[a,h,z+half],[a,old,z+half],coping);
       for(const edge of [z-half,z+half])quad([a,sample(a,edge)-.010,edge],[b,sample(b,edge)-.010,edge],[b,h,edge],[a,h,edge],wall)
     }
     const steps=Math.ceil(Math.abs(end-root)/.037),step=(end-root)/steps;
     for(let j=0;j<steps;j++){box(root+(j+.5)*step,deckY-.008,z,Math.abs(step)*.94,.016,half*2,boards)}
     for(const edge of [z-half*.69,z+half*.69])box((root+end)/2,deckY-.025,edge,Math.abs(end-root),.020,.012,beams)
     for(let i=0;i<6;i++){const x=THREE.MathUtils.lerp(root+Math.sign(end-root)*.025,end-Math.sign(end-root)*.025,i/5);for(const side of [-1,1]){const bottom=Math.min(-.20,sample(x,z+side*half*.72)-.05);box(x,(deckY-bottom)/2+bottom,z+side*half*.72,.018,deckY-bottom,.018,beams)}}
     for(const side of [-1,1])box(end-Math.sign(end-root)*.025,deckY+.020,z+side*half*.72,.022,.045,.022,beams)
     harbor.userData.cargoProps+=loadHarborDeck(shapes,(t,w)=>[root+Math.sign(end-root)*t,z+w],Math.abs(end-root),half,deckY,ordinal+(id==='psd-162'?1:0),boards,beams)
   }
   if(id==='psd-162'){
     // The old studio-only piers no longer occupy the dry forecourt.
     // Small cargo piles flank the shore approach; the middle stays open.
     // Both lie in the removed dock footprints on the original upper paving.
     harbor.userData.yardProps=0
     for(const [i,z0] of [-.18,.78].entries()){
       harbor.userData.yardProps+=loadHarborDeck(shapes,(t,w)=>[-.60+w,z0+t],.20,.10,top,i,boards,beams)
     }
     const x=-1.65;for(let j=0;j<17;j++){const a=.10+.50*j/17,b=.10+.50*(j+1)/17,y=Math.max(deckY,sample(x-half,a)+.008,sample(x+half,a)+.008,sample(x-half,b)+.008,sample(x+half,b)+.008);
       tri([x-half,y,a],[x-half,y,b],[x+half,y,b],floor,true);tri([x-half,y,a],[x+half,y,b],[x+half,y,a],floor,true);for(const u of [x-half,x+half])quad([u,sample(u,a)-.010,a],[u,sample(u,b)-.010,b],[u,y,b],[u,y,a],wall)
     }
   }
   for(const [mat,vertices] of shapes){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;harbor.add(mesh)}
   group.add(harbor)
 }
 if(southernCoastalQuays[id]){
   const deckY=.075,boards=new THREE.MeshStandardMaterial({color:'#98734e',roughness:.94}),beams=new THREE.MeshStandardMaterial({color:'#58402c',roughness:.97});harborMaterials.push(boards,beams)
   const shapes=new Map<THREE.Material,number[]>()
   function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);const v=g.getAttribute('position'),a=shapes.get(m)??[];for(let k=0;k<v.count;k++)a.push(v.getX(k),v.getY(k),v.getZ(k));shapes.set(m,a);g.dispose()}
   for(const [ordinal,{path:[a,b],end,half,terrace}] of southernCoastalQuays[id].entries()){
     const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,n=Math.ceil(len/.024),startY=terrace?top:sample(...a)+.012
     const pt=(t:number,w:number):Point=>[a[0]+(b[0]-a[0])*t+dz*w,a[1]+(b[1]-a[1])*t-dx*w]
     const Y=(p:Point,t:number)=>Math.max(sample(...p)+.010,THREE.MathUtils.lerp(startY,deckY,t))
     for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,l=pt(t,-half),r=pt(t,half),ll=pt(u,-half),rr=pt(u,half),A:Vertex=[l[0],Y(l,t),l[1]],B:Vertex=[ll[0],Y(ll,u),ll[1]],C:Vertex=[rr[0],Y(rr,u),rr[1]],D:Vertex=[r[0],Y(r,t),r[1]]
       tri(A,B,C,floor,true);tri(A,C,D,floor,true);quad([l[0],sample(...l)-.01,l[1]],[ll[0],sample(...ll)-.01,ll[1]],B,A,wall);quad([r[0],sample(...r)-.01,r[1]],D,C,[rr[0],sample(...rr)-.01,rr[1]],wall)
     }
     const L=Math.hypot(end[0]-b[0],end[1]-b[1]),ux=(end[0]-b[0])/L,uz=(end[1]-b[1])/L,alongX=Math.abs(ux)>.9,steps=Math.ceil(L/.035),ds=L/steps
     const deck=(t:number,w:number):Point=>[b[0]+ux*t+uz*w,b[1]+uz*t-ux*w]
     const slab=(t:number,w:number,span:number,depth:number,y:number,h:number,m:THREE.Material)=>{const p=deck(t,w);box(p[0],y,p[1],alongX?depth:span,h,alongX?span:depth,m)}
     for(let j=0;j<steps;j++)slab((j+.5)*ds,0,half*2,ds*.94,deckY-.008,.016,boards)
     for(const side of [-1,1]){slab(L*.5,side*half*.72,.012,L,deckY-.025,.019,beams)
       for(let j=0;j<6;j++){const t=.030+(L-.060)*j/5,w=side*half*.72,p=deck(t,w),bottom=Math.min(-.20,sample(...p)-.05);box(p[0],(bottom+deckY)/2,p[1],.016,deckY-bottom,.016,beams)}
       slab(L-.035,side*half*.72,.020,.020,deckY+.020,.045,beams)
     }
     harbor.userData.cargoProps+=loadHarborDeck(shapes,deck,L,half,deckY,ordinal+(id==='psd-158'?1:0),boards,beams)
   }
   for(const [mat,vertices] of shapes){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;harbor.add(mesh)}
   group.add(harbor)
 }
 let triangles=harbor.children.reduce((n,o)=>n+(o as THREE.Mesh).geometry.getAttribute('position').count/3,0)
 for(const [m,b]of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);triangles+=b.p.length/9}
 return {group,top,triangles,maxExposed,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});for(const m of [...batches.keys(),...harborMaterials])m.dispose()}}
}