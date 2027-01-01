import raw from './free-travel-network.json'

export type TravelMode='land'|'sea'|'mixed'
export type TravelPoint={x:number;y:number}
export type TravelLeg={from:string;to:string;mode:Exclude<TravelMode,'mixed'>;points:TravelPoint[];units:number}
export type TravelPlan={from:string;to:string;mode:TravelMode;legs:TravelLeg[];stops:string[];units:number;landUnits:number;seaUnits:number}
const ASPECT=2411/4608
export function chartUnits(points:readonly TravelPoint[]):number{
 return points.slice(1).reduce((n,p,i)=>n+100*Math.hypot(p.x-points[i].x,(p.y-points[i].y)*ASPECT),0)
}
/** One chart unit = 1% of the atlas width, corrected for its aspect ratio.
 * It deliberately says nothing about world kilometres, transit schedules,
 * border access, actual journey times, or navigability beyond the map mask. */
export const travelLinks:readonly TravelLeg[]=raw.links.map(l=>{
 const points=l.points.map(([x,y])=>({x,y}))
 return {from:l.from,to:l.to,mode:l.mode as TravelLeg['mode'],points,units:chartUnits(points)}
})
export const travelPlaceIds=Object.freeze([...new Set(travelLinks.flatMap(l=>[l.from,l.to]))].sort())
export function reachablePlaceIds(allow:(id:string)=>boolean,mode:TravelMode='mixed'){
 return [...new Set(travelLinks.filter(l=>(mode==='mixed'||l.mode===mode)&&allow(l.from)&&allow(l.to)).flatMap(l=>[l.from,l.to]))].sort()
}
export function findTravelPlan(from:string,to:string,mode:TravelMode,allow:(id:string)=>boolean=()=>true):TravelPlan|null {
 if(from===to||!allow(from)||!allow(to)||!['land','sea','mixed'].includes(mode))return null
 const graph=new Map<string,TravelLeg[]>()
 function put(leg:TravelLeg){const edges=graph.get(leg.from)??[];edges.push(leg);graph.set(leg.from,edges)}
 for(const edge of travelLinks){
  if((mode!=='mixed'&&edge.mode!==mode)||!allow(edge.from)||!allow(edge.to))continue
  put(edge);put({...edge,from:edge.to,to:edge.from,points:[...edge.points].reverse()})
 }
 if(!graph.has(from)||!graph.has(to))return null
 const dist=new Map<string,number>([[from,0]]),hops=new Map<string,number>([[from,0]])
 const previous=new Map<string,TravelLeg>(),pending=new Set(graph.keys())
 // The graph is small and static. A deterministic O(n²) Dijkstra avoids
 // the additional heap/dependency cost and never blocks scene rendering.
 while(pending.size){
  const next=[...pending].sort((a,b)=>(dist.get(a)??Infinity)-(dist.get(b)??Infinity)||(hops.get(a)??Infinity)-(hops.get(b)??Infinity)||a.localeCompare(b,'en'))[0]
  const cost=dist.get(next);if(cost===undefined)break
  pending.delete(next);if(next===to)break
  for(const leg of graph.get(next)??[]){
   if(!pending.has(leg.to))continue
   const n=cost+leg.units,k=(hops.get(next)??0)+1,old=dist.get(leg.to)??Infinity
   if(n<old-1e-8||Math.abs(n-old)<=1e-8&&k<(hops.get(leg.to)??Infinity)){
    dist.set(leg.to,n);hops.set(leg.to,k);previous.set(leg.to,leg)
   }
  }
 }
 if(!previous.has(to))return null
 const legs:TravelLeg[]=[]
 for(let at=to;at!==from;){const leg=previous.get(at);if(!leg)return null;legs.unshift(leg);at=leg.from}
 const total=(type:TravelLeg['mode'])=>legs.filter(l=>l.mode===type).reduce((n,l)=>n+l.units,0)
 const landUnits=total('land'),seaUnits=total('sea')
 return {from,to,mode,legs,stops:[from,...legs.map(l=>l.to)],units:landUnits+seaUnits,landUnits,seaUnits}
}
