export const rizerialScale=.87*1.34
/** The source road remains the central open approach of the Ignites' academy. */
export const rizerialDistricts=[
 {id:'academy',x:-.43,z:-.01,w:.54,d:.68,studioY:.08},
 {id:'reading',x:.62,z:-.07,w:.48,d:.58,studioY:0}
] as const
export const rizerialRoadApproaches=[
 {id:'academy',x0:(-.43+.54/2)*rizerialScale,x1:-.023,z:.100,half:.045},
 {id:'reading',x0:(.62-.48/2)*rizerialScale,x1:.265,z:-.050,half:.040}
] as const
