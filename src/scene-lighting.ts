/** Interpretive lighting, independent from the canonical 2D chart. */
import * as THREE from 'three'
export type AtlasLight='day'|'dusk'|'night'
export const lightingModes:AtlasLight[]=['day','dusk','night']
const presets={
 day:{sun:[-.64,.73,-.52],tint:[1.035,1.005,.975],ambient:.46,direct:.72,water:[1,1,1],reflection:[.61,.60,.55],glow:1,hemi:'#d8e4ee',ground:'#927b55',hemiPower:1.65,sunColor:'#ffe1bc',sunPower:2.92,sky:0},
 dusk:{sun:[-.86,.34,.24],tint:[1.13,.94,.80],ambient:.54,direct:.72,water:[.91,.76,.70],reflection:[.92,.50,.23],glow:1.8,hemi:'#a3bad8',ground:'#776b56',hemiPower:2.12,sunColor:'#f7bc7c',sunPower:2.82,sky:1},
 night:{sun:[.58,.61,-.57],tint:[.59,.77,1.10],ambient:.47,direct:.33,water:[.60,.79,1.12],reflection:[.29,.46,.67],glow:1.2,hemi:'#7394c4',ground:'#545f71',hemiPower:2.05,sunColor:'#a9c5ff',sunPower:1.90,sky:2},
} as const
export function createLightingState(){
 let mode:AtlasLight='day'
 const vec=(v:readonly number[])=>new THREE.Vector3(v[0],v[1],v[2])
 const p=presets.day
 const state={sun:vec(p.sun).normalize(),tint:vec(p.tint),water:vec(p.water),reflection:vec(p.reflection),ambient:p.ambient as number,direct:p.direct as number,glow:p.glow as number,hemi:new THREE.Color(p.hemi),ground:new THREE.Color(p.ground),hemiPower:p.hemiPower as number,sunColor:new THREE.Color(p.sunColor),sunPower:p.sunPower as number,sky:0}
 const targetSun=new THREE.Vector3(),targetTint=new THREE.Vector3(),targetWater=new THREE.Vector3(),targetReflection=new THREE.Vector3(),targetHemi=new THREE.Color(),targetGround=new THREE.Color(),targetColor=new THREE.Color()
 function setMode(next:AtlasLight){mode=next}
 function step(dt:number,instant=false){
  const p=presets[mode],a=instant?1:1-Math.exp(-Math.max(0,dt)*3.4)
  state.sun.lerp(targetSun.set(p.sun[0],p.sun[1],p.sun[2]).normalize(),a).normalize()
  state.tint.lerp(targetTint.set(p.tint[0],p.tint[1],p.tint[2]),a);state.water.lerp(targetWater.set(p.water[0],p.water[1],p.water[2]),a);state.reflection.lerp(targetReflection.set(p.reflection[0],p.reflection[1],p.reflection[2]),a)
  for(const k of ['ambient','direct','glow','hemiPower','sunPower','sky'] as const)state[k]=THREE.MathUtils.lerp(state[k],p[k],a)
  state.hemi.lerp(targetHemi.set(p.hemi),a);state.ground.lerp(targetGround.set(p.ground),a);state.sunColor.lerp(targetColor.set(p.sunColor),a)
  return state
 }
 return {setMode,step,state}
}
export type LightingState=ReturnType<typeof createLightingState>['state']
