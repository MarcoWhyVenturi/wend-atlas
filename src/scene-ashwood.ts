import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

type Coordinates={width:number;height:number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>string;climate?:(x:number,y:number)=>{ash:number};clearSurface?:(x:number,y:number)=>boolean;excluded:[number,number][];bark?:THREE.Texture;barkHeight?:THREE.Texture}
const random=(initial:number)=>{let seed=initial;return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
const TAU=Math.PI*2
/** Tapered, irregular branches and split trunks; no leaf or billboard geometry.
 * Terrain is unchanged. The original Okaime chronicle confirms dead woodland
 * and ruined towns, but does not establish the cause of the catastrophe. */
function snagGeometry(kind:number,detail:boolean){
 const rand=random(6781+kind*311),parts:THREE.BufferGeometry[]=[],segments=detail?10:6
 // A continuous tapered surface along each curved limb. No separate cylinder
 // joints across the trunk. The base flares into curved, buried root toes.
 function tube(points:THREE.Vector3[],radii:number[],steps:number,sides=segments,jagged=false){
   const curve=new THREE.CatmullRomCurve3(points,false,'centripetal'),frames=curve.computeFrenetFrames(steps,false),len=curve.getLength()
   const positions:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[]
   for(let j=0;j<=steps;j++){
    const t=j/steps,u=t*(radii.length-1),k=Math.min(radii.length-2,Math.floor(u)),r=THREE.MathUtils.lerp(radii[k],radii[k+1],u-k),c=curve.getPointAt(t),N=frames.normals[j],B=frames.binormals[j],T=frames.tangents[j]
    for(let i=0;i<=sides;i++){
      const a=i*TAU/sides,groove=1+.105*Math.sin(a*3+kind+t*2.8)+.056*Math.cos(a*5-t*3.6)+.034*Math.sin(a*7+t*9.2)
      const v=c.clone().addScaledVector(N,Math.cos(a)*r*groove).addScaledVector(B,Math.sin(a)*r*groove)
      if(j===steps&&jagged)v.addScaledVector(T,r*(.35+.85*Math.sin(a*3+kind)))
      positions.push(v.x,v.y,v.z);uv.push(i/sides,t*Math.max(.38,len)*1.7)
      const tint=.71+.15*Math.sin(a*3+kind+t*.53)+.08*Math.cos(a*5-t*4);colors.push(tint,tint*.945,tint*.87)
      if(i<sides&&j<steps){const x=j*(sides+1)+i,y=x+sides+1;indices.push(x,x+1,y,x+1,y+1,y)}
    }
   }
   // The broken tip has an actual irregular cut face rather than a hollow
   // cylinder. Exposed wood is subtly warmer than the scorched bark.
   const top=curve.getPointAt(1),centre=positions.length/3;positions.push(top.x,top.y,top.z);colors.push(.72,.55,.38);uv.push(.5,1)
   for(let i=0;i<sides;i++){const k=steps*(sides+1)+i;indices.push(centre,k,k+1)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
   // Weld only the smooth normal at the duplicated UV seam.
   const n=g.attributes.normal;for(let j=0;j<=steps;j++){const a=j*(sides+1),b=a+sides,v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
   parts.push(g)
 }
 const height=kind===2?.63:kind===3?.34:.93+rand()*.16,lean=kind===1?.125:.059
 const curve=(t:number)=>V(Math.sin(t*3.8+kind)*lean*t,height*t,Math.cos(t*4.2+kind)*(.035+lean*.37)*t)
 const trunk=[V(0,-.025,0),...([.06,.21,.43,.67,.85,1].map(curve))]
 tube(trunk,[.065,.061,.041,.030,.022,.014,kind===3?.018:.005],detail?17:8,segments,true)
 for(let i=0;i<6;i++){
   const a=i*TAU/6+kind*.9+(rand()-.5)*.24,len=.10+rand()*.075
   tube([curve(.10),V(Math.cos(a)*len*.49,.039,Math.sin(a)*len*.49),V(Math.cos(a+.15)*len,-.012,Math.sin(a+.15)*len)],[.025,.015,.0025],detail?5:3,detail?8:5)
 }
 if(kind!==3){
  const branches=kind===2?6:9
  for(let i=0;i<branches;i++){
   const t=.24+i/branches*.58+(rand()-.5)*.045,a=i*2.399+kind,len=(.18+rand()*.13)*(1-t*.53),base=curve(t),elbow=base.clone().add(V(Math.cos(a)*len*.44,.030+rand()*.065,Math.sin(a)*len*.44)),mid=elbow.clone().add(V(Math.cos(a+.15)*len*.32,.025+rand()*.065,Math.sin(a+.15)*len*.32)),end=mid.clone().add(V(Math.cos(a+.31)*len*.26,.038+rand()*.095,Math.sin(a+.31)*len*.26))
   tube([base,elbow,mid,end],[.020*(1-t*.52),.010,.006,.0019],detail?7:4,detail?8:5,i%4===1)
   if(i%3!==1){const side=i%2===0?-1:1,twig=mid.clone().add(V(Math.cos(a+side*.83)*len*.31,.061+rand()*.047,Math.sin(a+side*.83)*len*.31));if(detail||i%2===0)tube([elbow,mid.clone().lerp(twig,.52),twig],[.0055,.003,.001],detail?4:2,detail?5:4)}
  }
 }
 const tip=curve(1);for(let i=0;i<(kind===3?4:2);i++){
  const a=i*TAU/4+kind,b=tip.clone().add(V(Math.cos(a)*.021,.015+rand()*.040,Math.sin(a)*.021))
  tube([tip.clone().add(V(0,-.02,0)),tip.clone().lerp(b,.56),b],[.009,.004,.001],3,5,true)
 }
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());g.computeBoundingSphere();return g
}
export function createAshwood(c:Coordinates){
 const group=new THREE.Group();group.name='Okaime dead woodland: rooted scorched trunks and fallen deadwood';group.visible=false
 const rand=random(60923),far=[0,1,2,3].map(k=>snagGeometry(k,false)),near=[0,1,2,3].map(k=>snagGeometry(k,true))
 const mat=new THREE.MeshStandardMaterial({color:'#b5a79a',vertexColors:true,map:c.bark??null,bumpMap:c.barkHeight??null,bumpScale:c.barkHeight?.0026:0,roughness:.99})
 const dummy=new THREE.Object3D(),tiles=new Map<string,{x:number;y:number;size:number;angle:number;kind:number;fallen:boolean;color:THREE.Color}[]>()
 const wx=(x:number)=>(x-.5)*c.width,wz=(y:number)=>(y-.5)*c.height
 const nx=520,ny=Math.round(nx*c.height/c.width)
 // Dense dead stands only within the existing high-ash biome and sparse on
 // the exposed mountain slopes. The original mapped roads and waterways stay clear.
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
   const x=(i+rand())/nx,y=(j+rand())/ny,ash=c.climate?.(x,y).ash??0,r=c.region(x,y)
   const okaime=Math.hypot((x-.664)/.055,(y-.733)/.091);if(okaime>=1||ash<.48||r==='sea'||c.clearSurface?.(x,y)||c.elevation(x,y)>2.45)continue
   const cluster=.52+.23*Math.sin(x*127+Math.sin(y*92)*2)+.20*Math.sin(y*178+x*170)
   if(rand()>Math.min(.9,(ash-.42)*1.6)*Math.max(.12,cluster)*(1-THREE.MathUtils.smoothstep(okaime,.76,1))*(r==='mountain'?.45:1.0))continue
   if(c.excluded.some(([cx,cy])=>Math.hypot((cx-x)*c.width,(cy-y)*c.height)<.54))continue
   const kind=Math.floor(rand()*4),fallen=kind===3&&rand()<.43,size=.22+rand()*.28,angle=rand()*TAU
   const key=Math.floor(x*24)+','+Math.floor(y*13)+','+kind,color=new THREE.Color('#b7aba3').lerp(new THREE.Color('#574b42'),rand()*.75)
   const list=tiles.get(key)??[];list.push({x,y,size,angle,kind,fallen,color});tiles.set(key,list)
 }
 const batches:{mesh:THREE.InstancedMesh;cx:number;cy:number;n:number;kind:number;detailed:boolean}[]=[]
 for(const [key,trees] of tiles){const [tx,ty,kind]=key.split(',').map(Number),mesh=new THREE.InstancedMesh(far[kind],mat,trees.length)
  trees.forEach((t,i)=>{dummy.position.set(wx(t.x),c.elevation(t.x,t.y)+.005,wz(t.y));dummy.rotation.set(t.fallen?Math.PI*.48:0,t.angle,0,'YXZ');dummy.scale.setScalar(t.size);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,t.color)})
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);batches.push({mesh,cx:(tx+.5)/24,cy:(ty+.5)/13,n:trees.length,kind,detailed:false})
 }
 function update(view:{x:number;y:number;zoom:number},show:boolean,quality:number){
  group.visible=show&&view.zoom>=2.3;let shown=0
  for(const b of batches){const visible=group.visible&&Math.abs(b.cx-view.x)<.70/view.zoom+.05&&Math.abs(b.cy-view.y)<.85/view.zoom+.07;const detailed=visible&&view.zoom>=8.3&&quality>=.75
   if(detailed!==b.detailed){b.mesh.geometry=detailed?near[b.kind]:far[b.kind];b.detailed=detailed}
   b.mesh.visible=visible;b.mesh.count=visible?Math.max(1,Math.round(b.n*(view.zoom<5?.60:1)*quality)):0;if(visible)shown+=b.mesh.count
  }
  return shown
 }
 return {group,update,total:batches.reduce((n,b)=>n+b.n,0),dispose(){group.removeFromParent();batches.forEach(b=>b.mesh.dispose());far.concat(near).forEach(g=>g.dispose());mat.dispose()}}
}
