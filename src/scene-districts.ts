import * as THREE from 'three'

type GridPoint={x:number;y:number}
type Terrain={width:number;height:number;land:(x:number,y:number)=>boolean;elevation:(x:number,y:number)=>number;clearSurface:(x:number,y:number)=>boolean;anchor:(x:number,y:number)=>GridPoint;climate:(x:number,y:number)=>{cold:number;ash:number;dry:number}}
const hash=(s:string)=>{let a=2166136261;for(const c of s)a=Math.imul(a^c.charCodeAt(0),16777619);return a>>>0}
const random=(s:number)=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
const cube=new THREE.BoxGeometry(1,1,1)
function roofGeometry(){
 const p=[-.5,0,-.5,.5,0,-.5,0,.75,-.5,-.5,0,.5,.5,0,.5,0,.75,.5],ids=[0,1,2,3,5,4,0,2,3,2,5,3,1,4,2,2,4,5,0,3,1,1,3,4];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ids);g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,0,0,1,1,1,.5,1],2));g.computeVertexNormals();return g
}
const roofGeo=roofGeometry()
const tiles=new Map<boolean,THREE.CanvasTexture>()
function surfaceTile(roof:boolean){const old=tiles.get(roof);if(old)return old;const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d')!,rng=random(roof?3073:1941);c.fillStyle='#d5d0c5';c.fillRect(0,0,128,128);const band=roof?14:22
 for(let y=0;y<128;y+=band){let shift=(Math.floor(y/band)%2)*13;for(let x=-28;x<128;x+=roof?26:32){const v=180+Math.floor(rng()*58),xx=x+shift;c.fillStyle='rgb('+v+','+v+','+(v-4)+')';c.fillRect(xx,y,roof?25:31,band-1);c.fillStyle='rgba(60,55,49,.42)';c.fillRect(xx,y+band-2,roof?25:31,1);c.fillStyle='rgba(255,250,232,.22)';c.fillRect(xx,y+1,roof?25:31,1)}}
 for(let i=0;i<1200;i++){const v=80+Math.floor(rng()*155);c.fillStyle='rgba('+v+','+v+','+v+',.09)';c.fillRect(rng()*128,rng()*128,.5+rng()*2,.5+rng()*2)}const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;tiles.set(roof,t);return t}

