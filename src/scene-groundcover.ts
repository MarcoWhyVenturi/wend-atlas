import * as THREE from 'three'
import {createRegionalUnderstoryModels} from './scene-habitat-understory'
import {isHonarArid} from './scene-honar'
type Climate={dry:number;ash:number;cold:number}
type Options={width:number;height:number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>'sea'|'mountain'|'forest'|'plains';climate?:(x:number,y:number)=>Climate;clearSurface?:(x:number,y:number)=>boolean;urbanGround?:(x:number,y:number)=>boolean;excluded:[number,number][]}
const rng=(seed:number)=>()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
/** Native 3D meadow and understory, created lazily only in visible fine regions. */
export function createGroundcover(o:Options){
 const group=new THREE.Group();group.name='Natural meadow and woodland understory'
 const rand=rng(51190),P:number[]=[],C:number[]=[]
 for(let i=0;i<12;i++){
  const a=rand()*Math.PI*2,r=.015+rand()*.07,h=.035+rand()*.061,w=.004+rand()*.006,dr=.018+rand()*.037
  const bx=Math.cos(a)*r*.6,bz=Math.sin(a)*r*.6,dx=Math.cos(a)*dr,dz=Math.sin(a)*dr,wx=-Math.sin(a)*w,wz=Math.cos(a)*w
  const base1=[bx+wx,0,bz+wz],base2=[bx-wx,0,bz-wz],mid1=[bx+dx*.25+wx*.65,h*.56,bz+dz*.25+wz*.65],mid2=[bx+dx*.25-wx*.65,h*.56,bz+dz*.25-wz*.65],tip=[bx+dx,h,bz+dz]
  for(const [v,t] of [[base1,.51],[base2,.49],[mid1,.77],[base2,.49],[mid2,.75],[mid1,.77],[mid1,.77],[mid2,.75],[tip,1]] as [number[],number][]){P.push(...v);C.push(t*.98,t,t*.83)}
 }
 const grass=new THREE.BufferGeometry();grass.setAttribute('position',new THREE.Float32BufferAttribute(P,3));grass.setAttribute('color',new THREE.Float32BufferAttribute(C,3));grass.computeVertexNormals()
 // The middle zoom used seven solid icosahedra, conspicuously looking like
 // piles of green stones. At the same triangle budget, silhouette the clump
 // with overlapping, folded leaves distributed along short radial shoots.
 const mp:number[]=[],mc:number[]=[],mr=rng(41807)
 const shoot=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
 const mediumFace=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,t:THREE.Color)=>{
  for(const q of [a,b,c]){mp.push(q.x,q.y,q.z);mc.push(t.r,t.g,t.b)}
 }
 for(let i=0;i<7;i++){
  const a=i*2.399+mr()*.24,rad=i===0?.018:.045+mr()*.030,ht=.068+mr()*.036
  const root=shoot(0,.005,0),tip=shoot(Math.cos(a)*rad,ht,Math.sin(a)*rad)
  const twigSide=shoot(-Math.sin(a)*.0028,0,Math.cos(a)*.0028)
  mediumFace(root.clone().add(twigSide),root.clone().sub(twigSide),tip,new THREE.Color('#655840'))
  for(let k=0;k<9;k++){
   const t=.39+.60*(k/9),theta=a+k*2.399+mr()*.49
   const center=root.clone().lerp(tip,t)
   const reach=.035+mr()*.029,azimuth=theta,up=.16+mr()*.58
   const direction=shoot(Math.cos(azimuth),up,Math.sin(azimuth)).normalize()
   const end=center.clone().addScaledVector(direction,reach)
   const mid=center.clone().lerp(end,.46),side=shoot(-Math.sin(azimuth),0,Math.cos(azimuth)).multiplyScalar(reach*(.44+mr()*.16))
   const normal=new THREE.Vector3().crossVectors(side,direction).normalize()
   const edge=mid.clone().addScaledVector(normal,-reach*.10)
   const left=edge.clone().add(side),right=edge.clone().sub(side)
   const tint=.61+mr()*.25,col=new THREE.Color(tint*.90,tint,tint*.78)
   mediumFace(center,left,end,col);mediumFace(center,end,right,col.clone().multiplyScalar(.82))
  }
 }
 const shrub=new THREE.BufferGeometry()
 shrub.setAttribute('position',new THREE.Float32BufferAttribute(mp,3))
 shrub.setAttribute('color',new THREE.Float32BufferAttribute(mc,3))
 shrub.computeVertexNormals();shrub.computeBoundingSphere()
 // Airy, individually folded leaves replace solid polygonal lumps only in
 // the close LOD. The original bush footprint and placement seed stay intact.
 const sp:number[]=[],sc:number[]=[],sr=rng(8704),V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
 const tri=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,col:THREE.Color)=>{for(const p of [a,b,c]){sp.push(p.x,p.y,p.z);sc.push(col.r,col.g,col.b)}}
 const bark=new THREE.Color('#65533a')
 for(let i=0;i<9;i++){
  const a=i*2.399+sr()*.35,outer=.044+sr()*.05,h=.064+sr()*.048,base=V(Math.cos(a)*.007,0,Math.sin(a)*.007),tip=V(Math.cos(a)*outer,h,Math.sin(a)*outer)
  const dir=tip.clone().sub(base),s0=V(-Math.sin(a),0,Math.cos(a)).multiplyScalar(.0025),s1=s0.clone().multiplyScalar(.3)
  tri(base.clone().add(s0),base.clone().sub(s0),tip.clone().add(s1),bark);tri(base.clone().sub(s0),tip.clone().sub(s1),tip.clone().add(s1),bark)
  for(let k=0;k<18;k++){
   const t=.23+.77*(k/18),theta=a+k*2.399+sr()*.52,center=base.clone().addScaledVector(dir,t),reach=.016+sr()*.028
   const axis=V(Math.cos(theta),.12+sr()*.72,Math.sin(theta)).normalize(),side=V(-Math.sin(theta),0,Math.cos(theta)),end=center.clone().addScaledVector(axis,reach),mid=center.clone().lerp(end,.50),w=reach*(.29+sr()*.12)
   const left=mid.clone().addScaledVector(side,w),right=mid.clone().addScaledVector(side,-w),spine=mid.clone().add(V(0,w*.29,0))
   const n=.58+sr()*.32,lcol=new THREE.Color(n*.87,n,n*.75),rcol=lcol.clone().multiplyScalar(.84)
   tri(center,left,spine,lcol);tri(left,end,spine,lcol);tri(center,spine,right,rcol);tri(right,spine,end,rcol)
  }
 }
 const detailedShrub=new THREE.BufferGeometry();detailedShrub.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));detailedShrub.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));detailedShrub.computeVertexNormals();detailedShrub.computeBoundingSphere()

 const mat=new THREE.MeshStandardMaterial({vertexColors:true,color:'#ffffff',roughness:1,side:THREE.DoubleSide})
 const wind={value:0};mat.onBeforeCompile=sh=>{sh.uniforms.windTime=wind;sh.vertexShader='uniform float windTime;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float phase=instanceMatrix[3].x*1.12+instanceMatrix[3].z*.71;
 transformed.x+=sin(windTime*1.45+phase)*position.y*.12;transformed.z+=cos(windTime*1.13+phase)*position.y*.06;
 #endif`)}
 const microGeos=createRegionalUnderstoryModels(),white=new THREE.Color('#ffffff');
 const shrubMat=new THREE.MeshStandardMaterial({vertexColors:true,color:'#e3e6d5',roughness:1,side:THREE.DoubleSide})
 type Plant={x:number;y:number;s:number;a:number;c:THREE.Color};type Tile={id:string;cx:number;cy:number;group:THREE.Group;count:number;stamp:number;shrubs?:THREE.InstancedMesh;micro:THREE.InstancedMesh[];detailed:boolean}
 const tiles=new Map<string,Tile>(),NX=24,NY=13,dummy=new THREE.Object3D(),pals=['#66764a','#83875c','#758052','#948f61','#596c4b']
 const sx=800,sy=Math.round(sx*o.height/o.width)
 function surface(x:number,y:number){const gx=x*sx,gz=y*sy,i=Math.min(sx-1,Math.floor(gx)),j=Math.min(sy-1,Math.floor(gz)),u=gx-i,v=gz-j,a=o.elevation(i/sx,j/sy),b=o.elevation(i/sx,(j+1)/sy),c=o.elevation((i+1)/sx,(j+1)/sy),e=o.elevation((i+1)/sx,j/sy);return u+v<1?a+(e-a)*u+(b-a)*v:c+(b-c)*(1-u)+(e-c)*(1-v)}
 function populate(tx:number,ty:number,stamp:number){
  const r=rng(9817+tx*7193+ty*4177),plants:Plant[]=[],shrubs:Plant[]=[],micro:Plant[][]=[[],[],[],[]],microRng=rng(88171+tx*7823+ty*3677),step=44
  const excluded=o.excluded.filter(([x,y])=>Math.abs(x-(tx+.5)/NX)<1/NX&&Math.abs(y-(ty+.5)/NY)<1/NY)
  for(let j=0;j<step;j++)for(let i=0;i<step;i++){
   const x=(tx+(i+r())/step)/NX,y=(ty+(j+r())/step)/NY,reg=o.region(x,y);if(reg==='sea'||o.clearSurface?.(x,y)||o.urbanGround?.(x,y))continue
   const c=o.climate?.(x,y)??{dry:0,ash:0,cold:0};if(c.ash>.44||c.cold>.75||isHonarArid(x,y,c))continue
   const alt=o.elevation(x,y),slope=Math.hypot((o.elevation(x+.0005,y)-o.elevation(x-.0005,y))/(.001*o.width),(o.elevation(x,y+.0005)-o.elevation(x,y-.0005))/(.001*o.height));if(alt>1.6||slope>.6)continue
   if(excluded.some(([cx,cy])=>Math.hypot((x-cx)*o.width,(y-cy)*o.height)<.73))continue
   // Broken patches, with open ground in mountain valleys and forest glades.
   const f=.5+.22*Math.sin(x*237+y*197)+.18*Math.sin(x*643-y*571)+.10*Math.sin(x*1349+y*1049)
   const density=(reg==='plains'?.76:reg==='forest'?.35:.17)*Math.max(0,f)*(1-c.ash)*(1-c.cold*.6)*(1-c.dry*.56)
   if(r()>density)continue
   const color=new THREE.Color(pals[Math.floor(r()*pals.length)]).lerp(new THREE.Color('#a28b59'),c.dry*.75).lerp(new THREE.Color('#85917c'),c.cold*.4)
   const coldPlant=THREE.MathUtils.smoothstep(c.cold,.31,.72);color.lerp(new THREE.Color('#a09a7f'),coldPlant*.78);const p={x,y,s:(.39+r()*.55)*(1-coldPlant*.46),a:r()*Math.PI*2,c:color};plants.push(p)
   // Sparse native leaf and flower forms in compatible damp climates, not identical meadow scatter everywhere. Independent seed preserves legacy grass positions.
   const m=microRng(),patch=.5+.25*Math.sin(x*691+y*487)+.25*Math.sin(x*267-y*981);if(m<.038+.06*Math.max(0,patch)&&c.dry<.62&&c.ash<.15&&slope<.38){const kind=c.cold>.44?3:reg==='forest'?2:reg==='plains'?(microRng()<.67?0:1):-1;if(kind>=0){const n=kind<2?4:1;for(let z=0;z<n;z++){const theta=microRng()*Math.PI*2,rad=z===0?0:.026+microRng()*.032,xx=x+Math.cos(theta)*rad/o.width,yy=y+Math.sin(theta)*rad/o.height;if(o.region(xx,yy)==='sea'||o.clearSurface?.(xx,yy)||o.urbanGround?.(xx,yy))continue;micro[kind].push({x:xx,y:yy,s:(kind===2?.072:kind===3?.047:.029)+microRng()*(kind===2?.045:.025),a:microRng()*Math.PI*2,c:white})}}}
   if(reg!=='mountain'&&r()<.09&&slope<.4&&c.cold<.38)shrubs.push({...p,s:.63+r()*.45,c:new THREE.Color('#4f7446').lerp(color,.45)})
  }
  const tileGroup=new THREE.Group()
  const make=(list:Plant[],geo:THREE.BufferGeometry,material:THREE.Material)=>{if(!list.length)return;const m=new THREE.InstancedMesh(geo,material,list.length);list.forEach((a,i)=>{dummy.position.set((a.x-.5)*o.width,surface(a.x,a.y)+.005,(a.y-.5)*o.height);dummy.rotation.set(0,a.a,0);dummy.scale.setScalar(a.s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,a.c)});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();tileGroup.add(m);return m}
  make(plants,grass,mat);const shrubMesh=make(shrubs,shrub,shrubMat);const microMeshes=micro.map((list,i)=>make(list,microGeos[i],mat)).filter(m=>m!==undefined);for(const m of microMeshes)m.visible=false;group.add(tileGroup)
  return {id:tx+','+ty,cx:(tx+.5)/NX,cy:(ty+.5)/NY,group:tileGroup,count:plants.length+shrubs.length,stamp,shrubs:shrubMesh,micro:microMeshes,detailed:false}
 }
 let counter=0,visibleDetailed=0,visibleMedium=0,visibleMicro=0
 function disposeTile(tile:Tile){for(const m of tile.group.children)if(m instanceof THREE.InstancedMesh)m.dispose();tile.group.removeFromParent();tiles.delete(tile.id)}
 function update(t:number,view:{x:number;y:number;zoom:number},enabled:boolean,quality:number){group.visible=enabled&&view.zoom>=12.4&&quality>=.75;wind.value=t;visibleDetailed=0;visibleMedium=0;visibleMicro=0;if(!group.visible)return 0;counter++;const dx=.46/view.zoom+.013,dy=.63/view.zoom+.014
  let count=0,budget=1;const active:{x:number;y:number;d:number}[]=[]
  for(let ty=0;ty<NY;ty++)for(let tx=0;tx<NX;tx++){const x=(tx+.5)/NX,y=(ty+.5)/NY;if(Math.abs(x-view.x)<dx+.5/NX&&Math.abs(y-view.y)<dy+.5/NY)active.push({x:tx,y:ty,d:Math.hypot(x-view.x,y-view.y)})}
  active.sort((a,b)=>a.d-b.d);for(const tile of tiles.values())tile.group.visible=false
  for(const a of active){const id=a.x+','+a.y;let tile=tiles.get(id);if(!tile&&budget>0){budget--;tile=populate(a.x,a.y,counter);tiles.set(id,tile)}if(tile){tile.group.visible=true;tile.stamp=counter;count+=tile.count;const detailed=view.zoom>=22&&quality>=.99;if(tile.shrubs&&detailed!==tile.detailed){tile.shrubs.geometry=detailed?detailedShrub:shrub;tile.shrubs.material=detailed?mat:shrubMat;tile.detailed=detailed}if(tile.shrubs){if(detailed)visibleDetailed+=tile.shrubs.count;else visibleMedium+=tile.shrubs.count;}for(const mesh of tile.micro){mesh.visible=detailed;if(detailed)visibleMicro+=mesh.count}}}
  if(tiles.size>24){const oldest=[...tiles.values()].filter(v=>!v.group.visible).sort((a,b)=>a.stamp-b.stamp);while(tiles.size>24&&oldest.length)disposeTile(oldest.shift()!)}
  return count
 }
 return {group,update,detailCount:()=>visibleDetailed,mediumCount:()=>visibleMedium,microCount:()=>visibleMicro,dispose(){for(const tile of [...tiles.values()])disposeTile(tile);grass.dispose();shrub.dispose();detailedShrub.dispose();microGeos.forEach(g=>g.dispose());mat.dispose();shrubMat.dispose();group.removeFromParent()}}
}
