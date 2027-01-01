/** Interpretive, non-canonical wildlife. This pure module is deliberately shared
 * with offline validation and can be reused by a mobile renderer without Three. */
export type LandFaunaSpecies='horse'|'stag'|'wolf'|'boar'|'camel'|'bear'|'snowcat'
export type WildlifeRegion='sea'|'mountain'|'forest'|'plains'|string
export type WildlifeClimate={dry:number;ash:number;cold:number}
// Relative to standing model height per second; walk/trot rates were
// measured from the baked sole-contact distance, duty cycle and duration; fast clips are retimed from native strides.
export const faunaProfiles={
 horse:{height:.22,size:.79,walk:.634,trot:1.578,run:4.105,canter:2.024,peak:2.72,cadence:.28,threshold:.03,rest:'browse',habitat:'meadow'},
 stag:{height:.27,size:.72,walk:.574,trot:1.391,run:3.341,canter:0,peak:2.70,cadence:.34,threshold:.13,rest:'browse',habitat:'temperate-woodland'},
 wolf:{height:.18,size:.64,walk:.608,trot:1.858,run:4.8,canter:0,peak:3.35,cadence:.21,threshold:-.14,rest:'sniff',habitat:'northern-woodland'},
 boar:{height:.14,size:.87,walk:.554,trot:1.649,run:2.753,canter:0,peak:2.10,cadence:.35,threshold:.18,rest:'sniff',habitat:'forest-floor'},
 camel:{height:.32,size:.79,walk:.498,trot:1.392,run:3.109,canter:0,peak:1.60,cadence:.18,threshold:-.03,rest:'idle-chew',habitat:'arid-steppe'},
 bear:{height:.22,size:.95,walk:.345,trot:.944,run:2.155,canter:0,peak:1.22,cadence:.23,threshold:.23,rest:'idle',habitat:'boreal-woodland'},
 snowcat:{height:.17,size:.78,walk:.460,trot:1.421,run:3.889,canter:0,peak:2.75,cadence:.26,threshold:.25,rest:'idle',habitat:'alpine'},
} as const
export type WildlifeMember={species:LandFaunaSpecies;group:number;index:number;size:number;cx:number;cy:number;rx:number;ry:number;phase:number;speed:number;lateral:number;longitudinal:number;cadence:number;offset:number;threshold:number}
export type WildlifeTerrain={width:number;height:number;region:(x:number,y:number)=>WildlifeRegion;climate:(x:number,y:number)=>WildlifeClimate;land:(x:number,y:number)=>boolean;elevation:(x:number,y:number)=>number;clear:(x:number,y:number)=>boolean}
const tau=Math.PI*2,clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n)),mod=(a:number,b:number)=>((a%b)+b)%b
export const wildlifeSeeds:{s:LandFaunaSpecies;x:number;y:number;n:number}[]=[
 {s:'horse',x:.46,y:.55,n:4},{s:'horse',x:.54,y:.45,n:3},{s:'horse',x:.79,y:.385,n:4},{s:'horse',x:.81,y:.746,n:3},
 {s:'stag',x:.65,y:.52,n:4},{s:'stag',x:.71,y:.465,n:4},{s:'stag',x:.738,y:.688,n:3},{s:'stag',x:.83,y:.61,n:3},
 {s:'wolf',x:.55,y:.20,n:3},{s:'wolf',x:.73,y:.455,n:3},{s:'wolf',x:.50,y:.17,n:2},
 {s:'boar',x:.675,y:.51,n:3},{s:'boar',x:.755,y:.68,n:3},{s:'boar',x:.72,y:.49,n:2},
 {s:'camel',x:.18,y:.794,n:2},{s:'camel',x:.80,y:.80,n:3},{s:'camel',x:.95,y:.80,n:2},{s:'camel',x:.19,y:.818,n:2},
 {s:'bear',x:.51,y:.19,n:1},{s:'bear',x:.75,y:.48,n:1},{s:'bear',x:.67,y:.53,n:1},
 {s:'snowcat',x:.1444,y:.1278,n:1},{s:'snowcat',x:.535,y:.122,n:1},{s:'snowcat',x:.6111,y:.1944,n:1},
]
/** Home range preference is strict at the center and loose only at forest
 * edges. No invented monster ecology; all destinations are verified against
 * actual geographic relief, climate, settled ground, roads and river masks. */
