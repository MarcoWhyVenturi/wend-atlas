import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

/** Northern harbor conifers painted into the existing Karve artwork.
 * Geometry has independently sculpted needle-covered branches and irregular,
 * raised snow caps on their upper faces, rather than a white cone or tint. */
const tau=Math.PI*2
const random=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
function crown(detail:boolean){
 const r=random(980331),parts:THREE.BufferGeometry[]=[]
 const tone=new THREE.Color()
 function branch(y:number,a:number,len:number,w:number,thick:number,snow:number){
  const axis=v(Math.cos(a),-.19,Math.sin(a)).normalize(),side=v(-Math.sin(a),0,Math.cos(a)),up=axis.clone().cross(side).normalize()
  if(up.y<0)up.negate()
  const centre=v(Math.cos(a)*len*.49,y,Math.sin(a)*len*.49)
  const g=new THREE.IcosahedronGeometry(1,detail?1:0),p=g.attributes.position,positions:number[]=[],colors:number[]=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),yy=p.getY(i),z=p.getZ(i),f=1+.105*Math.sin(x*17+yy*11+z*15+a*3)
   const q=centre.clone().addScaledVector(axis,x*len*.61*f).addScaledVector(side,z*w*f).addScaledVector(up,yy*thick*f)
   positions.push(...q.toArray())
   const shade=.72+.28*(yy*.5+.5);tone.setRGB(.115*shade,.265*shade,.218*shade);colors.push(...tone.toArray())
  }
  const needle=new THREE.BufferGeometry();needle.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));needle.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));needle.computeVertexNormals();parts.push(needle)
  const capP:number[]=[],capC:number[]=[]
  // The snow cap uses the actual upper branch surface plus a small rounded
  // lift. Its jagged edge ends naturally on partly uncovered needles.
  for(let i=0;i<p.count;i+=3){
   const yavg=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3
   const xavg=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3
   if(yavg<.43+snow*.31+.15*Math.sin(a*2+xavg*11)||xavg>.69+snow*.17)continue
   for(let k=i;k<i+3;k++){
    const x=p.getX(k),yy=p.getY(k),z=p.getZ(k),q=v(positions[k*3],positions[k*3+1],positions[k*3+2])
    q.addScaledVector(up,.007+.009*Math.max(0,yy)).addScaledVector(side,z*.002)
    capP.push(...q.toArray());const shade=.62+.24*Math.max(0,yy);capC.push(shade*.87,shade*.97,shade*1.03)
   }
  }
  if(capP.length){const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(capP,3));cap.setAttribute('color',new THREE.Float32BufferAttribute(capC,3));cap.computeVertexNormals();parts.push(cap)}
  g.dispose()
 }
 // Long uneven lower boughs, thin rising apex. Secondary branchlets are
 // smaller tapered needles volumes rather than mechanically stacked rings.
 for(let i=0;i<8;i++){
  const t=i/8,y=.16+i*.104,bough=(.235*(1-t)**.90+.022),n=i>5?4:6
  for(let j=0;j<n;j++){
   const a=j*tau/n+i*1.39+(r()-.5)*.18,len=bough*(.79+r()*.24)
   branch(y+(r()-.5)*.046,a,len,len*(.27+r()*.14),.039*(1-t*.61),r())
   if(detail&&i<7&&r()>.22){branch(y+.034,a+.39,len*.67,len*.19,.023*(1-t*.5),r());branch(y-.021,a-.41,len*.69,len*.20,.021*(1-t*.5),r())}
  }
 }
 branch(.955,.46,.034,.016,.057,.2)
 const merged=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return merged
}
export function createWinterFir(){
 const stem=new THREE.CylinderGeometry(.007,.032,.96,7);stem.translate(0,.465,0)
 return {far:crown(false),near:crown(true),stem}
}
