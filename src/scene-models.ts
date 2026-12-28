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
// All structures are interpretive cartographic miniatures, not geographic or lore additions.
// The known marker ID selects a consistent sculptural archetype; anchor coordinates remain
// the responsibility of the atlas scene. Static models are batched by material.
const stone='#88755e', lightStone='#b7a58b', darkStone='#554d40', slate='#30484a', oak='#533b29', red='#753f38'
type ArchSurface='stone'|'roof'|'wood'
const archMaterials=new Map<string,THREE.MeshStandardMaterial>()
function archMat(color:string,surface:ArchSurface){
 const key=color+surface;let m=archMaterials.get(key)
 if(!m){m=new THREE.MeshStandardMaterial({color,map:miniatureTexture(surface),roughness:.91,metalness:surface==='roof'?.045:.015,flatShading:true});archMaterials.set(key,m)}
 return m
}
function ap(g:THREE.BufferGeometry,c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,surface:ArchSurface='stone',rx=0,ry=0,rz=0){
 const m=piece(g,c,x,y,z,sx,sy,sz,rx,ry,rz);m.material=archMat(c,surface);return m
}
function archShape(){
 const sh=new THREE.Shape();sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(.5,.53);sh.quadraticCurveTo(.49,.77,0,1);sh.quadraticCurveTo(-.49,.77,-.5,.53);sh.closePath()
 return new THREE.ShapeGeometry(sh,8)
}
const pointedGeo=archShape()
const roundGeo=new THREE.CircleGeometry(1,16)
const ringGeo=new THREE.RingGeometry(.65,1,16)
const octagon=new THREE.CylinderGeometry(1,1,1,8)
const roofPyramid=new THREE.ConeGeometry(1,1,4)
const gableGeo=(()=>{
 const sh=new THREE.Shape();sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(0,1);sh.closePath()
 const g=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false,steps:1,curveSegments:1});g.translate(0,0,-.5);return g
})()
const gableFrontGeo=(()=>{
 const sh=new THREE.Shape();sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(0,1);sh.closePath();return new THREE.ShapeGeometry(sh)
})()
const taperedStone=new THREE.CylinderGeometry(.68,1,1,4)
type Palette={stone:string;light:string;dark:string;roof:string;wood:string;banner:string;window:string}
const palettes:Palette[]=[
 {stone:'#897964',light:'#bbaa8f',dark:'#504a40',roof:'#3d5054',wood:'#634b37',banner:'#8b4942',window:'#a98a54'},
 {stone:'#766d66',light:'#a79e90',dark:'#423d3b',roof:'#323c46',wood:'#4f382d',banner:'#75617d',window:'#a58b61'},
 {stone:'#9b876b',light:'#c8b699',dark:'#65543f',roof:'#66514b',wood:'#67442e',banner:'#805040',window:'#ba9662'},
 {stone:'#83918d',light:'#c2c7b7',dark:'#4e5d5d',roof:'#455e65',wood:'#594b3d',banner:'#696b56',window:'#ba9c73'},
 {stone:'#8d8374',light:'#b9b39f',dark:'#584e42',roof:'#48625b',wood:'#614a35',banner:'#99763e',window:'#b29a68'},
 {stone:'#958878',light:'#c8c2ad',dark:'#60554b',roof:'#504952',wood:'#63503b',banner:'#6a534a',window:'#baa170'},
]
const townTemplates=new Map<string,THREE.Group>()
function hashId(id:string){let h=2166136261;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function flat(g:THREE.BufferGeometry,c:string,x:number,y:number,z:number,sx:number,sy:number,ry=0){
 const m=piece(g,c,x,y,z,sx,sy,1,0,ry,0);m.material=mat(c);return m
}
function addWindow(parent:THREE.Group,p:Palette,x:number,y:number,z:number,w:number,h:number,ry=0,lit=false){
 const n=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry))
 const at=(offset:number)=>[x+n.x*offset,y,z+n.z*offset] as const
 const outer=at(.002),inner=at(.004)
 parent.add(flat(pointedGeo,p.light,outer[0],outer[1],outer[2],w*1.27,h*1.08,ry))
 parent.add(flat(pointedGeo,lit?'#6d573b':'#272a27',inner[0],inner[1]+h*.047,inner[2],w,h*.93,ry))
 if(lit){const t=new THREE.Vector3(Math.cos(ry),0,-Math.sin(ry));for(const sign of [-1,1]){const wx=inner[0]+t.x*w*.22*sign,wz=inner[2]+t.z*w*.22*sign
   parent.add(piece(box,p.window,wx+n.x*.001,inner[1]+h*.26,wz+n.z*.001,w*.13,h*.39,.003,0,ry,0))
 }}
}
function addDoor(parent:THREE.Group,p:Palette,x:number,y:number,z:number,w:number,h:number,ry=0){
 addWindow(parent,p,x,y,z,w,h,ry,false)
 const n=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry))
 parent.add(piece(box,p.wood,x+n.x*.007,y+h*.23,z+n.z*.007,w*.72,h*.42,.004,0,ry,0))
 parent.add(piece(box,'#302a22',x+n.x*.009,y+h*.25,z+n.z*.009,w*.072,h*.43,.004,0,ry,0))
}
function rose(parent:THREE.Group,p:Palette,x:number,y:number,z:number,r:number,ry=0){
 const n=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry))
 parent.add(flat(roundGeo,'#302d29',x+n.x*.003,y,z+n.z*.003,r,r,ry))
 parent.add(flat(ringGeo,p.light,x+n.x*.005,y,z+n.z*.005,r*1.2,r*1.2,ry))
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,t=new THREE.Vector3(Math.cos(ry)*Math.cos(a),Math.sin(a),-Math.sin(ry)*Math.cos(a))
  parent.add(beam(new THREE.Vector3(x+n.x*.008,y,z+n.z*.008),new THREE.Vector3(x+n.x*.008+t.x*r*.90,y+t.y*r*.9,z+n.z*.008+t.z*r*.9),r*.055,p.light))
 }
}
function stoneBase(p:Palette,w:number,d:number,shape:'round'|'square'='round'){
 const g=new THREE.Group()
 if(shape==='round'){g.add(ap(octagon,p.dark,0,.019,0,w*.55,.038,d*.55));g.add(ap(octagon,p.stone,0,.042,0,w*.51,.025,d*.51))}
 else {g.add(ap(box,p.dark,0,.018,0,w+.04,.036,d+.04));g.add(ap(box,p.stone,0,.042,0,w,.025,d))}
 return g
}
function banner(parent:THREE.Group,p:Palette,x:number,y:number,z:number,w:number,h:number,ry=0){
 const n=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry))
 parent.add(piece(box,p.banner,x+n.x*.012,y,z+n.z*.012,w,h,.007,0,ry,0))
 parent.add(piece(box,'#bca271',x+n.x*.017,y+h*.38,z+n.z*.017,w,.012,.008,0,ry,0))
 parent.add(piece(box,'#c0a474',x+n.x*.018,y,z+n.z*.018,w*.10,h*.50,.006,0,ry,0))
}
function battlement(parent:THREE.Group,p:Palette,x:number,y:number,z:number,w:number,d:number,ry=0){
 // Box-based masonry courses and individual merlons.
 const b=new THREE.Group()
 b.add(ap(box,p.stone,0,y,0,w,.055,d))
 b.add(ap(box,p.light,0,y+.03,0,w*1.035,.018,d*1.1))
 const count=Math.max(2,Math.round(w/.095))
 for(let i=0;i<count;i++){
   const xx=(-.5+(i+.5)/count)*w
   b.add(ap(box,p.light,xx,y+.076,0,w/count*.56,.078,d*1.06))
 }
 b.position.set(x,0,z);b.rotation.y=ry;parent.add(b)
}
function squareTower(parent:THREE.Group,p:Palette,x:number,z:number,w=.23,h=.61,base=.05,spire=true,turn=0){
 const g=new THREE.Group(),d=w
 g.add(ap(box,p.dark,0,base+.028,0,w*1.17,.056,d*1.17))
 g.add(ap(box,p.stone,0,base+h*.49,0,w,h,d))
 g.add(ap(box,p.light,0,base+h*.73,0,w*1.045,.027,d*1.045))
 g.add(ap(box,p.dark,0,base+h-.039,0,w*1.10,.052,d*1.10))
 g.add(ap(box,p.light,0,base+h-.008,0,w*1.16,.025,d*1.16))
 for(let side=0;side<4;side++){
   const a=side*Math.PI/2,nr=w*.503;addWindow(g,p,Math.sin(a)*nr,base+h*.42,Math.cos(a)*nr,w*.24,h*.24,a,side===0)
   if(spire)for(const k of [-1,1])g.add(ap(box,p.light,Math.sin(a)*w*.51+Math.cos(a)*w*.44*k,base+h*.51,Math.cos(a)*w*.51-Math.sin(a)*w*.44*k,w*.105,h*.92,w*.105))
 }
 if(spire){
   const rh=w*1.90
   g.add(ap(roofPyramid,p.roof,0,base+h+rh*.5,0,w*.79,rh,w*.79,'roof',0,Math.PI/4))
   for(const a of [-1,1])for(const b of [-1,1]){
      g.add(ap(box,p.light,a*w*.48,base+h+.045,b*w*.48,w*.15,.15,w*.15))
      g.add(ap(cone,p.roof,a*w*.48,base+h+.19,b*w*.48,w*.12,.20,w*.12,'roof'))
   }
   g.add(piece(cylinder,'#8f7950',0,base+h+rh+.046,0,.012,.105,.012))
   g.add(piece(sphere,'#b69a66',0,base+h+rh+.1,0,.022,.022,.022))
 }else{
   g.add(ap(box,p.dark,0,base+h+.015,0,w*1.08,.033,d*1.08))
   for(const sign of [-1,1]){
     battlement(g,p,0,base+h+.038,sign*w*.49,w*1.12,.043,0)
     battlement(g,p,sign*w*.49,base+h+.038,0,w*1.12,.043,Math.PI/2)
   }
 }
 g.position.set(x,0,z);g.rotation.y=turn;parent.add(g);return g
}
function roundTower(parent:THREE.Group,p:Palette,x:number,z:number,r=.13,h=.52,base=.05,spire=true){
 const g=new THREE.Group()
 g.add(ap(cylinder,p.dark,0,base+.032,0,r*1.14,.064,r*1.14))
 g.add(ap(cylinder,p.stone,0,base+h*.5,0,r,h,r))
 g.add(ap(cylinder,p.light,0,base+h*.69,0,r*1.055,.025,r*1.055))
 g.add(ap(cylinder,p.dark,0,base+h-.033,0,r*1.12,.058,r*1.12))
 g.add(ap(cylinder,p.light,0,base+h,0,r*1.18,.035,r*1.18))
 for(let i=0;i<4;i++){const a=i*Math.PI/2;addWindow(g,p,Math.sin(a)*r*1.01,base+h*.44,Math.cos(a)*r*1.01,r*.38,h*.25,a,i===0)}
 if(spire){
  const rh=r*2.32;g.add(ap(cone,p.roof,0,base+h+rh*.5,0,r*1.23,rh,r*1.23,'roof'))
  g.add(piece(cylinder,'#897245',0,base+h+rh+.04,0,.009,.085,.009))
  g.add(piece(sphere,'#bfa478',0,base+h+rh+.088,0,.016,.018,.016))
 }else for(let i=0;i<8;i++){
  const a=i*Math.PI/4;g.add(ap(box,p.light,Math.sin(a)*r*1.02,base+h+.075,Math.cos(a)*r*1.02,r*.4,.09,r*.28,'stone',0,a,0))
 }
 g.position.set(x,0,z);parent.add(g);return g
}
function steepHall(parent:THREE.Group,p:Palette,x:number,z:number,w:number,d:number,h:number,roofHeight:number,angle=0,timber=false){
 const g=new THREE.Group(),base=.046
 g.add(ap(box,p.dark,0,base+.018,0,w*1.055,.036,d*1.055))
 g.add(ap(box,p.stone,0,base+h*.5,0,w,h,d))
 if(timber){
  g.add(ap(box,p.light,0,base+h*.69,0,w*1.015,h*.42,d*1.015))
  g.add(piece(box,p.wood,0,base+h*.49,d*.509,w,.018,.015))
  for(const sign of [-1,1]){
   g.add(piece(box,p.wood,sign*w*.43,base+h*.72,d*.511,.018,h*.43,.014))
   const a=new THREE.Vector3(sign*w*.4,base+h*.52,d*.511),b=new THREE.Vector3(0,base+h*.93,d*.511);g.add(beam(a,b,.009,p.wood))
  }
 }
 g.add(ap(box,p.light,0,base+h-.012,0,w*1.065,.024,d*1.055))
 g.add(ap(gableGeo,p.roof,0,base+h-.004,0,w*1.12,roofHeight,d*1.08,'roof'))
 for(const sign of [-1,1]){
   const a=sign===1?0:Math.PI
   g.add(flat(gableFrontGeo,p.stone,0,base+h,sign*d*.545,w,roofHeight,a))
   addWindow(g,p,0,base+h+roofHeight*.12,sign*d*.548,w*.17,roofHeight*.41,a,true)
   addWindow(g,p,-w*.23,base+h*.48,sign*d*.503,w*.14,h*.31,a,true)
   addWindow(g,p,w*.23,base+h*.48,sign*d*.503,w*.14,h*.31,a,false)
 }
 addDoor(g,p,0,base,d*.508,w*.28,h*.62)
 const windows=Math.max(1,Math.floor(d/.14))
 for(const side of [-1,1])for(let i=0;i<windows;i++){
  addWindow(g,p,side*w*.504,base+h*.40,(-.5+(i+.5)/windows)*d,w*.12,h*.35,side*Math.PI/2,(i+side)%3===0)
 }
 // Chimney, ridge and weathered bronze finials provide the silhouette at atlas zoom.
 g.add(ap(box,p.dark,w*.22,base+h+roofHeight*.59,-d*.22,w*.14,roofHeight*.88,w*.14))
 g.add(ap(box,p.light,w*.22,base+h+roofHeight,-d*.22,w*.19,.024,w*.19))
 g.add(beam(new THREE.Vector3(0,base+h+roofHeight,-d*.54),new THREE.Vector3(0,base+h+roofHeight,d*.54),.011,p.dark))
 g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);return g
}
function cathedral(parent:THREE.Group,p:Palette,variant=0,x=0,z=0){
 const g=new THREE.Group(),w=.30,d=.65,h=.40,base=.055
 // Nave and transept form a true cruciform three-dimensional building.
 g.add(ap(box,p.dark,0,.038,0,w*1.23,.075,d*1.12))
 g.add(ap(box,p.stone,0,base+h*.47,0,w,h,d))
 g.add(ap(box,p.stone,0,base+h*.41,-.02,.56,h*.83,.24))
 g.add(ap(gableGeo,p.roof,0,base+h,0,w*1.18,.27,d*1.06,'roof'))
 g.add(ap(gableGeo,p.roof,0,base+h*.83,-.02,.24,.22,.58,'roof',0,Math.PI/2))
 g.add(ap(cylinder,p.stone,0,base+h*.38,-.33,.146,h*.76,.146))
 g.add(ap(cone,p.roof,0,base+h*.76+.105,-.33,.17,.21,.17,'roof'))
 for(const sign of [-1,1]){
  for(let i=0;i<3;i++){const zz=-.21+i*.20;addWindow(g,p,sign*.156,base+.11,zz,.074,.20,sign*Math.PI/2,i===1)
    const toe=new THREE.Vector3(sign*.25,base+.12,zz),top=new THREE.Vector3(sign*.153,base+.30,zz)
    g.add(ap(taperedStone,p.light,sign*.245,base+.105,zz,.043,.21,.043,'stone',0,Math.PI/4))
    g.add(beam(toe,top,.033,p.stone))
  }
  addWindow(g,p,sign*.283,base+.12,-.02,.081,.16,sign*Math.PI/2,true)
 }
 g.add(flat(gableFrontGeo,p.light,0,base+h,.349,w,.26,0))
 addDoor(g,p,0,base,.334,.105,.23)
 rose(g,p,0,base+h-.055,.336,.064)
 if(variant%2===0){squareTower(g,p,-.23,.20,.19,.59,base,true);squareTower(g,p,.23,.20,.19,.59,base,true)}
 else {squareTower(g,p,0,-.015,.21,.62,base,true);roundTower(g,p,-.25,.21,.105,.44,base,true);roundTower(g,p,.25,.21,.105,.44,base,true)}
 banner(g,p,-.18,base+.30,.328,.047,.13)
 banner(g,p,.18,base+.30,.328,.047,.13)
 g.position.set(x,0,z);parent.add(g);return g
}
function citadel(p:Palette,variant:number){
 const g=stoneBase(p,1.15,1.05),base=.05
 const halfX=.45,halfZ=.39
 // Elevated keep inside a continuous defensible curtain wall and a gatehouse.
 g.add(ap(box,p.stone,0,base+.22,-.08,.40,.44,.36))
 g.add(ap(box,p.dark,0,base+.44,-.08,.44,.055,.40))
 g.add(ap(gableGeo,p.roof,0,base+.47,-.08,.46,.30,.42,'roof'))
 for(const side of [-1,1]){
   g.add(ap(box,p.stone,side*halfX,base+.12,0,.10,.24,.78))
   battlement(g,p,side*halfX,base+.24,0,.80,.10,Math.PI/2)
   roundTower(g,p,side*halfX,-halfZ,.125,.48,base,variant%2===0)
   roundTower(g,p,side*halfX,halfZ,.127,.52,base,true)
   g.add(ap(box,p.stone,side*.29,base+.13,halfZ,.31,.26,.11))
   battlement(g,p,side*.29,base+.26,halfZ,.31,.11)
   addWindow(g,p,side*.11,base+.18,.107,.046,.13,0,true)
 }
 g.add(ap(box,p.stone,0,base+.12,-halfZ,.90,.24,.10))
 battlement(g,p,0,base+.24,-halfZ,.91,.10)
 // Gatehouse pointed arch is framed by twin towers, carved jambs and portcullis bars.
 g.add(ap(box,p.stone,0,base+.18,halfZ,.27,.36,.15))
 g.add(ap(gableGeo,p.roof,0,base+.36,halfZ,.30,.18,.20,'roof'))
 addDoor(g,p,0,base,halfZ+.08,.13,.24)
 for(let i=0;i<4;i++)g.add(piece(box,'#4e4031',(-1.5+i)*.024,base+.105,halfZ+.09,.006,.16,.008))
 squareTower(g,p,variant%2?.11:-.13,-.16,.25,.58,base+.20,true)
 steepHall(g,p,-.20,.16,.16,.24,.19,.13,-.18,true)
 steepHall(g,p,.20,.15,.15,.22,.18,.12,.21,true)
 for(const x of [-.37,.37])banner(g,p,x,base+.25,halfZ+.06,.055,.16)
 g.add(piece(box,p.dark,0,base+.018,.52,.18,.04,.23))
 return g
}
function gothicCapital(p:Palette,n:number){
 const g=stoneBase(p,1.17,1.08)
 cathedral(g,p,n,.00,-.065)
 steepHall(g,p,-.40,.05,.22,.37,.23,.20,-.16,true)
 steepHall(g,p,.39,.14,.23,.34,.24,.17,.16,true)
 roundTower(g,p,-.40,-.32,.094,.39,.05,false)
 roundTower(g,p,.40,-.32,.094,.39,.05,false)
 for(const x of [-.4,.4]){g.add(ap(box,p.stone,x,.12,.36,.22,.17,.085));battlement(g,p,x,.22,.36,.22,.085)}
 g.add(ap(box,p.light,0,.054,.40,.32,.025,.25))
 return g
}
function marketTown(p:Palette,variant:number,capital=false){
 const g=stoneBase(p,capital?1.14:.91,capital?1.04:.82)
 const count=capital?6:5
 const positions=[[-.25,-.13],[.23,-.12],[-.19,.24],[.20,.25],[.04,-.36],[-.36,.08]]
 for(let i=0;i<count;i++){
  const [x,z]=positions[i],w=i===4?.20:.18+(i%3)*.018,d=.25+(i%2)*.04,h=.20+(i%3)*.037
  steepHall(g,p,x*(capital?1.15:.86),z*(capital?1.1:.85),w,d,h,.13+(i%3)*.025,(i%2===0?1:-1)*(.15+(variant%3)*.13),i%2===0)
 }
 if(variant%3===0)squareTower(g,p,.04,-.12,.16,capital?.58:.40,.05,true)
 else if(variant%3===1)roundTower(g,p,.04,-.17,.10,capital?.54:.40,.05,true)
 else {squareTower(g,p,.03,-.15,.17,capital?.47:.35,.05,false);steepHall(g,p,-.08,-.10,.24,.28,.26,.17)}
 // Market awning and paving stones at the center.
 g.add(ap(box,p.light,0,.063,.08,.21,.022,.21))
 for(let i=0;i<3;i++){const xx=-.07+i*.07;g.add(piece(box,p.banner,xx,.105,.10,.050,.025,.072))}
 if(capital)for(const x of [-.43,.43])roundTower(g,p,x,.32,.105,.34,.05,true)
 return g
}
function hamlet(p:Palette,seed:number){
 const g=stoneBase(p,.72,.61)
 steepHall(g,p,-.16,.10,.21,.27,.19,.15,-.14,true)
 steepHall(g,p,.14,-.09,.18,.24,.18,.14,.31,true)
 if(seed%3===0)steepHall(g,p,.18,.18,.15,.20,.14,.10,.4,true)
 g.add(ap(cylinder,p.dark,-.12,.072,-.20,.045,.08,.045))
 g.add(ap(cylinder,p.light,-.12,.125,-.20,.05,.027,.05))
 // Timber field enclosure; posts and rails remain compact miniature geometry.
 for(let i=0;i<5;i++){const x=-.13+i*.064;g.add(piece(box,p.wood,x,.074,.268,.017,.11,.017))}
 g.add(piece(box,p.wood,0,.099,.268,.31,.021,.015))
 return g
}
function harbor(p:Palette,fortified=false){
 const g=stoneBase(p,1.10,.90)
 steepHall(g,p,-.26,-.08,.28,.33,.23,.17,.00,true)
 steepHall(g,p,.10,-.20,.25,.31,.25,.20,.08,true)
 roundTower(g,p,.36,-.03,.11,fortified?.47:.37,.05,true)
 // Docks extend on model-forward +Z; optional scene integration can orient toward nearby sea.
 for(const x of [-.25,.20]){
  g.add(ap(box,p.wood,x,.051,.43,.20,.036,.53,'wood'))
  for(let i=0;i<4;i++){const z=.24+i*.13;g.add(piece(box,p.dark,x-.088,.068,z,.026,.127,.026));g.add(piece(box,p.dark,x+.088,.068,z,.026,.127,.026))}
  g.add(piece(box,p.light,x,.07,.44,.16,.015,.055))
 }
 // Dock crane with a roofed winch and diagonal bracing.
 g.add(piece(box,p.wood,.04,.22,.37,.038,.36,.038))
 g.add(beam(new THREE.Vector3(.04,.40,.37),new THREE.Vector3(.28,.34,.48),.02,p.wood))
 g.add(beam(new THREE.Vector3(.04,.24,.37),new THREE.Vector3(.23,.355,.46),.012,p.wood))
 g.add(beam(new THREE.Vector3(.28,.34,.48),new THREE.Vector3(.28,.115,.48),.005,'#3d3128'))
 g.add(ap(box,p.dark,.28,.10,.48,.07,.07,.07))
 for(let i=0;i<3;i++)g.add(ap(box,p.wood,-.04+i*.07,.105,.23,.055,.071,.055,'wood'))
 if(fortified)roundTower(g,p,-.36,.01,.13,.46,.05,false)
 g.userData.harborFacing=true
 return g
}
function palace(p:Palette){
 const g=stoneBase(p,1.07,.84)
 steepHall(g,p,0,-.03,.51,.47,.39,.26)
 squareTower(g,p,-.37,-.19,.20,.51,.05,true)
 squareTower(g,p,.37,-.19,.20,.51,.05,true)
 for(const x of [-.33,.33]){steepHall(g,p,x,.16,.19,.29,.24,.18,x<0?-.15:.15);banner(g,p,x,.26,.312,.05,.12)}
 g.add(ap(box,p.light,0,.10,.36,.29,.10,.12))
 for(let i=0;i<3;i++)g.add(ap(box,p.light,0,.044+i*.025,.50-i*.035,.33,.033,.10))
 return g
}
function outpost(p:Palette,gate=false){
 const g=stoneBase(p,gate?.90:.70,gate?.55:.68)
 if(gate){
  squareTower(g,p,-.30,0,.22,.48,.05,false);squareTower(g,p,.30,0,.22,.48,.05,false)
  g.add(ap(box,p.stone,0,.38,0,.46,.26,.22))
  g.add(ap(gableGeo,p.roof,0,.515,0,.49,.22,.28,'roof'))
  addDoor(g,p,0,.055,.13,.23,.33)
  banner(g,p,-.29,.28,.12,.065,.16);banner(g,p,.29,.28,.12,.065,.16)
 }else{
  squareTower(g,p,.05,-.14,.26,.50,.05,false)
  steepHall(g,p,-.17,.11,.18,.25,.20,.12,0,true)
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;g.add(piece(box,p.wood,Math.sin(a)*.31,.13,Math.cos(a)*.31,.038,.22,.038,0,a,0))}
  banner(g,p,.05,.54,-.02,.052,.13)
 }
 return g
}
function bridge(p:Palette){
 const g=new THREE.Group(),len=.74,archRadius=.29,halfWidth=.17
 // Two masonry abutments and a small articulated vaulted stone crossing.
 for(const sign of [-1,1]){
   g.add(ap(box,p.dark,0,.048,sign*.34,.39,.095,.14))
   g.add(ap(box,p.stone,0,.11,sign*.29,.34,.17,.15))
 }
 for(let i=0;i<10;i++){
   const a=-Math.PI/2+i*Math.PI/10,b=-Math.PI/2+(i+1)*Math.PI/10
   const z0=Math.sin(a)*archRadius,z1=Math.sin(b)*archRadius,y0=.105+Math.cos(a)*.175,y1=.105+Math.cos(b)*.175
   const d=new THREE.Vector3(0,y1-y0,z1-z0),mid=new THREE.Vector3(0,(y0+y1)/2,(z0+z1)/2)
   const segment=ap(box,p.stone,mid.x,mid.y,mid.z,.32,.069,d.length()+.012)
   segment.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.normalize());g.add(segment)
   for(const x of [-halfWidth,halfWidth]){
     const railStart=new THREE.Vector3(x,y0+.079,z0),railEnd=new THREE.Vector3(x,y1+.079,z1)
     g.add(beam(railStart,railEnd,.024,p.light))
     if(i%3===0)g.add(ap(box,p.light,x,y0+.066,z0,.043,.095,.040))
   }
 }
 return g
}
function guildHall(p:Palette,variant:number){
 const g=stoneBase(p,.94,.84)
 steepHall(g,p,0,-.04,.36,.54,.32,.24,0,true)
 squareTower(g,p,-.31,-.16,.18,.41,.05,true)
 steepHall(g,p,.26,.16,.18,.27,.21,.14,.18,true)
 g.add(ap(box,p.light,.30,.058,-.17,.24,.035,.16))
 for(let i=0;i<3;i++)g.add(ap(box,p.dark,.22+i*.068,.093,-.14,.038,.047,.10))
 banner(g,p,-.08,.305,.245,.068,.15)
 return g
}
function refuge(p:Palette,variant:number){
 const g=stoneBase(p,.86,.74)
 steepHall(g,p,.0,-.07,.31,.39,.25,.22,0,true)
 roundTower(g,p,-.26,-.17,.091,.32,.05,false)
 steepHall(g,p,.23,.12,.17,.25,.18,.16,-.24,true)
 for(const sign of [-1,1])for(let i=0;i<4;i++)g.add(piece(box,p.wood,sign*.32,.082,-.13+i*.097,.029,.145,.029))
 g.add(piece(box,p.wood,0,.10,.29,.58,.038,.040))
 return g
}
function ruin(p:Palette){
 const g=stoneBase(p,.72,.59)
 for(const x of [-.21,.21]){g.add(ap(box,p.stone,x,.17,.02,.105,.30,.14));g.add(ap(box,p.light,x,.31,.02,.13,.042,.16))}
 g.add(ap(box,p.stone,-.12,.35,.02,.14,.09,.13))
 for(let i=0;i<7;i++)g.add(ap(poly,p.dark,Math.sin(i*2.4)*.25,.07,Math.cos(i*2.4)*.20,.055+(i%2)*.035,.07,.06))
 return g
}
const landmarkModels:Record<string,string>={
 'psd-136':'harbor','psd-148':'temple','psd-149':'outpost','psd-150':'outpost','psd-167':'gate',
 'psd-169':'palace','psd-172':'guild','psd-174':'refuge','psd-183':'ruin','author-export-36':'bridge'
}
const capitalModels:Record<string,string>={
 'psd-137':'citadel','psd-141':'citadel','psd-145':'gothic','psd-146':'citadel','psd-147':'market-capital',
 'psd-162':'harbor-capital','psd-168':'gothic','psd-173':'northern','psd-181':'market-capital'
}
export function hasSettlementModel(kind:string,id=''){
 return ['city','capital','settlement','fortress'].includes(kind)||!!landmarkModels[id]
}
export function settlementModel(kind:string,id=''){
 const seed=hashId(id||kind)
 const arch=landmarkModels[id]??(kind==='capital'?(capitalModels[id]??['citadel','gothic','market-capital'][seed%3]):kind==='fortress'?'citadel':kind==='city'?'market-town':'hamlet')
 const pal=arch==='northern'||arch==='refuge'?3:seed%palettes.length,variant=seed%3,key=arch+':'+pal+':'+variant
 if(!townTemplates.has(key)){
  const p=palettes[pal];let g:THREE.Group
  if(arch==='citadel'||arch==='northern')g=citadel(p,variant)
  else if(arch==='gothic')g=gothicCapital(p,variant)
  else if(arch==='market-capital')g=marketTown(p,variant,true)
  else if(arch==='market-town')g=marketTown(p,variant,false)
  else if(arch==='guild')g=guildHall(p,variant)
  else if(arch==='refuge')g=refuge(p,variant)
  else if(arch==='hamlet')g=hamlet(p,seed)
  else if(arch==='harbor'||arch==='harbor-capital')g=harbor(p,arch==='harbor-capital')
  else if(arch==='palace')g=palace(p)
  else if(arch==='temple'){g=stoneBase(p,.93,.85);cathedral(g,p,variant)}
  else if(arch==='outpost'||arch==='gate')g=outpost(p,arch==='gate')
  else if(arch==='bridge')g=bridge(p)
  else g=ruin(p)
  const baked=grouped(g);baked.userData.modelArchetype=arch;baked.userData.harborFacing=arch==='harbor'||arch==='harbor-capital'
  townTemplates.set(key,baked)
 }
 const m=townTemplates.get(key)!.clone(true)
 const scale=kind==='capital'?.83:arch==='temple'||arch==='palace'?.79:kind==='fortress'||arch==='gate'?.78:kind==='city'?.76:.66
 m.scale.setScalar(scale)
 // Marker lift may be derived from this neutral model-space measurement by the scene.
 const bounds=new THREE.Box3().setFromObject(m);m.userData.atlasLift=bounds.max.y+.10
 return m
}
type HullSection={z:number;w:number;top:number;keel:number}
const hullCache=new Map<string,{shell:THREE.BufferGeometry;deck:THREE.BufferGeometry;sections:HullSection[]}>()
function hull(kind:string){
 const cached=hullCache.get(kind);if(cached)return cached
 const long=kind==='longship',cog=kind==='cog',wide=long?.79:cog?1.06:1.0,len=long?1.15:cog?.83:1.0,deep=long?.74:1
 const sections:HullSection[]=[
  {z:-.63*len,w:(long?.035:.125)*wide,top:.13,keel:-.015},
  {z:-.48*len,w:.205*wide,top:.075,keel:-.135*deep},
  {z:-.22*len,w:.270*wide,top:.060,keel:-.18*deep},
  {z:.12*len,w:.289*wide,top:.055,keel:-.19*deep},
  {z:.39*len,w:.215*wide,top:.073,keel:-.115*deep},
  {z:.58*len,w:.118*wide,top:.107,keel:-.034},
  {z:.72*len,w:.010,top:.176,keel:.10}
 ]
 const segments=10,positions:number[]=[],uvs:number[]=[],indices:number[]=[]
 for(let i=0;i<sections.length;i++){
   const s=sections[i]
   for(let j=0;j<=segments;j++){
     const angle=-Math.PI/2+j*Math.PI/segments
     const x=Math.sin(angle)*s.w,y=s.keel+(s.top-s.keel)*(1-Math.cos(angle))
     positions.push(x,y,s.z);uvs.push(i/(sections.length-1),j/segments)
   }
   if(i<sections.length-1)for(let j=0;j<segments;j++){
     const a=i*(segments+1)+j,b=a+1,c=a+segments+1,d=c+1
     indices.push(a,b,c,b,d,c)
   }
 }
 const shell=new THREE.BufferGeometry();shell.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));shell.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));shell.setIndex(indices);shell.computeVertexNormals()
 const deckPositions:number[]=[],deckUvs:number[]=[],deckIndices:number[]=[]
 sections.forEach((s,i)=>{deckPositions.push(-s.w*.94,s.top+.003,s.z,s.w*.94,s.top+.003,s.z);deckUvs.push(0,i/(sections.length-1),1,i/(sections.length-1));if(i<sections.length-1){const a=i*2;deckIndices.push(a,a+2,a+1,a+1,a+2,a+3)}})
 const deck=new THREE.BufferGeometry();deck.setAttribute('position',new THREE.Float32BufferAttribute(deckPositions,3));deck.setAttribute('uv',new THREE.Float32BufferAttribute(deckUvs,2));deck.setIndex(deckIndices);deck.computeVertexNormals()
 const result={shell,deck,sections};hullCache.set(kind,result);return result
}
// Shared, low-resolution hand-painted material textures for the miniature models.
// These procedural surface textures introduce coherent wood grain and linen seams
// while keeping the shipped miniature geometry compact.
const miniatureTextures=new Map<string,THREE.CanvasTexture>()
function miniatureTexture(kind:'wood'|'linen'|'stone'|'roof') {
  const found=miniatureTextures.get(kind);if(found)return found
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle=kind==='wood'?'#c0b190':kind==='stone'?'#dad2bb':kind==='roof'?'#c4c0b0':'#f0e6cc';ctx.fillRect(0,0,128,128)
  let seed=92831;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/0x100000000}
  if(kind==='wood'){
    for(let x=0;x<128;x+=16){
      ctx.fillStyle=rand()>.5?'rgba(92,67,42,.19)':'rgba(241,221,184,.13)';ctx.fillRect(x,0,16,128)
      ctx.fillStyle='rgba(44,34,21,.48)';ctx.fillRect(x,0,1,128)
      for(let i=0;i<7;i++){let xx=x+2+rand()*11;ctx.strokeStyle='rgba(91,64,37,'+(.05+rand()*.12)+')';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(xx,-3);ctx.bezierCurveTo(xx+rand()*3,42,xx-rand()*3,86,xx+rand()*2,130);ctx.stroke()}
      const seam=20+Math.floor(rand()*80);ctx.fillStyle='rgba(56,42,29,.35)';ctx.fillRect(x,seam,16,1)
    }
  }else if(kind==='stone'){
    for(let y=0;y<128;y+=14){const shift=(Math.floor(y/14)%2)*11
      for(let x=-24;x<128;x+=22){const v=Math.floor(198+rand()*42);ctx.fillStyle='rgb('+v+','+(v-5)+','+(v-13)+')';ctx.fillRect(x+shift,y,21,13)
        ctx.fillStyle='rgba(56,45,27,.20)';ctx.fillRect(x+shift,y+13,22,1);ctx.fillRect(x+shift+21,y,1,14)
        ctx.fillStyle='rgba(255,255,239,.12)';ctx.fillRect(x+shift,y+1,20,1)
      }
    }
    for(let i=0;i<260;i++){ctx.fillStyle='rgba(78,68,46,'+(.02+rand()*.10)+')';ctx.fillRect(rand()*128,rand()*128,1+rand()*2,1+rand()*2)}
  }else if(kind==='roof'){
    for(let y=0;y<128;y+=12){const shift=(Math.floor(y/12)%2)*6
      for(let x=-12;x<128;x+=12){const v=Math.floor(179+rand()*50);ctx.fillStyle='rgb('+v+','+(v+2)+','+(v-5)+')';ctx.fillRect(x+shift,y,11,11)
       ctx.fillStyle='rgba(55,48,39,.27)';ctx.fillRect(x+shift,y+10,12,1);ctx.fillRect(x+shift+11,y,1,11)}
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
type SailPart={root:THREE.Group;animate:(t:number,phase:number)=>void}
function sail(w:number,h:number,y:number,z:number,cloth:string,shape:'square'|'lateen'='square'):SailPart{
 const root=new THREE.Group();root.position.set(0,y,z)
 const columns=14,rows=10,geo=new THREE.PlaneGeometry(w,h,columns,rows),position=geo.attributes.position as THREE.BufferAttribute
 position.setUsage(THREE.DynamicDrawUsage)
 const basePoints:{x:number;y:number;u:number;v:number}[]=[]
 for(let i=0;i<position.count;i++){
   const rawx=position.getX(i),rawy=position.getY(i),u=(rawx+w/2)/w,v=(rawy+h/2)/h
   // Square canvas is wider at its head; a lateen sail narrows to an oblique yard.
   const x=shape==='lateen'?rawx*(1-v*.92)+w*.16*v:rawx*(.83+.17*v)
   const yy=shape==='lateen'?rawy+.12*w*(u-.5):rawy
   basePoints.push({x,y:yy,u,v})
 }
 const material=shipMat(cloth,'linen'),mesh=new THREE.Mesh(geo,material);root.add(mesh)
 let frame=-1
 const animate=(t:number,phase:number)=>{
   const k=Math.floor(t*30);if(k===frame)return;frame=k
   for(let i=0;i<position.count;i++){
      const b=basePoints[i],edge=Math.sin(b.u*Math.PI)*Math.sin(b.v*Math.PI),billow=shape==='lateen'?.10:.17
      const ripple=(.028*Math.sin(b.u*9.7+t*2.3+phase)+.014*Math.sin(b.v*12.5-t*2.6+phase))*edge
      const leech=.012*Math.sin(t*3.2+b.v*7.4+phase)*Math.pow(b.u,4)
      position.setXYZ(i,b.x,b.y,edge*billow+ripple+leech+.025*b.v)
   }
   position.needsUpdate=true;geo.computeVertexNormals()
 }
 animate(0,0)
 if(shape==='square'){
   root.add(piece(cylinder,'#49382b',0,h*.52,0,.013,w*1.09,.013,0,0,Math.PI/2))
   root.add(piece(cylinder,'#6b4e36',0,-h*.51,0,.009,w*.86,.009,0,0,Math.PI/2))
 }else{
   root.add(beam(new THREE.Vector3(w*.23,h*.49,0),new THREE.Vector3(-w*.51,-h*.43,0),.011,'#49382b'))
 }
 return {root,animate}
}
type PennantPart={root:THREE.Group;animate:(t:number,phase:number)=>void}
function pennant(x:number,y:number,z:number,w:number,h:number,color:string):PennantPart{
 const g=new THREE.Group();g.position.set(x,y,z)
 const geo=new THREE.PlaneGeometry(w,h,10,3);geo.translate(w/2,0,0);const a=geo.attributes.position as THREE.BufferAttribute;a.setUsage(THREE.DynamicDrawUsage)
 const pts=Array.from({length:a.count},(_,i)=>({x:a.getX(i),y:a.getY(i),u:a.getX(i)/w}))
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.95,flatShading:false}));g.add(m)
 const animate=(t:number,p:number)=>{for(let i=0;i<a.count;i++){
   const q=pts[i];a.setXYZ(i,q.x,q.y*(1-q.u*.84)+.018*Math.sin(t*4.5+q.u*8+p)*q.u,.035*Math.sin(q.u*7-t*4.1+p)*q.u)
 }a.needsUpdate=true;geo.computeVertexNormals()}
 animate(0,0);return {root:g,animate}
}
function boatRail(g:THREE.Group,sections:HullSection[],color:string,r=.015){
 for(const sign of [-1,1])for(let i=0;i<sections.length-1;i++){
  const a=sections[i],b=sections[i+1]
  g.add(beam(new THREE.Vector3(sign*a.w,a.top+.018,a.z),new THREE.Vector3(sign*b.w,b.top+.018,b.z),r,color))
  g.add(beam(new THREE.Vector3(sign*a.w*.84,a.top-.055,a.z),new THREE.Vector3(sign*b.w*.84,b.top-.055,b.z),r*.77,'#4b382b'))
 }
}
function mast(g:THREE.Group,z:number,bottom:number,height:number,withTop:boolean){
 g.add(piece(cylinder,'#433228',0,bottom+height*.5,z,.018,height,.018))
 if(withTop){
  g.add(piece(cylinder,'#5b4532',0,bottom+height*.78,z,.055,.035,.055))
  g.add(piece(cylinder,'#3d3025',0,bottom+height*.80,z,.053,.035,.053))
 }
}
function rigging(g:THREE.Group,mastY:number,mastZ:number,deckZ:number,w:number){
 for(const sign of [-1,1]){
  g.add(beam(new THREE.Vector3(0,mastY,mastZ),new THREE.Vector3(sign*w,.09,deckZ),.0048,'#4d4536'))
  g.add(beam(new THREE.Vector3(0,mastY*.83,mastZ),new THREE.Vector3(sign*w*.9,.11,deckZ+.21),.0038,'#645647'))
 }
}
export function shipModel(index:number){
 const kind=index%4===0?'longship':index%4===1?'cog':index%4===2?'carrack':'ketch'
 const long=kind==='longship',cog=kind==='cog',large=kind==='carrack'
 const g=new THREE.Group(),fixed=new THREE.Group(),h=hull(kind)
 const c=index%3===0?'#604332':index%3===1?'#4c392f':'#75563a'
 fixed.add(new THREE.Mesh(h.shell,shipMat(c,'wood')))
 fixed.add(new THREE.Mesh(h.deck,shipMat('#9b8869','wood')))
 boatRail(fixed,h.sections,'#745139',long?.012:.016)
 // Planked stern, forecastle, dark gunwale and narrow deck fittings.
 if(!long){
   const stern=piece(box,'#69513d',0,.141,-.38,.36,.14,.23);stern.material=shipMat('#6a5039','wood');fixed.add(stern)
   fixed.add(piece(box,'#3c342c',0,.231,-.38,.385,.045,.25))
   fixed.add(piece(box,index%5===0?'#7b5144':'#504640',0,.252,-.40,.31,.028,.19))
   for(const sign of [-1,1]){
    fixed.add(piece(box,'#a28b60',sign*.155,.21,-.31,.014,.047,.11))
    for(let i=0;i<2;i++)fixed.add(piece(box,'#302b25',sign*.182,.165,-.43+i*.092,.007,.045,.06))
   }
   if(large||cog){
    fixed.add(piece(box,'#69513b',0,.12,.43,.25,.104,.18))
    fixed.add(piece(box,'#59412b',0,.185,.43,.28,.032,.20))
   }
 }
 for(const sign of [-1,1]){
  const z0=long?-.45:-.35,count=long?7:4
  for(let i=0;i<count;i++){
    const z=z0+i*(long?.13:.17),x=sign*(long?.185:.245)
    if(long){
     const shieldColors=['#715044','#8d7147','#4a514c','#66514a']
     fixed.add(piece(cylinder,'#3a3026',x,.055,z,.058,.018,.058,0,0,-sign*Math.PI/2))
     fixed.add(piece(cylinder,shieldColors[(i+index)%4],x+sign*.012,.055,z,.048,.012,.048,0,0,-sign*Math.PI/2))
     fixed.add(piece(sphere,'#bcaa77',x+sign*.019,.055,z,.014,.015,.015))
    }else{
     fixed.add(piece(box,'#392f25',x,.074,z,.018,.05,.025))
     fixed.add(piece(box,'#b59c6c',x,.103,z,.021,.009,.028))
    }
  }
 }
 // Raised stem and sternpost, including a curved prow on narrow northern longships.
 const prow=h.sections[h.sections.length-1]
 const tipZ=prow.z+(long?.13:.10),top=long?.34:.24
 fixed.add(beam(new THREE.Vector3(0,prow.top-.02,prow.z-.06),new THREE.Vector3(0,top,tipZ),long?.028:.018,'#664b35'))
 if(long){
  fixed.add(beam(new THREE.Vector3(0,top,tipZ),new THREE.Vector3(0,top+.085,tipZ-.026),.024,'#60412b'))
  fixed.add(piece(sphere,'#ad8a50',0,top+.085,tipZ-.025,.029,.026,.039))
  fixed.add(beam(new THREE.Vector3(0,.12,-.63),new THREE.Vector3(0,.29,-.75),.022,'#654933'))
 }else fixed.add(beam(new THREE.Vector3(0,.11,.40),new THREE.Vector3(0,.25,.83),.014,'#503e2d'))
 const sails:SailPart[]=[],flags:PennantPart[]=[],oars:THREE.Group[]=[]
 const cloth=['#d0bfa1','#d9c9ab','#bc9d73','#d1c3a7'][index%4]
 if(long){
   mast(fixed,.02,.055,.95,false);rigging(fixed,.98,.02,-.22,.23)
   sails.push(sail(.72,.55,.68,.018,index%8===0?'#9d6b51':cloth))
   flags.push(pennant(.01,1.005,.02,.23,.079,index%8===0?'#794d3d':'#6f6650'))
   // Oars pivot at the gunwale, with restrained rhythmic strokes.
   for(const sign of [-1,1])for(let i=0;i<4;i++){
    const o=new THREE.Group();o.position.set(sign*.19,.07,-.33+i*.17)
    o.add(beam(new THREE.Vector3(0,0,0),new THREE.Vector3(sign*.27,-.05,-.065),.008,'#614934'))
    const blade=piece(box,'#997946',sign*.28,-.052,-.067,.088,.018,.032,0,sign*.14,0);o.add(blade);g.add(o);o.userData.side=sign;o.userData.row=i;oars.push(o)
   }
 }else if(cog){
   mast(fixed,.03,.08,1.03,true);rigging(fixed,1.05,.03,-.30,.25)
   sails.push(sail(.70,.57,.77,.035,cloth))
   flags.push(pennant(.01,1.13,.03,.20,.075,'#775044'))
 }else{
   mast(fixed,-.08,.07,1.22,true);rigging(fixed,1.23,-.08,-.35,.26)
   mast(fixed,.36,.10,.82,false);rigging(fixed,.92,.36,.30,.19)
   sails.push(sail(.67,.55,.79,-.073,cloth))
   sails.push(sail(.49,.43,.56,.36,index%5===0?'#9e6b54':'#d5c5a4',kind==='ketch'?'lateen':'square'))
   if(large)sails.push(sail(.43,.32,1.09,-.075,'#c8b793'))
   flags.push(pennant(.015,1.30,-.08,.21,.085,index%3===0?'#865044':'#826c45'))
   fixed.add(beam(new THREE.Vector3(0,1.19,-.08),new THREE.Vector3(0,.25,.80),.0042,'#554b3a'))
 }
 // The static hull and detail meshes are merged by material (well under one draw per detail).
 g.add(grouped(fixed));for(const part of sails)g.add(part.root);for(const part of flags)g.add(part.root)
 const pos:number[]=[],colors:number[]=[]
 const addWake=(x:number,z:number,strength:number)=>{pos.push(x,-.036,z);colors.push(.46*strength,.71*strength,.65*strength)}
 const stern=h.sections[0].z
 for(const sign of [-1,1])for(let n=0;n<12;n++){
   const t=n/12,z=stern-.10-t*1.53,x=sign*(.14+t*.44),f=Math.pow(1-t,.72),w=.018*(1+t)
   addWake(x-w,z,f*.55);addWake(x+w,z,f);addWake(x+sign*.035,z-.145,f*.35)
 }
 const centerZ=stern-.10
 for(let n=0;n<8;n++){const t=n/8,z=centerZ-t*.97,w=.077*(1-t);addWake(-w,z,(1-t)*.30);addWake(w,z,(1-t)*.43);addWake(0,z-.125,(1-t)*.08)}
 const wakeGeom=new THREE.BufferGeometry();wakeGeom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));wakeGeom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
 const wake=new THREE.Mesh(wakeGeom,new THREE.MeshBasicMaterial({color:'#c2e1d8',vertexColors:true,transparent:true,opacity:.44,side:THREE.DoubleSide,depthWrite:false}));g.add(wake)
 let lastTick=-1
 function animate(t:number,phase=0){
  const tick=Math.floor(t*30);if(tick===lastTick)return;lastTick=tick
  sails.forEach((part,i)=>part.animate(t,phase+i*.65));flags.forEach((part,i)=>part.animate(t,phase+i*.85))
  for(const o of oars){const swing=t*2.1+phase+o.userData.row*.15;o.rotation.y=Math.sin(swing)*.26*o.userData.side;o.rotation.z=Math.cos(swing)*.105*o.userData.side}
 }
 return {root:g,sails:sails.map(s=>s.root),wake,animate}
}
const smoothAnimalMaterials=new Map<string,THREE.MeshStandardMaterial>()
function animalPiece(g:THREE.BufferGeometry,c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0){
 const m=piece(g,c,x,y,z,sx,sy,sz,rx,ry,rz)
 if(!smoothAnimalMaterials.has(c))smoothAnimalMaterials.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.97,metalness:0,flatShading:false}))
 m.material=smoothAnimalMaterials.get(c)!
 return m
}
const coatMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.96,metalness:0})
function continuousTorso(deer:boolean,color:string,belly:string,dark:string,y:number){
 const segments=16,positions:number[]=[],colors:number[]=[],indices:number[]=[]
 // Longitudinal cross-sections form a single continuous animal body: haunch,
 // waist, chest and shoulder are not a cluster of overlapping spheres.
 const sections=deer?[
   [-.24,.012,.027,y+.015],[-.205,.057,.062,y+.009],[-.143,.081,.083,y],
   [-.060,.064,.079,y-.002],[.057,.063,.080,y],[.132,.074,.091,y+.012],[.200,.040,.060,y+.021],[.23,.009,.021,y+.024]
 ]:[
   [-.263,.018,.036,y+.017],[-.224,.079,.084,y+.011],[-.147,.113,.112,y],
   [-.058,.091,.106,y-.006],[.065,.104,.111,y+.003],[.147,.114,.121,y+.017],[.219,.066,.081,y+.031],[.25,.013,.027,y+.036]
 ]
 const base=new THREE.Color(color),cream=new THREE.Color(belly),shade=new THREE.Color(dark)
 sections.forEach(([z,rx,ry,cy],i)=>{
   for(let j=0;j<segments;j++){
    const a=j/segments*Math.PI*2,x=Math.cos(a)*rx,dy=Math.sin(a),yy=cy+dy*ry
    positions.push(x,yy,z)
    const ventral=Math.max(0,(-dy-.22)/.78)*.78,top=Math.max(0,dy)*.11
    const pig=base.clone().lerp(cream,ventral).lerp(shade,top)
    // The deer rump is a continuous coat pigment, never a detached sphere.
    if(deer&&z<-.15&&dy>-.45)pig.lerp(cream,Math.min(.86,(-z-.15)*12)*Math.min(1,(dy+.45)*3.5))
    colors.push(pig.r,pig.g,pig.b)
    if(i<sections.length-1){
      const a0=i*segments+j,b0=i*segments+(j+1)%segments,c0=a0+segments,d0=b0+segments
      indices.push(a0,b0,c0,b0,d0,c0)
    }
   }
 })
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geom.setIndex(indices);geom.computeVertexNormals()
 return new THREE.Mesh(geom,coatMaterial)
}
const animalTorso=new THREE.SphereGeometry(1,14,10)
const boneGeo=new THREE.CylinderGeometry(.71,1,1,8)
function leg(color:string,x:number,z:number,front:boolean,deer:boolean,base:number){
 const pivot=new THREE.Group();pivot.position.set(x,base,z)
 const upperLen=deer?.145:.145,lowerLen=deer?.126:.118,topR=deer?.015:.023
 // Tapered upper leg, bony fetlock and hooves; root feet meet y=0 at rest.
 pivot.add(animalPiece(animalTorso,color,0,-.035,front?.006:-.02,topR*1.08,.064,topR*1.21))
 pivot.add(animalPiece(boneGeo,color,0,-upperLen*.58,front?.003:-.017,topR*.74,upperLen*.94,topR*.74,front?-.05:.14))
 const shin=new THREE.Group();shin.position.set(0,-upperLen,front?.014:-.027)
 shin.add(animalPiece(sphere,color,0,-.009,0,topR*.75,topR*.82,topR*.83))
 shin.add(animalPiece(boneGeo,color,0,-lowerLen*.54,front?.007:.004,topR*.49,lowerLen*.91,topR*.48,front?-.08:.05))
 shin.add(animalPiece(octagon,deer?'#3b3329':'#332b25',0,-lowerLen-.011,.013,deer?.017:.025,.026,deer?.020:.032))
 pivot.add(shin);return {pivot,shin}
}
function antler(parent:THREE.Group,x:number,y:number,z:number,sign:number,branch:number){
 const c=['#ae9470','#b9a17e','#b09d79'][branch%3],base=new THREE.Vector3(x,y,z)
 const a=new THREE.Vector3(x+sign*.026,y+.072,z-.025),b=new THREE.Vector3(x+sign*.059,y+.134,z-.046),tip=new THREE.Vector3(x+sign*.086,y+.196,z-.025)
 parent.add(beam(base,a,.010,c),beam(a,b,.0075,c),beam(b,tip,.0054,c))
 parent.add(beam(a,new THREE.Vector3(x+sign*.019,y+.129,z+.018),.0053,c))
 parent.add(beam(b,new THREE.Vector3(x+sign*.101,y+.155,z-.003),.0048,c))
 if(branch%3!==1)parent.add(beam(tip,new THREE.Vector3(x+sign*.108,y+.22,z+.007),.0036,c))
}
export function animalModel(deer:boolean,index:number){
 const g=new THREE.Group(),body=new THREE.Group(),headRig=new THREE.Group()
 const color=deer?['#a78353','#bc9a6a','#8e6846'][index%3]:['#87563e','#ad9272','#675047','#a47d58'][index%4]
 const dark=deer?'#67503b':index%4===1?'#746757':'#43362e',belly=deer?'#d0b18a':index%4===1?'#b9a68f':'#97765d'
 const y=deer?.345:.327,frontZ=deer?.126:.141,hindZ=deer?-.135:-.147
 // Ellipsoidal thorax, defined shoulders and powerful hindquarters distinguish deer and horses.
 body.add(continuousTorso(deer,color,belly,dark,y))
 // A small low dorsal mane is attached only to horses; deer markings are pigment.
 if(!deer)body.add(animalPiece(animalTorso,dark,0,y+.104,.025,.018,.018,.123))
 g.add(grouped(body))
 // Head and neck animate as one physically articulated rig.
 headRig.position.set(0,y+.01,frontZ-.015)
 const headParts=new THREE.Group()
 if(deer){
   headParts.add(animalPiece(animalTorso,color,0,.090,.050,.041,.141,.044,-.33))
   headParts.add(animalPiece(animalTorso,belly,0,.076,.076,.028,.100,.028,-.35))
   headParts.add(animalPiece(animalTorso,color,0,.208,.117,.045,.052,.080,-.10))
   headParts.add(animalPiece(animalTorso,dark,0,.183,.174,.026,.03,.041))
 }else{
   headParts.add(animalPiece(animalTorso,color,0,.111,.056,.063,.163,.067,-.43))
   headParts.add(animalPiece(animalTorso,dark,0,.128,.005,.030,.146,.060,-.34))
   // Long muzzle and forehead are horse-shaped rather than generic spheres.
   headParts.add(animalPiece(animalTorso,color,0,.218,.135,.054,.065,.090,-.26))
   headParts.add(animalPiece(animalTorso,color,0,.171,.198,.036,.041,.075,-.40))
   headParts.add(animalPiece(animalTorso,dark,0,.153,.249,.027,.029,.032,-.18))
   headParts.add(animalPiece(animalTorso,dark,0,.260,.106,.025,.033,.043))
   if(index%4===1)headParts.add(animalPiece(animalTorso,'#d6c7ad',0,.235,.210,.016,.046,.026,-.30))
 }
 for(const sign of [-1,1]){
   const hx=sign*(deer?.036:.045),hy=deer?.225:.235,hz=deer?.149:.166
   headParts.add(animalPiece(sphere,'#1f201b',hx,hy,hz,.009,.010,.011))
   headParts.add(animalPiece(sphere,'#b8a07a',hx+sign*.003,hy+.003,hz+.004,.003,.003,.003))
   const nostrilY=deer?.185:.155,nostrilZ=deer?.198:.272
   headParts.add(animalPiece(sphere,'#302c24',sign*.021,nostrilY,nostrilZ,.007,.007,.006))
   const earY=deer?.267:.288,earZ=deer?.09:.095,earW=deer?.032:.020,earH=deer?.075:.064
   headParts.add(animalPiece(cone,color,sign*.036,earY,earZ,earW,earH,.021,-.12,0,sign*-.60))
   headParts.add(animalPiece(animalTorso,dark,sign*.037,earY-.003,earZ+.010,earW*.38,earH*.50,.009,0,0,sign*-.52))
 }
 if(deer&&index%3!==1)for(const sign of [-1,1])antler(headParts,sign*.027,.251,.096,sign,index%3)
 headRig.add(grouped(headParts));g.add(headRig)
 const tail=new THREE.Group();tail.position.set(0,y+.037,hindZ-.059)
 if(deer){tail.add(animalPiece(animalTorso,belly,0,-.012,-.024,.017,.025,.035,Math.PI/8))}
 else {
  tail.add(animalPiece(animalTorso,dark,0,-.054,-.041,.025,.084,.027,Math.PI/6))
  tail.add(animalPiece(animalTorso,dark,0,-.134,-.071,.026,.099,.027,.13))
 }
 g.add(tail)
 const legBase=deer?.288:.278,legX=deer?.045:.067
 const legs=[leg(color,-legX,frontZ,true,deer,legBase),leg(color,legX,frontZ,true,deer,legBase),leg(color,-legX,hindZ,false,deer,legBase),leg(color,legX,hindZ,false,deer,legBase)]
 legs.forEach(l=>g.add(l.pivot))
 function animate(t:number,phase=0){
   // Secondary gait motion follows the existing map stride. Neck, muzzle and tail remain
   // attached to their anatomical rigs instead of independent floating primitives.
   const gait=t*(deer?9.0:7.7)+phase
   headRig.rotation.x=Math.sin(gait+.8)*(deer?.105:.067)
   headRig.rotation.y=Math.sin(t*.73+phase)*.035
   tail.rotation.z=Math.sin(gait*.43+phase)*.135
 }
 return {root:g,legs,tail,animate}
}
function wingMesh(points:[number,number][],colors:string[],type:'light'|'dark'){
 // Shape fan with per-vertex pigment gradient; broad rounded feather tips have
 // no visible disconnected cards, even at close atlas zoom.
 const pos:number[]=[],pigment:number[]=[],base=new THREE.Color(type==='light'?'#d9d2bd':'#9d8668'),tip=new THREE.Color(type==='light'?'#696861':'#554d40')
 const center=points.reduce((a,b)=>[a[0]+b[0]/points.length,a[1]+b[1]/points.length],[0,0])
 const vertex=(x:number,z:number,tag:number)=>{
   pos.push(x,Math.sin(x*5)*.014,z)
   const color=tag===1?base.clone().lerp(tip,.75):tag===2?base.clone().lerp(tip,.36):base.clone()
   pigment.push(color.r,color.g,color.b)
 }
 for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length]
   vertex(center[0],center[1],0);vertex(a[0],a[1],a[0]>.125?1:a[1]<-.045?2:0);vertex(b[0],b[1],b[0]>.125?1:b[1]<-.045?2:0)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(pigment,3));g.computeVertexNormals()
 return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}))
}
const birdWingTemplates=new Map<string,{inner:THREE.Mesh;outer:THREE.Mesh}>()
function wingTemplates(type:'light'|'dark'){
 const existing=birdWingTemplates.get(type);if(existing)return existing
 const inner=wingMesh([[0,.022],[.066,.047],[.132,.031],[.151,.002],[.13,-.061],[.072,-.065],[0,-.042]],[],type)
 const outer=wingMesh([[0,.032],[.063,.018],[.113,-.008],[.163,-.046],[.148,-.059],[.119,-.055],[.137,-.075],[.098,-.072],[.119,-.090],[.082,-.084],[.043,-.074],[0,-.061]],[],type)
 const out={inner,outer};birdWingTemplates.set(type,out);return out
}
export function birdModel(index:number){
 const type=index%5===0?'dark':'light',g=new THREE.Group(),body=new THREE.Group(),c=type==='light'?'#d7ceb5':'#987f61'
 body.add(piece(sphere,c,0,0,-.006,.034,.039,.108))
 body.add(piece(sphere,type==='light'?'#e3d7b8':'#927d65',0,.023,.075,.026,.029,.045))
 body.add(piece(cone,type==='light'?'#b18b49':'#755c3d',0,.011,.126,.014,.054,.014,Math.PI/2))
 for(const s of [-1,1])body.add(piece(sphere,'#282822',s*.022,.028,.098,.006,.007,.006))
 const tailGeo=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,.005,-.07,-.045,0,-.19,0,0,-.17,0,.005,-.07,0,0,-.17,.045,0,-.19],3));tailGeo.computeVertexNormals()
 body.add(new THREE.Mesh(tailGeo,new THREE.MeshBasicMaterial({color:type==='light'?'#bcb6a5':'#776650',side:THREE.DoubleSide})))
 // body is intentionally grouped only for standard-material primitives; tail keeps its own shader.
 g.add(grouped(body))
 const tpl=wingTemplates(type),left=new THREE.Group(),right=new THREE.Group(),leftOuter=new THREE.Group(),rightOuter=new THREE.Group()
 left.add(tpl.inner.clone());right.add(tpl.inner.clone())
 leftOuter.add(tpl.outer.clone());rightOuter.add(tpl.outer.clone());leftOuter.position.x=.128;rightOuter.position.x=.128
 left.add(leftOuter);right.add(rightOuter);right.scale.x=-1;g.add(left,right)
 const animate=(t:number,phase=0)=>{const f=Math.sin(t*5.4+phase-.65);leftOuter.rotation.z=f*.28;rightOuter.rotation.z=f*.28}
 return {root:g,left,right,animate}
}
export function disposeModel(root:THREE.Object3D){
 root.removeFromParent()
 // Most meshes deliberately share immutable primitive/template geometry; leave assets
 // to renderer context disposal rather than disposing shared geometry per marker.
}
