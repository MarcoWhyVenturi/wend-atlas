import * as THREE from 'three'
type Climate={dry:number;ash:number;cold:number}
type Point={x:number;y:number;zoom:number}
type Options={width:number;height:number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>string;climate?:(x:number,y:number)=>Climate;riverBank?:(x:number,y:number)=>number;shoreBank?:(x:number,y:number)=>number;freshwaterBank?:(x:number,y:number)=>number;roadDistance?:(x:number,y:number)=>number;clearSurface?:(x:number,y:number)=>boolean;urbanGround?:(x:number,y:number)=>boolean;excluded:[number,number][]}
const TAU=Math.PI*2
const rng=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
const color=(c:string)=>new THREE.Color(c)
export function isHonarArid(x:number,y:number,c:Climate){return x>.105&&x<.275&&y>.645&&y<.95&&c.dry>.43&&c.ash<.28&&c.cold<.28}
class MeshBuilder{
 positions:number[]=[];colors:number[]=[];normals:number[]=[]
 tri(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,t:THREE.Color,shade=1,normals?:THREE.Vector3[]){
  const face=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  for(const [i,p] of [a,b,c].entries()){this.positions.push(p.x,p.y,p.z);this.colors.push(t.r*shade,t.g*shade,t.b*shade);const n=normals?.[i]??face;this.normals.push(n.x,n.y,n.z)}
 }
 add(g:THREE.BufferGeometry,c:THREE.Color){const a=g.getAttribute('position'),n=g.getAttribute('normal'),index=g.getIndex();for(let i=0;i<(index?.count??a.count);i+=3){const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k),points=ids.map(j=>v(a.getX(j),a.getY(j),a.getZ(j))),normals=n?ids.map(j=>v(n.getX(j),n.getY(j),n.getZ(j))):undefined;this.tri(points[0],points[1],points[2],c,.94+.065*Math.sin(i*1.79),normals)}g.dispose()}
 tube(points:THREE.Vector3[],r0:number,r1:number,n:number,c:THREE.Color,rib=0,profile?:(t:number)=>number){
  const rows:THREE.Vector3[][]=[];
  const directions=points.map((p,j)=>points[Math.min(j+1,points.length-1)].clone().sub(points[Math.max(0,j-1)]).normalize());
  for(let j=0;j<points.length;j++){const p=points[j],t=j/(points.length-1),d=directions[j],reference=Math.abs(d.z)>.94?v(1,0,0):v(0,0,1),side=reference.cross(d).normalize(),up=d.clone().cross(side).normalize(),rad=profile?.(t)??THREE.MathUtils.lerp(r0,r1,t);
   rows.push(Array.from({length:n},(_,i)=>{const a=i*TAU/n,r=rad*(1+rib*(i%2===0?1:-1));return p.clone().addScaledVector(side,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r)}))}
  const normals=rows.map((row,j)=>row.map((p,i)=>{const tangent=row[(i+1)%n].clone().sub(row[(i+n-1)%n]),axial=rows[Math.min(j+1,rows.length-1)][i].clone().sub(rows[Math.max(0,j-1)][i]),normal=tangent.cross(axial).normalize();if(normal.dot(p.clone().sub(points[j]))<0)normal.negate();return normal}));
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=rows[j][i],b=rows[j][k],d=rows[j+1][i],e=rows[j+1][k],s=.93+.075*Math.sin(i*TAU/n+.8)+.025*Math.sin(j*2.17);this.tri(a,b,d,c,s,[normals[j][i],normals[j][k],normals[j+1][i]]);this.tri(b,e,d,c,s,[normals[j][k],normals[j+1][k],normals[j+1][i]])}
  for(let i=0;i<n;i++){const k=(i+1)%n,down=directions[0].clone().negate(),up=directions.at(-1)!;this.tri(points[0],rows[0][k],rows[0][i],c,.94,[down,down,down]);const j=rows.length-1;this.tri(points[j],rows[j][i],rows[j][k],c,1.02,[up,up,up])}
 }
 geometry(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.normals,3));g.computeBoundingSphere();return g}
}
/** Pinnae have their own curved, folded lance surface and individual tapered
 * tips. The native tree has a true 3D trunk, frond skeleton and fruit clusters. */
