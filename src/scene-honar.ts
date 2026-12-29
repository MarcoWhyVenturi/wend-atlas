import * as THREE from 'three'
type Climate={dry:number;ash:number;cold:number}
type Point={x:number;y:number;zoom:number}
type Options={width:number;height:number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>string;climate?:(x:number,y:number)=>Climate;riverBank?:(x:number,y:number)=>number;shoreBank?:(x:number,y:number)=>number;roadDistance?:(x:number,y:number)=>number;clearSurface?:(x:number,y:number)=>boolean;urbanGround?:(x:number,y:number)=>boolean;excluded:[number,number][]}
const TAU=Math.PI*2
const rng=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
const color=(c:string)=>new THREE.Color(c)
export function isHonarArid(x:number,y:number,c:Climate){return x>.105&&x<.275&&y>.645&&y<.95&&c.dry>.43&&c.ash<.28&&c.cold<.28}
class MeshBuilder{
 positions:number[]=[];colors:number[]=[]
 tri(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,t:THREE.Color,shade=1){for(const p of [a,b,c]){this.positions.push(p.x,p.y,p.z);this.colors.push(t.r*shade,t.g*shade,t.b*shade)}}
 add(g:THREE.BufferGeometry,c:THREE.Color){const a=g.getAttribute('position'),index=g.getIndex();for(let i=0;i<(index?.count??a.count);i+=3){const points=[0,1,2].map(k=>{const j=index?index.getX(i+k):i+k;return v(a.getX(j),a.getY(j),a.getZ(j))});this.tri(points[0],points[1],points[2],c,.91+.12*Math.sin(i*1.79))}g.dispose()}
 tube(points:THREE.Vector3[],r0:number,r1:number,n:number,c:THREE.Color,rib=0){const rows:THREE.Vector3[][]=[];for(let j=0;j<points.length;j++){const p=points[j],t=j/(points.length-1),d=points[Math.min(j+1,points.length-1)].clone().sub(points[Math.max(0,j-1)]).normalize();const side=v(0,0,1).cross(d).normalize(),up=d.clone().cross(side).normalize();const rad=THREE.MathUtils.lerp(r0,r1,t);rows.push(Array.from({length:n},(_,i)=>{const a=i*TAU/n,r=rad*(1+rib*(i%2===0?1:-1));return p.clone().addScaledVector(side,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r)}))}
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=rows[j][i],b=rows[j][k],d=rows[j+1][i],e=rows[j+1][k],s=.86+.14*Math.sin(i*TAU/n+.8)+.045*Math.sin(j*2.17);this.tri(a,b,d,c,s);this.tri(b,e,d,c,s)}
 for(let i=0;i<n;i++){const k=(i+1)%n;this.tri(points[0],rows[0][k],rows[0][i],c);const j=rows.length-1;this.tri(points[j],rows[j][i],rows[j][k],c)}}
 geometry(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g}
}
function palm(seed:number,near:boolean){const r=rng(seed),b=new MeshBuilder(),stem=color('#766047'),oldLeaf=color('#8e7953'),green=['#47613b','#597447','#71804b','#475c30'].map(color)
 const lean=.065+r()*.07,root=(t:number)=>v(lean*t*t,.87*t,Math.sin(t*2.7)*.025)
 b.tube(Array.from({length:near?20:8},(_,i)=>root(i/(near?19:7))),.055,.033,near?12:7,stem)
 if(near)for(let j=1;j<18;j++){const t=j/19,p=root(t),g=new THREE.TorusGeometry(.046*(1-t*.29),.0045,3,9);g.rotateX(Math.PI/2);g.translate(p.x,p.y,p.z);b.add(g,oldLeaf)}
 const apex=root(1),n=near?13:9
 for(let j=0;j<n;j++){const a=j*2.399+r()*.2,dir=v(Math.cos(a),0,Math.sin(a)),side=v(-Math.sin(a),0,Math.cos(a)),len=.36+r()*.18,arc=.2+r()*.13,droop=.22+r()*.24,tint=green[j%green.length]
  const spine=(t:number)=>apex.clone().addScaledVector(dir,len*t).add(v(0,arc*Math.sin(Math.PI*t)-droop*t*t,0))
  const points=Array.from({length:near?10:6},(_,i)=>spine(i/(near?9:5)));b.tube(points,.012,.0015,near?5:3,tint)
  const kMax=near?14:6
  for(let k=1;k<=kMax;k++){const t=k/(kMax+1),start=spine(t),w=(.067+.078*Math.sin(t*Math.PI))*(1-.38*t),endward=dir.clone().multiplyScalar(len*(.105+.04*r()))
   for(const sign of [-1,1]){const tip=start.clone().addScaledVector(side,sign*w).add(endward).add(v(0,-w*.28,0));const mid=start.clone().lerp(tip,.5),edge=dir.clone().multiplyScalar(near?.020:.030),ridge=mid.clone().add(v(0,.012,0));b.tri(start,mid.clone().add(edge),ridge,tint,.90);b.tri(ridge,mid.clone().add(edge),tip,tint,1.05);b.tri(start,ridge,mid.clone().sub(edge),tint,.79);b.tri(ridge,tip,mid.clone().sub(edge),tint,.89)}}}
 if(near)for(let j=0;j<6;j++){const a=j*TAU/6,fruit=new THREE.SphereGeometry(.033,6,4);fruit.translate(apex.x+Math.cos(a)*.048,apex.y-.065,apex.z+Math.sin(a)*.048);b.add(fruit,color('#8a6636'))}
 return b.geometry()
}
function cactus(seed:number,near:boolean,barrel=false){const r=rng(seed),b=new MeshBuilder(),tint=color(barrel?'#8b9354':'#658153');const n=near?16:8
 if(barrel){const body=new THREE.SphereGeometry(1,near?24:12,near?12:6),p=body.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),rib=1+.105*Math.cos(a*12);p.setXYZ(i,x*.145*rib,Math.max(0,(y+.84)*.17),z*.145*rib)}body.computeVertexNormals();b.add(body,tint);if(near)for(let k=0;k<12;k++){const a=k*TAU/12,tip=v(Math.cos(a)*.13,.18,Math.sin(a)*.13);b.tri(tip,tip.clone().add(v(Math.cos(a)*.035,.035,Math.sin(a)*.035)),tip.clone().add(v(.004,.012,0)),color('#d1bd8b'))}}
 else{const h=.62+r()*.15;b.tube([v(0,0,0),v(.005,h*.48,0),v(.012,h*.86,0),v(.017,h,0)],.066,.048,n,tint,.13)
 const cap=new THREE.SphereGeometry(.049,near?16:8,near?8:4);cap.scale(1,.9,1);cap.translate(.017,h,0);b.add(cap,tint);for(let j=0;j<2;j++){const a=j*Math.PI+.34,dir=v(Math.cos(a),0,Math.sin(a)),y=.22+j*.10;const p=v(0,y,0),q=p.clone().addScaledVector(dir,.17),tip=q.clone().add(v(0,.24-j*.06,0));b.tube([p,p.clone().lerp(q,.6).add(v(0,.012,0)),q.clone().add(v(0,.045,0)),tip],.052,.032,n,tint,.13);const end=new THREE.SphereGeometry(.033,near?12:6,near?6:3);end.translate(tip.x,tip.y,tip.z);b.add(end,tint)}}
 return b.geometry()
}
function scrub(seed:number,near:boolean){const r=rng(seed),b=new MeshBuilder(),wood=color('#8b7653'),leaf=color('#7b8754');for(let j=0;j<(near?9:6);j++){const a=j*2.399,reach=.12+r()*.11,h=.11+r()*.12,tip=v(Math.cos(a)*reach,h,Math.sin(a)*reach);b.tube([v(0,0,0),tip.clone().multiplyScalar(.6),tip],.012,.003,4,wood);for(let k=0;k<(near?5:2);k++){const p=tip.clone().multiplyScalar(.46+.53*k/5),q=p.clone().add(v(Math.cos(a+.8)*.07,.043,Math.sin(a+.8)*.07));b.tri(p,q,p.clone().add(v(-Math.sin(a)*.025,.032,Math.cos(a)*.025)),leaf)}}return b.geometry()}
export function createHonarVegetation(o:Options){
 const group=new THREE.Group();group.name='Honar · native desert date palms, cacti and dry scrub';const random=rng(684177),dummy=new THREE.Object3D(),time={value:0},mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide})
 mat.onBeforeCompile=s=>{s.uniforms.honarWind=time;s.vertexShader='uniform float honarWind;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float phase=instanceMatrix[3].x*1.3+instanceMatrix[3].z*.9;
 transformed.x+=sin(honarWind*1.3+phase)*pow(max(0.,position.y-.55),2.)*.08;
 #endif`)}
 const models=[(near:boolean)=>palm(2214,near),(near:boolean)=>palm(94821,near),(near:boolean)=>cactus(627,near),(near:boolean)=>cactus(147,near,true),(near:boolean)=>scrub(9332,near)]
 const geos=models.map(make=>({far:make(false),near:make(true)}));type Plant={x:number;y:number;s:number;angle:number};const tiles=new Map<string,Plant[]>(),counts=[0,0,0,0,0];const W=o.width,H=o.height
 for(let j=0;j<160;j++)for(let i=0;i<95;i++){
  const x=.105+.17*(i+random())/95,y=.645+.305*(j+random())/160,c=o.climate?.(x,y)??{dry:0,ash:0,cold:0};
  if(!isHonarArid(x,y,c)||o.region(x,y)==='sea'||o.clearSurface?.(x,y)||o.urbanGround?.(x,y)||o.elevation(x,y)>1.28||o.excluded.some(([a,b])=>Math.hypot((a-x)*W,(b-y)*H)<.52))continue
  const river=o.riverBank?.(x,y)??99,shore=o.shoreBank?.(x,y)??99,road=o.roadDistance?.(x,y)??99;if(road<.14||shore<.07||river<.075)continue
  const slope=Math.hypot((o.elevation(x+.0006,y)-o.elevation(x-.0006,y))/(.0012*W),(o.elevation(x,y+.0006)-o.elevation(x,y-.0006))/(.0012*H));if(slope>.65)continue
  const patch=.5+.22*Math.sin(x*241+y*311)+.23*Math.sin(x*913-y*671),moisture=river<.33||shore<.25,transition=c.dry<.73
  let kind=-1
  if(moisture&&random()<.05+.32*Math.pow(Math.max(0,patch),2.6))kind=random()<.5?0:1
  else if(random()<(.022+.06*patch)*(transition?1.1:.6))kind=random()<.55?2:3
  else if(random()<(.06+.08*patch)*(1.1-c.dry*.4))kind=4
  if(kind<0)continue
  const scale=kind<2?.37+random()*.21:kind===2?.22+random()*.14:kind===3?.20+random()*.15:.16+random()*.14
  const key=Math.floor(x*28)+','+Math.floor(y*16)+','+kind,b=tiles.get(key)??[];b.push({x,y,s:scale,angle:random()*TAU});tiles.set(key,b);counts[kind]++
 }
 const batches:{mesh:THREE.InstancedMesh;kind:number;cx:number;cy:number;near:boolean}[]=[]
 for(const [key,plants] of tiles){const [tx,ty,kind]=key.split(',').map(Number),mesh=new THREE.InstancedMesh(geos[kind].far,mat,plants.length);mesh.name=['Date palm · arching fronds','Date palm · broad crown','Ribbed cactus · branched','Ribbed cactus · barrel','Drought scrub'][kind];plants.forEach((p,i)=>{dummy.position.set((p.x-.5)*W,o.elevation(p.x,p.y)+.003,(p.y-.5)*H);dummy.rotation.set(0,p.angle,0);dummy.scale.setScalar(p.s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);batches.push({mesh,kind,cx:(tx+.5)/28,cy:(ty+.5)/16,near:false})}
 return {group,counts,update(t:number,view:Point,enabled:boolean,quality:number){time.value=t;group.visible=enabled;const visible=[0,0,0,0,0];for(const b of batches){b.mesh.visible=enabled&&view.zoom>=3.5&&(b.kind<2||view.zoom>=7)&&Math.abs(b.cx-view.x)<.8/view.zoom+.05&&Math.abs(b.cy-view.y)<1/view.zoom+.075;const near=b.mesh.visible&&view.zoom>=15&&quality>=.75;if(near!==b.near){b.mesh.geometry=near?geos[b.kind].near:geos[b.kind].far;b.near=near}b.mesh.castShadow=near&&b.kind<2;if(b.mesh.visible)visible[b.kind]+=b.mesh.count}return {palms:visible[0]+visible[1],cacti:visible[2]+visible[3],scrub:visible[4]}},dispose(){for(const b of batches)b.mesh.dispose();geos.forEach(g=>{g.far.dispose();g.near.dispose()});mat.dispose();group.removeFromParent()}}
}
