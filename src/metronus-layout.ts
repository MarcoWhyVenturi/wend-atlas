import * as THREE from 'three'
/** Exact source glyph remains the root. The complete city is seated on dry coastal ground within that glyph, preserving the southern stair
 * and the complete domed palace. */
export const metronusMapScale=.82
export const metronusShift:[number,number]=[-.45,-.75]
export const metronusOutline:[number,number][]=[[-1.16082,-.31206],[-1.12121,-.64056],[-1.06789,-.86732],[-.92922,-1.31214],[-.91714,-1.32864],[-.89614,-1.34964],[-.86698,-1.35647],[-.03302,-1.35647],[-.00386,-1.34964],[.01714,-1.32864],[.02922,-1.31214],[.16789,-.86732],[.22121,-.64056],[.26082,-.31206],[.24599,-.26244],[.116,-.10879],[.095,-.08779],[.09117,-.08444],[-.30437,-.04162],[-.59563,-.04162],[-.99117,-.08444],[-.995,-.08779],[-1.016,-.10879],[-1.14599,-.26244]]
export const metronusApproach={x:-.45,half:.10,start:-.04162,end:.45}
export function fitMetronusPlacement(model:THREE.Group){
 if(model.userData.metronusMapFitted)return
 // Map-only adjustment. The archival inspector keeps the original scale,
 // geometry, textures and animation. Never mutate the cached template.
 model.scale.multiplyScalar(metronusMapScale)
 const x=metronusShift[0]/model.scale.x,z=metronusShift[1]/model.scale.z
 for(const child of model.children){child.position.x+=x;child.position.z+=z}
 model.userData.lanternAnchors=(model.userData.lanternAnchors??[]).map((a:{position:number[];priority:number})=>({...a,position:[a.position[0]+x,a.position[1],a.position[2]+z]}))
 model.userData.chimneyAnchors=(model.userData.chimneyAnchors??[]).map((a:number[])=>[a[0]+x,a[1],a[2]+z])
 model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model,true)
 model.userData.atlasLift=b.max.y-model.position.y+.085;model.userData.mapVisualOffset=metronusShift.slice();model.userData.metronusMapFitted=true
}
