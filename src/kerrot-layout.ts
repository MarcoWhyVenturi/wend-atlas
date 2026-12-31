import * as THREE from 'three'
// The source glyph lies in a narrow river/road corridor. The map model
// reassembles a compact medieval market without changing the archival studio.
export const kerrotShift:[number,number]=[-.395,.17]
export const kerrotOutline:[number,number][]=[[-.74,.30],[-.73,-.05],[-.70,-.26],[-.45,-.31],[-.19,-.25],[-.075,-.13],[-.045,.06],[-.25,.55],[-.40,.65],[-.68,.60]]
export const kerrotApproach={z:.03,half:.04,start:-.058,end:.17}

export const kerrotCutX=-.49,kerrotCutZ=.34
export const kerrotZone=(x:number,z:number)=>z>=kerrotCutZ?'south':x<kerrotCutX?'west':'market'
export const kerrotZoneIds=['market','west','south'] as const
// Separate terraces match the actual sloping riverbank instead of lifting
// the whole medieval town on a single oversized stone platform.
export function fitKerrotLevels(model:THREE.Group,top:number,tops:Record<string,number>){
 if(model.userData.kerrotTerraced)return
 model.userData.lanternAnchors=[];model.userData.chimneyAnchors=[]
 for(const id of kerrotZoneIds){
   const piece=model.getObjectByName('kerrot-ward-'+id);if(!piece)continue
   piece.position.y=tops[id]-top
   for(const a of piece.userData.lanternAnchors??[])model.userData.lanternAnchors.push({position:[a.position[0],a.position[1]+piece.position.y,a.position[2]],priority:a.priority})
   for(const a of piece.userData.chimneyAnchors??[])model.userData.chimneyAnchors.push([a[0],a[1]+piece.position.y,a[2]])
 }
 model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model,true);model.userData.atlasLift=b.max.y-model.position.y+.085;model.userData.kerrotTerraced=true
}

/** Actual source footprint and small vegetation setback; no global forest
 * suppression. Keep mature crowns from poking through the ramparts. */
export function kerrotClearance(x:number,z:number,margin=.13){
 const ps=kerrotOutline
 if(ps.every(([a,b],i)=>{const[c,d]=ps[(i+1)%ps.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-8}))return true
 return ps.some(([a,b],i)=>{const[c,d]=ps[(i+1)%ps.length],dx=c-a,dz=d-b,t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a-t*dx,z-b-t*dz)<margin})||(x>=kerrotApproach.start-margin&&x<=kerrotApproach.end+margin&&Math.abs(z-kerrotApproach.z)<kerrotApproach.half+margin)
}
