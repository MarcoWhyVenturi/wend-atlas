import * as THREE from 'three'
import {createWake} from './scene-wake'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/* Anatomically continuous, sculpted map miniatures.
   Geometry is deliberately small enough for the 107 animated visitors to the atlas;
   models have real volume, materials, joints, and no billboards. +Z is forward. */
const PI=Math.PI
const TAU=PI*2
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
const smoothSphere=new THREE.SphereGeometry(1,18,12)
const smallSphere=new THREE.SphereGeometry(1,12,8)
const cyl=new THREE.CylinderGeometry(1,1,1,12)
const box=new THREE.BoxGeometry(1,1,1)
const circle=new THREE.CylinderGeometry(1,1,1,24)
const textures=new Map<string,THREE.CanvasTexture>()
type Surface='wood'|'linen'|'fur'|'metal'|'none'
function materialTexture(kind:Surface){
  if(kind==='none')return undefined
  const existing=textures.get(kind);if(existing)return existing
  const c=document.createElement('canvas');c.width=c.height=(kind==='wood'||kind==='linen'?512:256)
  const x=c.getContext('2d')!;if(c.width>256)x.scale(2,2)
  let seed=381338;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  x.fillStyle=kind==='linen'?'#e9e1cd':kind==='wood'?'#c8b497':'#e9e6dc';x.fillRect(0,0,256,256)
  if(kind==='wood'){
    // The U coordinate runs along the ship. Tangential carved grain is continuous
    // across the curved hull, with offset end joints and naturally irregular planks.
    for(let y=0;y<256;y+=24){
      let v=158+Math.round(rand()*52);x.fillStyle='rgb('+v+','+(v-12)+','+(v-28)+')';x.fillRect(0,y,256,24)
      x.fillStyle='rgba(56,36,20,.58)';x.fillRect(0,y+23,256,1.5)
      x.fillStyle='rgba(255,241,202,.25)';x.fillRect(0,y+1,256,1)
      const seam=rand()*200+25;x.fillStyle='rgba(40,26,16,.27)';x.fillRect(seam,y+3,1,20)
      for(let j=0;j<16;j++){
        const yy=y+2+rand()*20;x.beginPath();x.moveTo(-2,yy);x.bezierCurveTo(85,yy+Math.sin(j)*2.8,165,yy-Math.cos(j)*2.8,258,yy+Math.sin(j*2)*1.4)
        x.lineWidth=.45+rand()*.7;x.strokeStyle='rgba(50,37,21,'+(.04+rand()*.19)+')';x.stroke()
      }
    }
    for(let k=0;k<12;k++){
      const cx=rand()*256,cy=rand()*256
      for(let v=1;v<5;v++){x.beginPath();x.ellipse(cx,cy,v*3.9,v*1.3,0,0,TAU);x.strokeStyle='rgba(59,44,23,.12)';x.lineWidth=.6;x.stroke()}
    }
  }else if(kind==='linen'){
    for(let i=0;i<256;i+=34){x.fillStyle='rgba(95,78,48,.10)';x.fillRect(i,0,1.2,256);x.fillStyle='rgba(255,253,235,.15)';x.fillRect(i+1.2,0,1,256)}
    const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(76,61,35,.31)');g.addColorStop(.16,'rgba(255,249,222,.04)');g.addColorStop(.68,'rgba(255,248,218,.03)');g.addColorStop(1,'rgba(55,47,31,.17)')
    x.fillStyle=g;x.fillRect(0,0,256,256)
    // Stitched gores, subtle warp/weft, salt-darkened seams and repaired canvas.
    for(let i=0;i<256;i+=1.65){x.fillStyle='rgba(94,75,50,.035)';x.fillRect(i,0,.31,256);x.fillRect(0,i,256,.29)}
    for(let i=0;i<3500;i++){x.fillStyle='rgba(82,72,46,'+(.019+rand()*.09)+')';x.fillRect(rand()*256,rand()*256,.38+rand(),.4+rand()*2.6)}
    for(let i=28;i<256;i+=43){x.strokeStyle='rgba(96,70,42,.20)';x.lineWidth=1.35;x.beginPath();x.moveTo(i,0);x.lineTo(i+2,256);x.stroke();for(let j=4;j<256;j+=4){x.fillStyle='rgba(108,84,50,.30)';x.fillRect(i+.4,j,.9,1.5)}}
    for(let k=0;k<17;k++){const px=rand()*256,py=rand()*256,r=5+rand()*18,stain=x.createRadialGradient(px,py,.2,px,py,r);stain.addColorStop(0,'rgba(117,82,48,.10)');stain.addColorStop(.65,'rgba(109,89,59,.04)');stain.addColorStop(1,'rgba(109,89,59,0)');x.fillStyle=stain;x.fillRect(px-r,py-r,r*2,r*2)}
    x.strokeStyle='rgba(90,62,37,.3)';x.lineWidth=1.6;x.strokeRect(2,2,252,252)
  }else if(kind==='fur'){
    for(let i=0;i<11500;i++){const p=rand();x.strokeStyle=p>.5?'rgba(255,251,235,.20)':'rgba(66,54,39,.14)';x.lineWidth=.27+rand()*.62;const xx=rand()*256,yy=rand()*256;x.beginPath();x.moveTo(xx,yy);x.lineTo(xx+2+rand()*5,yy+.5+rand()*1.3);x.stroke()}
  }else{
    for(let i=0;i<2000;i++){const v=115+Math.floor(rand()*100);x.fillStyle='rgba('+v+','+v+','+(v-8)+',.08)';x.fillRect(rand()*256,rand()*256,2+rand()*7,1+rand()*3)}
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;textures.set(kind,t);return t
}
const mats=new Map<string,THREE.MeshStandardMaterial>()
function mat(color:string,surface:Surface='none',vertex=false,double=false){
 const key=[color,surface,vertex,double].join(':');let m=mats.get(key)
 if(!m){
    const tex=materialTexture(surface)
    m=new THREE.MeshStandardMaterial({color,map:tex??null,vertexColors:vertex,side:double?THREE.DoubleSide:THREE.FrontSide,roughness:surface==='metal'?.55:surface==='wood'?.78:.92,metalness:surface==='metal'?.42:.015,flatShading:false})
    if(tex&&(surface==='wood'||surface==='linen'||surface==='fur')){m.bumpMap=tex;m.bumpScale=surface==='wood'?.011:surface==='fur'?.0049:.005}
    mats.set(key,m)
 }
 return m
}
function piece(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0){
 const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);return o
}
function sphere(m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0){
 return piece(smoothSphere,m,x,y,z,sx,sy,sz,rx,ry,rz)
}
function beam(a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material,r2?:number){
 const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5)
 const g=r2!==undefined?new THREE.CylinderGeometry(r2,r,d.length(),9):cyl
 const o=piece(g,m,mid.x,mid.y,mid.z,r2!==undefined?1:r,r2!==undefined?1:d.length(),r2!==undefined?1:r)
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
function tube(points:THREE.Vector3[],r:number,m:THREE.Material,radial=8){
 const path=new THREE.CatmullRomCurve3(points,false,'centripetal')
 return new THREE.Mesh(new THREE.TubeGeometry(path,Math.max(8,points.length*5),r,radial,false),m)
}
// All immutable shapes are combined by material. Normal/UV/color attributes are
// retained, and vertex pigments are not reinterpreted as unlit shaders.
function batch(g:THREE.Group){
 g.updateMatrixWorld(true)
 const by=new Map<THREE.Material,THREE.BufferGeometry[]>()
 g.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material))return
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrixWorld)
   if(!geo.hasAttribute('uv'))geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))
   if((o.material as THREE.MeshStandardMaterial).vertexColors&&!geo.hasAttribute('color')){const a=new Float32Array(geo.attributes.position.count*3);a.fill(1);geo.setAttribute('color',new THREE.Float32BufferAttribute(a,3))}
   if(!(o.material as THREE.MeshStandardMaterial).vertexColors)geo.deleteAttribute('color')
   for(const name of Object.keys(geo.attributes))if(!['position','normal','uv','color'].includes(name))geo.deleteAttribute(name)
   if(!geo.hasAttribute('normal'))geo.computeVertexNormals()
   const a=by.get(o.material)??[];a.push(geo);by.set(o.material,a)
 })
 const out=new THREE.Group();for(const [m,gs] of by){const geo=mergeGeometries(gs);if(geo){geo.computeBoundingSphere();out.add(new THREE.Mesh(geo,m))}gs.forEach(g=>g.dispose())}
 return out
}

