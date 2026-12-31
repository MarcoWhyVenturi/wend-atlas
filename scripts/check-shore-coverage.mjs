
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import ts from 'typescript';
// Import the same production function via the existing TypeScript toolchain;
// no browser, Python, PNG library, or additional package is required.
const source=ts.transpileModule(readFileSync(new URL('../src/shore-coverage.ts',import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {renderShoreCoverage}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
function verify(data,w,h,label){
 const {samples,width,height}=renderShoreCoverage(data,w,h);
 assert.equal(width,2*w-1);assert.equal(height,2*h-1);assert.equal(samples.length,width*height);
 const G=(x,y)=>data[(y*w+x)*4+1],S=(x,y)=>samples[y*width+x],inside=x=>x>190;
 let exact=0,homogeneous=0,mixed=0;
 const bounded=(v,a,b)=>v>=Math.min(a,b)&&v<=Math.max(a,b);
 // Original center bytes, including G190/191, and both pass clamps.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  assert.equal(S(2*x,2*y),G(x,y),label+': source center moved');exact++;
  if(x<w-1)assert.ok(bounded(S(2*x+1,2*y),G(x,y),G(x+1,y)),label+': horizontal overshoot');
 }
 for(let y=0;y<h-1;y++)for(let x=0;x<width;x++)assert.ok(bounded(S(x,2*y+1),S(x,2*y),S(x,2*y+2)),label+': vertical overshoot');
 // No newly fabricated shore inside homogeneous native cells.
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
  const a=inside(G(x,y)),b=inside(G(x+1,y)),c=inside(G(x,y+1)),d=inside(G(x+1,y+1));
  if(a===b&&a===c&&a===d){
   homogeneous++;
   for(let yy=0;yy<3;yy++)for(let xx=0;xx<3;xx++)assert.equal(inside(S(2*x+xx,2*y+yy)),a,label+': homogeneous cell fabricated land/water');
  }else mixed++;
 }
 return {exact,homogeneous,mixed};
}
function rgba(values){const d=new Uint8ClampedArray(values.length*4);for(let i=0;i<values.length;i++){d[i*4]=255-values[i];d[i*4+1]=values[i];d[i*4+2]=i%256;d[i*4+3]=255}return d}
verify(rgba([190]),1,1,'single water sample');
verify(rgba([191]),1,1,'single land sample');
verify(rgba([0,255,190,191,2,253]),6,1,'horizontal boundary/threshold samples');
verify(rgba([255,0,191,190,254,1]),1,6,'vertical boundary/threshold samples');
verify(rgba([190,191,190,191,190,191,190,191,190]),3,3,'near-threshold checker');
verify(rgba(Array(36).fill(190)),6,6,'uniform water');
verify(rgba(Array(36).fill(191)),6,6,'uniform land');
verify(rgba(Array.from({length:255},(_,i)=>((i*73)^(i*19+7))&255)),15,17,'deterministic mixed grid');
// Decode only the project's canonical noninterlaced 8-bit RGB/RGBA PNG.
// PNG row filtering is lossless; the original G bytes are passed directly
// to the exact production function, without resampling or color transforms.
function decodeMaskPNG(buf){
 assert.deepEqual([...buf.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 let off=8,w=0,h=0,bpp=0;const chunks=[];
 while(off+12<=buf.length){
  const n=buf.readUInt32BE(off),type=buf.subarray(off+4,off+8).toString('ascii'),start=off+8,end=start+n;
  assert.ok(end+4<=buf.length,'truncated PNG chunk');
  if(type==='IHDR'){
   w=buf.readUInt32BE(start);h=buf.readUInt32BE(start+4);
   assert.equal(buf[start+8],8,'mask must be 8-bit');
   const color=buf[start+9];assert.ok(color===2||color===6,'mask must be RGB/RGBA');
   bpp=color===2?3:4;
   assert.equal(buf[start+10],0);assert.equal(buf[start+11],0);assert.equal(buf[start+12],0,'interlaced PNG unsupported');
  }else if(type==='IDAT')chunks.push(buf.subarray(start,end));
  off=end+4;if(type==='IEND')break;
 }
 assert.ok(w>0&&h>0&&bpp&&chunks.length,'PNG missing required dimensions or data');
 const stride=w*bpp,inflated=inflateSync(Buffer.concat(chunks)),rgba=new Uint8ClampedArray(w*h*4);
 assert.equal(inflated.length,(stride+1)*h,'PNG scanline size');
 let prior=new Uint8Array(stride),curr=new Uint8Array(stride),src=0;
 const paeth=(a,b,c)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c};
 for(let y=0;y<h;y++){
  const filter=inflated[src++];assert.ok(filter<=4,'unsupported PNG row filter '+filter);
  for(let i=0;i<stride;i++){
   const a=i>=bpp?curr[i-bpp]:0,b=prior[i],c=i>=bpp?prior[i-bpp]:0;
   const pred=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):paeth(a,b,c);
   curr[i]=(inflated[src++]+pred)&255;
  }
  for(let x=0;x<w;x++){
   const p=(y*w+x)*4,i=x*bpp;rgba[p]=curr[i];rgba[p+1]=curr[i+1];rgba[p+2]=curr[i+2];rgba[p+3]=bpp===4?curr[i+3]:255;
  }
  [prior,curr]=[curr,prior];
 }
 return {rgba,w,h};
}
const real=decodeMaskPNG(readFileSync(process.env.WEND_SHORE_MASK||new URL('../public/map/3d/elevation-v2.png',import.meta.url)));
const report=verify(real.rgba,real.w,real.h,'actual source mask');
assert.equal(report.exact,real.w*real.h);
console.log('Shoreline coverage verified from production function: '+report.exact+' exact native samples, '+report.homogeneous+' homogeneous cells, '+report.mixed+' mixed cells; all midpoint bounds preserved.');
