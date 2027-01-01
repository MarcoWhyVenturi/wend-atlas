import * as THREE from 'three'
import {isSilentRuin} from './ruin-sites'
import {createSettlementProps} from './scene-settlement-props'
import {createSettlementGround,packedSoilTexture} from './scene-settlement-ground'
import {getArchitecturalSurface} from './scene-architecture'
import {createDistrictFoundations,type DistrictFooting} from './scene-district-foundations'
import {preloadDistrictModules,districtModulesReady,preloadWarmDistrictModules,warmDistrictModulesReady,preloadCivicDistrictModules,civicDistrictModulesReady,createDistrictModuleBatches,type DistrictModulePlace} from './scene-district-modules'

type GridPoint={x:number;y:number}
type Terrain={width:number;height:number;land:(x:number,y:number)=>boolean;elevation:(x:number,y:number)=>number;clearSurface:(x:number,y:number)=>boolean;roadDistance?:(x:number,y:number)=>number;roadAccess?:(x:number,y:number)=>boolean;fieldClearance?:(x:number,y:number,extra?:number)=>boolean;anchor:(x:number,y:number,id?:string)=>GridPoint;climate:(x:number,y:number)=>{cold:number;ash:number;dry:number}}
const hash=(s:string)=>{let a=2166136261;for(const c of s)a=Math.imul(a^c.charCodeAt(0),16777619);return a>>>0}
const random=(s:number)=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
const cube=new THREE.BoxGeometry(1,1,1)
function roofGeometry(){
 // All cap and slope windings face outward. The earlier shared-vertex
 // roof could display its back faces and look like an open, flat box.
 const p=[-.5,0,-.5,.5,0,-.5,0,.75,-.5,-.5,0,.5,.5,0,.5,0,.75,.5],ids=[0,2,1,3,4,5,0,3,2,2,3,5,1,2,4,2,5,4,0,1,3,1,4,3];
 const g=new THREE.BufferGeometry(),pos:number[]=[],uv:number[]=[];
 for(let j=0;j<ids.length;j+=3){
  const face=ids.slice(j,j+3),wall=j<6;
  for(const i of face){const x=p[i*3],y=p[i*3+1],z=p[i*3+2];pos.push(x,y,z);uv.push(wall?x+.5:z+.5,wall?y/.75:Math.abs(x)*2)}
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
const roofGeo=roofGeometry()
const roofNormalsOutward=(()=>{const p=roofGeo.attributes.position,n=roofGeo.attributes.normal;for(let i=0;i<p.count;i+=3){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3-.23,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;if(x*n.getX(i)+y*n.getY(i)+z*n.getZ(i)<=0)return false}return true})()
const tiles=new Map<boolean,THREE.CanvasTexture>()
function surfaceTile(roof:boolean){const old=tiles.get(roof);if(old)return old;const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d')!,rng=random(roof?3073:1941);c.fillStyle='#d5d0c5';c.fillRect(0,0,128,128);const band=roof?14:22
 for(let y=0;y<128;y+=band){let shift=(Math.floor(y/band)%2)*13;for(let x=-28;x<128;x+=roof?26:32){const v=180+Math.floor(rng()*58),xx=x+shift;c.fillStyle='rgb('+v+','+v+','+(v-4)+')';c.fillRect(xx,y,roof?25:31,band-1);c.fillStyle='rgba(60,55,49,.42)';c.fillRect(xx,y+band-2,roof?25:31,1);c.fillStyle='rgba(255,250,232,.22)';c.fillRect(xx,y+1,roof?25:31,1)}}
 for(let i=0;i<1200;i++){const v=80+Math.floor(rng()*155);c.fillStyle='rgba('+v+','+v+','+v+',.09)';c.fillRect(rng()*128,rng()*128,.5+rng()*2,.5+rng()*2)}const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;tiles.set(roof,t);return t}

type Footprint={p:THREE.Vector2;u:THREE.Vector2;v:THREE.Vector2;hw:number;hd:number}
function footprint(p:THREE.Vector2,w:number,d:number,rot:number):Footprint{
 return {p:p.clone(),u:new THREE.Vector2(Math.cos(rot),-Math.sin(rot)),v:new THREE.Vector2(Math.sin(rot),Math.cos(rot)),hw:w*.61+.012,hd:d*.61+.012}
}
function overlaps(a:Footprint,b:Footprint){const shift=b.p.clone().sub(a.p);for(const axis of [a.u,a.v,b.u,b.v]){
 const reach=a.hw*Math.abs(a.u.dot(axis))+a.hd*Math.abs(a.v.dot(axis))+b.hw*Math.abs(b.u.dot(axis))+b.hd*Math.abs(b.v.dot(axis));if(Math.abs(shift.dot(axis))>=reach)return false
}return true}
function inside(p:THREE.Vector2,f:Footprint,pad=.014){const d=p.clone().sub(f.p);return Math.abs(d.dot(f.u))<f.hw+pad&&Math.abs(d.dot(f.v))<f.hd+pad}
const corners=(f:Footprint)=>[-1,1].flatMap(a=>[-1,1].map(b=>f.p.clone().addScaledVector(f.u,a*f.hw).addScaledVector(f.v,b*f.hd)));

const palette={stone:new THREE.Color('#8e8471'),timber:new THREE.Color('#654d3a'),dark:new THREE.Color('#302e29'),glass:new THREE.Color('#b09c67'),roof:new THREE.Color('#48575d'),ground:new THREE.Color('#70624b')}
type DistrictModel=ReturnType<typeof batches>&{setDetail:(active:boolean)=>{count:number;triangles:number;lights:number;variants:number}}
type Piece={pos:THREE.Vector3;scale:THREE.Vector3;rotation:number;color:THREE.Color;roof:boolean;glass?:boolean;timber?:boolean;cloth?:boolean}
function batches(pieces:Piece[]){const group=new THREE.Group(),mats:THREE.MeshStandardMaterial[]=[],glasses:THREE.MeshStandardMaterial[]=[],dummy=new THREE.Object3D()
 for(const type of ['stone','roof','wood','glass','cloth'] as const){
  const part=pieces.filter(p=>(p.glass?'glass':p.cloth?'cloth':p.roof?'roof':p.timber?'wood':'stone')===type);if(!part.length)continue
  const authored=type==='stone'||type==='roof'?getArchitecturalSurface(type==='stone'?'stone':'slate'):undefined
  const mat=new THREE.MeshStandardMaterial({color:'white',map:type==='glass'||type==='wood'||type==='cloth'?null:authored?.map??surfaceTile(type==='roof'),bumpMap:authored?.bumpMap??null,bumpScale:type==='roof'?.002:.003,roughness:type==='glass'?.55:.89,metalness:0,flatShading:false,emissive:type==='glass'?'#f4ac56':'#000',emissiveIntensity:type==='glass'?.12:0})
  mats.push(mat);if(type==='glass')glasses.push(mat)
  const mesh=new THREE.InstancedMesh(type==='roof'||type==='cloth'?roofGeo:cube,mat,part.length)
  part.forEach((p,i)=>{dummy.position.copy(p.pos);dummy.scale.copy(p.scale);dummy.rotation.set(0,p.rotation,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,p.color)})
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh)
 }
 return {group,lightCount:pieces.filter(p=>p.glass).length,setLight(sky:number){for(const m of glasses)m.emissiveIntensity=.12+Math.pow(THREE.MathUtils.clamp(sky/2,0,1),1.25)*1.25},dispose:()=>{group.removeFromParent();mats.forEach(m=>m.dispose());group.children.forEach(m=>{if(m instanceof THREE.InstancedMesh)m.dispose()})}}
}


/** Regionally styled outskirts. Buildings occupy terrain-checked, unlabeled
 * illustrative clusters beyond each canonical city core. No new settlements,
 * territorial claims or changes to the 2D chart. Shared material batches per
 * visible district, built only at close zoom. */
export function createDistricts(entries:{id:string;kind:string;xy:number[]}[],terrain:Terrain){
 // Karve's mapped shore is a narrow peninsula. Choose its strongest
 // available landward sector rather than dropping the harbor neighborhood
 // when a random ring happens to face the sea.
 const sectorFor=(id:string,xy:GridPoint)=>{
  if(id!=='psd-173')return random(hash(id))()*Math.PI*2;
  let best=-1,result=0;
  for(let j=0;j<48;j++){const angle=j*Math.PI/24;let score=0;
   for(const r of [1.2,1.4,1.6,1.8,2.0,2.2])for(const offset of [-.28,0,.28]){
    const x=xy.x+Math.cos(angle+offset)*r/terrain.width,y=xy.y+Math.sin(angle+offset)*r/terrain.height;
    if(!terrain.land(x,y)||terrain.clearSurface(x,y))continue;
    const dx=.075/terrain.width,dz=.075/terrain.height,gradient=Math.hypot((terrain.elevation(x+dx,y)-terrain.elevation(x-dx,y))/.15,(terrain.elevation(x,y+dz)-terrain.elevation(x,y-dz))/.15);
    if(gradient<.56)score+=1-gradient*.6
   }
   if(score>best){best=score;result=angle}
  }
  return result
 };
 // Emaritt's native road terminates in the valley below the steep source
 // glyph. Keep illustrative workshops on the southern slopes, away from
 // the mountain spurs and decorative rock formations.
 const groupAngle=(id:string,sector:number,group:number)=>id==='psd-144'?[.70,1.20,1.78][group]:sector+group*2.1
 const g=new THREE.Group();g.name='Terrain-aware illustrated city outskirts';const eligible=entries.filter(e=>['city','capital'].includes(e.kind)&&!e.id.startsWith('supp-irvainen-')&&e.id!=='psd-166'&&!isSilentRuin(e.id)&&e.id!=='psd-163');const warmIds=new Set(['psd-179','psd-180','psd-181','psd-182']);const squads=eligible.map(e=>({id:e.id,kind:e.kind,warm:warmIds.has(e.id),civic:e.id==='psd-145',xy:terrain.anchor(e.xy[0],e.xy[1],e.id),model:null as DistrictModel|null,houses:0,lanes:0,stalls:0,links:0,groundPatches:0,groundTriangles:0,propWells:0,propYards:0,propStorage:0,propInstances:0,footprintRejected:0,pathRejected:0,doorLanes:0,footings:0,footingTriangles:0,footingSamples:0,footingGap:0}));
 function build(c:(typeof squads)[number]){const rng=random(hash(c.id)),pieces:Piece[]=[],housePieces:Piece[]=[],feet:DistrictFooting[]=[],placements:DistrictModulePlace[]=[],capital=c.kind==='capital',warm=c.warm,civic=c.civic,climate=terrain.climate(c.xy.x,c.xy.y),cold=climate.cold>.25,dry=climate.dry>.35,ash=climate.ash>.35,center=new THREE.Vector3((c.xy.x-.5)*terrain.width,0,(c.xy.y-.5)*terrain.height);const radius=capital?1.11:.99,centerLevel=terrain.elevation(c.xy.x,c.xy.y);const stone=(warm?new THREE.Color('#b9a785'):civic?new THREE.Color('#b5a27e'):palette.stone.clone()).lerp(new THREE.Color('#b6b9b6'),climate.cold*.7).lerp(new THREE.Color('#a79072'),climate.dry*.6).lerp(new THREE.Color('#6f6863'),climate.ash*.55),roof=(warm?new THREE.Color('#945c36'):civic?new THREE.Color('#526472'):palette.roof.clone()).lerp(new THREE.Color('#7e543a'),dry?.83:.05).lerp(new THREE.Color('#554e48'),ash?.67:.02);
  const coreRadius=c.id==='psd-140'?.77:c.id==='psd-153'?.95:0,localRegistration=c.id==='psd-159'||coreRadius>0;const fieldBlocked=(x:number,y:number,extra=0)=>localRegistration&&!!terrain.fieldClearance?.(x,y,extra);const coreBlocked=(x:number,y:number,extra=0)=>coreRadius>0&&Math.hypot((x-c.xy.x)*terrain.width,(y-c.xy.y)*terrain.height)<coreRadius+extra
  const localTerrain=localRegistration?{...terrain,clearSurface:(x:number,y:number)=>terrain.clearSurface(x,y)||fieldBlocked(x,y,.02)||coreBlocked(x,y,.02)}:terrain
  const used:THREE.Vector2[]=[],footprints:Footprint[]=[];c.footprintRejected=0;c.pathRejected=0;c.doorLanes=0;let count=0;const baseSector=rng()*Math.PI*2,karve=c.id==='psd-173',sector=karve?sectorFor(c.id,c.xy):baseSector;const groupCounts=[0,0,0];const groups:Piece[][]=[[],[],[]],supports:DistrictFooting[][]=[[],[],[]],positions:DistrictModulePlace[][]=[[],[],[]],locations:THREE.Vector2[][]=[[],[],[]];
  for(let attempt=0;attempt<210&&count<(c.id==='psd-144'?9:capital?32:19);attempt++){
   // Three irregular groups, not a ring of identical evenly spaced houses.
   const group=attempt%3,angle=groupAngle(c.id,sector,group)+(rng()-.5)*(c.id==='psd-144'?.42:.76),r=radius+.10+rng()*(karve?1.10:capital?.72:.52),wx=center.x+Math.cos(angle)*r,wz=center.z+Math.sin(angle)*r,x=wx/terrain.width+.5,y=wz/terrain.height+.5;
   if(x<.005||x>.995||y<.005||y>.995||!terrain.land(x,y)||terrain.clearSurface(x,y)||fieldBlocked(x,y,.25)||coreBlocked(x,y,.25))continue;const pos=new THREE.Vector2(wx,wz);if(used.some(p=>p.distanceTo(pos)<.19))continue;
   const form=Math.floor(rng()*4),ww=(.115+rng()*.076)*(karve?.84:c.id==='psd-132'?.68:1),dd=(.13+rng()*.09)*(karve?.84:c.id==='psd-132'?.68:1),hh=((form===0&&capital?.18:form===2?.075:.11)+rng()*.065)*(c.id==='psd-132'?.68:1),rr=((warm?.041:form===1?.105:.063)+rng()*(warm?.018:.042))*(c.id==='psd-132'?.68:1),baseRot=angle+Math.PI*.5+(rng()-.5)*.26;let rot=baseRot;if(terrain.roadDistance){const oldD=terrain.roadDistance(x,y);if(oldD<.95){let best=oldD-.08,bestAngle=baseRot;for(let j=0;j<18;j++){const a=j*Math.PI/9;for(const r of [.23,.43,.64]){const xx=x+Math.sin(a)*r/terrain.width,yy=y+Math.cos(a)*r/terrain.height;if(!terrain.land(xx,yy))continue;const d=terrain.roadDistance(xx,yy)+r*.07;if(d<best){best=d;bestAngle=a}}}rot=bestAngle+Math.atan2(Math.sin(baseRot-bestAngle),Math.cos(baseRot-bestAngle))*.07}}const fp=footprint(pos,ww,dd,rot);if(footprints.some(q=>overlaps(fp,q))||corners(fp).some(p=>{const x=p.x/terrain.width+.5,y=p.y/terrain.height+.5;const road=terrain.roadDistance?.(x,y)??99;return !terrain.land(x,y)||(terrain.clearSurface(x,y)&&(road<.16||road>.29))})){c.footprintRejected++;continue}const level=terrain.elevation(x,y),edge=[[-ww/2,-dd/2],[ww/2,-dd/2],[-ww/2,dd/2],[ww/2,dd/2]].map(([ax,az])=>terrain.elevation((wx+ax*Math.cos(rot)+az*Math.sin(rot))/terrain.width+.5,(wz-ax*Math.sin(rot)+az*Math.cos(rot))/terrain.height+.5));if(warm&&[[-ww*.62,-dd*.64],[ww*.62,-dd*.64],[-ww*.62,dd*.64],[ww*.62,dd*.64]].some(([ax,az])=>!terrain.land((wx+ax*Math.cos(rot)+az*Math.sin(rot))/terrain.width+.5,(wz-ax*Math.sin(rot)+az*Math.cos(rot))/terrain.height+.5)))continue;if(Math.max(...edge)-Math.min(...edge)>(karve?.105:.085)||Math.abs(level-centerLevel)>.54)continue;
   used.push(pos);footprints.push(fp);locations[group].push(pos.clone());count++;groupCounts[group]++;const base=Math.max(level,...edge),cos=Math.cos(rot),sin=Math.sin(rot),tone=.85+rng()*.28;
   if(civic||warm||!dry&&!ash){positions[group].push({kind:c.id==='psd-144'?'Merchant workshop':civic?(form===0||form===1?'Asaliy civic townhouse':'Asaliy artisan arcade'):warm?(form===0?'Honar terracotta lodge':form===1?'Honar courtyard house':form===2?'Honar terrace house':'Honar arcaded hall'):cold?(form===2?'Northern snow croft':form===1?'Northern timber hall':'Northern stone lodge'):form===2?'Stone croft':form===3?'Hipped-roof hall':form===1?'Merchant workshop':'Gothic townhouse',x:wx,y:base,z:wz,w:ww*1.15,h:hh+rr,d:dd*1.16,turn:rot,tint:new THREE.Color('#ffffff').lerp(new THREE.Color('#c5b79c'),((hash(c.id)+attempt*97)%31)/155)})}
   const add=(ax:number,ay:number,az:number,sx:number,sy:number,sz:number,col:THREE.Color,roof=false)=>groups[group].push({pos:new THREE.Vector3(wx+ax*cos+az*sin,base+ay,wz-ax*sin+az*cos),scale:new THREE.Vector3(sx,sy,sz),rotation:rot,color:col,roof,glass:col===palette.glass,timber:col===palette.timber});
   supports[group].push({x:wx,z:wz,top:base,w:ww*1.07,d:dd*1.07,rotation:rot,tint:stone.clone().lerp(new THREE.Color('#d6ccb8'),.5).multiplyScalar(tone)});add(0,hh/2,0,ww,hh,dd,stone.clone().multiplyScalar(tone));add(0,hh,0,ww*1.22,rr,dd*1.15,roof.clone().multiplyScalar(.82+rng()*.32),true);for(const s of [-1,1]){add(s*ww*.57,hh-.004,0,.012,.014,dd*1.16,palette.timber);add(0,hh*.34,s*dd*.51,ww*1.03,.009,.006,palette.timber)}
   // Timber floors and visible window/door proportions, exact roof overhang.
   if(!civic&&!warm&&!dry&&!ash){for(const s of [-1,1]){for(const z of [-.43,0,.43])add(s*ww*.507,hh*.47,dd*z,.008,hh,.011,palette.timber);add(0,hh*.81,s*dd*.508,ww,.008,.008,palette.timber);for(const x of [-.43,.43])add(x*ww,hh*.47,s*dd*.508,.009,hh,.008,palette.timber)}}
   for(const side of [-1,1])for(const s of [-1,1]){add(s*ww*.25,hh*.59,side*dd*.507,.023,.032,.006,palette.dark);add(s*ww*.25,hh*.59,side*dd*.514,.010,.019,.004,palette.glass);add(s*ww*.25-.015,hh*.59,side*dd*.513,.006,.034,.006,palette.timber);add(s*ww*.25+.015,hh*.59,side*dd*.513,.006,.034,.006,palette.timber)}
   add(0,.034,dd*.51,.029,.065,.007,palette.timber);add(0,.071,dd*.517,.041,.011,.011,stone.clone().multiplyScalar(.83));add(0,.011,dd*.565,.052,.021,.041,palette.ground)
   add(ww*.26,hh+rr*.49,-dd*.19,.025,.07,.028,stone.clone().multiplyScalar(.8));add(ww*.26,hh+rr*.49+.037,-dd*.19,.033,.010,.036,roof.clone().multiplyScalar(.74))
   if(rng()<.45){const side=rng()<.5?-1:1;for(let j=0;j<3;j++)add(side*ww*.61,.022+j*.008,-dd*.32+j*.035,.016,.044,.025,palette.timber);add(side*ww*.67,.040,-dd*.25,.059,.012,.13,palette.timber)}
   // Genuine geometric variation: urban workshop awnings, dormer roofs,
   // gable timber braces and taller merchant houses, not just recolours.
   if(form===0&&capital&&!warm&&!civic){for(const z of [-1,1]){add(0,hh*.86,z*dd*.515,ww*.72,.012,.010,palette.timber);add(-ww*.17,hh*.84,z*dd*.52,.023,.037,.008,palette.dark);add(ww*.17,hh*.84,z*dd*.52,.023,.037,.008,palette.dark);add(-ww*.17,hh*.84,z*dd*.527,.009,.023,.004,palette.glass);add(ww*.17,hh*.84,z*dd*.527,.009,.023,.004,palette.glass)}}
   if(form===1&&!ash){add(0,hh+rr*.22,dd*.19,ww*.43,.024,dd*.33,stone.clone().multiplyScalar(tone));add(0,hh+rr*.28,dd*.19,ww*.51,rr*.43,dd*.40,roof.clone().multiplyScalar(.87),true);add(0,hh+rr*.25,dd*.36,.019,.026,.004,palette.dark)}
   if(form===2&&!ash){const z=dd*.68;add(0,hh*.56,z,ww*1.12,.032,.069,new THREE.Color(dry?'#a17b4c':'#815745'),true);for(const side of [-1,1])add(ww*.46*side,hh*.31,z+.028,.008,hh*.57,.008,palette.timber);add(0,.027,z,ww*.92,.019,.049,palette.timber)}
   if(form===3&&rng()<.75){const side=rng()<.5?-1:1;add(side*ww*.54,.045,-dd*.18,ww*.33,.09,dd*.60,stone.clone().multiplyScalar(.8));add(side*ww*.54,.09,-dd*.18,ww*.44,.052,dd*.68,roof.clone().multiplyScalar(.82),true)}
   // Individual window lintels, doorsteps, capped chimneys and timber stacks
   // distinguish the village structures without introducing named places.

   if(cold&&rng()<.7)add(0,hh+rr*.38,0,ww*1.14,rr*.10,dd*1.08,new THREE.Color('#a4aba9'),true);
  }
  c.houses=0;c.lanes=0;c.stalls=0;c.links=0;c.doorLanes=0;const laneP:number[]=[],laneUV:number[]=[],laneColor:number[]=[];const landLots:{homes:THREE.Vector2[];paths:[THREE.Vector2,THREE.Vector2][]}[]=[];const stallPositions:THREE.Vector2[]=[];let activePaths:[THREE.Vector2,THREE.Vector2][]=[];
  const at=(wx:number,wz:number)=>{const x=wx/terrain.width+.5,y=wz/terrain.height+.5;return [wx,terrain.elevation(x,y)+.019,wz]}
  const viable=(p:THREE.Vector2)=>{const x=p.x/terrain.width+.5,y=p.y/terrain.height+.5;return terrain.land(x,y)&&!localTerrain.clearSurface(x,y)}
  // Door steps and footpaths are outside the real oriented footprints.
  // Build a route only if its entire width is on land, clear of a house,
  // and compatible with the original road/water corridor.
  const occupiedPoint=(p:THREE.Vector2)=>footprints.some(f=>inside(p,f));
  const roadAt=(p:THREE.Vector2)=>terrain.roadDistance?.(p.x/terrain.width+.5,p.y/terrain.height+.5)??Infinity
  const roadViable=(p:THREE.Vector2)=>{const x=p.x/terrain.width+.5,y=p.y/terrain.height+.5;return viable(p)||(roadAt(p)<=.36&&!!terrain.roadAccess?.(x,y)&&!fieldBlocked(x,y,.02)&&!coreBlocked(x,y,.02))}
  const door=(home:THREE.Vector2)=>{const f=footprints.find(q=>q.p.distanceTo(home)<.0001);return f?f.p.clone().addScaledVector(f.v,f.hd+.029):home.clone()};
  // Paths have to be passable from end to end, not merely connect their centrelines.
  const halfLane=.024,gradeLimit=.62;
  const groundHeight=(p:THREE.Vector2)=>terrain.elevation(p.x/terrain.width+.5,p.y/terrain.height+.5)
  const validSegment=(a:THREE.Vector2,b:THREE.Vector2,roadJoin=false)=>{
   const d=b.clone().sub(a),len=d.length();if(len<.045||len>.85)return false;
   const side=new THREE.Vector2(-d.y,d.x).normalize().multiplyScalar(halfLane+.003),steps=Math.ceil(len/.026);
   let last:number[]|null=null;
   for(let k=0;k<=steps;k++){
    const p=a.clone().lerp(b,k/steps),cross=[p.clone().add(side),p,p.clone().sub(side)];
    if(cross.some(q=>!(roadJoin?roadViable(q):viable(q))||footprints.some(f=>inside(q,f,.004))))return false;
    const heights=cross.map(groundHeight);
    if(Math.max(...heights)-Math.min(...heights)>(halfLane+.003)*2*.85||last&&heights.some((h,i)=>Math.abs(h-last![i])/(len/steps)>gradeLimit))return false;
    last=heights;
   }
   return true
  };
  // Plan first, emit only complete routes. Failed nearest links must not
  // mark a home connected or produce a strip ending against a wall.
  const planLane=(a:THREE.Vector2,b:THREE.Vector2,roadJoin=false):[THREE.Vector2,THREE.Vector2][]|null=>{
   const d=b.clone().sub(a),len=d.length();if(len<.065||len>.95)return null;
   if(validSegment(a,b,roadJoin))return [[a,b]];
   const mid=a.clone().lerp(b,.5),side=new THREE.Vector2(-d.y,d.x).normalize();
   for(const r of [.075,-.075,.14,-.14,.22,-.22,.30,-.30]){const q=mid.clone().addScaledVector(side,r);if(validSegment(a,q,roadJoin)&&validSegment(q,b,roadJoin))return [[a,q],[q,b]]}
   return null
  };
  const laneTint=new THREE.Color(warm?'#98866a':civic?'#91816b':'#80705a').lerp(new THREE.Color('#b5b9ad'),climate.cold*.56).lerp(new THREE.Color('#b39b78'),climate.dry*.42).lerp(new THREE.Color('#716963'),climate.ash*.68)
  const drawSegment=(a:THREE.Vector2,b:THREE.Vector2,roadJoin=false)=>{
   const d=b.clone().sub(a),len=d.length(),side=new THREE.Vector2(-d.y,d.x).normalize(),steps=Math.ceil(len/.030),cross=[-1,-.53,0,.53,1],alpha=[0,.53,.83,.53,0];
   const row=(s:THREE.Vector2,j:number)=>{const width=halfLane*(.89+.11*Math.sin(s.x*21.7+s.y*17.1)),w=side.clone().multiplyScalar(width*cross[j]);return at(s.x+w.x,s.y+w.y)}
   const vertex=(p:number[],j:number)=>{laneP.push(...p);laneUV.push(p[0]*8,p[2]*8);const q=.91+.09*Math.sin(p[0]*39.7+p[2]*28.1);const fade=roadJoin?THREE.MathUtils.smoothstep(roadAt(new THREE.Vector2(p[0],p[2])),.005,.085):1;laneColor.push(laneTint.r*q,laneTint.g*q,laneTint.b*q,alpha[j]*fade)}
   for(let k=0;k<steps;k++){const s=a.clone().lerp(b,k/steps),t=a.clone().lerp(b,(k+1)/steps);
    for(let j=0;j<cross.length-1;j++){const p=row(s,j),q=row(s,j+1),r=row(t,j),u=row(t,j+1);vertex(p,j);vertex(q,j+1);vertex(r,j);vertex(q,j+1);vertex(u,j+1);vertex(r,j)}
   }
   activePaths.push([a.clone(),b.clone()])
  };
  const emitLane=(segments:[THREE.Vector2,THREE.Vector2][],roadJoin=false)=>{for(const [p,q] of segments)drawSegment(p,q,roadJoin);c.lanes++;c.doorLanes++}

  // Local pedestrian lanes gently meet the existing road network. The
  // source routes stay untouched: stop before the registered road shoulder,
  // avoid terrain exclusions and do not cross through another building.
  function connectToRoad(cluster:THREE.Vector2[]){
   if(!terrain.roadDistance||!terrain.roadAccess||cluster.length===0)return
   const candidates:{a:THREE.Vector2;b:THREE.Vector2;score:number}[]=[]
   for(const home of cluster){
    const start=door(home),old=roadAt(start);if(old<.12||old>1.05)continue
    for(let j=0;j<18;j++){
     const a=j*Math.PI/9,dir=new THREE.Vector2(Math.cos(a),Math.sin(a));
     for(let d=.07;d<=.95;d+=.035){
      const q=start.clone().addScaledVector(dir,d);
      if(!roadViable(q)||occupiedPoint(q))break
      const distance=roadAt(q);
      // The road-only exception is checked separately from rivers and
      // surveyed cores. Blend within the true source road rather than stop short.
      if(distance<.045&&old-distance>.07){candidates.push({a:start,b:q,score:distance+d*.20});break}
     }
    }
   }
   for(const candidate of candidates.sort((a,b)=>a.score-b.score).slice(0,24)){const route=planLane(candidate.a,candidate.b,true);if(route){emitLane(route,true);c.links++;break}c.pathRejected++}

  }
  for(let j=0;j<3;j++)if(groupCounts[j]>=3||(karve&&groupCounts[j]>=1)){c.houses+=groupCounts[j];housePieces.push(...groups[j]);feet.push(...supports[j]);placements.push(...positions[j]);const cluster=locations[j];activePaths=[];landLots.push({homes:cluster,paths:activePaths})
   // Build a minimum-length feasible forest. Every edge joins two
   // previously disconnected components and only successful edges merge them.
   const parents=cluster.map((_,i)=>i),root=(i:number):number=>parents[i]===i?i:(parents[i]=root(parents[i]));
   const edges:{i:number;j:number;d:number}[]=[];
   for(let i=0;i<cluster.length;i++)for(let j=i+1;j<cluster.length;j++){const d=cluster[i].distanceTo(cluster[j]);if(d<1.08)edges.push({i,j,d})}
   for(const e of edges.sort((a,b)=>a.d-b.d)){const a=root(e.i),b=root(e.j);if(a===b)continue;const route=planLane(door(cluster[e.i]),door(cluster[e.j]));if(route){emitLane(route);parents[b]=a}else c.pathRejected++}
   // Connect each local component separately if a feasible real road
   // shoulder can be reached; no dead-end shortcut or fictional map road.
   const components=new Map<number,THREE.Vector2[]>();for(let k=0;k<cluster.length;k++){const a=root(k),p=components.get(a)??[];p.push(cluster[k]);components.set(a,p)}
   for(const component of components.values())connectToRoad(component)
   if(!ash&&cluster.length>=3){const centre=cluster.reduce((a,v)=>a.add(v),new THREE.Vector2()).divideScalar(cluster.length)
    for(let k=0;k<7;k++){const angle=groupAngle(c.id,sector,j)+k*.9,p=centre.clone().add(new THREE.Vector2(Math.cos(angle),Math.sin(angle)).multiplyScalar(.20+k*.015));if(!viable(p)||occupiedPoint(p)||used.some(v=>v.distanceTo(p)<.19))continue
     const x=p.x/terrain.width+.5,y=p.y/terrain.height+.5,base=terrain.elevation(x,y),rot=angle+Math.PI/2,cos=Math.cos(rot),sin=Math.sin(rot)
     const add=(a:number,h:number,z:number,sx:number,sy:number,sz:number,col:THREE.Color,cloth=false)=>pieces.push({pos:new THREE.Vector3(p.x+a*cos+z*sin,base+h,p.y-a*sin+z*cos),scale:new THREE.Vector3(sx,sy,sz),rotation:rot,color:col,roof:false,cloth,timber:!cloth})
     for(const a of [-1,1])for(const z of [-1,1])add(a*.055,.051,z*.041,.009,.10,.009,palette.timber)
     add(0,.104,0,.15,.042,.114,new THREE.Color(j%2?'#6d7a65':'#855544'),true)
     add(0,.036,0,.10,.018,.055,palette.timber);add(.026,.056,0,.022,.022,.022,palette.ground)
     stallPositions.push(p.clone());c.stalls++;break
    }
   }
  }
  const model=batches(pieces) as DistrictModel;const footing=createDistrictFoundations(feet,terrain);if(footing){model.group.add(footing.mesh);c.footings=footing.count;c.footingTriangles=footing.triangles;c.footingSamples=footing.samples;c.footingGap=footing.maxBottomGap;}const fallback=batches(housePieces);model.group.add(fallback.group);let detail:ReturnType<typeof createDistrictModuleBatches>=null;const setBaseLight=model.setLight,disposeBase=model.dispose;model.lightCount+=fallback.lightCount;model.setLight=(sky)=>{setBaseLight(sky);fallback.setLight(sky);detail?.setLight(sky)};model.setDetail=(active)=>{if(active&&!detail&&(civic?civicDistrictModulesReady():warm?warmDistrictModulesReady():districtModulesReady())&&placements.length){detail=createDistrictModuleBatches(placements);if(detail)model.group.add(detail.group)}const shown=!!detail&&active;fallback.group.visible=!shown;if(detail)detail.group.visible=shown;return {count:shown?detail!.count:0,triangles:shown?detail!.triangles:0,lights:shown?detail!.lightCount:fallback.lightCount,variants:shown?detail!.variantBuildings:0}};model.dispose=()=>{detail?.dispose();fallback.dispose();footing?.dispose();disposeBase()};model.group.name='WEND '+c.id+' illustrative outskirts';
  if(laneP.length){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(laneP,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(laneUV,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(laneColor,4));geo.computeVertexNormals();geo.computeBoundingSphere()
   const paving=civic?getArchitecturalSurface('paving'):undefined,material=new THREE.MeshStandardMaterial({color:0xffffff,map:paving?.map??packedSoilTexture(),vertexColors:true,bumpMap:paving?.bumpMap??null,bumpScale:.001,roughness:1,side:THREE.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});const mesh=new THREE.Mesh(geo,material);mesh.name='Feathered terrain-following settlement lane';mesh.renderOrder=2;mesh.receiveShadow=true;model.group.add(mesh)
   const originalDispose=model.dispose;model.dispose=()=>{geo.dispose();material.dispose();originalDispose()}
  }
  const worn=createSettlementGround(landLots,localTerrain,climate,warm,civic);c.groundPatches=worn?.patches??0;c.groundTriangles=worn?.triangles??0;if(worn){model.group.add(worn.mesh);const oldDispose=model.dispose;model.dispose=()=>{worn.dispose();oldDispose()}};const props=createSettlementProps(c.id,landLots,localTerrain,climate,warm,civic,used,stallPositions,new THREE.Vector2(center.x,center.z));c.propWells=props.counts.wells;c.propYards=props.counts.yards;c.propStorage=props.counts.storage;c.propInstances=props.instances;model.group.add(props.group);const oldDispose=model.dispose;model.dispose=()=>{props.dispose();oldDispose()};g.add(model.group);return model
 }
 function update(v:{x:number;y:number;zoom:number},show:boolean,sky=0){g.visible=show&&v.zoom>=4.1;let total=0,active=0,lit=0,lanes=0,stalls=0,modules=0,moduleTriangles=0,variants=0,warmModules=0,civicModules=0,links=0,groundPatches=0,groundTriangles=0,propWells=0,propYards=0,propStorage=0,propInstances=0,footprintRejected=0,pathRejected=0,doorLanes=0,footings=0,footingTriangles=0,footingSamples=0,footingGap=-Infinity;if(!g.visible)return {total,active,lit,lanes,stalls,modules,moduleTriangles,variants,warmModules,civicModules,links,groundPatches,groundTriangles,propWells,propYards,propStorage,propInstances,footprintRejected,pathRejected,doorLanes,footings,footingTriangles,footingSamples,footingGap:footings?footingGap:0};const hd=v.zoom>=12.4;const rangeX=.45/v.zoom+.045,rangeY=.55/v.zoom+.067;let budget=1;const ordered=[...squads].sort((a,b)=>Math.hypot(a.xy.x-v.x,a.xy.y-v.y)-Math.hypot(b.xy.x-v.x,b.xy.y-v.y));for(const c of ordered){const visible=Math.abs(c.xy.x-v.x)<rangeX&&Math.abs(c.xy.y-v.y)<rangeY;if(visible&&!c.model&&budget){budget--;c.model=build(c)}if(c.model){c.model.group.visible=visible;if(visible){if(hd){if(c.civic)void preloadCivicDistrictModules();else if(c.warm)void preloadWarmDistrictModules();else void preloadDistrictModules()}const d=c.model.setDetail(hd&&modules+c.houses<=56);c.model.setLight(sky);if(sky>.3)lit+=d.lights||c.model.lightCount;modules+=d.count;if(c.warm)warmModules+=d.count;if(c.civic)civicModules+=d.count;moduleTriangles+=d.triangles;variants+=d.variants;total+=c.houses;lanes+=c.lanes;stalls+=c.stalls;links+=c.links;groundPatches+=c.groundPatches;groundTriangles+=c.groundTriangles;propWells+=c.propWells;propYards+=c.propYards;propStorage+=c.propStorage;propInstances+=c.propInstances;footprintRejected+=c.footprintRejected;pathRejected+=c.pathRejected;doorLanes+=c.doorLanes;footings+=c.footings;footingTriangles+=c.footingTriangles;footingSamples+=c.footingSamples;if(c.footings)footingGap=Math.max(footingGap,c.footingGap);active++}}}return {total,active,lit,lanes,stalls,modules,moduleTriangles,variants,warmModules,civicModules,links,groundPatches,groundTriangles,propWells,propYards,propStorage,propInstances,footprintRejected,pathRejected,doorLanes,footings,footingTriangles,footingSamples,footingGap:footings?footingGap:0}}
 const reserve=squads.map(c=>({id:c.id,x:c.xy.x,y:c.xy.y,capital:c.kind==='capital',karve:c.id==='psd-173',sector:sectorFor(c.id,c.xy)}))
 function isClearance(x:number,y:number){for(const c of reserve){const dx=(x-c.x)*terrain.width,dz=(y-c.y)*terrain.height,d=Math.hypot(dx,dz),core=c.capital?.89:.76;if(d<core)return true;if(d>(c.karve?2.46:c.capital?2.10:1.79))continue;const a=Math.atan2(dz,dx);for(let j=0;j<3;j++){const off=a-groupAngle(c.id,c.sector,j);if(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<.52)return true}}return false}
 return {group:g,update,isClearance,roofNormalsOutward,dispose:()=>{squads.forEach(c=>c.model?.dispose());g.removeFromParent()}}
}
