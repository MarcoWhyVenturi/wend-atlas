/** No artificial land is added at Osgrove's narrow peninsula. Two small
 * cottage clusters fit the original dry strips either side of the road. */
export const osgroveScale=.82*1.06
export const osgroveDistricts=[
 {id:'west',x:-.425/osgroveScale,z:-.045/osgroveScale,w:.15/osgroveScale,d:.40/osgroveScale,studioY:0},
 {id:'east',x:.430/osgroveScale,z:.215/osgroveScale,w:.18/osgroveScale,d:.22/osgroveScale,studioY:0}
] as const
export const osgroveRoadApproaches=[
 {id:'west',x0:-.350,x1:-.168,z:-.07,half:.035},
 {id:'east',x0:.340,x1:.055,z:.215,half:.035}
] as const