const palette={stone:new THREE.Color('#8e8471'),timber:new THREE.Color('#654d3a'),dark:new THREE.Color('#302e29'),glass:new THREE.Color('#b09c67'),roof:new THREE.Color('#48575d'),ground:new THREE.Color('#70624b')}
type Piece={pos:THREE.Vector3;scale:THREE.Vector3;rotation:number;color:THREE.Color;roof:boolean}
function batches(pieces:Piece[]){const group=new THREE.Group();const mats:THREE.MeshStandardMaterial[]=[];const dummy=new THREE.Object3D();for(const isRoof of [false,true]){const part=pieces.filter(p=>p.roof===isRoof);if(!part.length)continue;const mat=new THREE.MeshStandardMaterial({color:'white',map:surfaceTile(isRoof),roughness:.89,metalness:0,flatShading:true});mats.push(mat);const mesh=new THREE.InstancedMesh(isRoof?roofGeo:cube,mat,part.length);part.forEach((p,i)=>{dummy.position.copy(p.pos);dummy.scale.copy(p.scale);dummy.rotation.set(0,p.rotation,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,p.color)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh)}return {group,dispose:()=>{group.removeFromParent();mats.forEach(m=>m.dispose());group.children.forEach(m=>{if(m instanceof THREE.InstancedMesh)m.dispose()})}}}

/** Regionally styled outskirts. Buildings occupy terrain-checked, unlabeled
 * illustrative clusters beyond each canonical city core. No new settlements,
 * territorial claims or changes to the 2D chart. Two instanced draw calls per
 * visible district, built only at close zoom. */
export function createDistricts(entries:{id:string;kind:string;xy:number[]}[],terrain:Terrain){
 const g=new THREE.Group();g.name='Terrain-aware illustrated city outskirts';const eligible=entries.filter(e=>['city','capital'].includes(e.kind));const squads=eligible.map(e=>({id:e.id,kind:e.kind,xy:terrain.anchor(e.xy[0],e.xy[1]),model:null as ReturnType<typeof batches>|null,houses:0}));
 function build(c:(typeof squads)[number]){const rng=random(hash(c.id)),pieces:Piece[]=[],capital=c.kind==='capital',climate=terrain.climate(c.xy.x,c.xy.y),cold=climate.cold>.25,dry=climate.dry>.35,ash=climate.ash>.35,center=new THREE.Vector3((c.xy.x-.5)*terrain.width,0,(c.xy.y-.5)*terrain.height);const radius=capital?1.17:1.04,centerLevel=terrain.elevation(c.xy.x,c.xy.y);const stone=palette.stone.clone().lerp(new THREE.Color('#b6b9b6'),climate.cold*.7).lerp(new THREE.Color('#a79072'),climate.dry*.6).lerp(new THREE.Color('#6f6863'),climate.ash*.55),roof=palette.roof.clone().lerp(new THREE.Color('#7e543a'),dry?.83:.05).lerp(new THREE.Color('#554e48'),ash?.67:.02);
  const used:THREE.Vector2[]=[];let count=0;const sector=rng()*Math.PI*2;const groupCounts=[0,0,0];const groups:Piece[][]=[[],[],[]];
  for(let attempt=0;attempt<72&&count<(capital?24:15);attempt++){
   // Three irregular groups, not a ring of identical evenly spaced houses.
   const group=attempt%3,angle=sector+group*2.1+(rng()-.5)*.46,r=radius+.12+rng()*(capital?.54:.43),wx=center.x+Math.cos(angle)*r,wz=center.z+Math.sin(angle)*r,x=wx/terrain.width+.5,y=wz/terrain.height+.5;
   if(x<.005||x>.995||y<.005||y>.995||!terrain.land(x,y)||terrain.clearSurface(x,y))continue;const pos=new THREE.Vector2(wx,wz);if(used.some(p=>p.distanceTo(pos)<.24))continue;
   const ww=.13+rng()*.075,dd=.145+rng()*.08,hh=.10+rng()*.09,rr=.085+rng()*.05,rot=angle+Math.PI*.5+(rng()-.5)*.26;const level=terrain.elevation(x,y),edge=[[-ww/2,-dd/2],[ww/2,-dd/2],[-ww/2,dd/2],[ww/2,dd/2]].map(([ax,az])=>terrain.elevation((wx+ax*Math.cos(rot)+az*Math.sin(rot))/terrain.width+.5,(wz-ax*Math.sin(rot)+az*Math.cos(rot))/terrain.height+.5));if(Math.max(...edge)-Math.min(...edge)>.062||Math.abs(level-centerLevel)>.47)continue;
   used.push(pos);count++;groupCounts[group]++;const base=Math.max(level,...edge),foundation=Math.max(.025,base-Math.min(...edge)+.01),cos=Math.cos(rot),sin=Math.sin(rot),tone=.85+rng()*.28;
   const add=(ax:number,ay:number,az:number,sx:number,sy:number,sz:number,col:THREE.Color,roof=false)=>groups[group].push({pos:new THREE.Vector3(wx+ax*cos+az*sin,base+ay,wz-ax*sin+az*cos),scale:new THREE.Vector3(sx,sy,sz),rotation:rot,color:col,roof});
   add(0,-foundation/2,0,ww*1.07,foundation,dd*1.07,palette.ground);add(0,hh/2,0,ww,hh,dd,stone.clone().multiplyScalar(tone));add(0,hh,0,ww*1.22,rr,dd*1.15,roof.clone().multiplyScalar(.82+rng()*.32),true);for(const s of [-1,1]){add(s*ww*.57,hh-.004,0,.012,.014,dd*1.16,palette.timber);add(0,hh*.34,s*dd*.51,ww*1.03,.009,.006,palette.timber)}
   // Timber floors and visible window/door proportions, exact roof overhang.
   if(!dry&&!ash){for(const s of [-1,1]){for(const z of [-.43,0,.43])add(s*ww*.507,hh*.47,dd*z,.008,hh,.011,palette.timber);add(0,hh*.81,s*dd*.508,ww,.008,.008,palette.timber);for(const x of [-.43,.43])add(x*ww,hh*.47,s*dd*.508,.009,hh,.008,palette.timber)}}
   for(const side of [-1,1])for(const s of [-1,1]){add(s*ww*.25,hh*.59,side*dd*.507,.023,.032,.006,palette.dark);add(s*ww*.25,hh*.59,side*dd*.514,.010,.019,.004,palette.glass);add(s*ww*.25-.015,hh*.59,side*dd*.513,.006,.034,.006,palette.timber);add(s*ww*.25+.015,hh*.59,side*dd*.513,.006,.034,.006,palette.timber)}
   add(0,.034,dd*.51,.029,.065,.007,palette.timber);add(ww*.26,hh+rr*.49,-dd*.19,.025,.07,.028,stone.clone().multiplyScalar(.8));
   if(cold&&rng()<.7)add(0,hh+rr*.38,0,ww*1.14,rr*.10,dd*1.08,new THREE.Color('#a4aba9'),true);
  }
  c.houses=0;for(let j=0;j<3;j++)if(groupCounts[j]>=3){c.houses+=groupCounts[j];pieces.push(...groups[j])}const model=batches(pieces);model.group.name='WEND '+c.id+' illustrative outskirts';g.add(model.group);return model
 }
 function update(v:{x:number;y:number;zoom:number},show:boolean){g.visible=show&&v.zoom>=4.1;let total=0,active=0;if(!g.visible)return {total,active};const rangeX=.45/v.zoom+.045,rangeY=.55/v.zoom+.067;let budget=1;for(const c of squads){const visible=Math.abs(c.xy.x-v.x)<rangeX&&Math.abs(c.xy.y-v.y)<rangeY;if(visible&&!c.model&&budget){budget--;c.model=build(c)}if(c.model){c.model.group.visible=visible;if(visible){total+=c.houses;active++}}}return {total,active}}
 return {group:g,update,dispose:()=>{squads.forEach(c=>c.model?.dispose());g.removeFromParent()}}
}
