import * as THREE from 'three'
type Point=[number,number]
// Dry map-only capital and independently surveyed harbor assemblies.
// Original studio geometry, surfaces, heraldry and triangle counts are unchanged.
export const arkheitCore={scale:.70,bearing:90,shift:[-1.1,-.075] as Point,outline:[[-1.683065,-0.18963200000000002],[-1.683002,-0.25601300000000005],[-1.643319,-0.6003779999999999],[-1.608319,-0.635378],[-1.59728,-0.6373660000000001],[-0.861307,-0.6373660000000001],[-0.850268,-0.635378],[-0.7362870000000001,-0.525639],[-0.7305330000000001,-0.5200389999999999],[-0.6955330000000001,-0.485039],[-0.69337,-0.48076199999999997],[-0.672146,-0.249048],[-0.672146,0.099048],[-0.69337,0.33076199999999994],[-0.6955330000000001,0.335039],[-0.7305330000000001,0.37003899999999995],[-0.7362870000000001,0.375639],[-0.8502680000000001,0.4853779999999999],[-0.8858350000000002,0.4970609999999999],[-1.572745,0.4970609999999999],[-1.608319,0.4853779999999999],[-1.643319,0.4503779999999999],[-1.683002,0.10601299999999994],[-1.683065,0.03963199999999993]] as Point[]}
export const arkheitQuay={scale:.90,bearing:-90,shift:[-1.45,.35] as Point,outline:[[-2.089421,0.05017400000000011],[-2.0862800000000004,0.024155000000000093],[-2.0857490000000003,0.02329100000000006],[-2.0607490000000004,-0.0017089999999999606],[-1.8317170000000003,-0.09350000000000003],[-1.7612830000000002,-0.09350000000000003],[-1.7551000000000003,-0.08900000000000002],[-1.7301000000000002,-0.064],[-1.7292,-0.022599999999999953],[-1.7292,0.7226],[-1.7301000000000002,0.764],[-1.7551,0.7890000000000001],[-1.7612830000000002,0.7935000000000001],[-1.8317170000000003,0.7935000000000001],[-2.0607490000000004,0.7017090000000001],[-2.0857490000000003,0.6767090000000001],[-2.0862800000000004,0.675845],[-2.089421,0.649826]] as Point[]}
export const arkheitPiers=[
 {id:'arkheit-pier--0.33',rawX:-.33,center:[-1.64,-.66] as Point,bearing:-90,scale:.90},
 {id:'arkheit-pier-0',rawX:0,center:[-1.74,-.36] as Point,bearing:-90,scale:.90},
 {id:'arkheit-pier-0.33',rawX:.33,center:[-1.04,.50] as Point,bearing:0,scale:.80},
]
export const arkheitRoad={points:[[-.672146,-.075],[-.31,-.075]] as Point[],half:.05}
export const arkheitQuayLink={points:[[-1.68,.20],[-1.73,.20]] as Point[],half:.055}
export const arkheitPierLinks=[
 {points:[[-1.54,-.637],[-1.64,-.66]] as Point[],half:.045},
 {points:[[-1.68,-.34],[-1.74,-.34]] as Point[],half:.025},
 {points:[[-1.04,.497],[-1.04,.50]] as Point[],half:.055},
]
export function arkheitRot(x:number,z:number,bearing:number):Point{const a=THREE.MathUtils.degToRad(bearing),c=Math.cos(a),s=Math.sin(a);return [x*c+z*s,-x*s+z*c]}
export function arkheitPierPoint(p:typeof arkheitPiers[number],x:number,z:number):Point{const [u,v]=arkheitRot((x-p.rawX)*p.scale,(z-.365)*p.scale,p.bearing);return [p.center[0]+u,p.center[1]+v]}
export function fitArkheitPlacement(model:THREE.Group,levels:Record<string,number>){
 if(model.userData.arkheitMapFitted)return
 model.rotation.y=0;model.userData.harborAligned=true;model.scale.multiplyScalar(arkheitCore.scale)
 const s=model.scale.x,core=new THREE.Group();core.name='Arkheit dry source core'
 const original=model.children.slice()
 for(const c of original)if(!c.name.startsWith('arkheit-pier-')&&c.name!=='arkheit-quayside'){c.removeFromParent();core.add(c)}
 model.add(core);core.position.set(arkheitCore.shift[0]/s,0,arkheitCore.shift[1]/s);core.rotation.y=Math.PI/2
 const q=model.getObjectByName('arkheit-quayside')
 if(q){q.position.set(arkheitQuay.shift[0]/s,(levels.quay-levels.core)/s,arkheitQuay.shift[1]/s);q.rotation.y=-Math.PI/2;q.scale.setScalar(arkheitQuay.scale/s)}
 for(const p of arkheitPiers){const c=model.getObjectByName(p.id);if(!c)continue
   const [ox,oz]=arkheitRot(p.rawX*p.scale,.365*p.scale,p.bearing)
   c.position.set((p.center[0]-ox)/s,(levels[p.id]-levels.core)/s,(p.center[1]-oz)/s);c.rotation.y=THREE.MathUtils.degToRad(p.bearing);c.scale.setScalar(p.scale/s)
 }
 const transform=(c:THREE.Object3D,a:number[])=>new THREE.Vector3(a[0],a[1],a[2]).applyMatrix4(c.matrix).toArray()
 core.updateMatrix();q?.updateMatrix()
 model.userData.lanternAnchors=(model.userData.arkheitCoreLanterns??[]).map((a:{position:number[];priority:number})=>({...a,position:transform(core,a.position)}))
 model.userData.chimneyAnchors=(model.userData.arkheitCoreChimneys??[]).map((a:number[])=>transform(core,a))
 if(q){model.userData.lanternAnchors.push(...(q.userData.lanternAnchors??[]).map((a:{position:number[];priority:number})=>({...a,position:transform(q,a.position)})));model.userData.chimneyAnchors.push(...(q.userData.chimneyAnchors??[]).map((a:number[])=>transform(q,a)))}
 model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model,true);model.userData.atlasLift=b.max.y-model.position.y+.085;model.userData.mapVisualOffset=arkheitCore.shift.slice();model.userData.arkheitMapFitted=true
}
export function arkheitClearance(x:number,z:number,margin=.1){
 const near=(a:Point,b:Point,r:number)=>{const u=b[0]-a[0],v=b[1]-a[1],t=THREE.MathUtils.clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v),0,1);return Math.hypot(x-a[0]-t*u,z-a[1]-t*v)<r}
 for(const o of [arkheitCore.outline,arkheitQuay.outline])if(o.every(([a,b],i)=>{const[c,d]=o[(i+1)%o.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-8})||o.some((a,i)=>near(a,o[(i+1)%o.length],margin)))return true
 return [arkheitRoad,arkheitQuayLink,...arkheitPierLinks].some(a=>a.points.slice(1).some((b,i)=>near(a.points[i],b,a.half+margin)))
}
