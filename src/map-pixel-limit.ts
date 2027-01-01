/** 2D is the registered source raster (4608 × 2411), not generated detail.
 * Keep every device pixel within the original art's supported resolution.
 * A slight downsample avoids the soft enlargement of the previous 1.35 cap.
 * Text is laid out and rendered independently at screen density. */
export const FLAT_MAP_WIDTH=4608,FLAT_MAP_HEIGHT=2411
export const MAX_RASTER_STRETCH=.97
export function flatFitScale(width:number,height:number,mode:'dom'|'webgl'):number {
 return mode==='dom'?Math.min(width/FLAT_MAP_WIDTH,height/FLAT_MAP_HEIGHT)*.96:Math.min(width/(FLAT_MAP_WIDTH*1.025),height/(FLAT_MAP_HEIGHT*1.065))
}
export function flatZoomLimit(fit:number,pixelRatio:number,rasterWidth=FLAT_MAP_WIDTH):number {
 const actual=Math.min(FLAT_MAP_WIDTH,rasterWidth)
 const pxPerNativePixel=Math.max(.00001,fit*pixelRatio*(FLAT_MAP_WIDTH/actual))
 return Math.max(.10,Math.min(14,Math.floor(MAX_RASTER_STRETCH/pxPerNativePixel*100)/100))
}
export function flatMinZoom(maxZoom:number,preferred=.72){return Math.min(preferred,maxZoom)}
/** A larger viewport (including the photo studio) can lower the supported
 * zoom. Remember the user's zoom only when the viewport forces a clamp,
 * and restore it when the ordinary viewport returns. An explicit camera
 * action clears the remembered value; never exceed the source-pixel cap. */
export function fitFlatCameraZoom(zoom:number,maxZoom:number,remembered:number|null,minimum=.72){
 const requested=Math.max(zoom,remembered??zoom)
 return {zoom:Math.min(maxZoom,Math.max(flatMinZoom(maxZoom,minimum),requested)),remembered:requested>maxZoom?requested:null}
}
/** Reveal detail bands at the quality limit, including retina displays whose
 * closest allowed view is still smaller than one CSS pixel per source pixel. */
export function flatDetailZoom(zoom:number,maxZoom:number):number {
 if(zoom>=maxZoom-.005)return Math.max(5,zoom)
 if(zoom<1||maxZoom>=5)return zoom
 const fraction=Math.max(0,Math.min(1,(zoom-1)/(maxZoom-1)))
 return zoom+(5-maxZoom)*fraction
}
