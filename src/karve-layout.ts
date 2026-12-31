import * as THREE from 'three'
// Map-only dry capital and individually registered western jetties.
export const karveMapScale=.76
export const karveShift:[number,number]=[.45,-.21]
export const karveOutline:[number,number][]=[[-0.150017,-0.711972],[-0.1261,-0.802002],[-0.1061,-0.822002],[-0.089904,-0.824168],[0.24268,-0.83037],[0.31624,-0.830613],[0.58376,-0.830613],[0.65732,-0.83037],[0.989904,-0.824168],[1.0061,-0.822002],[1.0261,-0.802002],[1.037355,-0.749957],[1.039301,-0.739104],[1.039301,-0.015638],[1.037355,-0.004785],[0.973652,0.229212],[0.968682,0.235892],[0.948682,0.255892],[0.943552,0.258529],[-0.043552,0.258529],[-0.048682,0.255892],[-0.068682,0.235892],[-0.073652,0.229212],[-0.137355,-0.004785],[-0.139301,-0.015638],[-0.150017,-0.133202]]
export const karveApproach={x:.45,half:.06,start:.258529,end:.43}
export const karvePierScale=.85
export const karvePierBase=.018
export const karvePierX=-.125
export const karvePierCenters=[-.35,-.20,-.05]
export function fitKarvePlacement(model:THREE.Group,top:number){
 if(model.userData.karveMapFitted)return
 model.rotation.y=0;model.userData.harborAligned=true
 model.scale.multiplyScalar(karveMapScale)
 const s=model.scale.x,x=karveShift[0]/s,z=karveShift[1]/s
 for(const child of model.children){
   if(!child.name.startsWith('karve-pier-')){child.position.x+=x;child.position.z+=z;continue}
   const originalX=Number(child.name.slice('karve-pier-'.length)),index=Math.round((originalX+.30)/.30),ratio=karvePierScale/s
   child.rotation.y=-Math.PI/2;child.scale.setScalar(ratio)
   child.position.set((karvePierX+.354*karvePierScale)/s,(karvePierBase-top)/s,(karvePierCenters[index]-originalX*karvePierScale)/s)
 }
 model.userData.lanternAnchors=(model.userData.lanternAnchors??[]).map((a:{position:number[];priority:number})=>({...a,position:[a.position[0]+x,a.position[1],a.position[2]+z]}))
 model.userData.chimneyAnchors=(model.userData.chimneyAnchors??[]).map((a:number[])=>[a[0]+x,a[1],a[2]+z])
 model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model,true)
 model.userData.atlasLift=b.max.y-model.position.y+.085;model.userData.mapVisualOffset=karveShift.slice();model.userData.karveMapFitted=true
}
