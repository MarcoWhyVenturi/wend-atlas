import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
type Terrain={width:number;height:number;land:(x:number,y:number)=>boolean;elevation:(x:number,y:number)=>number;clearSurface:(x:number,y:number)=>boolean}
type Lot={homes:THREE.Vector2[];paths:[THREE.Vector2,THREE.Vector2][]}
type Climate={dry:number;cold:number;ash:number}
type Item={g:THREE.BufferGeometry;material:string;x:number;y:number;z:number;sx:number;sy:number;sz:number;rx:number;ry:number;rz:number;col:THREE.Color}
const box=new THREE.BoxGeometry(1,1,1),pole=new THREE.CylinderGeometry(.47,.5,1,10),disc=new THREE.CylinderGeometry(.5,.5,1,20)
const barrel=new THREE.LatheGeometry([new THREE.Vector2(.35,-.5),new THREE.Vector2(.44,-.41),new THREE.Vector2(.5,-.1),new THREE.Vector2(.5,.1),new THREE.Vector2(.44,.41),new THREE.Vector2(.35,.5)],12)
const cap=new THREE.SphereGeometry(.5,8,6)
const ring=new THREE.LatheGeometry([new THREE.Vector2(.39,0),new THREE.Vector2(.49,0),new THREE.Vector2(.50,.88),new THREE.Vector2(.47,1),new THREE.Vector2(.35,1),new THREE.Vector2(.36,.84),new THREE.Vector2(.39,0)],20)
const dist=(p:THREE.Vector2,a:THREE.Vector2,b:THREE.Vector2)=>{const d=b.clone().sub(a),t=THREE.MathUtils.clamp(p.clone().sub(a).dot(d)/Math.max(.0001,d.lengthSq()),0,1);return p.distanceTo(a.clone().addScaledVector(d,t))}
const col=(s:string)=>new THREE.Color(s)
const hash=(s:string)=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
function random(seed:number){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
/** Small architectural details in the existing built districts. Every candidate
 * is checked against terrain, roads, water, roofs, stalls, paths and prior props.
 * The result is decorative, with no new settlements or geographical claims. */
export function createSettlementProps(id:string,lots:Lot[],terrain:Terrain,climate:Climate,warm:boolean,civic:boolean,allHomes:THREE.Vector2[],stalls:THREE.Vector2[],city:THREE.Vector2){
 const group=new THREE.Group();group.name='Native courtyard details for '+id
 const rng=random(hash(id+'courtyards')),items:Item[]=[],occupied:{p:THREE.Vector2;r:number}[]=stalls.map(p=>({p,r:.09}))
 const paths=lots.flatMap(l=>l.paths),counts={wells:0,yards:0,storage:0},cold=climate.cold>.25,ash=climate.ash>.35,dry=climate.dry>.35
 const stone=col(warm?'#b3a083':civic?'#b5a690':'#8f8878').lerp(col('#a9adb0'),climate.cold*.5).lerp(col('#77706a'),climate.ash*.45)
 const wood=col(warm?'#8a6c46':'#765c42'),end=col('#a58b65'),iron=col('#535450'),water=col('#385a58')
 function ground(p:THREE.Vector2){return terrain.elevation(p.x/terrain.width+.5,p.y/terrain.height+.5)}
 function viable(p:THREE.Vector2,r:number){
  if(p.distanceTo(city)<.98||allHomes.some(h=>h.distanceTo(p)<.145+r)||occupied.some(h=>h.p.distanceTo(p)<h.r+r+.018)||paths.some(([a,b])=>dist(p,a,b)<r+.024))return false
  const samples=[p,...Array.from({length:8},(_,j)=>p.clone().add(new THREE.Vector2(Math.cos(j*Math.PI/4),Math.sin(j*Math.PI/4)).multiplyScalar(r+.015)))]
  if(samples.some(q=>{const x=q.x/terrain.width+.5,z=q.y/terrain.height+.5;return !terrain.land(x,z)||terrain.clearSurface(x,z)}))return false
  const levels=samples.map(q=>ground(q));return Math.max(...levels)-Math.min(...levels)<.048
 }
 function pick(lot:Lot,r:number){
  const c=lot.homes.reduce((a,h)=>a.add(h),new THREE.Vector2()).divideScalar(lot.homes.length),start=rng()*Math.PI*2;let best:THREE.Vector2|null=null,score=Infinity
  for(let k=0;k<94;k++){const a=start+k*2.3999632297,q=c.clone().add(new THREE.Vector2(Math.cos(a),Math.sin(a)).multiplyScalar(.095+.52*Math.sqrt(k/94)));const near=Math.min(...lot.homes.map(h=>h.distanceTo(q)));if(near>.49||!viable(q,r))continue;const v=near+q.distanceTo(c)*.16+rng()*.045;if(v<score){score=v;best=q}}
  if(best)occupied.push({p:best,r});return best
 }
 function add(p:THREE.Vector2,base:number,angle:number,g:THREE.BufferGeometry,material:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,c:THREE.Color,rx=0,ry=0,rz=0){
  const co=Math.cos(angle),si=Math.sin(angle);items.push({g,material,x:p.x+x*co+z*si,y:base+y,z:p.y-x*si+z*co,sx,sy,sz,rx,ry:angle+ry,rz,col:c})
 }
 for(const lot of lots){
  // A characteristic stone well or cistern. Worn coping, hollow interior, real
  // water plane and timber pulley; a shingled shelter in northern climates.
  if(!ash){const p=pick(lot,cold?.086:.069);if(p){const y=ground(p),a=rng()*Math.PI*2,put=(g:THREE.BufferGeometry,m:string,x:number,h:number,z:number,sx:number,sy:number,sz:number,c:THREE.Color,rx=0,ry=0,rz=0)=>add(p,y,a,g,m,x,h,z,sx,sy,sz,c,rx,ry,rz)
   put(disc,'stone',0,.005,0,.137,.01,.137,stone.clone().multiplyScalar(.82));put(ring,'stone',0,.007,0,.122,.048,.122,stone);put(ring,'stone',0,.053,0,.138,.010,.138,stone.clone().multiplyScalar(1.08));put(disc,'water',0,.017,0,.090,.003,.090,water)
   for(const s of [-1,1]){put(box,'wood',s*.048,.087,0,.013,.162,.013,wood);put(box,'wood',s*.048,.018,0,.023,.034,.023,wood)}
   put(box,'wood',0,.164,0,.116,.015,.015,wood);put(pole,'wood',0,.140,0,.014,.059,.014,end,0,0,Math.PI/2);put(pole,'metal',0,.108,0,.004,.067,.004,iron);put(barrel,'wood',0,.079,0,.022,.023,.022,end)
   if(cold){for(const sign of [-1,1])put(box,'roof',0,.186,sign*.034,.153,.018,.080,col('#525a5f'),sign*.48);put(box,'wood',0,.209,0,.154,.011,.014,wood)}
   counts.wells++
  }}
  // Working yards: actual fencing, tiny rows in temperate climates, split logs
  // in the north, clay jars and shaded dry storage in arid Honar. No new oasis.
  const yard=pick(lot,.108)
  if(yard){const a=rng()*Math.PI*2,y=ground(yard),put=(g:THREE.BufferGeometry,m:string,x:number,h:number,z:number,sx:number,sy:number,sz:number,c:THREE.Color,rx=0,ry=0,rz=0)=>add(yard,y,a,g,m,x,h,z,sx,sy,sz,c,rx,ry,rz)
   put(box,'earth',0,.002,0,.166,.004,.130,col(dry?'#a18c68':'#7b674b'))
   for(const z of [-.058,.058]){if(z>0){for(const x of [-.061,.061])put(box,'wood',x,.033,z,.042,.007,.008,wood)}else put(box,'wood',0,.033,z,.168,.007,.008,wood);for(const x of [-.083,0,.083])put(box,'wood',x,.032,z,.009,.064,.009,end)}
   for(const x of [-.083,.083]){put(box,'wood',x,.033,0,.008,.007,.116,wood);put(box,'wood',x,.018,0,.008,.007,.116,wood);put(box,'wood',x,.031,0,.009,.062,.009,end)}
   if(!dry&&!cold&&!ash){for(let j=0;j<3;j++){const x=-.046+j*.046;put(box,'earth',x,.008,0,.027,.011,.093,col('#554737'));for(let k=0;k<4;k++){const z=-.036+k*.024;put(cap,'leaves',x,.020,z,.022,.021,.022,col(k%2?'#718850':'#8a964e'))}}}
   else if(cold||ash){for(let j=0;j<4;j++)for(let k=0;k<2;k++)put(pole,'wood',-.043+j*.027,.015+k*.026,-.015,.022,.074,.022,k?wood:end,Math.PI/2)}
   else{for(let k=0;k<5;k++){put(barrel,'clay',-.047+(k%3)*.046,.022,-.026+Math.floor(k/3)*.053,.036,.044,.036,col(k%2?'#b67c51':'#966b43'));put(ring,'clay',-.047+(k%3)*.046,.043,-.026+Math.floor(k/3)*.053,.020,.008,.020,end)}}
   counts.yards++
  }
  const storage=pick(lot,.064)
  if(storage){const a=rng()*Math.PI*2,y=ground(storage),put=(g:THREE.BufferGeometry,m:string,x:number,h:number,z:number,sx:number,sy:number,sz:number,c:THREE.Color,rx=0,ry=0,rz=0)=>add(storage,y,a,g,m,x,h,z,sx,sy,sz,c,rx,ry,rz)
    for(let i=0;i<3;i++){let x=-.035+i*.035,z=i===1?.024:-.013;put(barrel,'wood',x,.026,z,.039,.053,.039,wood);for(const h of [.011,.039])put(disc,'metal',x,h,z,.040,.006,.040,iron);put(disc,'wood',x,.054,z,.029,.004,.029,end)}
    put(box,'wood',.035,.020,.033,.036,.040,.033,end);put(box,'wood',.035,.042,.033,.041,.006,.038,wood);counts.storage++
  }
 }
 const materials=new Map<string,THREE.MeshStandardMaterial>(),meshes:THREE.InstancedMesh[]=[],dummy=new THREE.Object3D()
 const keys=new Map<THREE.BufferGeometry,Map<string,Item[]>>()
 for(const i of items){if(!keys.has(i.g))keys.set(i.g,new Map());const by=keys.get(i.g)!;if(!by.has(i.material))by.set(i.material,[]);by.get(i.material)!.push(i)}
 for(const [g,by] of keys)for(const [type,list] of by){
  let m=materials.get(type);if(!m){const surface=type==='stone'?getArchitecturalSurface('stone'):type==='roof'?getArchitecturalSurface('slate'):undefined;m=new THREE.MeshStandardMaterial({color:'white',map:surface?.map??null,bumpMap:surface?.bumpMap??null,bumpScale:.0016,roughness:type==='water'?.30:.92,metalness:type==='metal'?.30:0});materials.set(type,m)}
  const mesh=new THREE.InstancedMesh(g,m,list.length);list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.sx,p.sy,p.sz);dummy.rotation.set(p.rx,p.ry,p.rz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,p.col)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);meshes.push(mesh)
 }
 return {group,counts,instances:items.length,dispose(){group.removeFromParent();meshes.forEach(m=>m.dispose());materials.forEach(m=>m.dispose())}}
}