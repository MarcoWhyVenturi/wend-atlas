import type * as THREE from 'three'
import {createIndependentTerraces,fitIndependentLevels} from './scene-revirrium-terraces'
import {osgroveScale,osgroveDistricts,osgroveRoadApproaches} from './osgrove-layout'
export function createOsgroveTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 return createIndependentTerraces(cx,cy,width,height,elevation,{name:'Osgrove dry cottage strips',scale:osgroveScale,districts:osgroveDistricts,baseId:'east',wallColor:'#91806a',floorColor:'#b4a28a',roads:osgroveRoadApproaches.map(d=>({id:d.id,points:[[d.x0,d.z],[d.x1,d.z]],half:d.half})),links:[]})
}
export function fitOsgroveLevels(model:THREE.Group,top:number,tops:Record<string,number>){
 fitIndependentLevels(model,top,tops,{container:'osgrove-districts',prefix:'osgrove-district-',studio:'osgrove-studio-road',districts:osgroveDistricts,flag:'osgroveGroundFitted'})
}
