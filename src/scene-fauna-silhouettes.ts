import * as THREE from 'three'
import {faunaProfiles,type LandFaunaSpecies} from './scene-fauna-motion'
import {animalModel as detailedAnimalSilhouette} from './scene-models'
/** Lightweight, species-specific silhouettes are visible while the rig loads.
 * Shared geometry/materials; no horse masquerading as a wolf or wild boar. */
const oval=new THREE.SphereGeometry(1,10,6),taper=new THREE.ConeGeometry(1,1,6),colors=new Map<string,THREE.MeshStandardMaterial>()
function mat(c:string){let m=colors.get(c);if(!m){m=new THREE.MeshStandardMaterial({color:c,roughness:1});colors.set(c,m)}return m}
function piece(g:THREE.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,cone=false,rx=0,rz=0){const m=new THREE.Mesh(cone?taper:oval,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.set(rx,0,rz);g.add(m);return m}

type SimpleLeg={pivot:THREE.Group;shin:THREE.Group}
type SimpleAnimal={root:THREE.Group;legs:SimpleLeg[];tail:THREE.Group;animate?:(t:number,phase?:number)=>void;animateSecondary?:(t:number,phase?:number)=>void}
type FallbackLeg={leg:SimpleLeg;upper:number;lower:number;upperAngle:number;lowerAngle:number;down:number;forward:number}
type FallbackState={inner:THREE.Object3D;innerY:number;innerScale:number;legs:FallbackLeg[];phase:number;secondary:number;strideCap:number;speedWeight:number;last:number;lastX:number;lastZ:number;duty:number;offsets:number[];stride:number;lift:number}
const fallbackStates=new WeakMap<THREE.Object3D,FallbackState>();
const tau=2*Math.PI,unit=(v:number)=>((v%1)+1)%1;
const fallbackStyle={
 horse:{walk:[1.06,.64,.43,.065],trot:[.65,.46,.445,.103],offsets:[.5,0,.27,.77],roll:.012},
 stag:{walk:[1.04,.61,.35,.095],trot:[.63,.45,.394,.120],offsets:[.5,0,.30,.80],roll:.010},
 wolf:{walk:[1.08,.67,.44,.044],trot:[.62,.47,.54,.088],offsets:[.5,0,.26,.76],roll:.009},
 boar:{walk:[.89,.69,.34,.036],trot:[.54,.48,.39,.048],offsets:[.5,0,.20,.70],roll:.008},
 camel:{walk:[1.40,.66,.46,.075],trot:[.86,.47,.50,.085],offsets:[.5,0,.42,.92],roll:.015},
 bear:{walk:[1.35,.73,.34,.034],trot:[.82,.62,.42,.049],offsets:[.5,0,.22,.72],roll:.013},
 snowcat:{walk:[1.28,.73,.40,.043],trot:[.70,.47,.405,.068],offsets:[.5,0,.28,.78],roll:.008},
} satisfies Record<LandFaunaSpecies,{walk:number[];trot:number[];offsets:number[];roll:number}>
function prepareFallback(m:SimpleAnimal,index:number,t:number,s:LandFaunaSpecies):FallbackState{
 const inner=m.root.children[0],innerScale=inner.scale.y,style=fallbackStyle[s];
 // Actual lowest part of each hoof/paw in the shin's local frame, including
 // the detailed horse/stag silhouettes with nonzero fetlock offsets.
 m.root.updateWorldMatrix(true,true);
 const legs=m.legs.map(leg=>{
  const inv=new THREE.Matrix4().copy(leg.shin.matrixWorld).invert(),mat=new THREE.Matrix4(),b=new THREE.Box3();let lowest=Infinity,forward=0;
  leg.shin.traverse(o=>{if(o instanceof THREE.Mesh){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(!o.geometry.boundingBox)return;mat.multiplyMatrices(inv,o.matrixWorld);b.copy(o.geometry.boundingBox).applyMatrix4(mat);if(b.min.y<lowest){lowest=b.min.y;forward=(b.min.z+b.max.z)*.5}}});
  const a=leg.shin.position,by=Number.isFinite(lowest)?lowest:a.y,bz=forward;
  return {leg,upper:Math.hypot(a.y,a.z),lower:Math.hypot(by,bz),upperAngle:Math.atan2(-a.z,-a.y),lowerAngle:Math.atan2(-bz,-by),down:-a.y-by,forward:a.z+bz}
 });
 const state={inner,innerY:inner.position.y,innerScale,legs,phase:unit(index*.173),secondary:unit(index*.173)*tau/5.7,strideCap:Math.min(...legs.map(l=>(l.upper+l.lower)*.58*innerScale/faunaProfiles[s].height)),last:t,lastX:m.root.position.x,lastZ:m.root.position.z,speedWeight:0,duty:style.walk[1],offsets:[...style.offsets],stride:style.walk[2],lift:style.walk[3]};
 fallbackStates.set(m.root,state);return state
}
/** Distance-driven two-link IK for far silhouettes and asset-unavailable
 * fallback. Each stance travels backward linearly, while curved swing
 * matches velocity at takeoff/landing. No additional meshes or matrix
 * calculations per frame. */
export function animateFallbackFauna(m:SimpleAnimal,s:LandFaunaSpecies,index:number,t:number,clip:string,relative:number,synthetic=false){
 if(!m.legs.length)return;
 const style=fallbackStyle[s],state=fallbackStates.get(m.root)??prepareFallback(m,index,t,s),dt=t-state.last,elapsed=Math.min(.25,Math.max(0,dt)),p=faunaProfiles[s],nominalHeight=p.height,worldHeight=nominalHeight*Math.max(.001,m.root.scale.x);
 const fast=clip==='run'||clip==='canter'||clip==='trot',moving=clip==='walk'||fast,mode=fast?style.trot:style.walk;
 let stride=mode[2],lift=mode[3],duty=mode[1],offsets=fast?(s==='camel'?[.5,0,.44,.94]:s==='bear'?[.5,0,.22,.72]:[.5,0,0,.5]):style.offsets;
 if(clip==='run'||clip==='canter'){
 // Right/left order of the fallback differs from rig clips; retain
 // transverse gallop for ungulates and rotary gallop for carnivores.
 const profiles={horse:[.34,.46,.14,[.46,.35,.13,0]],stag:[.34,.46,.15,[.46,.32,.12,0]],wolf:[.35,.52,.10,[.29,.42,.13,0]],boar:[.42,.34,.052,[.45,.34,.13,0]],camel:[.37,.55,.12,[.48,.36,.16,0]],bear:[.45,.34,.052,[.45,.35,.11,0]],snowcat:[.35,.50,.11,[.36,.50,.14,0]]} as const;
 const f=clip==='canter'?[.42,.49,.10,[.45,.23,0,.23]] as const:profiles[s];duty=f[0];stride=f[1];lift=f[2];offsets=[...f[3]]
 }
 const blend=dt<0?1:1-Math.exp(-elapsed*8);
 state.duty+=(duty-state.duty)*blend;state.stride+=(stride-state.stride)*blend;state.lift+=(lift-state.lift)*blend;
 for(let i=0;i<4;i++){const delta=unit(offsets[i]-state.offsets[i]+.5)-.5;state.offsets[i]=unit(state.offsets[i]+delta*blend)}
 const desired=moving?THREE.MathUtils.smoothstep(relative,.02,.19):0;
 state.speedWeight+=(desired-state.speedWeight)*(dt<0?1:1-Math.exp(-elapsed*9));
 const measured=dt<0?0:Math.hypot(m.root.position.x-state.lastX,m.root.position.z-state.lastZ)/worldHeight;
 const distance=synthetic?relative*elapsed:Math.min(measured,Math.max(0,relative)*Math.min(2,Math.max(0,dt))*1.65+.025);
 const effectiveStride=Math.min(state.stride,state.strideCap),advance=moving?distance*state.duty/Math.max(.10,effectiveStride*Math.max(.22,state.speedWeight)):0;
 if(dt<0){state.phase=unit(index*.173);state.secondary=state.phase*tau/5.7}else{state.phase+=advance;state.secondary+=moving?advance*tau/5.7:elapsed*.11}
 state.last=t;state.lastX=m.root.position.x;state.lastZ=m.root.position.z;
 const weight=state.speedWeight,phase=state.phase,innerScale=state.innerScale,
    crouch=(.057+Math.min(.016,state.lift*.15))*nominalHeight*weight,
    bob=Math.cos(phase*tau*2+.3)*style.roll*nominalHeight*weight;
 state.inner.position.y=state.innerY-crouch+bob;
 (m.animateSecondary??m.animate)?.(state.secondary,index*.19);
 for(let i=0;i<state.legs.length;i++){
  const l=state.legs[i],{pivot,shin}=l.leg,step=unit(phase-state.offsets[i]),stance=step<state.duty,u=THREE.MathUtils.clamp((step-state.duty)/(1-state.duty),0,1);
  const v=-(1-state.duty)/state.duty,swing=u*u*(3-2*u)+v*(2*u*u*u-3*u*u+u);
  const stroke=effectiveStride*nominalHeight/innerScale;
  const z=l.forward+stroke*weight*(stance?.5-step/state.duty:-.5+swing),raised=stance?0:state.lift*nominalHeight/innerScale*Math.sin(Math.PI*u)**2*weight,P=state.inner.position.y-state.innerY;
  const down=Math.max(.025,l.down+P/innerScale-raised),d=Math.max(Math.abs(l.upper-l.lower)+.0003,Math.min(l.upper+l.lower-.0003,Math.hypot(down,z)));
  const dir=Math.atan2(-z,down),a=Math.acos(THREE.MathUtils.clamp((l.upper*l.upper+d*d-l.lower*l.lower)/(2*l.upper*d),-1,1)),b=Math.PI-Math.acos(THREE.MathUtils.clamp((l.upper*l.upper+l.lower*l.lower-d*d)/(2*l.upper*l.lower),-1,1)),sign=i<2?1:-1;
  const targetUpper=(dir-sign*a-l.upperAngle)*weight,targetLower=(sign*b+l.upperAngle-l.lowerAngle)*weight,k=dt<0?1:1-Math.exp(-elapsed*32),limit=dt<0?Math.PI:elapsed*26;
  pivot.rotation.x+=THREE.MathUtils.clamp((targetUpper-pivot.rotation.x)*k,-limit,limit);
  shin.rotation.x+=THREE.MathUtils.clamp((targetLower-shin.rotation.x)*k,-limit,limit);
 }
 m.tail.rotation.x=Math.sin(phase*tau-.3)*(s==='snowcat'?.16:.08)*weight;
 m.root.userData.fallbackGait=clip;m.root.userData.fallbackMotionWeight=weight;
}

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
 function animateSecondary(t:number,phase=0){const a=t*5.7+phase;head.rotation.x=Math.sin(a*2+.3)*(camel?.025:bear?.055:.042);tail.rotation.y=Math.sin(a*.6)*.20;body.scale.y=1+.012*Math.sin(a*2)}
 const model={root,legs,tail,animateSecondary,animate:(t:number,_phase=0)=>animateFallbackFauna(model,s,index,t,'walk',faunaProfiles[s].walk,true)};return model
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