type Profile=[number,number,number,number,number]
type Pigment=(v:number,a:number,coord:THREE.Vector3)=>THREE.Color
function cat(a:number,b:number,c:number,d:number,t:number){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
function sampleProfile(s:Profile[],u:number):Profile{
 const v=u*(s.length-1),k=Math.min(s.length-2,Math.floor(v)),t=v-k,a=s[Math.max(0,k-1)],b=s[k],c=s[k+1],d=s[Math.min(s.length-1,k+2)]
 return Array.from({length:5},(_,j)=>cat(a[j],b[j],c[j],d[j],t)) as Profile
}
/* Smooth, elliptical centerline lofts. Cross sections are normal to the spline,
   so barrel, neck, muzzle, limbs and tails are shaped anatomy rather than balls. */
function loft(s:Profile[],material:THREE.Material,pigment?:Pigment,steps=30,segments=22){
 steps=Math.max(8,Math.round(steps*.8));segments=Math.max(10,Math.round(segments*.82));
 const pos:number[]=[],uv:number[]=[],col:number[]=[],idx:number[]=[]
 const first=s[0],last=s[s.length-1],ref=Math.abs(last[0]-first[0])>Math.hypot(last[1]-first[1],last[2]-first[2])?V(0,0,1):V(1,0,0)
 for(let i=0;i<=steps;i++){
   const v=i/steps,p=sampleProfile(s,v),a=sampleProfile(s,Math.max(0,v-.003)),b=sampleProfile(s,Math.min(1,v+.003))
   const tangent=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),center=V(p[0],p[1],p[2])
   const u=ref.clone().addScaledVector(tangent,-tangent.dot(ref)).normalize()
   if(u.lengthSq()<.001)u.set(0,0,1)
   const w=tangent.clone().cross(u).normalize()
   for(let j=0;j<=segments;j++){
      const th=j/segments*TAU,rx=Math.max(.0001,p[3]),ry=Math.max(.0001,p[4])
      const c=center.clone().addScaledVector(u,rx*Math.cos(th)).addScaledVector(w,ry*Math.sin(th))
      pos.push(c.x,c.y,c.z);uv.push(v,j/segments)
            if(pigment){const color=pigment(v,th,c);col.push(color.r,color.g,color.b)}
      if(i<steps&&j<segments){const k=i*(segments+1)+j,q=k+segments+1;idx.push(k,k+1,q,k+1,q+1,q)}
   }
 }
 // Close both ends; small elliptical openings on the breast or muzzle
 // are an especially distracting silhouette artifact in a close view.
 for(const endpoint of [0,1]){
   const p=sampleProfile(s,endpoint),center=V(p[0],p[1],p[2]),centerIndex=pos.length/3
   pos.push(center.x,center.y,center.z);uv.push(endpoint,.5)
   if(pigment){const c=pigment(endpoint,0,center);col.push(c.r,c.g,c.b)}
   const start=endpoint===0?0:steps*(segments+1)
   for(let j=0;j<segments;j++)if(endpoint===0)idx.push(centerIndex,start+j+1,start+j);else idx.push(centerIndex,start+j,start+j+1)
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(pigment)geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals()
 return new THREE.Mesh(geo,material)
}
function coatColor(base:string,belly:string,dorsal:string,rump=false):Pigment{
 const b=new THREE.Color(base),cream=new THREE.Color(belly),top=new THREE.Color(dorsal)
 return (u,a,xyz)=>{
    const yy=Math.sin(a),v=b.clone().lerp(cream,Math.max(0,(-yy-.15)/.85)*.62).lerp(top,Math.max(0,yy)*.26)
    if(rump&&xyz.z<-.13)v.lerp(cream,Math.min(1,(-xyz.z-.13)*10)*Math.min(.94,Math.max(0,.50+yy)*1.32))
    v.multiplyScalar(.985+.018*Math.sin(u*71+Math.cos(a*5)*2));return v
 }
}
const coat=mat('#fff','fur',true);coat.roughness=.77
function tapered(points:THREE.Vector3[],radii:number[],material:THREE.Material,pigment?:Pigment){
 const s=points.map((p,i)=>[p.x,p.y,p.z,radii[i],radii[i]] as Profile)
 return loft(s,material,pigment,Math.max(10,s.length*5),12)
}
function hoof(m:THREE.Material,deer:boolean){
 // Smooth, wedge-shaped keratin. Small tapered foot with broad rounded toe
 // and narrow coronet, scaled to the actual fetlock (not a square block).
 const w=deer?.012:.020,d=deer?.016:.024,h=deer?.018:.023
 return loft([[0,-h*.53,.006,.002,.003],[0,-h*.46,.009,w*.94,d],[0,-h*.15,.008,w,d*.95],[0,h*.18,.005,w*.86,d*.81],[0,h*.55,.001,w*.64,d*.65],[0,h*.58,.001,.001,.002]],m,undefined,15,18)
}
function buildLeg(color:string,belly:string,dark:string,x:number,z:number,base:number,front:boolean,deer:boolean){
 const upperLength=deer?.152:.139,lowerLength=deer?.145:.134
 const pivot=new THREE.Group();pivot.position.set(x,base,z)
 const m=coatColor(color,belly,dark),w=deer?.016:.026
 const muscle=front?(deer?.026:.044):(deer?.037:.058)
 const upper=new THREE.Group()
 upper.add(loft([
    [0,.063,front?-.008:-.014,.007,.014],
    [0,.031,front?-.006:-.019,muscle*.79,muscle*1.30],
    [0,-.011,front?.001:-.014,muscle,muscle*1.25],
    [0,-.056,front?.004:-.004,w*.95,w*1.4],
    [0,-.096,.002,w*.67,w*.78],
    [0,-upperLength+.011,0,w*.66,w*.68],
    [0,-upperLength-.008,0,w*.55,w*.57]
 ],coat,m,24,18))
 pivot.add(batch(upper))
 const shin=new THREE.Group();shin.position.set(0,-upperLength,0)
 const lower=new THREE.Group(),skin=mat(color,'fur'),hoofMat=mat('#433a30','none')
 lower.add(loft([
  [0,.012,0,w*.56,w*.59],
  [0,-.012,.001,w*.68,w*.72],
  [0,-.049,-.002,w*.43,w*.49],
  [0,-.085,.007,w*.44,w*.50],
  [0,-lowerLength+.025,.012,w*.51,w*.58],
  [0,-lowerLength+.005,.015,w*.61,w*.63]
 ],coat,m,22,15))
 if(deer){for(const sign of [-1,1]){const h=hoof(hoofMat,true);h.scale.x=.57;h.position.set(sign*.0055,-lowerLength+.002,0);lower.add(h)}}
 else{const h=hoof(hoofMat,false);h.position.y=-lowerLength+.004;lower.add(h)}
 shin.add(batch(lower));pivot.add(shin)
 return {pivot,shin,upperLength,lowerLength,foot:deer?.012:.015}
}
function ear(sign:number,width:number,length:number,location:THREE.Vector3,color:string,inner:string){
 const g=new THREE.Group(),c=mat(color,'fur'),i=mat(inner,'fur')
 // Closed, elongated pinna with a shallow inner bowl; deliberately not cone ears.
 const p=loft([[0,0,0,width*.5,width*.34],[0,.014,0,width,width*.45],[sign*.006,length*.48,-.004,width*.94,width*.42],[sign*.012,length*.80,-.007,width*.64,width*.26],[sign*.016,length,-.008,width*.12,width*.13]],c,undefined,18,16)
 const bowl=loft([[0,.012,width*.31,width*.24,.002],[sign*.006,length*.43,width*.34,width*.56,.004],[sign*.015,length*.85,width*.22,width*.19,.002]],i,undefined,14,12)
 g.add(p,bowl);g.position.copy(location);g.rotation.z=-sign*.22;g.rotation.x=-.18;return g
}
function antlers(group:THREE.Group,y:number,z:number,index:number){
 const bone=mat('#fff','none',true),shade=mat('#7b644e','wood'),baseColor=new THREE.Color('#7e6b54'),endColor=new THREE.Color('#bdb49b');const grain:Pigment=(v,a,p)=>baseColor.clone().lerp(endColor,THREE.MathUtils.clamp((p.y-y)/.255,0,1)).multiplyScalar(.91+.075*Math.sin(a*7+p.y*67)+.025*Math.sin(v*51))
 for(const s of [-1,1]){
 const base=V(s*.029,y,z),p1=V(s*.040,y+.045,z-.021),p2=V(s*.066,y+.101,z-.040),p3=V(s*.108,y+.149,z-.060),p4=V(s*.135,y+.208,z-.028),end=V(s*.145,y+.251,z+.003)
 group.add(tapered([base,p1,p2,p3,p4,end],[.010,.012,.010,.008,.0055,.0013],bone,grain))
 group.add(tapered([p1,V(s*.037,y+.081,z+.022),V(s*.056,y+.138,z+.060),V(s*.063,y+.175,z+.066)],[.008,.006,.0035,.001],bone,grain))
 group.add(tapered([p2,V(s*.092,y+.137,z+.003),V(s*.111,y+.198,z+.037)],[.007,.004,.001],bone,grain))
 group.add(tapered([p3,V(s*.150,y+.171,z-.077),V(s*.172,y+.209,z-.058)],[.006,.0034,.001],bone,grain))
 if(index%2===0)group.add(tapered([p4,V(s*.163,y+.222,z-.015),V(s*.181,y+.249,z+.007)],[.0045,.003,.0007],bone,grain))
 group.add(sphere(shade,base.x,base.y+.005,base.z,.013,.011,.012))
 }
}
type Mass=[number,number,number,number,number,number,number]
const sculptedBodies=new Map<string,THREE.BufferGeometry>()
function sculptedBody(deer:boolean,color:string,belly:string,dark:string){
 const id=[deer,color,belly,dark].join(':');const cached=sculptedBodies.get(id)
 if(cached)return new THREE.Mesh(cached,coat)
 // Sculpted surface from smoothly merged anatomical masses. The final mesh
 // contains no intersections or sphere seams, not even at the bent shoulder.
 const masses:Mass[]=deer?[
   [0,.349,-.038,.067,.069,.174,0],
   [-.029,.350,-.164,.050,.071,.073,.11],[.029,.350,-.164,.050,.071,.073,.11],
   [-.029,.352,.112,.044,.075,.064,-.14],[.029,.352,.112,.044,.075,.064,-.14],
   [0,.357,-.176,.074,.083,.083,0],
   [0,.354,.115,.067,.091,.085,0],
   [0,.393,.143,.047,.075,.065,.23],
   [0,.463,.177,.039,.119,.042,.23],
   [0,.547,.201,.026,.059,.032,.25]
 ]:[
   [0,.348,-.040,.096,.094,.198,0],
   [0,.354,-.187,.101,.100,.110,-.06],
   [-.047,.346,-.182,.066,.092,.093,-.13],[.047,.346,-.182,.066,.092,.093,-.13],
   [0,.350,.142,.085,.111,.100,0],
   [-.043,.356,.139,.060,.091,.087,.20],[.043,.356,.139,.060,.091,.087,.20],
   [0,.423,.025,.064,.034,.144,.03],
   [0,.382,.176,.065,.084,.074,.30],
   [0,.401,.159,.074,.098,.079,.32],
   [0,.478,.218,.060,.138,.061,.48],
   [0,.568,.282,.036,.072,.045,.48]
 ]
 const params=masses.map(m=>({m,cos:Math.cos(m[6]),sin:Math.sin(m[6])}))
 const field=(x:number,y:number,z:number)=>{
   let total=1
   for(const {m,cos,sin} of params){
     const px=x-m[0],py=y-m[1],pz=z-m[2],yy=py*cos+pz*sin,zz=-py*sin+pz*cos
     const a=Math.hypot(px/m[3],yy/m[4],zz/m[5])
     const d=(a-1)*Math.min(m[3],m[4],m[5]),k=deer?.024:.032,h=Math.max(k-Math.abs(total-d),0)/k
     total=Math.min(total,d)-h*h*k*.25
   }
   return total
 }
 const lo=deer?[-.137,.210,-.300]:[-.177,.176,-.340],hi=deer?[.137,.645,.270]:[.177,.701,.384],N=deer?[22,30,34]:[26,35,39]
 const [nx,ny,nz]=N,[dx,dy,dz]=N.map((n,i)=>(hi[i]-lo[i])/n)
 const size=(nx+1)*(ny+1)*(nz+1),values=new Float32Array(size),gridPos=new Float32Array(size*3)
 const ix=(x:number,y:number,z:number)=>(z*(ny+1)+y)*(nx+1)+x
 for(let z=0;z<=nz;z++)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const id=ix(x,y,z),px=lo[0]+x*dx,py=lo[1]+y*dy,pz=lo[2]+z*dz;values[id]=field(px,py,pz);gridPos.set([px,py,pz],id*3)
 }
 const corners=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]]
 const tets=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]]
 const pos:number[]=[],normal:number[]=[],uv:number[]=[],pigment:number[]=[],indices:number[]=[],edges=new Map<number,number>()
 const col=new THREE.Color(color),cream=new THREE.Color(belly),shade=new THREE.Color(dark)
 function edge(a:number,b:number){
   const key=Math.min(a,b)*size+Math.max(a,b),cache=edges.get(key);if(cache!==undefined)return cache
   const da=values[a],db=values[b],t=Math.abs(da-db)<1e-8?.5:da/(da-db)
   const x=THREE.MathUtils.lerp(gridPos[a*3],gridPos[b*3],t),y=THREE.MathUtils.lerp(gridPos[a*3+1],gridPos[b*3+1],t),z=THREE.MathUtils.lerp(gridPos[a*3+2],gridPos[b*3+2],t),e=.0015
   const n=V(field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e)).normalize()
   const p=col.clone().lerp(cream,Math.max(0,Math.min(.72,(.345-y)*(deer?6.5:5.1)))*(.6+.4*Math.max(0,-n.y)))
   p.lerp(shade,Math.max(0,n.y)*Math.max(0,(deer?.37:.24)-((y-.44)*.1)))
   if(deer&&z<-.145)p.lerp(cream,Math.min(.80,(-z-.145)*6.5)*Math.max(0,1-Math.abs(x)*8))
   const shoulder=Math.exp(-Math.pow((z-.135)/.105,2)-Math.pow((y-.371)/.092,2))
   const haunch=Math.exp(-Math.pow((z+.18)/.10,2)-Math.pow((y-.371)/.093,2))
   const dorsal=Math.max(0,n.y)*Math.max(0,1-Math.abs(x)*9)
   p.multiplyScalar(.91+.105*Math.max(0,n.y)+.105*(shoulder+haunch)*Math.abs(n.x)-.08*dorsal+.032*Math.sin(z*73+x*39))
   const id=pos.length/3;pos.push(x,y,z);normal.push(n.x,n.y,n.z);uv.push((z-lo[2])/(hi[2]-lo[2]),Math.atan2(y-.34,x)/TAU+.5);pigment.push(p.r,p.g,p.b);edges.set(key,id);return id
 }
 function tri(a:number,b:number,c:number){const u=V(pos[b*3]-pos[a*3],pos[b*3+1]-pos[a*3+1],pos[b*3+2]-pos[a*3+2]),v=V(pos[c*3]-pos[a*3],pos[c*3+1]-pos[a*3+1],pos[c*3+2]-pos[a*3+2])
   const n=V(normal[a*3]+normal[b*3]+normal[c*3],normal[a*3+1]+normal[b*3+1]+normal[c*3+1],normal[a*3+2]+normal[b*3+2]+normal[c*3+2])
   if(u.cross(v).dot(n)>0)indices.push(a,b,c);else indices.push(a,c,b)
 }
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const ids=corners.map(c=>ix(x+c[0],y+c[1],z+c[2])),count=ids.filter(id=>values[id]<0).length
   if(!count||count===8)continue
   for(const t of tets){
     const a=t.map(i=>ids[i]),inside=a.filter(i=>values[i]<0),outside=a.filter(i=>values[i]>=0)
     if(!inside.length||!outside.length)continue
     if(inside.length===1){tri(edge(inside[0],outside[0]),edge(inside[0],outside[1]),edge(inside[0],outside[2]))}
     else if(inside.length===3){tri(edge(outside[0],inside[0]),edge(outside[0],inside[1]),edge(outside[0],inside[2]))}
     else{const u=edge(inside[0],outside[0]),v=edge(inside[0],outside[1]),w=edge(inside[1],outside[0]),q=edge(inside[1],outside[1]);tri(u,v,w);tri(v,q,w)}
   }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(pigment,3));geo.setIndex(indices);geo.computeBoundingSphere();sculptedBodies.set(id,geo)
 return new THREE.Mesh(geo,coat)
}
const animalTemplates=new Map<string,THREE.Group>()
export function animalModel(deer:boolean,index:number){
 const key=(deer?'deer:':'horse:')+(index%(deer?6:4)),saved=animalTemplates.get(key)
 if(saved)return instanceAnimal(saved,deer,index)
 const g=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),tail=new THREE.Group()
 const palette=deer?[
   ['#805b3d','#d1b18a','#52382c'],['#a27a50','#d3b896','#634d3d'],['#785939','#c5ab84','#4d3c2e']
 ]:[
   ['#684126','#a17c56','#3c291c'],['#b48c64','#d8c4a4','#635344'],['#554a40','#9b9181','#302a25'],['#a86b3e','#cfa57f','#59412d']
 ]
 const [color,belly,dark]=palette[index%palette.length],pig=coatColor(color,belly,dark,deer)
 const skin=mat(color,'fur'),darkFur=mat(dark,'fur'),eye=mat('#211c18','none'),nose=mat(deer?'#352f29':'#3f322c','fur');eye.roughness=.22;nose.roughness=.69
 const bodyY=deer?.35:.335,front=deer?.131:.164,neckBase=bodyY+.014,anchorY=deer?.204:.231,anchorZ=deer?.078:.124
 body.add(sculptedBody(deer,color,belly,dark))
 if(!deer){
   // A dark mane on the dorsal spine meets the independent neck mane.
   body.add(loft([[0,.446,-.026,.001,.003],[0,.445,.034,.014,.009],[0,.455,.105,.017,.025],[0,.464,.140,.027,.035],[0,.502,.172,.024,.034],[0,.551,.211,.021,.035],[0,.595,.257,.017,.026],[0,.622,.267,.004,.006]],darkFur,undefined,30,16))
   for(let k=0;k<15;k++){
     const t=k/14,yy=.464+t*.14,zz=.126+t*.125,s=index%2?1:-1
     body.add(loft([[s*.014,yy+.015,zz,.003,.004],[s*.030,yy-.015,zz+.005,.009,.007],[s*(.045+.006*Math.sin(k)),yy-.050-(k%3)*.012,zz-.020,.007,.005],[s*.050,yy-.077-(k%2)*.018,zz-.036,.001,.001]],k%3===0?mat(new THREE.Color(dark).multiplyScalar(1.13).getStyle(),'fur'):darkFur,undefined,14,12))
   }
 }
 const bodyMesh=batch(body);bodyMesh.name='life-body';g.add(bodyMesh)
 // Neck root is on the withers. The neck and cranial meshes overlap below
 // the sculpted skin line and move together as one articulated object.
 head.position.set(0,neckBase+anchorY,front+anchorZ)
 const neck=new THREE.Group(),neckPig=coatColor(color,belly,dark);neck.position.set(0,-anchorY,-anchorZ)
 if(deer){
   neck.add(loft([[0,.192,.043,.018,.021],[0,.214,.074,.038,.040],[0,.205,.112,.038,.032],[0,.184,.156,.027,.026],[0,.169,.193,.020,.019],[0,.168,.205,.012,.010]],coat,neckPig,30,24))
   neck.add(loft([[0,.180,.177,.019,.014],[0,.169,.198,.022,.016],[0,.169,.209,.015,.011]],nose,undefined,10,14))
 }else{
   neck.add(loft([[0,.222,.094,.020,.026],[0,.247,.130,.052,.052],[0,.240,.170,.053,.055],[0,.211,.212,.044,.043],[0,.178,.250,.038,.031],[0,.147,.281,.034,.028],[0,.132,.303,.028,.023],[0,.131,.313,.025,.018]],coat,neckPig,40,26))
   neck.add(loft([[0,.159,.271,.031,.024],[0,.145,.290,.036,.026],[0,.130,.309,.032,.023],[0,.129,.318,.023,.014]],nose,undefined,18,22))
   neck.add(loft([[0,.270,.134,.013,.007],[0,.269,.169,.019,.011],[0,.239,.199,.015,.008],[0,.217,.217,.002,.002]],darkFur,undefined,18,14))
   // Some individuals have a narrow star/blaze on the face, flush coat, not a bulb.
   if(index%4===1)neck.add(loft([[0,.264,.180,.002,.002],[0,.246,.199,.012,.004],[0,.210,.227,.010,.004],[0,.173,.257,.006,.003],[0,.145,.280,.001,.001]],mat('#d0bea7','fur'),undefined,20,14))
 }
 for(const sign of [-1,1]){
    if(deer){
      neck.add(sphere(eye,sign*.0355,.216,.103,.0048,.0072,.0092,0,sign*.12))
      neck.add(sphere(mat('#d5c9b0'),sign*.039,.219,.106,.0017,.0015,.0017))
      neck.add(sphere(eye,sign*.017,.172,.201,.0042,.003,.004))
      const e=ear(sign,.017,.074,V(sign*.026,.240,.056),color,'#765f45');e.rotation.z=-sign*.67;neck.add(e)
    }else{
      // Lateral eyes sit in sculpted almond-shaped lids; the muzzle has paired nostrils.
      neck.add(sphere(mat(new THREE.Color(color).multiplyScalar(.73).getStyle(),'fur'),sign*.050,.246,.179,.007,.011,.017,0,sign*.17))
      neck.add(sphere(eye,sign*.055,.247,.184,.0044,.0065,.0100,0,sign*.18))
      neck.add(sphere(mat('#d8cebb'),sign*.058,.250,.188,.0017,.0015,.0018))
      neck.add(sphere(mat('#302923'),sign*.031,.145,.309,.0053,.0066,.0092,0,sign*.24,.11))
      neck.add(ear(sign,.018,.071,V(sign*.028,.282,.123),color,dark))
      // Mouth line joining the nostril plane.
      neck.add(tube([V(sign*.026,.121,.315),V(sign*.030,.119,.294),V(sign*.030,.128,.273)],.0013,mat('#403028'),6))
    }
 }
 if(deer&&index%3!==1)antlers(neck,.232,.066,index)
 head.add(batch(neck));g.add(head)
 tail.position.set(0,bodyY+.042,deer?-.218:-.263)
 const tailModel=new THREE.Group()
 if(deer){
   tailModel.add(loft([[0,0,0,.007,.009],[0,-.008,-.019,.015,.018],[0,-.028,-.041,.011,.014],[0,-.042,-.052,.001,.001]],mat(belly,'fur'),undefined,16,16))
 }else{
   tailModel.add(loft([[0,.001,0,.010,.013],[0,-.026,-.036,.020,.018],[0,-.083,-.071,.024,.025],[0,-.146,-.095,.022,.029],[0,-.202,-.111,.017,.021],[0,-.242,-.145,.002,.003]],darkFur,undefined,33,20))
   for(let i=0;i<8;i++){const x=(i-3.5)*.006;tailModel.add(loft([[x,-.067,-.063,.006,.007],[x*1.17,-.126,-.094,.007,.008],[x*1.50,-.189,-.122,.005,.006],[x*1.72,-.237-(i%3)*.009,-.147-(i%2)*.008,.001,.001]],i%3===0?mat(new THREE.Color(dark).multiplyScalar(1.12).getStyle(),'fur'):darkFur,undefined,20,10))}
 }
 tail.add(batch(tailModel));g.add(tail)
 const legBase=deer?.325:.30,x=deer?.037:.053,frontZ=deer?.126:.162,hindZ=deer?-.172:-.198
 const legs=[buildLeg(color,belly,dark,-x,frontZ,legBase,true,deer),buildLeg(color,belly,dark,x,frontZ,legBase,true,deer),buildLeg(color,belly,dark,-x,hindZ,legBase,false,deer),buildLeg(color,belly,dark,x,hindZ,legBase,false,deer)]
 head.name='life-head';tail.name='life-tail'
 legs.forEach((l,i)=>{l.pivot.name='life-leg-'+i;l.shin.name='life-shin-'+i;g.add(l.pivot)})
 g.userData.atlasSpecies=deer?(index%3===1?'doe':'stag'):'horse'
 animalTemplates.set(key,g)
 return instanceAnimal(g,deer,index)
}
function instanceAnimal(template:THREE.Group,deer:boolean,index:number){
 const g=template.clone(true),head=g.getObjectByName('life-head') as THREE.Group,tail=g.getObjectByName('life-tail') as THREE.Group,body=g.getObjectByName('life-body') as THREE.Group,legBase=deer?.325:.30
 const legs=Array.from({length:4},(_,i)=>({pivot:g.getObjectByName('life-leg-'+i) as THREE.Group,shin:g.getObjectByName('life-shin-'+i) as THREE.Group,upperLength:deer?.152:.139,lowerLength:deer?.145:.134,foot:deer?.012:.015}))
 // Diagonal two-beat trot with two-bone inverse kinematics. Unlike sinusoidal
 // hinge toy motion, the foot follows a planted stance and a lifted swing.
 function animate(t:number,phase=0){
   const gait=t*(deer?7.2:6.1)+phase,step=deer?.093:.105
   legs.forEach((l,i)=>{
      const p=(gait+([0,PI,PI,0][i]))%TAU,stance=p<PI,angle=p/PI
      const z=stance?step*(1-2*angle):step*(-1+2*(angle-1))
      const lift=stance?0:Math.sin(p-PI)*(.050+(deer?.018:0))
      const ground=legBase-l.foot-.006,l1=l.upperLength,l2=l.lowerLength,down=Math.max(.03,ground-lift)
      const d=Math.min(l1+l2-.0008,Math.hypot(z,down)),dir=Math.atan2(-z,down),sign=i<2?1:-1
      const a=Math.acos(THREE.MathUtils.clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))
      const bend=PI-Math.acos(THREE.MathUtils.clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1))
      l.pivot.rotation.x=dir-sign*a;l.shin.rotation.x=sign*bend
   })
   body.scale.x=1+.009*Math.sin(gait*.75+.2)
   head.rotation.x=Math.sin(gait*2+.2)*(deer?.042:.032)-.012
   head.rotation.y=Math.sin(t*.67+phase)*.031
   tail.rotation.x=Math.sin(gait+.4)*(deer?.12:.17)+.05
   tail.rotation.z=Math.sin(gait*.62+phase)*.14
 }
 animate(0,index*.45)
 return {root:g,legs,tail,animate}
}

