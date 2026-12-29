const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
/** Display-only monotone interpolation of the actual source G channel.
 * All even output nodes are the original samples, exactly; intermediate
 * values stay within adjacent endpoint values. This never touches binary
 * land, CPU ground elevation, shore distances or water displacement. */
export function renderShoreCoverage(mask:Uint8ClampedArray,w:number,h:number){
 const sw=2*w-1,sh=2*h-1,rows=new Uint8Array(sw*h),samples=new Uint8Array(sw*sh)
 const midpoint=(prev:number,a:number,b:number,next:number)=>Math.round(clamp((-prev+9*a+9*b-next)/16,Math.min(a,b),Math.max(a,b)))
 const green=(i:number,j:number)=>mask[(j*w+i)*4+1]
 for(let j=0;j<h;j++){
   for(let i=0;i<w;i++)rows[j*sw+2*i]=green(i,j)
   for(let i=0;i<w-1;i++)rows[j*sw+2*i+1]=midpoint(green(Math.max(0,i-1),j),green(i,j),green(i+1,j),green(Math.min(w-1,i+2),j))
 }
 for(let j=0;j<h;j++)samples.set(rows.subarray(j*sw,(j+1)*sw),2*j*sw)
 for(let j=0;j<h-1;j++)for(let i=0;i<sw;i++)samples[(2*j+1)*sw+i]=midpoint(rows[Math.max(0,j-1)*sw+i],rows[j*sw+i],rows[(j+1)*sw+i],rows[Math.min(h-1,j+2)*sw+i])
 return {samples,width:sw,height:sh}
}