function palm(seed:number,near:boolean){
 const r=rng(seed),b=new MeshBuilder(),stem=color('#8a7152'),scar=color('#967d56'),green=['#3d5934','#536d35','#627c3f','#344f30','#788947'].map(color),dried=color('#a1874f');
 const lean=.07+r()*.09,height=.88+r()*.10,root=(t:number)=>v(lean*t*t,height*t,Math.sin(t*2.7)*.035);
 b.tube(Array.from({length:near?25:9},(_,i)=>root(i/(near?24:8))),.064,.035,near?16:8,stem,.035,t=>.038+.022*(1-t)+.008*Math.exp(-t*12));
 if(near){
  // Stagger old leaf bases around the spiral stem instead of perfect rings.
  for(let j=0;j<62;j++){const t=.035+(j/62)*.91,p=root(t),a=j*2.399,dir=v(Math.cos(a),0,Math.sin(a)),side=v(-Math.sin(a),0,Math.cos(a)),rad=.038+.022*(1-t),base=p.clone().addScaledVector(dir,rad+.001),mid=base.clone().addScaledVector(dir,.009).add(v(0,.013,0)),left=base.clone().addScaledVector(side,.021*(1-.25*t)).add(v(0,.009,0)),right=base.clone().addScaledVector(side,-.021*(1-.25*t)).add(v(0,.009,0)),top=base.clone().add(v(0,.036,0));b.tri(base,left,mid,scar,.82);b.tri(base,mid,right,scar,.96);b.tri(mid,left,top,scar,1.09);b.tri(mid,top,right,scar,.95)}
 }
 const apex=root(1),num=near?20:11;
 for(let j=0;j<num;j++){
  const a=j*2.399+r()*.26,dir=v(Math.cos(a),0,Math.sin(a)),side=v(-Math.sin(a),0,Math.cos(a)),mature=j<num-5,len=(mature?.45:.32)+r()*.15,arc=(mature?.17:.26)+r()*.085,droop=(mature?.24:.065)+r()*.15,tint=green[j%green.length];
  const spine=(t:number)=>apex.clone().addScaledVector(dir,len*t).add(v(0,arc*Math.sin(Math.PI*t)-droop*t*t,0));
  b.tube(Array.from({length:near?12:7},(_,i)=>spine(i/(near?11:6))),.012,.0015,near?5:3,tint);
  const kMax=near?20:9;
  for(let k=1;k<=kMax;k++){const t=k/(kMax+1),start=spine(t),reach=(.052+.119*Math.sin(t*Math.PI))*(1-.41*t),forward=dir.clone().multiplyScalar(len*(.09+.052*r()));
   for(const sign of [-1,1]){
    const tip=start.clone().addScaledVector(side,sign*reach).add(forward).add(v(0,-reach*(.25+r()*.25),0)),across=tip.clone().sub(start).normalize().cross(v(0,1,0)).normalize();
    const rows:THREE.Vector3[][]=[];const count=near?4:2;
    for(let m=0;m<=count;m++){const u=m/count,center=start.clone().lerp(tip,u).add(v(0,.021*Math.sin(u*Math.PI),0)),width=(near?.017:.020)*Math.pow(Math.sin(u*Math.PI),.80)*(1-u*.30);rows.push([center.clone().addScaledVector(across,width),center.clone().add(v(0,width*.32,0)),center.clone().addScaledVector(across,-width)])}
    for(let m=0;m<count;m++){const a=rows[m],z=rows[m+1];b.tri(a[0],z[0],a[1],tint,.88);b.tri(a[1],z[0],z[1],tint,1.07);b.tri(a[1],z[1],a[2],tint,.77);b.tri(a[2],z[1],z[2],tint,.86)}
   }
  }
 }
 if(near){
  // A few dry retained fronds hang beneath the green living crown.
  for(let j=0;j<4;j++){const a=j*TAU/4+r()*.22,dir=v(Math.cos(a),0,Math.sin(a)),side=v(-Math.sin(a),0,Math.cos(a)),p=apex.clone().addScaledVector(dir,.035),q=p.clone().addScaledVector(dir,.18).add(v(0,-.21,0));b.tube([p,p.clone().lerp(q,.5).add(v(0,.025,0)),q],.009,.002,5,dried);for(let i=1;i<8;i++){const u=i/9,c=p.clone().lerp(q,u);for(const s of [-1,1]){const tip=c.clone().addScaledVector(side,s*.059*(1-u*.5)).add(v(0,-.035,0));b.tri(c,c.clone().addScaledVector(dir,.012),tip,dried,.91)}}}
  const fruit=color('#a87a3e');for(let j=0;j<4;j++){const a=j*TAU/4+r()*.29,dir=v(Math.cos(a),0,Math.sin(a));for(let i=0;i<8;i++){const p=apex.clone().addScaledVector(dir,.04+i*.004).add(v(0,-.046-i*.012,0)),g=new THREE.SphereGeometry(.016+r()*.004,6,4);g.scale(.82,1.32,.84);g.translate(p.x+(r()-.5)*.029,p.y,p.z+(r()-.5)*.029);b.add(g,fruit)}}
 }
 return b.geometry()
}
function cactus(seed:number,near:boolean,barrel=false){
 const r=rng(seed),b=new MeshBuilder(),tint=color(barrel?'#8b965b':'#69875a'),spine=color('#d1be87'),bud=color('#9c9a68'),n=near?24:12;
 function areole(p:THREE.Vector3,dir:THREE.Vector3,size=.004){const g=new THREE.SphereGeometry(size,5,3);g.translate(p.x,p.y,p.z);b.add(g,bud);for(const s of [-1,1]){const side=v(-dir.z,0,dir.x),tip=p.clone().addScaledVector(dir,size*3.2).addScaledVector(side,s*size*1.6).add(v(0,size*.8,0));b.tri(p,p.clone().add(v(0,size*.8,0)),tip,spine,1.02)}}
 if(barrel){
  const body=new THREE.SphereGeometry(1,near?48:24,near?20:10),p=body.getAttribute('position'),w=.142+r()*.03,h=.165+r()*.035;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),rib=1+.115*Math.cos(a*12);p.setXYZ(i,x*w*rib,Math.max(0,(y+.84)*h),z*w*rib)}body.computeVertexNormals();b.add(body,tint);
  if(near)for(let k=0;k<12;k++)for(let j=1;j<=5;j++){const a=k*TAU/12,lat=-.18+j*.23,cs=Math.sqrt(Math.max(0,1-lat*lat)),dir=v(Math.cos(a),0,Math.sin(a)),p=v(dir.x*w*1.115*cs,(lat+.84)*h,dir.z*w*1.115*cs);areole(p,dir,.0034)}
 }else{
  const h=.65+r()*.18,bend=(r()-.5)*.07,root=(t:number)=>v(bend*t*t,h*t,.023*Math.sin(t*2.1));
  const profile=(t:number)=>.064*(1-.19*t)*Math.sqrt(Math.max(.00045,1-Math.pow(Math.max(0,(t-.87)/.13),2)));
  b.tube(Array.from({length:near?23:10},(_,i)=>root(i/(near?22:9))),.064,.049,n,tint,.125,profile);
  if(near)for(let i=1;i<10;i++){const t=.08+i*.079,p=root(t),radius=profile(t)*1.125;for(let k=0;k<8;k++){const a=k*TAU/8,dir=v(Math.cos(a),0,Math.sin(a));areole(p.clone().addScaledVector(dir,radius),dir,.0036)}}
  const arms=seed%2?2:3;for(let j=0;j<arms;j++){
   const a=j*TAU/arms+.42+r()*.25,dir=v(Math.cos(a),0,Math.sin(a)),y=.22+j*.09+r()*.032,p=root(y/h),reach=.13+r()*.057,rise=.21+r()*.095;
   const curve=new THREE.CatmullRomCurve3([p,p.clone().addScaledVector(dir,reach*.56).add(v(0,.022,0)),p.clone().addScaledVector(dir,reach*.94).add(v(0,rise*.30,0)),p.clone().addScaledVector(dir,reach).add(v(0,rise,0))]);
   const armRad=(t:number)=>.047*(1-.23*t)*Math.sqrt(Math.max(.00045,1-Math.pow(Math.max(0,(t-.84)/.16),2)));
   b.tube(curve.getPoints(near?16:7),.047,.035,n,tint,.125,armRad);
   if(near)for(let i=2;i<7;i++){const t=i/8,c=curve.getPoint(t),up=curve.getTangent(t),side=v(0,0,1).cross(up).normalize(),other=up.clone().cross(side).normalize();for(let k=0;k<4;k++){const a=k*TAU/4,dir=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a));areole(c.clone().addScaledVector(dir,armRad(t)*1.12),dir,.0032)}}
  }
 }
 return b.geometry()
}

