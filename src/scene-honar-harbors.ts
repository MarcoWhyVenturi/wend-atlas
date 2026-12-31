import {hvellaQuayBearing,hvellaQuayLength} from './hvella-layout'
import {revirriumQuayBearing} from './revirrium-layout'
import {ulgentonQuayBearing} from './ulgenton-layout'
import * as THREE from 'three'
type Options={width:number;height:number;land:(x:number,y:number)=>boolean;elevation:(x:number,y:number)=>number;anchor:(x:number,y:number,id?:string)=>{x:number;y:number};places:{id:string;xy:number[]}[]}
type View={x:number;y:number;zoom:number}
const tau=2*Math.PI
/** Actual pier structures are placed against the registered land/sea mask,
 * not as wooden deck pieces glued to a town miniature on dry land. */
export function createHonarHarbors(o:Options){
 const group=new THREE.Group();group.name='Honar · shoreline-registered timber quays'
 const W=o.width,H=o.height,wood=new THREE.MeshStandardMaterial({color:'#78543c',roughness:.94}),endwood=new THREE.MeshStandardMaterial({color:'#9a7755',roughness:.92}),stone=new THREE.MeshStandardMaterial({color:'#b49a76',roughness:1}),dark=new THREE.MeshStandardMaterial({color:'#5a4936',roughness:.98}),iron=new THREE.MeshStandardMaterial({color:'#605951',roughness:.78,metalness:.30})
 const mats=[wood,endwood,stone,dark,iron],box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(1,1,1,10),rope=new THREE.TorusGeometry(1,.16,5,13),geo:THREE.BufferGeometry[]=[box,cylinder,rope]
 const at=(x:number,z:number)=>({x:x/W+.5,y:z/H+.5}),ground=(x:number,z:number)=>{const p=at(x,z);return o.elevation(p.x,p.y)},isLand=(x:number,z:number)=>{const p=at(x,z);return o.land(p.x,p.y)}
 const data:{id:string;model:THREE.Group;x:number;y:number;piers:number;walks:number}[]=[]
 function mesh(g:THREE.Group,geometry:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,ry=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);return m}
 function edge(cx:number,cz:number,angle:number){const dx=Math.sin(angle),dz=Math.cos(angle);let last=0;for(let r=.06;r<3.2;r+=.055){if(!isLand(cx+dx*r,cz+dz*r)){let lo=last,hi=r;for(let j=0;j<7;j++){const m=(lo+hi)/2;if(isLand(cx+dx*m,cz+dz*m))lo=m;else hi=m}return (lo+hi)/2}last=r}return 99}
 for(const place of o.places.filter(p=>p.id==='psd-180'||p.id==='psd-182'||p.id==='psd-164')){
  const a=o.anchor(place.xy[0],place.xy[1],place.id),cx=(a.x-.5)*W,cz=(a.y-.5)*H;let d=99,angle=0
  for(let n=0;n<72;n++){const t=n*tau/72,r=edge(cx,cz,t);if(r<d){d=r;angle=t}}
  // Ulgenton has its open-water merchant quay west of the native glyph.
  // Do not accidentally choose the narrower eastern inlet just because it
  // is a few pixels closer to the city graphic.
  if(place.id==='psd-182'){angle=THREE.MathUtils.degToRad(ulgentonQuayBearing);d=edge(cx,cz,angle)}
  if(place.id==='psd-180'){angle=THREE.MathUtils.degToRad(hvellaQuayBearing);d=edge(cx,cz,angle)}
  if(place.id==='psd-164'){angle=THREE.MathUtils.degToRad(revirriumQuayBearing);d=edge(cx,cz,angle)}
  if(d>3.1)continue
  const port=new THREE.Group();port.name=place.id==='psd-164'?'Revirrium – surveyed former-capital quays':place.id==='psd-180'?'Hvella · shoreline jetties':'Ulgenton · fortified stone quay';port.position.set(cx,0,cz);port.rotation.y=angle;group.add(port)
  const dx=Math.sin(angle),dz=Math.cos(angle),tx=Math.cos(angle),tz=-Math.sin(angle),from=(x:number,z:number)=>[cx+tx*x+dx*z,cz+tz*x+dz*z] as const
  const fullQuay=place.id==='psd-182'||place.id==='psd-164',linkedQuay=fullQuay||place.id==='psd-180',slots=place.id==='psd-164'?[-.23,0,.23]:place.id==='psd-182'?[-.34,0,.34]:[-.19,.19];let built=0,walks=0;const launches:{x:number;z:number}[]=[]
  for(let n=0;n<slots.length;n++){const x=slots[n],p=from(x,0);let shoreline=edge(p[0],p[1],angle);if(shoreline>3.0)continue
   const landward=from(x,shoreline-.11),seaward=from(x,shoreline+.34);
   if(!isLand(landward[0],landward[1])||isLand(seaward[0],seaward[1]))continue
   if(linkedQuay&&[-1,1].some(side=>{const offset=side*(fullQuay?.095:.075),land=from(x+offset,shoreline-.11),sea=from(x+offset,shoreline+(fullQuay?.48:hvellaQuayLength-.04));return !isLand(...land)||isLand(...sea)}))continue
   const h=Math.max(.076,Math.min(.17,ground(landward[0],landward[1])+.02)),width=fullQuay?.19:.15,length=fullQuay?.54:hvellaQuayLength,deckStart=shoreline-.09,deckEnd=shoreline+length,deckCenter=(deckStart+deckEnd)/2
   // Stone launch step follows the shore. Timber supported by actual piles
   // descends to the water, with individual plank seams and edge guards.
   mesh(port,box,stone,x,h*.5,shoreline-.11,width+.09,h+.025,.22)
   for(let t=0;t<14;t++){const z=deckStart+(deckEnd-deckStart)*(t+.5)/14;mesh(port,box,t%3===0?endwood:wood,x,h,z,width,.019,(deckEnd-deckStart)/14-.002)}
   for(const s of [-1,1]){mesh(port,box,dark,x+s*(width*.5-.014),h-.022,deckCenter,.028,.037,deckEnd-deckStart+.014)
    for(let j=0;j<4;j++){const z=deckStart+.06+j*(deckEnd-deckStart-.09)/3;mesh(port,cylinder,dark,x+s*(width*.5-.015),h*.45,z,.014,h+.11,.014);mesh(port,cylinder,endwood,x+s*(width*.5-.015),h+.053,z,.018,.032,.018)
     if(j===3){const r=mesh(port,rope,iron,x+s*width*.44,h+.06,z,.017,.017,.017);r.rotation.x=Math.PI/2}}
   }
   mesh(port,box,dark,x,h+.037,deckStart+.04,.058,.059,.051,angle*.4);for(const s of [-1,1])mesh(port,box,endwood,x+s*.024,h+.039,deckStart+.04,.009,.065,.060)
   built++;launches.push({x,z:shoreline-.135})
  }
  // An actual shore-following path connects the western launch steps.
  // Every sampled strip corner must remain on the native dry coast.
  if(linkedQuay)for(let i=1;i<launches.length;i++){
    const a=launches[i-1],b=launches[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),n=Math.ceil(len/.025),nx=dz/len*.035,nz=-dx/len*.035
    const at=(t:number,side:number)=>{const x=a.x+dx*t+nx*side,z=a.z+dz*t+nz*side,w=from(x,z);return {x,z,y:ground(...w)+.014,dry:isLand(...w)}}
    let clear=true;for(let j=0;j<=n;j++)for(const side of [-1,0,1])if(!at(j/n,side).dry)clear=false;if(!clear)continue
    const positions:number[]=[];const v=(p:ReturnType<typeof at>)=>[p.x,p.y,p.z]
    for(let j=0;j<n;j++){const l=at(j/n,-1),r=at(j/n,1),ll=at((j+1)/n,-1),rr=at((j+1)/n,1);positions.push(...v(l),...v(ll),...v(rr),...v(l),...v(rr),...v(r))}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();geo.push(g);const path=new THREE.Mesh(g,stone);path.name=place.id==='psd-164'?'Revirrium dry waterfront walkway':place.id==='psd-180'?'Hvella dry waterfront walkway':'Ulgenton dry waterfront walkway';path.receiveShadow=true;port.add(path);walks++
  }
  if(built)data.push({id:place.id,model:port,x:a.x,y:a.y,piers:built,walks});else port.removeFromParent()
 }
 return {group,get visibleWalks(){return data.filter(d=>d.id!=='psd-164'&&d.model.visible&&group.visible).reduce((n,d)=>n+d.walks,0)},get visibleRevirriumPiers(){return data.filter(d=>d.id==='psd-164'&&d.model.visible&&group.visible).reduce((n,d)=>n+d.piers,0)},get visibleRevirriumWalks(){return data.filter(d=>d.id==='psd-164'&&d.model.visible&&group.visible).reduce((n,d)=>n+d.walks,0)},update(view:View,enabled:boolean){group.visible=enabled&&view.zoom>=6;let count=0;for(const d of data){d.model.visible=group.visible&&Math.abs(d.x-view.x)<.9/view.zoom+.025&&Math.abs(d.y-view.y)<1.2/view.zoom+.035;if(d.model.visible&&d.id!=='psd-164')count+=d.piers}return count},dispose(){group.removeFromParent();geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());group.clear()}}
}
