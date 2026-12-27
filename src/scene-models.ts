import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const box=new THREE.BoxGeometry(1,1,1), sphere=new THREE.SphereGeometry(1,8,5), cylinder=new THREE.CylinderGeometry(1,1,1,8),
  cone=new THREE.ConeGeometry(1,1,8), plane=new THREE.PlaneGeometry(1,1), poly=new THREE.IcosahedronGeometry(1,0)
const materials = new Map<string,THREE.MeshStandardMaterial>()
function mat(c:string) {
  if(!materials.has(c)) materials.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.93,metalness:.015,flatShading:true}))
  return materials.get(c)!
}
function piece(g:THREE.BufferGeometry,c:string, x:number,y:number,z:number, sx:number,sy:number,sz:number, rx=0,ry=0,rz=0) {
  const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);return m
}
function beam(a:THREE.Vector3,b:THREE.Vector3,r:number,c:string) {
  const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5),m=piece(cylinder,c,mid.x,mid.y,mid.z,r,d.length(),r)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m
}
function grouped(root:THREE.Group) {
  root.updateMatrixWorld(true)
  const groups=new Map<THREE.Material, THREE.BufferGeometry[]>()
  root.traverse(o=>{if(o instanceof THREE.Mesh && !Array.isArray(o.material)){
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);
    const a=groups.get(o.material)??[];a.push(g);groups.set(o.material,a)
  }})
  const out=new THREE.Group()
  groups.forEach((gs,m)=>{const result=mergeGeometries(gs,false);if(result)out.add(new THREE.Mesh(result,m));gs.forEach(g=>g.dispose())})
  return out
}
const stone='#927d60', lightStone='#c2ad87', darkStone='#514e44', slate='#39494b', oak='#62472d', red='#884839'
const townTemplates = new Map<string,THREE.Group>()
function tower(y:number,x:number,z:number,r=.12,h=.42) {
  const t=new THREE.Group();t.add(piece(cylinder,stone,x,y+h/2,z,r,h,r))
  t.add(piece(cylinder,lightStone,x,y+h,z,r*1.12,.055,r*1.12))
  t.add(piece(cone,slate,x,y+h+.12,z,r*1.19,.24,r*1.19))
  t.add(piece(cylinder,darkStone,x,y+h+.245,z,.012,.055,.012))
  for(let i=0;i<4;i++){const a=i*Math.PI/2;t.add(piece(box,darkStone,x+Math.sin(a)*r*.99,y+h*.68,z+Math.cos(a)*r*.99,.035,.085,.024,0,a))}
  return t
}
function house(x:number,z:number,scale=1,angle=0) {
 const g=new THREE.Group()
 g.add(piece(box,lightStone,0,.12,0,.23,.24,.31))
 const roofGeom=new THREE.CylinderGeometry(.22,.22,.35,3,1)
 const roof=new THREE.Mesh(roofGeom,mat(slate));roof.rotation.z=Math.PI/2;roof.rotation.y=Math.PI/2;roof.scale.set(.84,.9,.84);roof.position.set(0,.285,0);g.add(roof)
 g.add(piece(box,darkStone,0,.095,.156,.067,.13,.018))
 g.add(piece(box,oak,.06,.19,-.155,.04,.05,.02))
 g.position.set(x,0,z);g.scale.setScalar(scale);g.rotation.y=angle;return g
}
export function settlementModel(kind:string) {
 const key=kind==='capital'||kind==='fortress'?'castle':kind==='city'?'town':'hamlet'
 if(!townTemplates.has(key)){
   const g=new THREE.Group()
   if(key==='castle'){
     g.add(piece(cylinder,darkStone,0,.025,0,.55,.05,.48))
     g.add(piece(box,stone,0,.25,0,.58,.5,.53))
     g.add(piece(box,lightStone,0,.515,0,.61,.045,.56))
     g.add(piece(box,darkStone,0,.18,.271,.12,.26,.016))
     for(const x of [-.28,.28])for(const z of [-.256,.256])g.add(tower(0,x,z,.128,.57))
     g.add(tower(.23,0,-.1,.17,.62))
     // Medieval merlons remain small architectural ornament, not terrain.
     for(let i=0;i<5;i++){let px=-.24+i*.12;g.add(piece(box,lightStone,px,.56,.26,.064,.08,.07));g.add(piece(box,lightStone,px,.56,-.26,.064,.08,.07))}
     g.add(piece(cylinder,oak,.01,1.18,-.1,.012,.32,.012))
     g.add(piece(box,red,.12,1.27,-.1,.22,.12,.012))
   } else {
     g.add(piece(cylinder,darkStone,0,.02,0,key==='town'?.45:.30,.04,key==='town'?.42:.30))
     g.add(house(-.16,.08,1,-.2),house(.11,-.07,.85,.4))
     if(key==='town'){g.add(house(.14,.22,.85,.2),house(-.24,-.21,.85,-.5),tower(0,.04,-.22,.095,.39))}
   }
   townTemplates.set(key,grouped(g))
 }
 const m=townTemplates.get(key)!.clone(true)
 m.scale.setScalar(key==='castle'?.66:key==='town'?.66:.57)
 return m
}
function hull() {
  const shape = new THREE.Shape()
  shape.moveTo(-.27,.4);shape.quadraticCurveTo(-.32,.03,-.22,-.34);shape.quadraticCurveTo(-.1,-.56,0,-.68)
  shape.quadraticCurveTo(.16,-.44,.22,-.34);shape.quadraticCurveTo(.32,.03,.27,.4);shape.quadraticCurveTo(.16,.48,0,.48);shape.quadraticCurveTo(-.15,.48,-.27,.4)
  const g=new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.045,bevelThickness:.045,curveSegments:10})
  g.rotateX(-Math.PI/2);g.translate(0,-.17,0)
  return g
}
// Shared, low-resolution hand-painted material textures for the miniature models.
// These procedural surface textures introduce coherent wood grain and linen seams
// while keeping the shipped miniature geometry compact.
const miniatureTextures=new Map<string,THREE.CanvasTexture>()
function miniatureTexture(kind:'wood'|'linen') {
  const found=miniatureTextures.get(kind);if(found)return found
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle=kind==='wood'?'#c0b190':'#f0e6cc';ctx.fillRect(0,0,128,128)
  let seed=92831;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/0x100000000}
  if(kind==='wood'){
    for(let x=0;x<128;x+=16){
      ctx.fillStyle=rand()>.5?'rgba(92,67,42,.19)':'rgba(241,221,184,.13)';ctx.fillRect(x,0,16,128)
      ctx.fillStyle='rgba(44,34,21,.48)';ctx.fillRect(x,0,1,128)
      for(let i=0;i<7;i++){let xx=x+2+rand()*11;ctx.strokeStyle='rgba(91,64,37,'+(.05+rand()*.12)+')';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(xx,-3);ctx.bezierCurveTo(xx+rand()*3,42,xx-rand()*3,86,xx+rand()*2,130);ctx.stroke()}
      const seam=20+Math.floor(rand()*80);ctx.fillStyle='rgba(56,42,29,.35)';ctx.fillRect(x,seam,16,1)
    }
  }else{
    for(let x=0;x<128;x+=16){ctx.fillStyle='rgba(90,76,46,.09)';ctx.fillRect(x,0,1,128)}
    for(let i=0;i<100;i++){ctx.fillStyle='rgba(102,89,57,'+(.025+rand()*.05)+')';ctx.fillRect(rand()*128,rand()*128,1+rand()*2,3+rand()*8)}
    const shade=ctx.createLinearGradient(0,0,0,128);shade.addColorStop(0,'rgba(66,50,26,.16)');shade.addColorStop(.25,'rgba(255,249,228,.05)');shade.addColorStop(.82,'rgba(255,249,228,0)');shade.addColorStop(1,'rgba(66,50,26,.18)');ctx.fillStyle=shade;ctx.fillRect(0,0,128,128)
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4
  miniatureTextures.set(kind,texture);return texture
}
const shipMaterials=new Map<string,THREE.MeshStandardMaterial>()
function shipMat(color:string,texture:'wood'|'linen'){
  const key=color+texture
  let m=shipMaterials.get(key)
  if(!m){m=new THREE.MeshStandardMaterial({color,map:miniatureTexture(texture),roughness:.91,metalness:.025,side:texture==='linen'?THREE.DoubleSide:THREE.FrontSide});shipMaterials.set(key,m)}
  return m
}
function sail(w:number,h:number,y:number,z:number,cloth:string) {
  const group=new THREE.Group();group.position.set(0,y,z)
  const geo=new THREE.PlaneGeometry(w,h,12,8)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),u=(x+w/2)/w,v=(y+h/2)/h
    p.setXYZ(i,x*(.84+.16*v),y,Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*.15 + .025*v
      + .008*Math.sin(u*Math.PI*7)*Math.sin(v*Math.PI))
  }
  geo.computeVertexNormals()
  group.add(new THREE.Mesh(geo,shipMat(cloth,'linen')))
  group.add(piece(cylinder,'#45372a',0,h*.52,0,.017,w*1.1,.017,0,0,Math.PI/2))
  group.add(piece(cylinder,'#604632',0,-h*.51,0,.012,w*.9,.012,0,0,Math.PI/2))
  return group
}
const shipHull = hull()
export function shipModel(index:number) {
  const g=new THREE.Group(), fixed=new THREE.Group()
  const c=index%3===0?'#634737':index%3===1?'#52372c':'#715536'
  fixed.add(new THREE.Mesh(shipHull,shipMat(c,'wood')))
  const deck=piece(box,'#96866a',0,.032,-.06,.41,.075,.78);deck.material=shipMat('#96866a','wood');fixed.add(deck)
  fixed.add(piece(box,'#51392b',0,.09,-.32,.35,.13,.25))
  fixed.add(piece(box,index%4===0?'#514b46':'#683c32',0,.18,-.34,.28,.07,.21))
  const mast=piece(cylinder,'#3d3026',0,.57,.04,.021,1.17,.021);fixed.add(mast)
  const fore=piece(cylinder,'#493829',0,.35,.36,.016,.71,.016);fixed.add(fore)
  // Stern rails, bowsprit and dark shrouds are tiny physical details, not flat sprites.
  for(const sign of [-1,1]){
    fixed.add(piece(box,'#453328',sign*.205,.082,-.055,.026,.045,.73))
    fixed.add(beam(new THREE.Vector3(0,1.08,.04),new THREE.Vector3(sign*.24,.07,-.29),.006,'#493c2d'))
    fixed.add(beam(new THREE.Vector3(0,.69,.36),new THREE.Vector3(sign*.20,.07,.25),.0045,'#493c2d'))
  }
  fixed.add(beam(new THREE.Vector3(0,.08,.46),new THREE.Vector3(0,.23,.77),.015,'#483528'))
  fixed.add(beam(new THREE.Vector3(0,.98,.04),new THREE.Vector3(0,.24,.75),.0048,'#584c3b'))
  fixed.add(piece(box,index%4===0?'#824d37':'#673d32',.085,1.145,.04,.18,.08,.009))
  g.add(grouped(fixed))
  const mainSail=sail(.6,.53,.74,.04,index%4===0?'#c4ad84':'#d3c6a8');g.add(mainSail)
  const foreSail=sail(.35,.33,.48,.36,index%5===0?'#a76c55':'#d5c6a5');g.add(foreSail)
  const positions:number[]=[],colors:number[]=[]
  const addWake=(x:number,z:number,a:number)=>{positions.push(x,-.034,z);colors.push(.31*a,.54*a,.52*a)}
  for(const sign of [-1,1])for(let n=0;n<7;n++){
    const t=n/7,z=-.43-t*1.65,x=sign*(.18+t*.35),f=1-t*.83,w=.025*(1+t)
    addWake(x-w,z,f);addWake(x+w,z,f);addWake(x+sign*.065,z-.19,f*.2)
  }
  const wakeGeom=new THREE.BufferGeometry();wakeGeom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));wakeGeom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const wake=new THREE.Mesh(wakeGeom,new THREE.MeshBasicMaterial({color:'#c6e2d9',vertexColors:true,transparent:true,opacity:.52,side:THREE.DoubleSide,depthWrite:false}));g.add(wake)
  return {root:g,sails:[mainSail,foreSail],wake}
}
function leg(color:string,x:number,z:number,front:boolean) {
 const pivot=new THREE.Group();pivot.position.set(x,.172,z)
 pivot.add(piece(cylinder,color,0,-.07,front?.005:-.012,.022,.14,.022))
 const shin=new THREE.Group();shin.position.set(0,-.132,0)
 shin.add(piece(cylinder,color,0,-.044,.009,.014,.09,.014))
 shin.add(piece(box,'#312922',0,-.098,.015,.035,.025,.052))
 pivot.add(shin);return {pivot,shin}
}
export function animalModel(deer:boolean,index:number) {
 const g=new THREE.Group(), color=deer?['#b18657','#bc9363','#8d6848'][index%3]:['#95674a','#b19878','#715041','#a47d56'][index%4]
 const dark=deer?'#6b503b':'#45352e'
 g.add(piece(sphere,color,0,.21,0,.092,.091,.203))
 g.add(piece(sphere,color,0,.24,.12,.088,.105,.11))
 g.add(piece(sphere,color,0,.24,-.136,.087,.094,.084))
 g.add(piece(sphere,color,0,.31,.175,.052,.141,.058,Math.PI/6))
 g.add(piece(sphere,color,0,.42,.222,.048,.062,.09,-.18))
 g.add(piece(sphere,dark,0,.385,.283,.032,.033,.043))
 for(const s of [-1,1])g.add(piece(cone,color,s*.034,.472,.196,.018,.066,.016,-.18,0,s*-.21))
 const tail=new THREE.Group();tail.position.set(0,.24,-.19);tail.add(piece(sphere,dark,0,-.06,-.055,.028,.092,.035,Math.PI/5));g.add(tail)
 if(deer && index%3!==1){
    for(const sign of [-1,1]){
      const a=new THREE.Vector3(sign*.025,.46,.194),b=new THREE.Vector3(sign*.067,.58,.169),c=new THREE.Vector3(sign*.105,.65,.146)
      g.add(beam(a,b,.009,'#bba07b'),beam(b,c,.007,'#bba07b'),beam(b,new THREE.Vector3(sign*.045,.622,.188),.006,'#bba07b'),beam(c,new THREE.Vector3(sign*.132,.688,.17),.005,'#bba07b'))
    }
 }else if(!deer){g.add(piece(sphere,dark,0,.331,.107,.027,.108,.064,.45))}
 const legs=[leg(color,-.055,.12,true),leg(color,.055,.12,true),leg(color,-.055,-.13,false),leg(color,.055,-.13,false)]
 legs.forEach(l=>g.add(l.pivot))
 return {root:g,legs,tail}
}
const wingGeo = new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.1,0,.025,.23,0,-.02,.1,0,.025,.27,0,-.09,.23,0,-.02,0,0,0,.1,0,-.085,.27,0,-.09],3))
wingGeo.computeVertexNormals()
const featherMat=new THREE.MeshBasicMaterial({color:'#cfcab8',side:THREE.DoubleSide})
const featherDark=new THREE.MeshBasicMaterial({color:'#c3ad82',side:THREE.DoubleSide})
export function birdModel(index:number) {
 const g=new THREE.Group();g.add(piece(sphere,index%5===0?'#8d7964':'#d2cbb6',0,0,0,.035,.04,.10))
 const left = new THREE.Group(),right=new THREE.Group(),m=index%5===0?featherDark:featherMat
 left.add(new THREE.Mesh(wingGeo,m));right.add(new THREE.Mesh(wingGeo,m));right.scale.x=-1
 g.add(left,right)
 return {root:g,left,right}
}
export function disposeModel(root:THREE.Object3D){
 root.removeFromParent()
 // Most meshes deliberately share immutable primitive/template geometry; leave assets
 // to renderer context disposal rather than disposing shared geometry per marker.
}