/** A second desert succulent silhouette: flat prickly-pear pads, not another
 * recolored column or sphere. Individual areoles are visible only near. */
function pricklyPear(seed:number,near:boolean){
 const r=rng(seed),b=new MeshBuilder(),tint=color('#82936b'),bud=color('#b7b98b');
 const pad=(center:THREE.Vector3,w:number,h:number,depth:number,yaw:number,tilt:number)=>{
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(.06,yaw,tilt,'YXZ')),g=new THREE.SphereGeometry(1,near?18:10,near?12:6);g.scale(w,h,depth);g.applyQuaternion(q);g.translate(center.x,center.y,center.z);b.add(g,tint);
  if(near)for(let i=0;i<3;i++)for(let j=0;j<5;j++){
   const xx=(i-1)*w*.51,yy=(-.66+j*.33)*h,z=depth*Math.sqrt(Math.max(0,1-(xx/w)**2-(yy/h)**2));
   for(const s of [-1,1]){const p=v(xx,yy,s*z).applyQuaternion(q).add(center),g=new THREE.SphereGeometry(.0035,5,3);g.translate(p.x,p.y,p.z);b.add(g,bud)}
  }
 };
 const yaw=r()*TAU;
 pad(v(0,.12,0),.075,.132,.025,yaw,.07);
 for(const s of [-1,1]){
  const dir=v(Math.cos(yaw),0,-Math.sin(yaw)),c=v(0,.255,0).addScaledVector(dir,s*.071);
  pad(c,.065,.117,.021,yaw+s*.22,-s*.35);
  if(r()>.27)pad(c.clone().addScaledVector(dir,s*.056).add(v(0,.15,0)),.047,.084,.016,yaw+s*.4,-s*.43)
 }
 return b.geometry()
}
/** Agave / aloe-type dry rosette: heavy folded succulent leaves in distinct
 * bluish olive planes. No additional geography or vegetation placements. */
