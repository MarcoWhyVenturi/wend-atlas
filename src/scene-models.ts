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
// Regional settlement meshes are generated and batched in their own module.
export { settlementModel, hasSettlementModel } from './scene-architecture'
const octagon=new THREE.CylinderGeometry(1,1,1,8)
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