type ShipKind='longship'|'cog'|'carrack'|'ketch'
type HullSection=[number,number,number,number] // z, half-beam, sheer, keel
const hullCache=new Map<ShipKind,{hull:THREE.BufferGeometry;deck:THREE.BufferGeometry;sections:HullSection[]}>()
function hullSections(kind:ShipKind):HullSection[]{
 const narrow=kind==='longship',cog=kind==='cog'
 if(narrow)return [
  [-.79,.001,.28,.16],[-.71,.045,.20,.015],[-.56,.125,.105,-.08],[-.35,.184,.069,-.14],[-.09,.213,.054,-.164],[.20,.205,.055,-.15],[.43,.148,.087,-.092],[.61,.081,.133,-.015],[.73,.018,.214,.135],[.79,.001,.305,.245]
 ]
 if(cog)return [
  [-.70,.018,.212,.052],[-.58,.143,.151,-.12],[-.4,.248,.097,-.19],[-.20,.304,.089,-.213],[.05,.319,.087,-.215],[.29,.276,.103,-.176],[.49,.187,.144,-.085],[.65,.083,.179,-.003],[.73,.004,.233,.134]
 ]
 return [
  [-.84,.065,.252,.055],[-.72,.164,.20,-.105],[-.5,.256,.14,-.209],[-.23,.307,.12,-.238],[.04,.325,.108,-.239],[.30,.275,.12,-.195],[.51,.196,.151,-.106],[.69,.096,.202,-.012],[.81,.008,.266,.141]
 ]
}
function sampleHull(base:HullSection[],t:number):HullSection{
 const q=t*(base.length-1),i=Math.min(base.length-2,Math.floor(q)),v=q-i,a=base[Math.max(0,i-1)],b=base[i],c=base[i+1],d=base[Math.min(base.length-1,i+2)]
 return Array.from({length:4},(_,j)=>cat(a[j],b[j],c[j],d[j],v)) as HullSection
}
function buildHull(kind:ShipKind){
 const existing=hullCache.get(kind);if(existing)return existing
 const base=hullSections(kind),N=36,M=24,points:number[]=[],uv:number[]=[],pigment:number[]=[],indices:number[]=[],dpts:number[]=[],duv:number[]=[],didx:number[]=[],sections:HullSection[]=[]
 for(let i=0;i<=N;i++){
   const q=i/N,s=sampleHull(base,q);sections.push(s)
   const [z,w,y,k]=s
   for(let j=0;j<=M;j++){
     const v=j/M,a=-PI/2+v*PI
     // A flared shoulder, rounded bilge, and narrow keel. Clinker laps are
     // subtly raised in geometry on the longship (not just painted stripes).
     const plank=kind==='longship'?(.0037*Math.pow(Math.max(0,Math.sin(v*TAU*7)),3)):0
     const xx=Math.sin(a)*(w+plank)*(1-.055*Math.cos(a)),yy=k+(y-k)*Math.pow(1-Math.cos(a),.83)
     points.push(xx,yy,z);uv.push(q*1.8,v)
     const weather=.66+.30*Math.pow(1-Math.cos(a),.55)+.035*Math.sin(q*19+v*11);pigment.push(weather*.99,weather*.96,weather*.91)
     if(i<N&&j<M){const a0=i*(M+1)+j,b0=a0+1,c0=a0+M+1,d0=c0+1;indices.push(a0,b0,c0,b0,d0,c0)}
   }
   for(let j=0;j<=4;j++){
      const t=j/4,xx=(t*2-1)*Math.max(0,w-.013),yy=y+.006+.012*Math.sin(t*PI)
      dpts.push(xx,yy,z);duv.push(q*1.6,t)
      if(i<N&&j<4){const a0=i*5+j,b0=a0+1,c0=a0+5,d0=c0+1;didx.push(a0,c0,b0,b0,c0,d0)}
   }
 }
 const hull=new THREE.BufferGeometry(),deck=new THREE.BufferGeometry()
 hull.setAttribute('position',new THREE.Float32BufferAttribute(points,3));hull.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));hull.setAttribute('color',new THREE.Float32BufferAttribute(pigment,3));hull.setIndex(indices);hull.computeVertexNormals()
 deck.setAttribute('position',new THREE.Float32BufferAttribute(dpts,3));deck.setAttribute('uv',new THREE.Float32BufferAttribute(duv,2));deck.setIndex(didx);deck.computeVertexNormals()
 const ret={hull,deck,sections};hullCache.set(kind,ret);return ret
}
function sampleZ(sections:HullSection[],z:number):HullSection{
 for(let k=1;k<sections.length;k++)if(z<=sections[k][0]){
   const a=sections[k-1],b=sections[k],t=THREE.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1)
   return [z,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]
 }
 return sections[sections.length-1]
}
function railCurve(s:HullSection[],side:number,m:THREE.Material,r=.013,offsetY=0,sideScale=1){
 return tube(s.filter((_,i)=>i%3===0||i===s.length-1).map(([z,w,y])=>V(side*w*sideScale,y+offsetY,z)),r,m,8)
}
function deckPlatform(g:THREE.Group,sections:HullSection[],z0:number,z1:number,height:number,wood:THREE.Material,trim:THREE.Material,stern=false){
 const pts:number[]=[],uv:number[]=[],ind:number[]=[],M=12
 for(let i=0;i<=M;i++){
    const z=THREE.MathUtils.lerp(z0,z1,i/M),s=sampleZ(sections,z),w=s[1]*.91,top=s[2]+height
    pts.push(-w,top,z,w,top,z);uv.push(0,i/M,1,i/M)
    if(i<M){const a=i*2;ind.push(a,a+2,a+1,a+1,a+2,a+3)}
    // Dark decorative wrap and structural vertical boards below raised deck.
    if(i<M){
      for(let n of [-1,1]){
        const zz=THREE.MathUtils.lerp(z0,z1,(i+1)/M),s1=sampleZ(sections,zz)
        const o=piece(box,wood,n*(w+s1[1]*.91)*.5,(s[2]+s1[2])*.5+height*.46,(z+zz)*.5,.024,height+.015,(zz-z)*1.12,0,-n*Math.atan2(s1[1]*.91-w,zz-z))
        g.add(o)
      }
    }
 }
 const deck=new THREE.BufferGeometry();deck.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));deck.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));deck.setIndex(ind);deck.computeVertexNormals();g.add(new THREE.Mesh(deck,trim))
 for(const sign of [-1,1]){
    const rail=Array.from({length:8},(_,i)=>{
       const z=THREE.MathUtils.lerp(z0,z1,i/7),s=sampleZ(sections,z);return V(sign*s[1]*.91,s[2]+height+.025,z)
    })
    g.add(tube(rail,.009,trim,6));rail.forEach((p,j)=>{if(j%2===0)g.add(beam(p.clone().add(V(0,-.036,0)),p.clone().add(V(0,.029,0)),.009,trim))})
 }
 const front=sampleZ(sections,stern?z1:z0)
 g.add(piece(box,wood,0,front[2]+height*.46,stern?z1:z0,front[1]*1.78,height,.021))
 if(stern){
   // recessed stern transom carved trim and small leaded panes. This is a
   // plausible high-medieval quarterdeck, not a box perched on the hull.
   const back=sampleZ(sections,z0),y=back[2]+height*.51
   g.add(piece(box,wood,0,y,z0+.005,back[1]*1.70,height+.015,.018))
   g.add(piece(box,trim,0,y+height*.44,z0-.008,back[1]*1.79,.010,.013))
   for(let n=-2;n<=2;n++){
     const x=n*back[1]*.29
     g.add(piece(box,mat('#322e25'),x,y,z0-.009,.028,height*.41,.007))
     g.add(piece(box,mat('#a08e6a','metal'),x,y,z0-.014,.019,height*.30,.003))
     g.add(piece(box,trim,x,y,z0-.016,.0035,height*.30,.004))
   }
 }
}
type Sail={root:THREE.Group;animate:(time:number,phase:number)=>void;yardEnds:THREE.Vector3[]}
function clothSail(w:number,h:number,y:number,z:number,color:string,kind:'square'|'lateen'='square',bands=false):Sail{
 const group=new THREE.Group();group.position.set(0,y,z);const cols=20,rows=15,geo=new THREE.PlaneGeometry(w,h,cols,rows)
 const a=geo.attributes.position as THREE.BufferAttribute;a.setUsage(THREE.DynamicDrawUsage)
 const uv=geo.attributes.uv as THREE.BufferAttribute,col=new Float32Array(a.count*3)
 const base:{x:number;y:number;u:number;v:number}[]=[]
 const tint=new THREE.Color('#fff'),stripe=new THREE.Color('#8f4a36')
 for(let k=0;k<a.count;k++){
   const u=uv.getX(k),v=uv.getY(k),rawx=(u-.5)*w,rawy=(v-.5)*h
   // The lateen sail has a true triangular planform; square sails are sagging,
   // rounded cloth panels with taper at the foot and sewn vertical gores.
   const width=kind==='lateen'?Math.max(.006,1-v*.994):(.82+.18*v)
   const px=kind==='lateen'?rawx*width+w*.37*v:rawx*width
   const py=rawy+(kind==='lateen'?.09*w*(u-.5):-.035*h*Math.sin(u*PI)*Math.pow(1-v,2))
   base.push({x:px,y:py,u,v})
   const color=bands?((u>.206&&u<.314)||(u>.686&&u<.794)?stripe:tint):tint
   const edgeFade=THREE.MathUtils.smoothstep(Math.min(u,v,1-u,1-v),0,.09),weather=.79+.17*edgeFade+.042*Math.sin(u*22+v*12);col[k*3]=color.r*weather;col[k*3+1]=color.g*weather;col[k*3+2]=color.b*weather*.97

 }
 geo.setAttribute('color',new THREE.BufferAttribute(col,3));group.add(new THREE.Mesh(geo,mat(color,'linen',true,true)))
 const yard=mat('#6d4b31','wood'),rope=mat('#8c7753','none'),ends:THREE.Vector3[]=[]
 if(kind==='square'){
   ends.push(V(-w*.56,h*.51,0),V(w*.56,h*.51,0))
   group.add(beam(ends[0],ends[1],.012,yard,.008))
   // The yard's rope lashings visibly catch warm light at the spar.
   for(const xx of [-.44,-.23,.0,.23,.44]){
      const a=V(w*xx,h*.50-.006,-.015),b=V(w*xx,h*.50+.012,.015)
      group.add(beam(a,b,.003,rope))
   }
 }else{
   ends.push(V(-w*.54,-h*.49,0),V(w*.41,h*.53,0))
   group.add(beam(ends[0],ends[1],.012,yard,.007))
 }
 let tick=-1
 function animate(time:number,phase:number){
    const q=Math.floor(time*24);if(q===tick)return;tick=q
    base.forEach((p,i)=>{
      const edge=Math.pow(Math.max(0,Math.sin(p.u*PI)*Math.sin(p.v*PI)),.72)
      const billow=kind==='square'?.142:.092
      const wind=.028*Math.sin(time*2.3+phase+p.u*8.5)+.011*Math.sin(time*5.8+p.v*12.8+phase)
      const curl=.014*Math.sin(time*3.7+p.u*8.8+p.v*6.4+phase)*Math.pow(1-p.v,2)
      const clothFold=.010*Math.sin(p.u*PI*7.5+p.v*.75+phase)*Math.pow(1-p.v,.65);a.setXYZ(i,p.x,p.y,edge*(billow+wind+clothFold)+curl+.018*p.v)
    })
    a.needsUpdate=true;geo.computeVertexNormals()
 }
 animate(0,.1);return {root:group,animate,yardEnds:ends}
}
function mast(g:THREE.Group,y:number,z:number,h:number,platform=false,topmast=false){
 const wood=mat('#59412c','wood'),trim=mat('#31291f','wood'),rope=mat('#665a41'),mTop=y+h
 g.add(beam(V(0,y,z),V(0,mTop,z),.020,wood,.010))
 for(let i=0;i<4;i++)g.add(piece(cyl,trim,0,y+.025+i*.018,z,.031,.006,.031))
 if(platform){
    g.add(piece(circle,wood,0,y+h*.78,z,.074,.018,.074))
    g.add(piece(circle,trim,0,y+h*.79+.01,z,.069,.012,.069))
    for(let k=0;k<8;k++){
      const a=k*TAU/8,b=a+TAU/8
      g.add(beam(V(Math.cos(a)*.061,y+h*.79+.012,Math.sin(a)*.061+z),V(Math.cos(b)*.061,y+h*.79+.012,Math.sin(b)*.061+z),.004,rope))
    }
 }
 if(topmast)g.add(beam(V(0,y+h*.75,z),V(0,mTop+.185,z),.011,wood,.004))
 return mTop
}
function stays(g:THREE.Group,s:HullSection[],z:number,top:number,spread:number){
 const rope=mat('#574933'),light=mat('#786747')
 for(const side of [-1,1]){
   const bases=[z-spread,z-spread*.37,z+spread*.42].map(zz=>{
    const a=sampleZ(s,zz);return V(side*a[1]*.94,a[2]+.035,zz)
   })
   const tips=bases.map((_,i)=>V(side*.003,top-(i===1?0:.045),z))
   for(let i=0;i<3;i++){
      g.add(beam(bases[i],tips[i],.0031,rope))
      g.add(sphere(light,bases[i].x,bases[i].y,bases[i].z,.011,.012,.012))
   }
   for(let j=1;j<=9;j++){
      const f=.055+j*.074
      const row=bases.map((b,i)=>b.clone().lerp(tips[i],f))
      for(let i=0;i<2;i++)g.add(beam(row[i],row[i+1],.0021,light))
   }
 }
 const front=s[s.length-2],back=s[1]
 g.add(beam(V(0,top,z),V(0,front[2]+.09,front[0]),.0035,rope))
 g.add(beam(V(0,top-.03,z),V(0,back[2]+.09,back[0]),.0032,rope))
}
type Flag={root:THREE.Group;animate:(t:number,p:number)=>void}
function flag(x:number,y:number,z:number,w:number,h:number,color:string):Flag{
 const group=new THREE.Group();group.position.set(x,y,z)
 const geom=new THREE.PlaneGeometry(w,h,16,5);geom.translate(w/2,0,0)
 const a=geom.attributes.position as THREE.BufferAttribute;a.setUsage(THREE.DynamicDrawUsage)
 const data=Array.from({length:a.count},(_,i)=>[a.getX(i),a.getY(i),a.getX(i)/w])
 const c=mat(color,'linen',false,true);group.add(new THREE.Mesh(geom,c));let tick=-1
 function animate(t:number,phase:number){
    const k=Math.floor(t*24);if(k===tick)return;tick=k
    data.forEach((p,i)=>a.setXYZ(i,p[0],p[1]*(1-p[2]*.91)+p[2]*.018*Math.sin(p[2]*8+t*3.5+phase),.028*p[2]*Math.sin(p[2]*9-t*4.8+phase)))
    a.needsUpdate=true;geom.computeVertexNormals()
 }
 animate(0,0);return {root:group,animate}
}
function oar(side:number,z:number,y:number,w:number,index:number){
 const group=new THREE.Group(),wood=mat('#80603a','wood'),blade=mat('#ae8450','wood')
 const stem=V(side*.36,-.064,-.102),end=V(side*.46,-.109,-.136)
 group.add(beam(V(-side*.075,.012,0),stem,.006,wood,.0048))
 const sh=tapered([stem,stem.clone().lerp(end,.35),stem.clone().lerp(end,.80),end],[.005,.021,.022,.003],blade)
 sh.scale.y=.51;group.add(sh);group.position.set(side*w,y,z);group.userData.side=side;group.userData.row=index;return group
}
export function shipModel(index:number){
 const kind:ShipKind=(['longship','cog','carrack','ketch'] as const)[index%4]
 const long=kind==='longship',large=kind==='carrack',cog=kind==='cog',h=buildHull(kind),g=new THREE.Group(),fixed=new THREE.Group()
 const stain=['#886343','#76513b','#926b48','#604c39'][index%4],dark=mat('#4e3928','wood'),wood=mat(stain,'wood'),deck=mat('#b19a78','wood'),trim=mat('#a78254','wood'),iron=mat('#67645b','metal'),rope=mat('#69583e')
 fixed.add(new THREE.Mesh(h.hull,mat(stain,'wood',true)));fixed.add(new THREE.Mesh(h.deck,deck))
 for(const side of [-1,1]){
   fixed.add(railCurve(h.sections,side,trim,long?.014:.018,.007))
   fixed.add(railCurve(h.sections,side,dark,.011,-.046,.973))
   if(!long)fixed.add(railCurve(h.sections,side,trim,.009,-.068,.968))
   for(let j=0;j<9;j++){
     const zz=THREE.MathUtils.lerp(-.50,.53,j/8),a=sampleZ(h.sections,zz)
     if(long){
       // Only some clinker ships carry round shield coverings. Boss, rim
       // and painted grain read as genuine gear at tabletop distance.
       const shieldColors=['#85563e','#947b49','#617060','#77634d']
       const xx=side*(a[1]+.005),y=a[2]+.014
       fixed.add(piece(circle,dark,xx,y,zz,.046,.015,.046,0,0,-side*PI/2))
       fixed.add(piece(circle,mat(shieldColors[(j+index)%4],'wood'),xx+side*.010,y,zz,.040,.008,.040,0,0,-side*PI/2))
       fixed.add(sphere(iron,xx+side*.016,y,zz,.009,.011,.011))
     }else{
       const x=side*(a[1]-.006),y=a[2]+.04
       fixed.add(beam(V(x,y-.025,zz),V(x,y+.055,zz),.008,dark,.007))
       fixed.add(sphere(trim,x,y+.052,zz,.010,.007,.010))
       if(j===1||j===3||j===5||j===7)fixed.add(piece(box,dark,side*a[1],a[2]-.036,zz,.010,.033,.028))
     }
   }
   if(!long){
     fixed.add(tube(Array.from({length:9},(_,i)=>{const z=THREE.MathUtils.lerp(-.50,.53,i/8),a=sampleZ(h.sections,z);return V(side*(a[1]-.007),a[2]+.087,z)}),.009,trim,6))
   }
 }
 // Curved keel-end and longship sculptural prow. Both
 // are carved solid timbers, rounded and tapered rather than straight blocks.
 const last=h.sections[h.sections.length-1],first=h.sections[0]
 if(long){
   fixed.add(tapered([V(0,last[2]-.095,last[0]-.06),V(0,last[2]+.02,last[0]+.015),V(0,last[2]+.105,last[0]+.035),V(0,last[2]+.17,last[0]+.004),V(0,last[2]+.18,last[0]-.057)],[.019,.027,.024,.020,.010],dark))
   fixed.add(tapered([V(0,last[2]+.132,last[0]+.029),V(0,last[2]+.18,last[0]-.008),V(0,last[2]+.198,last[0]-.054),V(0,last[2]+.183,last[0]-.090)],[.021,.024,.018,.006],trim))
   for(const sign of [-1,1])fixed.add(sphere(iron,sign*.017,last[2]+.190,last[0]-.041,.004,.004,.004))
   fixed.add(tapered([V(0,first[2]-.08,first[0]+.085),V(0,first[2]+.014,first[0]-.005),V(0,first[2]+.10,first[0]-.020),V(0,first[2]+.15,first[0]+.045)],[.019,.024,.022,.005],wood))
   for(let i=0;i<8;i++){
      const z=-.43+i*.122,s=sampleZ(h.sections,z)
      fixed.add(piece(box,trim,0,s[2]+.023,z,s[1]*1.72,.027,.032))
   }
 }else{
   deckPlatform(fixed,h.sections,large?-.65:-.54,-.29,large?.21:.13,wood,trim,true)
   if(large||cog)deckPlatform(fixed,h.sections,.30,.59,large?.12:.10,wood,trim,false)
   fixed.add(tapered([V(0,last[2]-.05,last[0]-.14),V(0,last[2]+.022,last[0]-.01),V(0,last[2]+.04,last[0]+.06)],[.026,.018,.006],trim))
   fixed.add(beam(V(0,.14,.46),V(0,.35,last[0]+.26),.012,dark,.005))
   fixed.add(beam(V(0,.25,.55),V(0,.35,last[0]+.26),.003,rope))
   // Companionway, covered hatch, and barrel casks fixed to the coaming.
   fixed.add(piece(box,dark,0,.13,-.12,.125,.048,.14))
   fixed.add(piece(box,trim,0,.168,-.12,.136,.016,.151))
   for(let j=0;j<3;j++)fixed.add(piece(box,dark,0,.18,-.18+j*.05,.14,.004,.006))
   for(const side of [-1,1]){
      const z=-.23,yy=sampleZ(h.sections,z)[2];fixed.add(piece(cyl,mat('#8d6b46','wood'),side*.19,yy+.046,z,.029,.071,.029))
      for(const d of [-.022,.022])fixed.add(piece(cyl,iron,side*.19,yy+.046+d,z,.031,.008,.031))
   }
   // Lived-in deck hardware, cargo and rigging equipment. Actual miniature
   // grating and coiled rope give the high-detail model readable scale.
   const hatchY=sampleZ(h.sections,.18)[2]+.039;
   fixed.add(piece(box,dark,0,hatchY,.18,.17,.033,.13))
   fixed.add(piece(box,trim,0,hatchY+.018,.18,.19,.014,.15))
   for(let k=-3;k<=3;k++)fixed.add(piece(box,dark,k*.021,hatchY+.027,.18,.010,.006,.121))
   for(let k=-2;k<=2;k++)fixed.add(piece(box,dark,0,hatchY+.028,.18+k*.024,.152,.006,.009))
   for(const [side,zz] of [[-1,-.018],[1,.275]]){
     const sample=sampleZ(h.sections,zz),yy=sample[2]+.015;
     const pts=Array.from({length:44},(_,j)=>{const t=j/43,a=t*TAU*2.6,r=.012+t*.034;return V(side*.15+Math.cos(a)*r,yy+.002+t*.004,zz+Math.sin(a)*r)})
     fixed.add(tube(pts,.0026,mat('#806c4a'),5))
   }
   const cargoZ=large?-.36:.055,cargoY=sampleZ(h.sections,cargoZ)[2]+(large?.23:.03);
   for(let k=0;k<(cog?3:2);k++){
     const xx=(k-1)*.085,zz=cargoZ+(k%2)*.071;
     fixed.add(piece(box,mat('#9c825a','wood'),xx,cargoY+.027,zz,.068,.055,.065))
     for(const sign of [-1,1]){fixed.add(piece(box,dark,xx+sign*.025,cargoY+.027,zz,.007,.059,.071));fixed.add(piece(box,dark,xx,cargoY+.058,zz+sign*.026,.074,.007,.006))}
   }
   // A functional-looking tiller and rudder blade, kept outside the shell.
   const z=first[0]+.015
   fixed.add(beam(V(0,-.035,z),V(0,.25,z),.012,dark,.009))
   fixed.add(piece(box,wood,0,-.065,z-.04,.026,.155,.085,-.14))
 }
 const sails:Sail[]=[],flags:Flag[]=[],oars:THREE.Group[]=[]
 const cloth=long?'#e0cdb0':index%4===2?'#ddd0b1':'#e4d2b2'
 if(long){
   const top=mast(fixed,.06,.035,.91,false);stays(fixed,h.sections,.035,top,.31)
   sails.push(clothSail(.74,.54,.665,.044,cloth,'square',index%8===0))
   flags.push(flag(.012,top+.018,.035,.22,.065,'#704638'))
   for(const side of [-1,1])for(let j=0;j<6;j++){
      const z=-.40+j*.143,s=sampleZ(h.sections,z)
      const o=oar(side,z,s[2]+.012,s[1],j);oars.push(o);g.add(o)
   }
 }else if(cog){
   const top=mast(fixed,.104,.035,1.10,true);stays(fixed,h.sections,.035,top,.31)
   sails.push(clothSail(.80,.635,.80,.045,cloth,'square'))
   flags.push(flag(.012,top+.025,.035,.24,.073,'#896746'))
 }else{
   const main=mast(fixed,.12,-.145,1.22,true,large),fore=mast(fixed,.14,.407,.82,false)
   stays(fixed,h.sections,-.145,main,.33);stays(fixed,h.sections,.407,fore,.23)
   sails.push(clothSail(.82,.63,.895,-.137,cloth,'square'))
   sails.push(clothSail(large?.57:.62,large?.48:.55,.675,.413,'#cfbb98',kind==='ketch'?'lateen':'square'))
   if(large){
      sails.push(clothSail(.49,.34,1.295,-.136,'#c9b490','square'))
      const mizTop=mast(fixed,.31,-.566,.66,false)
      stays(fixed,h.sections,-.566,mizTop,.13)
      sails.push(clothSail(.445,.38,.762,-.56,'#bea481','lateen'))
      flags.push(flag(.01,main+.207,-.145,.25,.079,'#75493b'))
   }else flags.push(flag(.01,main+.02,-.145,.24,.075,'#665c4c'))
 }
 // Standing rigging and yard lifts. The braces end at actual deck rail
 // positions; the sails themselves flex while the rope spread remains coherent.
 for(const sail of sails){
   for(const v of sail.yardEnds){
      const p=v.clone().add(sail.root.position),sg=Math.sign(v.x)||1
      fixed.add(beam(p,V(0,sail.root.position.y+Math.max(.14,Math.abs(v.y)+.10),sail.root.position.z),.0025,rope))
      const a=sampleZ(h.sections,sail.root.position.z-.17);fixed.add(beam(p,V(sg*a[1]*.86,a[2]+.04,a[0]),.0027,rope))
   }
 }
 g.add(batch(fixed));sails.forEach(s=>g.add(s.root));flags.forEach(f=>g.add(f.root))
 const wake=createWake(last[0]-first[0]);g.add(wake)
 let lastTick=-1
 function animate(t:number,phase=0){
   const k=Math.floor(t*24);if(k===lastTick)return;lastTick=k
   sails.forEach((p,i)=>p.animate(t,phase+i*.43));flags.forEach((p,i)=>p.animate(t,phase+i*.7))
   for(const o of oars){const a=t*2.7+phase+o.userData.row*.095;o.rotation.y=Math.sin(a)*.32*o.userData.side;o.rotation.z=(Math.cos(a)*.115-.035)*o.userData.side}
 }
 animate(0,index*.31);g.userData.atlasShipType=kind
 return {root:g,sails:sails.map(s=>s.root),wake,animate}
}