function desertRosette(seed:number,near:boolean){
 const r=rng(seed),b=new MeshBuilder(),palette=['#526b55','#697b58','#47634d','#79835a'].map(color),n=near?14:8;
 for(let i=0;i<n;i++){
  const angle=i*2.399+r()*.20,dir=v(Math.cos(angle),0,Math.sin(angle)),side=v(-Math.sin(angle),0,Math.cos(angle)),len=.17+r()*.14,h=.085+r()*.14,outer=i<n*.6,tint=palette[i%palette.length],steps=near?6:3,rows:THREE.Vector3[][]=[];
  for(let j=0;j<=steps;j++){const t=j/steps,center=dir.clone().multiplyScalar(len*t).add(v(0,.013+h*Math.sin(t*Math.PI*.62)+(outer?-.054:.055)*t,0)),w=.036*Math.pow(Math.sin(t*Math.PI),.70)*(1-t*.29);
   rows.push([center.clone().addScaledVector(side,w),center.clone().add(v(0,w*.30,0)),center.clone().addScaledVector(side,-w),center.clone().add(v(0,-w*.18,0))])
  }
  for(let j=0;j<rows.length-1;j++){const a=rows[j],c=rows[j+1];for(let m=0;m<4;m++){const k=(m+1)%4;b.tri(a[m],c[m],a[k],tint,m<2?1.03:.82);b.tri(a[k],c[m],c[k],tint,m<2?.95:.85)}}
 }
 return b.geometry()
}

