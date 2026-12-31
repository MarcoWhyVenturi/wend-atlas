/** The three architectural platforms are defined in studio model units.
 * The map seats each platform independently at the unchanged original glyph. */
export const emarittScale=.87*1.34
export const emarittDistricts=[
 {id:'exchange',x:-.235,z:-.11,w:.42,d:.24,studioY:.10},
 {id:'mine',x:.215,z:-.11,w:.42,d:.24,studioY:.115},
 {id:'yard',x:-.02,z:.18,w:.76,d:.13,studioY:0}
] as const
export const emarittApproach={x:-.060,half:.060,start:.245*emarittScale,end:.410} as const
export const emarittStairs={half:.046,lowerX:{exchange:-.10,mine:.085}} as const
