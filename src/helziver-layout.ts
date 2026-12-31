/** Three compact dry courts follow the actual mountain-glyph shoulders. */
export const helziverScale=.87*1.34
const pad=(id:string,x:number,z:number,w:number,d:number,studioY:number)=>({id,x:x/helziverScale,z:z/helziverScale,w:w/helziverScale,d:d/helziverScale,studioY})
export const helziverDistricts=[pad('hall',.035,-.02,.27,.28,.10),pad('yard',.31,-.045,.24,.21,.085),pad('lodges',-.235,-.215,.21,.15,0)]
export const helziverRoads=[{id:'hall',points:[[.035,.12],[.035,.385]] as [number,number][],half:.025},{id:'hall',points:[[-.10,.055],[-.28,.075]] as [number,number][],half:.018}]
export const helziverLinks=[{from:'hall',to:'yard',points:[[.17,-.03],[.19,-.03]] as [number,number][],half:.030},{from:'hall',to:'lodges',points:[[-.10,-.135],[-.13,-.157],[-.13,-.17]] as [number,number][],half:.020}]