function scrub(seed:number,near:boolean){const r=rng(seed),b=new MeshBuilder(),wood=color('#8b7653'),leaf=color('#7b8754');for(let j=0;j<(near?9:6);j++){const a=j*2.399,reach=.12+r()*.11,h=.11+r()*.12,tip=v(Math.cos(a)*reach,h,Math.sin(a)*reach);b.tube([v(0,0,0),tip.clone().multiplyScalar(.6),tip],.012,.003,4,wood);for(let k=0;k<(near?5:2);k++){const p=tip.clone().multiplyScalar(.46+.53*k/5),q=p.clone().add(v(Math.cos(a+.8)*.07,.043,Math.sin(a+.8)*.07));b.tri(p,q,p.clone().add(v(-Math.sin(a)*.025,.032,Math.cos(a)*.025)),leaf)}}return b.geometry()}
/** Native reedbed for an existing fresh-water shoreline, not dry scrub. */
function oasisReeds(seed:number,near:boolean){
 const r=rng(seed),b=new MeshBuilder(),green=color('#667b42'),young=color('#879357'),brown=color('#9a7848'),count=near?12:6;
 for(let i=0;i<count;i++){
  const a=i*2.399+r()*.31,dir=v(Math.cos(a),0,Math.sin(a)),side=v(-Math.sin(a),0,Math.cos(a)),off=dir.clone().multiplyScalar(.027+r()*.04),h=.20+r()*.17,tip=off.clone().addScaledVector(dir,.028+r()*.027).add(v(0,h,0));
  b.tube([off,off.clone().lerp(tip,.45),tip],.0045,.002,4,green);
  for(let j=0;j<(near?3:2);j++){const t=.24+j*.17,p=off.clone().lerp(tip,t),s=j%2?1:-1,end=p.clone().addScaledVector(side,s*(.043+r()*.045)).addScaledVector(dir,.021).add(v(0,.065+r()*.044,0)),mid=p.clone().lerp(end,.48).add(v(0,.018,0)),wide=dir.clone().multiplyScalar(.012);b.tri(p,mid.clone().add(wide),mid,young,.89);b.tri(mid,mid.clone().add(wide),end,young,1.05);b.tri(p,mid,mid.clone().sub(wide),green,.86);b.tri(mid,end,mid.clone().sub(wide),green,.95)}
  if(i%3===0){const top=new THREE.CapsuleGeometry(.006,.034,3,5);top.translate(tip.x,tip.y+.012,tip.z);b.add(top,brown)}
 }
 return b.geometry()
}
export function createHonarVegetation(o:Options){
 const group=new THREE.Group();group.name='Honar · native desert date palms, cacti and dry scrub';const random=rng(684177),dummy=new THREE.Object3D(),time={value:0},mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide})
 mat.onBeforeCompile=s=>{s.uniforms.honarWind=time;s.vertexShader='uniform float honarWind;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float phase=instanceMatrix[3].x*1.3+instanceMatrix[3].z*.9;
 transformed.x+=sin(honarWind*1.3+phase)*pow(max(0.,position.y-.55),2.)*.08;
 #endif`)}
 const models=[(near:boolean)=>palm(2214,near),(near:boolean)=>palm(94821,near),(near:boolean)=>cactus(627,near),(near:boolean)=>cactus(147,near,true),(near:boolean)=>scrub(9332,near),(near:boolean)=>oasisReeds(1388,near),(near:boolean)=>palm(23321,near)]
 const alternate=[(near:boolean)=>palm(7817,near),(near:boolean)=>palm(19413,near),(near:boolean)=>cactus(842,near),(near:boolean)=>pricklyPear(254,near),(near:boolean)=>desertRosette(13792,near),(near:boolean)=>oasisReeds(9247,near),(near:boolean)=>palm(92214,near)];const geos=models.map((make,i)=>[make,alternate[i]].map(build=>({far:build(false),near:build(true)})));type Plant={x:number;y:number;s:number;angle:number};const tiles=new Map<string,Plant[]>(),counts=[0,0,0,0,0,0,0];const W=o.width,H=o.height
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
 // Vatuno is an actual enclosed body of water in the original mask.
 // Add modest date groves and reeds only at verified freshwater banks;
 // no new lakes, roads, forest symbols or settlement coordinates.
 const lake={x:.16455078125,y:.7450980392156863},oasisRng=rng(171992),occupied=[...tiles.values()].flat().filter(p=>Math.hypot((p.x-lake.x)*W,(p.y-lake.y)*H)<4.0);
 for(let j=0;j<3700&&(counts[5]<44||counts[6]<27);j++){
  const angle=oasisRng()*TAU,rad=.68+oasisRng()*2.72,x=lake.x+Math.cos(angle)*rad/W,y=lake.y+Math.sin(angle)*rad/H,c=o.climate?.(x,y)??{dry:0,ash:0,cold:0};
  const fresh=o.freshwaterBank?.(x,y)??99,shore=o.shoreBank?.(x,y)??99,road=o.roadDistance?.(x,y)??99;
  if(x<.105||x>.275||y<.64||y>.86||o.region(x,y)==='sea'||c.dry<.20||c.ash>.25||c.cold>.28||fresh<.075||fresh>.57||shore<.07||road<.20||o.elevation(x,y)>1.05||o.clearSurface?.(x,y)||o.urbanGround?.(x,y)||o.excluded.some(([a,b])=>Math.hypot((a-x)*W,(b-y)*H)<.67))continue;
  const d=.065,slope=Math.hypot((o.elevation(x+d/W,y)-o.elevation(x-d/W,y))/(2*d),(o.elevation(x,y+d/H)-o.elevation(x,y-d/H))/(2*d));if(slope>.47)continue;
  const kind=fresh<.23&&counts[5]<44?5:6;if(kind===6&&(counts[6]>=27||fresh<.16))continue;
  if(occupied.some(p=>Math.hypot((x-p.x)*W,(y-p.y)*H)<(kind===5?.105:.22)))continue;
  const plant={x,y,s:kind===5?.24+oasisRng()*.15:.40+oasisRng()*.20,angle:oasisRng()*TAU},key=Math.floor(x*28)+','+Math.floor(y*16)+','+kind,b=tiles.get(key)??[];
  b.push(plant);tiles.set(key,b);occupied.push(plant);counts[kind]++;
 }
 const batches:{mesh:THREE.InstancedMesh;kind:number;variant:number;cx:number;cy:number;near:boolean}[]=[]
 for(const [key,plants] of tiles){const [tx,ty,kind]=key.split(',').map(Number),variant=(tx*13+ty*7+kind)%2,mesh=new THREE.InstancedMesh(geos[kind][variant].far,mat,plants.length);mesh.name=['Date palm · arching fronds','Date palm · broad crown','Ribbed cactus · branched','Ribbed cactus · barrel','Drought scrub','Freshwater reedbed','Vatuno date palm'][kind];plants.forEach((p,i)=>{dummy.position.set((p.x-.5)*W,o.elevation(p.x,p.y)+.003,(p.y-.5)*H);dummy.rotation.set(0,p.angle,0);dummy.scale.setScalar(p.s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);batches.push({mesh,kind,variant,cx:(tx+.5)/28,cy:(ty+.5)/16,near:false})}
 return {group,counts,update(t:number,view:Point,enabled:boolean,quality:number){time.value=t;group.visible=enabled;const visible=[0,0,0,0,0,0,0];for(const b of batches){b.mesh.visible=enabled&&view.zoom>=3.5&&(b.kind<2||b.kind===6||view.zoom>=7)&&Math.abs(b.cx-view.x)<.8/view.zoom+.05&&Math.abs(b.cy-view.y)<1/view.zoom+.075;const near=b.mesh.visible&&view.zoom>=15&&quality>=.75;if(near!==b.near){b.mesh.geometry=near?geos[b.kind][b.variant].near:geos[b.kind][b.variant].far;b.near=near}b.mesh.castShadow=near&&(b.kind<4||b.kind===6);if(b.mesh.visible)visible[b.kind]+=b.mesh.count}return {palms:visible[0]+visible[1]+visible[6],cacti:visible[2]+visible[3],scrub:visible[4],oasisReeds:visible[5],oasisPalms:visible[6]}},dispose(){for(const b of batches)b.mesh.dispose();geos.flat().forEach(g=>{g.far.dispose();g.near.dispose()});mat.dispose();group.removeFromParent()}}
}
