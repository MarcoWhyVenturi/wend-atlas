import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const TAU=Math.PI*2
const random=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const vec=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
/** Carefully branched spruce meshes, using individual three-dimensional
 * needles rather than cones, large planar cards or camera-facing billboards. */
export function createHabitatTrees(snow:boolean,bark:THREE.Texture|null){
 const woodMat=new THREE.MeshStandardMaterial({color:snow?'#aca89b':'#a18b72',map:bark,roughness:1}),leafMat=new THREE.MeshStandardMaterial({color:'#ffffff',side:THREE.DoubleSide,roughness:.88,vertexColors:true})
 const variants:Array<{trunk:THREE.BufferGeometry;leaves:THREE.BufferGeometry}>=[]
 for(let v=0;v<3;v++){
  const rng=random(870+v*491),parts:THREE.BufferGeometry[]=[],leaves:number[]=[],color:number[]=[],indices:number[]=[]
  const branch=(a:THREE.Vector3,b:THREE.Vector3,base:number,tip:number)=>{
   const d=b.clone().sub(a),g=new THREE.CylinderGeometry(tip,base,d.length(),6,1,false);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);parts.push(g)
  }
  const palette=(snow?['#65796b','#73877b','#95a49a','#c7d3c8','#e1e3d9']:['#263e30','#38523b','#4d6840','#65764b','#849365']).map(x=>new THREE.Color(x))
  const spray=(start:THREE.Vector3,end:THREE.Vector3,width:number,roll:number,tint:number)=>{
   const direction=end.clone().sub(start).normalize(),side=new THREE.Vector3().crossVectors(direction,vec(0,1,0)).normalize().applyAxisAngle(direction,roll),up=new THREE.Vector3().crossVectors(direction,side).normalize(),length=start.distanceTo(end)
   for(let j=0;j<12;j++){
    const u=(j+.38)/12,base=start.clone().lerp(end,u),envelope=Math.pow(Math.sin(Math.PI*u),.75),needleLength=Math.max(.004,width*(.72+rng()*.60)*envelope)
    for(const sign of [-1,1]){
     const out=side.clone().multiplyScalar(sign).addScaledVector(up,(rng()-.32)*1.1).normalize(),root=base.clone().addScaledVector(out,width*.08*rng()),tip=root.clone().addScaledVector(out,needleLength).addScaledVector(direction,Math.min(length*.13,needleLength*.53)),edge=new THREE.Vector3().crossVectors(direction,out).normalize().multiplyScalar(width*(.056+rng()*.032)),mid=root.clone().lerp(tip,.50),b=leaves.length/3
     const n=palette[Math.floor(rng()*palette.length)],c=n.clone().multiplyScalar(tint*(.86+rng()*.25))
     for(const p of [root,mid.clone().add(edge),tip,mid.clone().sub(edge)]){leaves.push(p.x,p.y,p.z);color.push(c.r,c.g,c.b)}
     indices.push(b,b+1,b+2,b,b+2,b+3)
    }
   }
  }
  let last=vec(0,0,0)
  for(let i=1;i<=12;i++){const t=i/12,next=vec(Math.sin(t*2.7+v)*.022*t,t,Math.cos(t*3.7+v)*.015*t);branch(last,next,.025*(1-(i-1)/12)+.002,.025*(1-t)+.001);last=next}
  for(let layer=0;layer<14;layer++){
   const t=layer/14,y=.18+.78*t,rad=(.23+v*.019)*Math.pow(1-t,.82),count=layer>10?4:5
   for(let j=0;j<count;j++){
    const a=j*TAU/count+layer*1.89+(rng()-.5)*.30,h=y+(rng()-.5)*.042,len=rad*(.75+rng()*.35),start=vec(Math.sin(h*2.7+v)*.022*h,h,Math.cos(h*3.7+v)*.015*h)
    const bend=vec(Math.cos(a)*len*.54,h-.027,Math.sin(a)*len*.54),end=vec(Math.cos(a)*len,h+.014,Math.sin(a)*len)
    branch(start,bend,.006*(1-t)+.001,.003*(1-t)+.0007);branch(bend,end,.003*(1-t)+.0007,.00065)
    for(let s=0;s<4;s++){
     const u=.15+s*.17,base=start.clone().lerp(bend,u*.83),tip=bend.clone().lerp(end,.36+u*.45)
     for(const side of [-1,1]){
      const off=a+side*(.52+rng()*.54),extension=len*(.25+rng()*.20)*(1-u*.5),finish=tip.clone().add(vec(Math.cos(off)*extension,.010+rng()*.028,Math.sin(off)*extension))
      spray(base,finish,len*(.13+rng()*.044),side*(.18+rng()*.55),.76+rng()*.24)
     }
    }
    spray(bend,end.clone().add(vec(Math.cos(a)*len*.16,.035,Math.sin(a)*len*.16)),len*.18,.68,.91+rng()*.09)
   }
  }
  // Each leader is covered by a final steep, short set of needle sprays.
  for(let j=0;j<7;j++){const a=j*TAU/7;spray(vec(0,.88,0),vec(Math.cos(a)*.027,1.02,Math.sin(a)*.027),.025,j*.37,.85+rng()*.15)}
  const merged=mergeGeometries(parts)!;parts.forEach(g=>g.dispose())
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(leaves,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));geo.setIndex(indices);geo.computeVertexNormals()
  variants.push({trunk:merged,leaves:geo})
 }
 return {variants,woodMat,leafMat,dispose(){variants.forEach(v=>{v.trunk.dispose();v.leaves.dispose()});woodMat.dispose();leafMat.dispose()}}
}
