import * as THREE from 'three'

import type {FlightBird} from './scene-avian-ecology'
export {birdScaleFactor,planAvianFlights,avianHabitats} from './scene-avian-ecology'
export type {FlightBird,AvianSpecies} from './scene-avian-ecology'

type Terrain={width:number;height:number;elevation:(x:number,y:number)=>number}
/** Continuous flock trajectory: analytic tangent and signed bank, with a
 * terrain-aware clearance envelope. Opposite circling flocks bank opposite
 * ways; a bird no longer snaps vertically with every sampled ground crest. */
export function flightPose(b:FlightBird,t:number,o:Terrain){
 const {width:W,height:H,elevation}=o,omega=b.speed*b.direction,a=t*omega+b.phase,driftX=.00065,driftY=.00070
 const x0=b.cx+Math.cos(a)*b.rx,y0=b.cy+Math.sin(a)*b.ry
 const dx=-Math.sin(a)*b.rx*W*omega,dz=Math.cos(a)*b.ry*H*omega,len=Math.hypot(dx,dz)||1,tx=dx/len,tz=dz/len
 // Echelon separation tracks the true forward tangent. Small independent
 // wingbeat drift gives space between individuals without breaking formation.
 const x=x0+(tz*b.offsetX*W+tx*b.offsetY*H)/W+Math.sin(t*.72+b.index)*driftX
 const y=y0+(-tx*b.offsetX*W+tz*b.offsetY*H)/H+Math.cos(t*.59+b.index)*driftY
 const vx=dx+Math.cos(t*.72+b.index)*driftX*W*.72,vz=dz-Math.sin(t*.59+b.index)*driftY*H*.59
 const ddx=-Math.cos(a)*b.rx*W*omega*omega,ddz=-Math.sin(a)*b.ry*H*omega*omega
 const turn=(dz*ddx-dx*ddz)/(len*len),yaw=Math.atan2(vx,vz)
 const bank=THREE.MathUtils.clamp(-turn*.92*(.68+len*.34),-.37,.37)+Math.sin(t*.8+b.phase+b.index*.12)*.028
 const lead=b.species==='hawk'?1.06:.73,back=lead*.83
 const here=elevation(x,y),ahead=elevation(x+tx*lead/W,y+tz*lead/H),behind=elevation(x-tx*back/W,y-tz*back/H)
 const side=.46,left=elevation(x-tz*side/W,y+tx*side/H),right=elevation(x+tz*side/W,y-tx*side/H)
 const smoothed=(here*2+ahead*2+behind*2+left+right)/8
 const base=(b.species==='hawk'?2.35:b.species==='raven'?1.38:1.16)+.14*Math.sin(t*.56+b.phase+b.index*.36)+Math.abs(b.offsetX)*W*.14
 const height=Math.max(here+.46,smoothed+base)
 const pitch=THREE.MathUtils.clamp(-Math.atan2(ahead-behind,lead+back)*.32-Math.cos(t*.56+b.phase+b.index*.36)*.022,-.18,.18)
 return {x,y,height,clearance:height-here,bank,yaw,pitch,turn}
}