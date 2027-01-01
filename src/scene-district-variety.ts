import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

type Material=THREE.MeshStandardMaterial
type Part={geometry:THREE.BufferGeometry;material:Material}
export type TemperateVariant='Stone croft'|'Hipped-roof hall'
export type NorthernVariant='Northern snow croft'|'Northern timber hall'
export type WarmVariant='Honar terrace house'|'Honar arcaded hall'
export type RegionalVariant=TemperateVariant|NorthernVariant|WarmVariant

/** Alternative small town buildings made from the same original architectural
 * surfaces as the imported kit. The real outlines, ridge shapes and openings
 * differ; no additional network asset or change to any surveyed footprint. */
export function buildDistrictVariant(kind:RegionalVariant,materials:Map<string,Material>){
 const groups=new Map<string,THREE.BufferGeometry[]>()
 const remember=(key:string,g:THREE.BufferGeometry)=>{
  const uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2.8,uv.getY(i)*2.8)
  const list=groups.get(key)??[];list.push(g);groups.set(key,list)
 }
 const box=(key:string,x:number,y:number,z:number,w:number,h:number,d:number,rot=0)=>{
  const geo=new THREE.BoxGeometry(w,h,d);geo.rotateZ(rot);geo.translate(x,y,z);remember(key,geo)
 }
 const beam=(key:string,a:THREE.Vector3,b:THREE.Vector3,w:number,d=w)=>{
  const delta=b.clone().sub(a),g=new THREE.BoxGeometry(w,delta.length(),d)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()))
  g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);remember(key,g)
 }
 const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
 // A roof has independent faces, with a real ridge and pitched planes. A
 // hipped roof has triangular ends; a croft retains closed stone gables.
 const roof=(key:string,x:number,z:number,w:number,d:number,eave:number,rise:number,hip:number,snow=false,gableKey='stone')=>{
  const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,rf=f-d*hip,rb=b+d*hip,top=eave+rise
  const P=[v(l,eave,b),v(l,eave,f),v(r,eave,f),v(r,eave,b),v(x,top,rb),v(x,top,rf)]
  const faces=hip>0?[[0,1,5,4],[3,4,5,2],[1,2,5],[3,0,4]]:[[0,1,5,4],[3,4,5,2]]
  const pos:number[]=[],uv:number[]=[]
  const triangle=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3)=>{
   // Ensure exterior/sloped roof positive Y; end triangles also face outward.
   const n=b.clone().sub(a).cross(c.clone().sub(a));if(n.y<0)[b,c]=[c,b]
   for(const q of [a,b,c]){pos.push(q.x,q.y,q.z);uv.push(q.z*2.4,(Math.abs(q.x-x)+q.y*.7)*2.4)}
  }
  faces.forEach(fa=>{triangle(P[fa[0]],P[fa[1]],P[fa[2]]);if(fa.length===4)triangle(P[fa[0]],P[fa[2]],P[fa[3]])})
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();remember(key,g)
  // The slates are real staggered courses, not a painted roof outline.
  const span=Math.hypot(w/2,rise),rows=5,cols=6
  for(const side of [-1,1])for(let row=0;row<rows;row++){
   const t=(row+.5)/rows,half=d/2-d*hip*(1-t),sx=x+side*w/2*t,sy=top-rise*t
   for(let k=0;k<cols;k++){
    const dz=2*half/cols,zz=z-half+(k+.5)*dz+(row%2?.013:-.013)*dz
    const tile=new THREE.BoxGeometry(span/rows*1.06,.016,dz*.96)
    tile.rotateZ(-side*Math.atan2(rise,w/2));tile.translate(sx,sy+.011,zz);remember(key,tile)
   }
  }
  beam(key,v(x,top+.008,rb),v(x,top+.008,rf),.028,.028)
  for(const z0 of [b,f])for(const s of [-1,1])beam('wood',v(x+s*w/2,eave,z0),v(x,top,z0===f?rf:rb),.025)
  for(const s of [-1,1])beam('wood',v(x+s*w/2,eave,b),v(x+s*w/2,eave,f),.028)
  if(hip===0){
   const gableP:number[]=[],gableUV:number[]=[]
   for(const z0 of [b+.025,f-.025]){const tri=z0>z?[v(x-w*.43,eave,z0),v(x+w*.43,eave,z0),v(x,top-.025,z0)]:[v(x+w*.43,eave,z0),v(x-w*.43,eave,z0),v(x,top-.025,z0)]
    for(const q of tri){gableP.push(q.x,q.y,q.z);gableUV.push(q.x*2,q.y*2)}
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(gableP,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(gableUV,2));g.computeVertexNormals();remember(gableKey,g)
  }
  if(snow){
   // Connected, uneven snow sheets cling to the ridge, leaving real slate
   // courses exposed at the eaves and in wind-scoured patches.
   const snowP:number[]=[],snowUV:number[]=[]
   const N=32
   for(const side of [-1,1]){
    const edge=(i:number)=>{const t=i/N;return .61+.13*Math.sin(t*7+side*1.2+w*2.5)+.075*Math.sin(t*15.8+side*.9+d*5)+.025*Math.sin(t*28+side*.8)}
    const point=(i:number,t:number)=>v(x+side*w*.5*t,top-rise*t+.027,z-d*.5+i*d/N)
    const tri=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3)=>{if(b.clone().sub(a).cross(c.clone().sub(a)).y<0)[b,c]=[c,b];for(const q of [a,b,c]){snowP.push(q.x,q.y,q.z);snowUV.push(q.x*2,q.z*2)}}
    for(let i=0;i<N;i++){const a=point(i,0),b=point(i+1,0),c=point(i+1,edge(i+1)),e=point(i,edge(i));tri(a,b,c);tri(a,c,e)}
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(snowP,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(snowUV,2));g.computeVertexNormals();remember('snow',g)
  }
 }
 const frontWindow=(x:number,y:number,z:number,w:number,h:number,shutter=true)=>{
  box('dark',x,y,z,w+.022,h+.025,.028);box('glass',x,y,z+.021,w*.73,h*.78,.016)
  box('wood',x,y,z+.032,.016,h,.020);box('wood',x,y,z+.032,w,.015,.020)
  box('trim',x,y-h*.56,z+.029,w+.06,.035,.062);box('trim',x,y+h*.56,z+.025,w+.055,.030,.050)
  if(shutter)for(const s of [-1,1])box('wood',x+s*w*.69,y,z+.022,w*.30,h*.97,.028)
 }
 const backWindow=(x:number,y:number,z:number,w:number,h:number)=>{
  box('dark',x,y,z,w+.020,h+.022,.028);box('glass',x,y,z-.021,w*.72,h*.78,.016)
  box('wood',x,y,z-.031,.016,h,.02);box('wood',x,y,z-.031,w,.015,.02)
  box('trim',x,y-h*.56,z-.026,w+.06,.035,.06)
  for(const side of [-1,1])box('wood',x+side*w*.66,y,z-.019,w*.28,h*.95,.026)
 }
 const sideWindow=(x:number,y:number,z:number,w:number,h:number)=>{
  const sign=Math.sign(x);box('dark',x,y,z,.028,h+.018,w+.024);box('glass',x+sign*.02,y,z,.016,h*.78,w*.72)
  box('trim',x+sign*.023,y-h*.56,z,.066,.035,w+.06);box('wood',x+sign*.029,y,z,.016,h,.015)
 }
 const door=(x:number,z:number,h:number,w:number)=>{
  box('dark',x,.065+h/2,z,w+.038,h+.025,.04)
  for(let i=0;i<5;i++)box('wood',x+(i-2)*w/5,.065+h/2,z+.026,w*.183,h*.94,.021)
  for(const s of [-1,1])box('trim',x+s*(w*.55),.065+h/2,z+.023,.037,h,.045)
  box('trim',x,.065+h+.02,z+.022,w+.12,.048,.065)
  box('iron',x+w*.29,.065+h*.47,z+.043,.022,.024,.018)
  box('paving',x,.032,z+.09,w+.14,.064,.15)
 }
 // Warm stone arches are built from separate voussoirs rather than
 // painted windows. The opening retains a dark recess and a real sill.
 const archedWindow=(x:number,y:number,z:number,w:number,h:number)=>{
  const r=w/2,sy=y+h-r
  box('dark',x,y+(h-r)/2,z,w,h-r,.021)
  const pos:number[]=[],uv:number[]=[]
  for(let k=0;k<12;k++){
   const a=Math.PI*k/12,b=Math.PI*(k+1)/12
   for(const q of [v(x,sy,z+.011),v(x+Math.cos(a)*r,sy+Math.sin(a)*r,z+.011),v(x+Math.cos(b)*r,sy+Math.sin(b)*r,z+.011)]){pos.push(q.x,q.y,q.z);uv.push(q.x,q.y)}
   const a0=(a+b)/2;box('trim',x+Math.cos(a0)*(r+.017),sy+Math.sin(a0)*(r+.017),z+.018,.038,(r+.017)*Math.PI/12*.95,.040,a0)
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();remember('dark',g)
  box('glass',x,y+(h-r)*.53,z+.016,w*.66,(h-r)*.80,.012)
  for(const side of [-1,1])box('trim',x+side*(r+.016),y+(h-r)/2,z+.016,.036,h-r,.040)
  box('wood',x,y+(h-r)*.53,z+.027,.016,(h-r)*.84,.018)
  box('trim',x,y-.017,z+.028,w+.09,.032,.069)
 }
 const winterCroft=kind==='Northern snow croft',winterHall=kind==='Northern timber hall',croft=kind==='Stone croft'||winterCroft,terrace=kind==='Honar terrace house',arcade=kind==='Honar arcaded hall',w=terrace?1.03:arcade?1.07:winterHall?.86:croft?.97:1.04,d=terrace?.93:arcade?1.04:winterHall?1.16:croft?.90:.87
 // Thin footings, visible masonry and differently proportioned roof profiles.
 box('stone',0,.034,0,w+.055,.068,d+.04)
 if(terrace){
  // Sandstone base, a true flat rooftop terrace with low parapets,
  // and an offset stairhouse. Preserve the south-facing door.
  box('stone',0,.29,0,w,.45,d);box('plaster',0,.525,0,w,.10,d)
  box('trim',0,.58,0,w+.055,.047,d+.055)
  box('paving',0,.612,0,w-.08,.035,d-.08)
  for(const side of [-1,1]){
   box('plaster',side*(w*.46),.68,0,.076,.13,d+.03)
   box('trim',side*(w*.46),.752,0,.105,.026,d+.048)
   box('plaster',0,.68,side*d*.47,w-.025,.13,.076)
   box('trim',0,.752,side*d*.47,w+.012,.026,.105)
  }
  box('plaster',-.27,.75,-.18,.40,.27,.35)
  box('trim',-.27,.89,-.18,.46,.039,.41)
  box('dark',-.27,.726,.002,.13,.19,.022)
  box('wood',-.27,.72,.017,.095,.16,.018)
  // Small timber pergola; airy terrace and a shaded entrance.
  for(const x of [.08,.40])for(const z of [-.24,.16])box('wood',x,.81,z,.035,.39,.035)
  for(const x of [.08,.40])box('wood',x,1.008,-.04,.038,.045,.49)
  for(let k=0;k<7;k++)box('wood',.24,1.04,-.24+k*.064,.37,.025,.027)
  door(-.21,d*.504,.31,.23);archedWindow(.23,.27,d*.507,.17,.21)
  for(const side of [-1,1])for(const z of [-.22,.24])sideWindow(side*w*.505,.32,z,.15,.19)
  backWindow(-.22,.34,-d*.505,.17,.18);backWindow(.23,.34,-d*.505,.17,.18)
  box('paving',.24,.037,d*.59,.36,.074,.18)
  for(const x of [.08,.40])box('wood',x,.31,d*.64,.033,.48,.037)
  box('wood',.24,.55,d*.59,.40,.034,.22)
  for(let k=0;k<6;k++)box('wood',.24,.572,d*.49+k*.039,.43,.022,.027)
 }else if(arcade){
  // A long single-storey market hall with deep colonnade and
  // broken terracotta silhouette, distinct from the tall lodge.
  const back=-.10,depth=.71
  box('stone',0,.265,back,w,.41,depth)
  box('plaster',0,.49,back,w,.065,depth)
  box('trim',0,.535,back,w+.045,.040,depth+.05)
  door(0,back+depth*.506,.30,.23)
  for(const x of [-.32,.32])archedWindow(x,.18,back+depth*.509,.16,.24)
  for(const side of [-1,1])sideWindow(side*w*.505,.32,-.13,.21,.20)
  backWindow(-.26,.30,back-depth*.505,.18,.19);backWindow(.26,.30,back-depth*.505,.18,.19)
  box('paving',0,.035,.405,w,.07,.31)
  for(const x of [-.47,-.155,.155,.47]){
   box('stone',x,.247,.47,.064,.38,.070)
   box('trim',x,.083,.47,.096,.045,.10)
   box('trim',x,.447,.47,.094,.045,.095)
  }
  for(let k=0;k<3;k++){
   const cx=(k-1)*.31,r=.155
   for(let j=0;j<9;j++){
    const a=Math.PI*(j+.5)/9
    box('trim',cx+Math.cos(a)*r,.447+Math.sin(a)*r,.47,.053,r*Math.PI/9*.98,.075,a)
   }
  }
  box('trim',0,.624,.45,w+.06,.044,.13)
  roof('warm roof',0,back,w+.12,depth+.13,.562,.32,.23)
  roof('warm roof',0,.39,w+.12,.33,.65,.10,.23)
  box('stone',.31,.76,-.25,.11,.25,.11);box('trim',.31,.90,-.25,.15,.04,.15);box('dark',.31,.925,-.25,.09,.01,.09)
 }else if(croft){
  box('stone',0,.28,0,w,.44,d);box('trim',0,.48,0,w+.035,.036,d+.035)
  door(-.24,d*.50,.29,.23);frontWindow(.22,.30,d*.505,.17,.18)
  sideWindow(w*.506,.29,.04,.17,.18);sideWindow(-w*.506,.30,.04,.15,.18)
  backWindow(-.17,.30,-d*.505,.17,.18);backWindow(.19,.30,-d*.505,.15,.16)
  for(const side of [-1,1])for(const z0 of [-d*.39,d*.39])box('trim',side*w*.48,.16,z0,.066,.22,.10)
  box('dark',0,.58,d*.54,.13,.075,.025)
  roof(winterCroft?'roof':'warm roof',0,0,w+.13,d+.13,.51,winterCroft?.44:.34,0,winterCroft)
  for(let i=0;i<5;i++)box('stone',-.32,.64+i*.035,-.18,.12,.035,.13)
  box('trim',-.32,.824,-.18,.16,.033,.17);box('dark',-.32,.844,-.18,.10,.012,.10)
 }else if(winterHall){
  // A long northern timber hall on a low stone sill. Stacked dark beams,
  // deep gable, end porch and multiple windows, not another stone tower.
  box('stone',0,.11,0,w,.15,d);box('trim',0,.188,0,w+.038,.035,d+.035)
  box('wood',0,.375,0,w,.37,d)
  for(let k=0;k<7;k++){
   const y=.205+k*.052
   for(const side of [-1,1]){
    box('wood',side*w*.505,y,0,.050,.046,d+.065)
    box('wood',0,y,side*d*.505,w+.067,.046,.050)
   }
  }
  for(const side of [-1,1])for(const z0 of [-d*.45,d*.45]){
   box('trim',side*w*.47,.12,z0,.070,.12,.095)
   box('wood',side*w*.505,.37,z0,.068,.38,.064)
  }
  door(0,d*.54,.31,.23)
  frontWindow(-.28,.36,d*.54,.13,.15,false);frontWindow(.28,.36,d*.54,.13,.15,false)
  for(const side of [-1,1])for(const z0 of [-.32,.22])sideWindow(side*w*.54,.37,z0,.19,.20)
  backWindow(-.19,.35,-d*.54,.15,.17);backWindow(.19,.35,-d*.54,.15,.17)
  roof('roof',0,0,w+.16,d+.16,.565,.35,0,true,'wood')
  // Timber door canopy and stone chimney break the long roof silhouette.
  for(const side of [-1,1])box('wood',side*.165,.20,d*.655,.038,.38,.048)
  box('wood',0,.385,d*.65,.39,.04,.23);box('roof',0,.412,d*.65,.43,.032,.25)
  box('stone',.235,.73,-.26,.12,.32,.14);box('trim',.235,.91,-.26,.16,.04,.18);box('dark',.235,.935,-.26,.10,.01,.10)
 }else{
  box('stone',0,.20,0,w,.30,d);box('trim',0,.36,0,w+.04,.045,d+.05)
  box('plaster',0,.52,0,w+.015,.295,d+.035)
  for(const s of [-1,1]){
   for(const xx of [-.46,0,.46])box('wood',xx*w,.52,s*(d*.52),.024,.30,.028)
   for(const yy of [.38,.66])box('wood',0,yy,s*d*.52,w+.03,.025,.028)
   for(const side of [-1,1])beam('wood',v(side*w*.46,.38,s*d*.532),v(side*w*.31,.66,s*d*.532),.026)
   for(const zz of [-.43,.43])box('wood',s*w*.51,.52,d*zz,.028,.30,.026)
   beam('wood',v(s*w*.49,.38,-d*.44),v(s*w*.49,.66,-d*.08),.026)
  }
  door(.24,d*.51,.26,.21);frontWindow(-.24,.52,d*.52,.18,.20,false);frontWindow(.24,.52,d*.52,.18,.20,false)
  frontWindow(-.24,.23,d*.505,.14,.12);sideWindow(w*.51,.52,.07,.18,.20)
  sideWindow(-w*.51,.52,.08,.18,.20);backWindow(-.22,.52,-d*.52,.17,.19);backWindow(.22,.52,-d*.52,.17,.19)
  backWindow(0,.22,-d*.505,.13,.15)
  for(const side of [-1,1])for(const z0 of [-d*.41,d*.41])box('trim',side*w*.49,.19,z0,.055,.26,.082)
  roof('roof',0,0,w+.12,d+.12,.685,.28,.29)
  box('stone',.24,.79,-.18,.105,.31,.12);box('trim',.24,.95,-.18,.155,.045,.16);box('dark',.24,.977,-.18,.087,.01,.09)
 }
 const parts:Part[]=[],bounds=new THREE.Box3()
 for(const [key,list] of groups){
  const material=materials.get(key);if(!material)throw Error('Missing matching district surface '+key)
  const expanded=list.map(g=>g.index?g.toNonIndexed():g);const geometry=mergeGeometries(expanded)!
  expanded.forEach(g=>{if(!list.includes(g))g.dispose()});list.forEach(g=>g.dispose());geometry.computeBoundingBox();bounds.union(geometry.boundingBox!);parts.push({geometry,material})
 }
 const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3())
 parts.forEach(p=>{p.geometry.translate(-center.x,-bounds.min.y,-center.z);p.geometry.computeBoundingSphere()})
 return {parts,size}
}
