import * as THREE from 'three'
// Source glyph remains the map root. The historic cathedral city is seated on the
// lower southwestern shoulder; the dry old road and the river are untouched.
export const vigervalMapScale=.58
export const vigervalShift:[number,number]=[-.55,.10]
export const vigervalOutline:[number,number][]=[[-1.092233,0.38804],[-1.087831,-0.252797],[-1.07724,-0.271136],[-1.04224,-0.306136],[-0.897002,-0.397086],[-0.845464,-0.426846],[-0.55,-0.488778],[-0.248661,-0.422275],[-0.199755,-0.394035],[-0.113915,-0.333611],[-0.054239,-0.288904],[-0.019239,-0.253904],[-0.007767,-0.234034],[-0.007767,-0.174514],[-0.012169,0.446034],[-0.02276,0.464373],[-0.05776,0.499373],[-0.113915,0.533611],[-0.142417,0.544399],[-0.430996,0.606494],[-0.669004,0.606494],[-0.957583,0.544399],[-0.994216,0.532184],[-1.045761,0.502424],[-1.080761,0.467424],[-1.092233,0.447553]]
export const vigervalApproach={points:[[-.55,.60],[-.55,.642],[-.16,.642],[-.07,.61]] as [number,number][],half:.04}
export function fitVigervalPlacement(model:THREE.Group){
 if(model.userData.vigervalMapFitted)return
 // Map-only adjustment. The archival inspector keeps the original scale,
 // geometry, textures and animation. Never mutate the cached template.
 model.scale.multiplyScalar(vigervalMapScale)
 const x=vigervalShift[0]/model.scale.x,z=vigervalShift[1]/model.scale.z
 for(const child of model.children){child.position.x+=x;child.position.z+=z}
 model.userData.lanternAnchors=(model.userData.lanternAnchors??[]).map((a:{position:number[];priority:number})=>({...a,position:[a.position[0]+x,a.position[1],a.position[2]+z]}))
 model.userData.chimneyAnchors=(model.userData.chimneyAnchors??[]).map((a:number[])=>[a[0]+x,a[1],a[2]+z])
 model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model,true)
 model.userData.atlasLift=b.max.y-model.position.y+.085;model.userData.mapVisualOffset=vigervalShift.slice();model.userData.vigervalMapFitted=true
}