export function habitatAllows(s:LandFaunaSpecies,r:WildlifeRegion,c:WildlifeClimate,center=false){
 if(r==='sea'||c.ash>.28)return false
 if(s==='camel')return r==='plains'&&c.dry>(center?.62:.51)&&c.cold<.28
 if(s==='snowcat')return (center?r==='mountain'||r==='plains':r==='mountain'||r==='plains')&&c.cold>(center?.48:.38)&&c.dry<.35
 if(s==='horse')return r==='plains'&&c.dry<.57&&c.cold<.46
 if(s==='wolf')return c.dry<.52&&(c.cold>.40||r==='forest'||!center&&r==='plains')
 if(s==='bear')return c.dry<.37&&c.cold<.97&&(r==='forest'||c.cold>.45||!center&&r==='plains')
 return c.dry<.45&&c.cold<.48&&(r==='forest'||!center&&r==='plains')
}
function terrainOK(o:WildlifeTerrain,s:LandFaunaSpecies,x:number,y:number,center=false){
 if(x<.013||x>.987||y<.013||y>.987||!o.land(x,y)||o.clear(x,y)||!habitatAllows(s,o.region(x,y),o.climate(x,y),center))return false
 const d=.06,dx=d/o.width,dy=d/o.height,grad=Math.hypot((o.elevation(x+dx,y)-o.elevation(x-dx,y))/(2*d),(o.elevation(x,y+dy)-o.elevation(x,y-dy))/(2*d))
 return grad<(s==='snowcat'?.64:s==='bear'?.40:s==='wolf'?.38:s==='camel'?.39:.30)
}
function safeRange(o:WildlifeTerrain,s:LandFaunaSpecies,x:number,y:number,r:number,aspect:number,extent:number){
 if(!terrainOK(o,s,x,y,true))return false
 if(s==='snowcat'&&!Array.from({length:12},(_,i)=>i*tau/12).some(a=>o.region(x+Math.cos(a)*1.10/o.width,y+Math.sin(a)*1.10/o.height)==='mountain')&&o.region(x,y)!=='mountain')return false
 for(const fraction of [.48,1])for(let i=0;i<20;i++){
   const a=i*tau/20,xx=x+Math.cos(a)*(r*1.17*fraction+extent)/o.width,yy=y+Math.sin(a)*(r*aspect*1.17*fraction+extent)/o.height
   if(!terrainOK(o,s,xx,yy))return false
 }
 return true
}
export function planWildlife(o:WildlifeTerrain){
 const members:WildlifeMember[]=[],groups:{x:number;y:number;radius:number}[]=[]
 wildlifeSeeds.forEach(({s,x,y,n},g)=>{
  const p=faunaProfiles[s],single=n===1,aspect=.82+((g*7)%5)*.07,extent=single?.10:s==='camel'?.39:s==='wolf'?.38:.36
  let found:{x:number;y:number;r:number}|undefined
  for(const radius of [single?.63:.84,single?.45:.62,single?.32:.43,single?.24:.32]){
   for(let ring=0;ring<=10&&!found;ring++)for(let i=0;i<(ring?10:1)&&!found;i++){
    const angle=(i/10)*tau+g*.66,dist=ring*.39,xx=x+Math.cos(angle)*dist/o.width,yy=y+Math.sin(angle)*dist/o.height
    if(groups.some(q=>Math.hypot((xx-q.x)*o.width,(yy-q.y)*o.height)<.50+Math.min(radius,q.radius)))continue
    if(safeRange(o,s,xx,yy,radius,aspect,extent))found={x:xx,y:yy,r:radius}
   }
   if(found)break
  }
  if(!found)return
  groups.push({x:found.x,y:found.y,radius:found.r})
  const phase=g*2.399963,peak=p.peak*(.87+.05*(g%5)),speed=p.height*p.size*peak/(found.r*Math.sqrt((1+aspect*aspect)/2)),cadence=p.cadence*(.90+.045*(g%5))
  for(let i=0;i<n;i++){
   const rank=Math.ceil(i/2),side=i%2?-1:1,pack=s==='wolf'||s==='camel',gap=s==='camel'?.32:s==='wolf'?.21:s==='boar'?.18:.22
   const lateral=pack?side*rank*gap*.28:side*gap*rank*.86,longitudinal=pack?-i*gap:-rank*gap*.55
   const size=p.size*(.88+.055*((i+g)%5));members.push({species:s,group:g,index:i+g*7,size,cx:found.x,cy:found.y,rx:found.r/o.width,ry:found.r*aspect/o.height,phase,speed,lateral,longitudinal,cadence,offset:g*.87,threshold:p.threshold})
  }
 })
 return members
}
export function activityAt(t:number,cadence:number,offset:number,threshold:number){
 const limit=Math.acos(threshold),span=2*limit,area=(2*Math.sin(limit)-threshold*span)/(1-threshold)
 const integrate=(phase:number)=>{const cycle=Math.floor(phase/tau),u=phase-cycle*tau,z=Math.min(u,span);return cycle*area+(Math.sin(z-limit)+Math.sin(limit)-threshold*z)/(1-threshold)}
 const phase=t*cadence+offset+limit,u=mod(phase,tau),activity=u<span?Math.max(0,(Math.cos(u-limit)-threshold)/(1-threshold)):0
 return {activity,travel:(integrate(phase)-integrate(offset+limit))/cadence}
}
function positionAt(h:WildlifeMember,travel:number,width:number,height:number){
 const a=h.phase+travel*h.speed,c=Math.cos(a),s=Math.sin(a),c2=Math.cos(a*2+h.group*.35),s2=Math.sin(a*2+h.group*.35)
 const cx=h.cx+h.rx*(c+.12*c2),cy=h.cy+h.ry*(s+.12*s2),dx=h.rx*width*(-s-.24*s2),dz=h.ry*height*(c+.24*c2),len=Math.hypot(dx,dz)||1,tx=dx/len,tz=dz/len
 const drift=Math.sin(travel*.38+h.index*1.79)*.018,paceDrift=Math.cos(travel*.23+h.index*1.3)*.025
 return {x:cx+(tz*(h.lateral+drift)+tx*(h.longitudinal+paceDrift))/width,y:cy+(-tx*(h.lateral+drift)+tz*(h.longitudinal+paceDrift))/height,heading:Math.atan2(tx,tz)}
}
export function wildlifePose(h:WildlifeMember,t:number,width:number,height:number){
 const {activity,travel}=activityAt(t,h.cadence,h.offset,h.threshold),p=positionAt(h,travel,width,height),a=positionAt(h,travel-.015,width,height),b=positionAt(h,travel+.015,width,height)
 const speed=Math.hypot((b.x-a.x)*width,(b.y-a.y)*height)/.03*activity
 return {...p,speed,activity,travel,relative:speed/(faunaProfiles[h.species].height*h.size)}
}
export function wildlifeGait(s:LandFaunaSpecies,relative:number,index:number){
 const p=faunaProfiles[s];if(relative<.045)return {clip:index%3===0?'idle':p.rest,rate:.83+(index%7)*.045,still:true}
 const clip=s==='horse'?(relative>3.05?'run':relative>1.84?'canter':relative>p.walk*1.60?'trot':'walk'):(relative>p.trot*(s==='bear'?1.68:s==='camel'?1.65:1.37)?'run':relative>p.walk*1.60?'trot':'walk'),native=clip==='run'?p.run:clip==='canter'?p.canter:clip==='trot'?p.trot:p.walk
 return {clip,rate:clamp(relative/native,.035,1.65),still:false}
}
