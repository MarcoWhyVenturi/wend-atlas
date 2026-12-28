/** Preserve the fractional frame interval instead of resetting to each callback.
 * A 75 Hz display should not be accidentally capped at 37.5 fps just because
 * consecutive animation callbacks arrive 13.3 ms apart. */
export function pacedFrame(now:number,previous:number,interval:number):number|null {
 const elapsed=now-previous
 if(elapsed+.15<interval)return null
 return elapsed>interval*4?now:previous+Math.max(1,Math.floor((elapsed+.15)/interval))*interval
}
