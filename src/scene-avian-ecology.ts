/** Portable ambient avian range and map proportion data; no historical population claim. */
export type FlightBird={cx:number;cy:number;rx:number;ry:number;phase:number;speed:number;offsetX:number;offsetY:number;index:number;species:'hawk'|'raven'|'gull';direction:number}
export type AvianSpecies=FlightBird['species']
/** At strategic zoom flight remains legible; at town-scale the wings and shadows no longer dwarf roofs. */
export const avianScalePolicy={overviewZoom:4.5,closeZoom:19,close:{hawk:.56,raven:.54,gull:.55}} as const
export function birdScaleFactor(zoom:number,species:AvianSpecies){const u=Math.max(0,Math.min(1,(zoom-avianScalePolicy.overviewZoom)/(avianScalePolicy.closeZoom-avianScalePolicy.overviewZoom))),t=u*u*(3-2*u);return 1+(avianScalePolicy.close[species]-1)*t}
export const avianHabitats=[
 {species:'gull',cx:.18,cy:.31,count:7,rx:.033,ry:.038},
 {species:'gull',cx:.48,cy:.27,count:6,rx:.044,ry:.048},
 {species:'hawk',cx:.54,cy:.38,count:1,rx:.051,ry:.061},
 {species:'gull',cx:.70,cy:.32,count:6,rx:.033,ry:.038},
 {species:'raven',cx:.86,cy:.61,count:6,rx:.044,ry:.048},
 {species:'gull',cx:.24,cy:.69,count:6,rx:.055,ry:.058},
 {species:'hawk',cx:.82,cy:.65,count:1,rx:.035,ry:.042},
 {species:'gull',cx:.49,cy:.88,count:7,rx:.044,ry:.048},
 {species:'raven',cx:.63,cy:.52,count:4,rx:.022,ry:.028},
 {species:'raven',cx:.76,cy:.74,count:4,rx:.023,ry:.028}
] as const
export function planAvianFlights(W:number,H:number){const birds:(FlightBird&{size:number;group:number})[]=[];let index=0;avianHabitats.forEach(({species,cx,cy,count,rx,ry},i)=>{for(let n=0;n<count;n++){const size=(species==='hawk'?.84:species==='raven'?.64:.72)*(.92+.06*(n%3)),rank=Math.ceil(n/2),side=n%2===1?-1:1;birds.push({species,cx,cy,rx,ry,index:index++,group:i,size,phase:i*1.1+(n%3)*.012,speed:species==='hawk'?.16:species==='raven'?.24:.22+(i%3)*.025,offsetX:side*rank*.27/W,offsetY:-rank*.24/H,direction:i%2===0?1:-1})}});return birds}

