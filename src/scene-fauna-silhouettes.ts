import * as THREE from 'three'
import {faunaProfiles,type LandFaunaSpecies} from './scene-fauna-motion'
import {animalModel as detailedAnimalSilhouette} from './scene-models'
/** Lightweight, species-specific silhouettes are visible while the rig loads.
 * Shared geometry/materials; no horse masquerading as a wolf or wild boar. */
const oval=new THREE.SphereGeometry(1,10,6),taper=new THREE.ConeGeometry(1,1,6),colors=new Map<string,THREE.MeshStandardMaterial>()
function mat(c:string){let m=colors.get(c);if(!m){m=new THREE.MeshStandardMaterial({color:c,roughness:1});colors.set(c,m)}return m}
function piece(g:THREE.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,cone=false,rx=0,rz=0){const m=new THREE.Mesh(cone?taper:oval,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.set(rx,0,rz);g.add(m);return m}
export function faunaSilhouette(s:LandFaunaSpecies,index:number){
 const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),tail=new THREE.Group();root.add(body,head,tail)
 const camel=s==='camel',bear=s==='bear',boar=s==='boar',cat=s==='snowcat',wolf=s==='wolf',deer=s==='stag'
 const animalColor=camel?'#b88854':bear?'#654731':boar?'#5d4d43':cat?'#b5b3a8':wolf?'#777c78':deer?'#9b754b':'#946d4d',dark=camel?'#8b673e':cat?'#64625b':bear?'#49372c':boar?'#3d352f':wolf?'#555b57':'#5e4534'
 const y=camel?.52:bear?.44:boar?.40:cat?.43:wolf?.46:.49,w=camel?.19:bear?.28:boar?.23:cat?.17:wolf?.16:.18,z=camel?.32:bear?.36:boar?.34:cat?.34:.31,leg=camel?.42:bear?.26:boar?.26:cat?.30:wolf?.33:.34
 piece(body,animalColor,0,y,0,w,.18,z)
 if(camel)piece(body,animalColor,0,y+.19,-.055,.155,.235,.20)
 if(bear)piece(body,animalColor,0,y+.095,z*.58,w*.86,.17,.19)
 if(boar)piece(body,dark,0,y+.14,.025,.12,.10,.29)
 head.position.set(0,y+.04,z*.76)
 if(camel){piece(head,animalColor,0,.14,.105,.075,.24,.08,false,-.44);piece(head,animalColor,0,.29,.19,.10,.075,.15);piece(head,dark,0,.27,.27,.08,.045,.075)}
 else {const hh=bear?.155:boar?.12:cat?.105:.116;piece(head,animalColor,0,.0,.062,hh,hh,.145);piece(head,dark,0,-.038,.17,bear?.083:boar?.077:.06,.055,boar?.13:.08)}
 for(const k of [-1,1]){
  const q=camel?.32:bear?.12:boar?.09:.105
  piece(head,animalColor,k*(camel?.07:bear?.117:.085),q,camel?.14:.0,.034,camel?.072:bear?.046:.085,.034,!bear,0,k*-.22)
  if(boar)piece(head,'#dac3a0',k*.068,-.063,.20,.016,.095,.014,true,.28,k*.30)
  if(deer&&index%3!==1)piece(head,dark,k*.07,.17,.0,.014,.17,.014,false,0,k*-.55)
 }
 tail.position.set(0,y+.04,-z*.87);piece(tail,dark,0,cat?-.052:-.09,cat?-.23:-.078,cat?.05:wolf?.046:.027,cat?.075:.16,cat?.29:.10,false,.62)
 const legs=[]
 for(let i=0;i<4;i++){
  const sign=i%2===0?-1:1,front=i<2,pivot=new THREE.Group(),shin=new THREE.Group();pivot.position.set(sign*w*.66,y-.058,front?z*.63:-z*.65);root.add(pivot)
  const thickness=bear?.078:boar?.053:cat?.043:camel?.037:.047
  piece(pivot,animalColor,0,-leg*.25,0,thickness,leg*.33,thickness);shin.position.set(0,-leg*.53,0);pivot.add(shin);piece(shin,dark,0,-leg*.24,0,thickness*.76,leg*.29,thickness*.80);legs.push({pivot,shin})
 }
 root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root),h=box.max.y-box.min.y,scale=faunaProfiles[s].height/h
 const inner=new THREE.Group();while(root.children.length)inner.add(root.children[0]);inner.scale.setScalar(scale);inner.position.y=-box.min.y*scale;root.add(inner);root.userData.atlasScale=1;root.userData.nominalMapHeight=faunaProfiles[s].height
 function animate(t:number,phase=0){const a=t*5.7+phase;head.rotation.x=Math.sin(a*2+.3)*(camel?.025:bear?.055:.042);tail.rotation.y=Math.sin(a*.6)*.20;body.scale.y=1+.012*Math.sin(a*2)}
 return {root,legs,tail,animate}
}

/** Preserve the original, anatomically detailed horse/stag far silhouettes.
 * Normalize at their shared wrapper, never individual articulated parts.
 * This grounds hooves and avoids a size jump at the rigged LOD switch. */
export function faunaMapFallback(s:LandFaunaSpecies,index:number){
 if(s!=='horse'&&s!=='stag')return faunaSilhouette(s,index)
 const model=detailedAnimalSilhouette(s==='stag',index),root=new THREE.Group()
 model.root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model.root),scale=faunaProfiles[s].height/(box.max.y-box.min.y)
 model.root.scale.setScalar(scale);model.root.position.y=-box.min.y*scale;root.add(model.root)
 root.userData.nominalMapHeight=faunaProfiles[s].height;root.userData.atlasScale=1
 return {...model,root}
}
