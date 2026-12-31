import type * as THREE from 'three'
import {createIndependentTerraces,fitIndependentLevels} from './scene-revirrium-terraces'
import {helziverScale,helziverDistricts,helziverRoads,helziverLinks} from './helziver-layout'
export function createHelziverTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 return createIndependentTerraces(cx,cy,width,height,elevation,{name:'Helziver source mountain courts',scale:helziverScale,districts:helziverDistricts,baseId:'hall',wallColor:'#7a8384',floorColor:'#a2afb0',roads:helziverRoads,links:helziverLinks})
}
export function fitHelziverLevels(model:THREE.Group,top:number,tops:Record<string,number>){fitIndependentLevels(model,top,tops,{container:'helziver-districts',prefix:'helziver-district-',studio:'helziver-studio-road',districts:helziverDistricts,flag:'helziverGroundFitted'})}
