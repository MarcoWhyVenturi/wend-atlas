/** Native source road remains between the two sides of Revirrium's former
 * capital. Studio dimensions are converted by the real city map scale. */
export const revirriumScale=.87*1.34
export const revirriumDistricts=[
 {id:'civic',x:-.425,z:-.025,w:.365,d:.65,studioY:.105},
 {id:'merchant',x:.465,z:-.158,w:.33,d:.26,studioY:.115},
 {id:'warehouses',x:.454,z:.220,w:.325,d:.30,studioY:0}
] as const
export const revirriumRoadApproaches=[
 {id:'civic',x0:(-.425+.365/2)*revirriumScale,x1:-.135,z:.050,half:.045},
 {id:'merchant',x0:(.465-.33/2)*revirriumScale,x1:.132,z:-.180,half:.045},
 {id:'warehouses',x0:(.454-.325/2)*revirriumScale,x1:.153,z:.260,half:.045}
] as const
export const revirriumQuayBearing=45
export const revirriumQuayWalk={points:[[.640,(.220+.30/2)*revirriumScale],[.700,.480],[.596,.596]] as [number,number][],half:.037}
export const revirriumWardWalk={points:[[.685,(-.158+.26/2)*revirriumScale],[.405,(.220-.30/2)*revirriumScale]] as [number,number][],half:.037}
