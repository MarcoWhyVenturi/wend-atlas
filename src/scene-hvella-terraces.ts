import type * as THREE from 'three'
import {createIndependentTerraces,fitIndependentLevels} from './scene-revirrium-terraces'
import {hvellaScale,hvellaDistricts,hvellaRoadApproach,hvellaWardWalk,hvellaQuayWalk} from './hvella-layout'
export function createHvellaTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 const d=hvellaRoadApproach
 return createIndependentTerraces(cx,cy,width,height,elevation,{name:'Hvella native shaded courts',scale:hvellaScale,districts:hvellaDistricts,baseId:'shore',wallColor:'#927c60',floorColor:'#bea98a',roads:[{id:'court',points:[[d.x,d.start],[d.x,d.end]],half:d.half}],links:[{from:'court',to:'shore',...hvellaWardWalk},{from:'shore',...hvellaQuayWalk}]})
}
export function fitHvellaLevels(model:THREE.Group,top:number,tops:Record<string,number>){
 fitIndependentLevels(model,top,tops,{container:'hvella-districts',prefix:'hvella-district-',studio:'hvella-studio-stairs',districts:hvellaDistricts,flag:'hvellaGroundFitted'})
}
