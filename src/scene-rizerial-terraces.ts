import type * as THREE from 'three'
import {createIndependentTerraces,fitIndependentLevels} from './scene-revirrium-terraces'
import {rizerialScale,rizerialDistricts,rizerialRoadApproaches} from './rizerial-layout'
export function createRizerialTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 return createIndependentTerraces(cx,cy,width,height,elevation,{name:'Rizerial native academy wings',scale:rizerialScale,districts:rizerialDistricts,baseId:'reading',wallColor:'#987c5c',floorColor:'#c0a77f',roads:rizerialRoadApproaches.map(d=>({id:d.id,points:[[d.x0,d.z],[d.x1,d.z]],half:d.half})),links:[]})
}
export function fitRizerialLevels(model:THREE.Group,top:number,tops:Record<string,number>){
 fitIndependentLevels(model,top,tops,{container:'rizerial-districts',prefix:'rizerial-district-',studio:'rizerial-studio-stairs',districts:rizerialDistricts,flag:'rizerialGroundFitted'})
}
