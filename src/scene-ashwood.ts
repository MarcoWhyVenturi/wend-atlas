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
 const rand=random(6781+kind*311),parts:THREE.BufferGeometry[]=[],segments=detail?8:5
 function limb(a:THREE.Vector3,b:THREE.Vector3,near:number,far:number){
   const d=b.clone().sub(a),g=new THREE.CylinderGeometry(far,near,d.length(),segments,1,false),p=g.attributes.position,c:number[]=[]
   for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),n=1+.16*Math.sin(Math.atan2(z,x)*3+kind)+.06*Math.cos(Math.atan2(z,x)*5);p.setX(i,x*n);p.setZ(i,z*n);const v=.69+.23*Math.sin(Math.atan2(z,x)*2+kind);c.push(v,v*.91,v*.81)}
   g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);g.computeVertexNormals();parts.push(g)
 }
 const height=kind===2?.62:kind===3?.33:.93+rand()*.16,curve=(t:number)=>V(Math.sin(t*3.8+kind)*.062*t,height*t,Math.cos(t*4.2+kind)*.063*t)
 let last=V(0,-.024,0)
 for(let i=1;i<=5;i++){const t=i/5,p=curve(t),r=.038*(1-t*.86)+.006;limb(last,p,.038*(1-(i-1)/5*.86)+.006,r);last=p}
 for(let i=0;i<4;i++){const a=i*TAU/4+kind*.9;limb(V(Math.cos(a)*.115,.002,Math.sin(a)*.115),curve(.13),.011,.026)}
 if(kind!==3){const limbs=detail?7:4
 for(let i=0;i<limbs;i++){const t=.27+i/limbs*.51,a=i*2.4+kind,len=(.13+rand()*.12)*(1-t*.60),base=curve(t),bend=base.clone().add(V(Math.cos(a)*len*.57,.06+rand()*.07,Math.sin(a)*len*.57)),tip=bend.clone().add(V(Math.cos(a+.35)*len*.6,.03+rand()*.12,Math.sin(a+.35)*len*.6));limb(base,bend,.017*(1-t*.5),.009);limb(bend,tip,.009,.0028)
   if(detail&&i%2===0)limb(bend,bend.clone().add(V(Math.cos(a-.8)*len*.35,.09,Math.sin(a-.8)*len*.35)),.006,.0018)
 }}
 const tip=curve(1),r=kind===3?.028:.014
 for(let i=0;i<3;i++){const a=i*TAU/3;limb(tip,tip.clone().add(V(Math.cos(a)*r,.026+rand()*.028,Math.sin(a)*r)),r*.65,.0011)}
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