type BirdType='raven'|'gull'|'hawk'
const birdCoat=mat('#ffffff','none',true)
function birdColor(base:string,tip:string):Pigment{
 const b=new THREE.Color(base),d=new THREE.Color(tip)
 return (u,a)=>b.clone().lerp(d,Math.max(0,u-.51)*1.76+Math.max(0,-Math.sin(a))*.13)
}
/** Soft curved vane with thickness and central ridge. The primary remains
    sculptural when seen edge-on, rather than a flat mesh card. */
function feather(from:THREE.Vector3,to:THREE.Vector3,width:number,base:string,tip:string,twist=.0){
 const d=to.clone().sub(from),len=d.length(),axis=d.clone().normalize(),right=V(axis.z,0,-axis.x).normalize()
 if(right.lengthSq()<.001)right.set(1,0,0)
 const up=axis.clone().cross(right).normalize(),positions:number[]=[],colors:number[]=[],uv:number[]=[],idx:number[]=[],N=8,M=6
 const c0=new THREE.Color(base),c1=new THREE.Color(tip)
 for(let i=0;i<=N;i++){
   const u=i/N,center=from.clone().lerp(to,u).addScaledVector(up,Math.sin(u*PI)*len*.048+u*u*twist)
   const widthFactor=Math.pow(Math.sin(u*PI),.65)*(u<.55?1:.89)+.002
   const thickness=Math.max(.0002,width*.075*Math.sin(u*PI))
   for(let j=0;j<=M;j++){
      const a=j/M*TAU,p=center.clone().addScaledVector(right,Math.cos(a)*width*widthFactor).addScaledVector(up,Math.sin(a)*thickness)
      positions.push(p.x,p.y,p.z);uv.push(u,j/M)
      const strength=Math.pow(Math.max(0,(u-.43)/.57),.83)*.96+.035*Math.sin(a*2.2),color=c0.clone().lerp(c1,Math.max(0,strength))
      color.multiplyScalar(.94+.10*Math.max(0,Math.sin(a)));colors.push(color.r,color.g,color.b)
      if(i<N&&j<M){const a0=i*(M+1)+j,b0=a0+1,c0=a0+M+1,d0=c0+1;idx.push(a0,b0,c0,b0,d0,c0)}
   }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return new THREE.Mesh(geo,birdCoat)
}
function wingAirfoil(sections:[number,number,number,number][],base:string,tip:string){
 // x, leading z, trailing z, thickness. The leading edge is broad and round;
 // the trailing feather edge is paper-thin but the wing retains true volume.
 const pos:number[]=[],uv:number[]=[],col:number[]=[],idx:number[]=[],N=20,M=20
 const a=new THREE.Color(base),b=new THREE.Color(tip)
 for(let i=0;i<=N;i++){
   const u=i/N,k=Math.min(sections.length-2,Math.floor(u*(sections.length-1))),t=u*(sections.length-1)-k,p=sections[Math.max(0,k-1)],q=sections[k],r=sections[k+1],s=sections[Math.min(sections.length-1,k+2)]
   const [x,lead,trail,thick]=Array.from({length:4},(_,j)=>cat(p[j],q[j],r[j],s[j],t))
   for(let j=0;j<=M;j++){
     const th=j/M*TAU,f=.5+.5*Math.cos(th),z=THREE.MathUtils.lerp(trail,lead,f)
     const y=Math.sin(th)*thick*(.34+.66*f)+Math.sin(f*PI)*.006
     const c=a.clone().lerp(b,Math.max(0,u-.72)*.64+Math.max(0,-Math.sin(th))*.15)
     pos.push(x,y,z);uv.push(u,f);col.push(c.r,c.g,c.b)
     if(i<N&&j<M){const k=i*(M+1)+j,b=k+1,c=k+M+1,d=c+1;idx.push(k,c,b,b,c,d)}
   }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals()
 return new THREE.Mesh(g,birdCoat)
}
const birdTemplates=new Map<BirdType,{body:THREE.Group;inner:THREE.Group;outer:THREE.Group;tail:THREE.Group}>()
function birdTemplate(type:BirdType){
 const cached=birdTemplates.get(type);if(cached)return cached
 const gull=type==='gull',hawk=type==='hawk',base=gull?'#d8dacf':hawk?'#8e7460':'#3b4144',light=gull?'#ece8d6':hawk?'#bda68a':'#51595b',dark=gull?'#5d6667':hawk?'#4d3d31':'#21282d'
 const body=new THREE.Group(),beak=mat(gull?'#c4a86c':hawk?'#a89165':'#353837')
 body.add(loft([[0,-.001,-.12,.004,.004],[0,-.006,-.095,.019,.023],[0,0,-.04,.032,.039],[0,.005,.020,.037,.043],[0,.009,.079,.027,.030],[0,.020,.105,.016,.018]],coat,coatColor(base,light,dark),25,20))
 body.add(loft([[0,.004,.050,.020,.024],[0,.025,.087,.027,.029],[0,.032,.118,.026,.026],[0,.026,.145,.017,.019],[0,.021,.157,.008,.009]],coat,coatColor(base,light,dark),22,20))
 body.add(tapered([V(0,.024,.147),V(0,.019,.169),V(0,.011,.190)],[.010,.010,.001],beak))
 if(hawk)body.add(tapered([V(0,.015,.173),V(0,.006,.187),V(0,-.003,.183)],[.006,.004,.0009],beak))
 for(const sign of [-1,1]){
   body.add(sphere(mat('#211f1d','metal'),sign*.021,.039,.129,.0046,.0044,.0046))
   body.add(sphere(mat('#c9b394'),sign*.023,.040,.131,.0015,.0013,.0015))
   const leg=mat('#85745d','none'),x=sign*.015
   body.add(tapered([V(x,-.034,-.027),V(x,-.044,-.063),V(x,-.036,-.085)],[.004,.0035,.002],leg))
   for(let i=0;i<2;i++)body.add(tapered([V(x,-.036,-.079),V(x+sign*(i*.003+.001),-.037,-.092),V(x+sign*(i*.005+.001),-.032,-.098)],[.0014,.0012,.0004],leg))
 }
 const inner=new THREE.Group(),outer=new THREE.Group(),tail=new THREE.Group()
 // Closed airfoil core: feather vanes tucked under the swept trailing edge.
 inner.add(wingAirfoil([[0,.030,-.031,.011],[.039,.053,-.038,.017],[.084,.056,-.044,.016],[.137,.041,-.048,.010],[.170,.029,-.031,.006]],base,dark))
 for(let i=0;i<8;i++){
   const u=i/7,x=.018+u*.143,z=.002-u*.012
   inner.add(feather(V(x,.006,z),V(x+.018+u*.006,.002,-.072-u*.034),.014+(1-u)*.002,light,dark,-.002))
 }
 // Primaries fan along the outline of the articulated outer wing.
 outer.add(wingAirfoil([[0,.034,-.037,.008],[.052,.025,-.048,.009],[.092,.010,-.046,.007],[.129,-.010,-.042,.004],[.145,-.035,-.041,.001]],base,dark))
 const length=gull?.151:hawk?.185:.157
 const starts=[V(.004,.007,-.014),V(.019,.006,-.022),V(.033,.005,-.027),V(.050,.005,-.031),V(.070,.003,-.032),V(.092,.001,-.036),V(.112,0,-.039)]
 const ends=[V(.047,.001,-.098),V(.077,-.002,-.111),V(.105,-.004,-.119),V(.128,-.006,-.113),V(length,-.007,-.106),V(length+.022,-.011,-.080),V(length+.018,-.012,-.049)]
 for(let i=0;i<starts.length;i++)outer.add(feather(starts[i],ends[i],.015+(hawk?.003:0),i<4?base:light,dark,-.004))
 for(let i=0;i<6;i++){
   const f=i/5,xx=.022+f*.095;outer.add(feather(V(xx,.018,.004-f*.022),V(xx+.026,.012,-.044-f*.029),.013,base,base,-.001))
 }
 for(let i=0;i<7;i++){
   const f=(i-3)/3,s=gull?.047:.055,zTail=gull?-.161-(1-Math.abs(f))*.023:-.179
   tail.add(feather(V(f*.013,-.004,-.075),V(f*s,-.001,zTail),.010,light,dark,-.002))
 }
 const ret={body:batch(body),inner:batch(inner),outer:batch(outer),tail:batch(tail)}
 birdTemplates.set(type,ret);return ret
}
export function birdModel(index:number,species?:BirdType){
 const type:BirdType=species??(index%7===0?'hawk':index%5===0?'raven':'gull')
 const t=birdTemplate(type),g=new THREE.Group(),left=new THREE.Group(),right=new THREE.Group(),leftOuter=new THREE.Group(),rightOuter=new THREE.Group(),tail=new THREE.Group()
 g.add(t.body.clone());tail.add(t.tail.clone());g.add(tail)
 left.add(t.inner.clone());right.add(t.inner.clone());leftOuter.add(t.outer.clone());rightOuter.add(t.outer.clone())
 leftOuter.position.set(.153,.004,.003);rightOuter.position.copy(leftOuter.position)
 left.position.x=.021;right.position.x=-.021;left.add(leftOuter);right.add(rightOuter);right.scale.x=-1;g.add(left,right)
 const animate=(time:number,phase=0)=>{
   const p=time*(type==='hawk'?3.8:5.4)+phase
   const f=Math.sin(p-.78);leftOuter.rotation.z=f*.28-.04;rightOuter.rotation.z=f*.28-.04
   leftOuter.rotation.y=Math.max(0,Math.cos(p))*.11;rightOuter.rotation.y=leftOuter.rotation.y
   tail.rotation.x=Math.sin(p+.78)*.10
 }
 animate(0,index*.40);g.userData.atlasSpecies=type
 return {root:g,left,right,animate}
}
