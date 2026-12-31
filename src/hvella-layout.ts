export const hvellaScale=.87*1.34
/** Native shore is north, the original road terminates to the south. */
export const hvellaDistricts=[
 {id:'court',x:-.22,z:0,w:.38,d:.44,studioY:.10},
 {id:'shore',x:.21,z:-.075,w:.36,d:.46,studioY:0}
] as const
export const hvellaRoadApproach={x:-.140,half:.050,start:.22*hvellaScale,end:.400} as const
export const hvellaWardWalk={points:[[(-.22+.38/2)*hvellaScale,.050],[(.21-.36/2)*hvellaScale,-.130]] as [number,number][],half:.040}
export const hvellaQuayWalk={points:[[.240,(-.075-.46/2)*hvellaScale],[.300,-.360],[.240,-.440],[.156,-.396]] as [number,number][],half:.035}
export const hvellaQuayBearing=185
export const hvellaQuayLength=.27
