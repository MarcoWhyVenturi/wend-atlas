import * as THREE from 'three'
/** Exact source glyph remains the root. The complete city is seated slightly
 * uphill inside that glyph, preserving its south-facing gate and whole hall. */
export const seismitMapScale=.94
export const seismitShift:[number,number]=[.14,-.40]
export const seismitOutline:[number,number][]=[[-.70,-1.09],[-.66,-1.17],[.94,-1.17],[.98,-1.09],[.98,-1.00],[.90,.185],[.34,.455],[-.06,.455],[-.61,.19],[-.64,.12]]
export const seismitApproach={x:.14,half:.06,start:.455,end:.76}
export function fitSeismitPlacement(model:THREE.Group){
 if(model.userData.seismitMapFitted)return
 // Map-only adjustment. The archival inspector keeps the original scale,
 // geometry, textures and animation. Never mutate the cached template.
 model.scale.multiplyScalar(seismitMapScale)
 const x=seismitShift[0]/model.scale.x,z=seismitShift[1]/model.scale.z
 for(const child of model.children){child.position.x+=x;child.position.z+=z}
 model.userData.lanternAnchors=(model.userData.lanternAnchors??[]).map((a:{position:number[];priority:number})=>({...a,position:[a.position[0]+x,a.position[1],a.position[2]+z]}))
 model.userData.chimneyAnchors=(model.userData.chimneyAnchors??[]).map((a:number[])=>[a[0]+x,a[1],a[2]+z])
 model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model,true)
 model.userData.atlasLift=b.max.y-model.position.y+.085;model.userData.mapVisualOffset=seismitShift.slice();model.userData.seismitMapFitted=true
}
