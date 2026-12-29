/** The 2D atlas is registered to the original author image. Never make extra
 * cartographic detail by inventing pixels. Ground and overlays share native size.
 * Allow only gentle linear filtering at the closest view, taking screen pixel density
 * and the actual supported texture raster into account. The full 3D zoom is separate. */
export const FLAT_MAP_WIDTH=4608,FLAT_MAP_HEIGHT=2411
const MAX_RASTER_STRETCH=1.35
export function flatFitScale(width:number,height:number,mode:'dom'|'webgl'):number {
 return mode==='dom'?Math.min(width/FLAT_MAP_WIDTH,height/FLAT_MAP_HEIGHT)*.96:Math.min(width/(FLAT_MAP_WIDTH*1.025),height/(FLAT_MAP_HEIGHT*1.065))
}
export function flatZoomLimit(fit:number,pixelRatio:number,rasterWidth=FLAT_MAP_WIDTH):number {
 const actual=Math.min(FLAT_MAP_WIDTH,rasterWidth)
 const pxPerNativePixel=Math.max(.00001,fit*pixelRatio*(FLAT_MAP_WIDTH/actual))
 return Math.max(1,Math.min(14,Math.floor(MAX_RASTER_STRETCH/pxPerNativePixel*100)/100))
}
/** High-resolution screens reach the pixel-quality limit at a lower camera zoom.
 * Reveal the same settlement/point detail levels, even without overmagnifying
 * the original artwork. Preserve overview and normal mobile zoom behavior. */
export function flatDetailZoom(zoom:number,maxZoom:number):number {
 if(maxZoom>=5||zoom<1)return zoom
 if(maxZoom<=1.01)return zoom>=maxZoom-.005?5:zoom
 const fraction=Math.max(0,Math.min(1,(zoom-1)/(maxZoom-1)))
 return fraction>=.999?5:zoom+(5-maxZoom)*fraction
}
