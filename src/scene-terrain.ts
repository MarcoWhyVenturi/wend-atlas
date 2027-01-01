import type {LightingState} from './scene-lighting'
import * as THREE from 'three'
import {createWaterTiles} from './scene-water-tiles'
import {renderShoreCoverage} from './shore-coverage'

// Original 2D atlas remains untouched. This is an interpretive relief derived
// from its registered coastal mask and painted mountain/woodland guide.
type Region='sea'|'plains'|'forest'|'mountain'
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const fract=(x:number)=>x-Math.floor(x)
const hash=(x:number,y:number)=>fract(Math.sin(x*127.1+y*311.7+73.9)*43758.5453123)
function noise(x:number,y:number){const ix=Math.floor(x),iy=Math.floor(y);let fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);return mix(mix(hash(ix,iy),hash(ix+1,iy),fx),mix(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy)}
function ridges(x:number,y:number){
 let amp=.56,sum=0,norm=0
 for(let i=0;i<5;i++){
   const n=1-Math.abs(noise(x,y)*2-1)
   sum+=amp*n*n;norm+=amp
   const a=x*1.83+y*.87,b=-x*.87+y*1.83;x=a+12.33;y=b+5.41;amp*=.44
 }
 return sum/norm
}
function distanceField(w:number,h:number,source:Uint8Array,landDistance:boolean){
 const d=new Float32Array(w*h)
 for(let i=0;i<d.length;i++)d[i]=Boolean(source[i])===landDistance?1e6:0
 const diag=Math.SQRT2
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x
   if(x>0)d[i]=Math.min(d[i],d[i-1]+1)
   if(y>0){d[i]=Math.min(d[i],d[i-w]+1);if(x>0)d[i]=Math.min(d[i],d[i-w-1]+diag);if(x<w-1)d[i]=Math.min(d[i],d[i-w+1]+diag)}
 }
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
   const i=y*w+x
   if(x<w-1)d[i]=Math.min(d[i],d[i+1]+1)
   if(y<h-1){d[i]=Math.min(d[i],d[i+w]+1);if(x>0)d[i]=Math.min(d[i],d[i+w-1]+diag);if(x<w-1)d[i]=Math.min(d[i],d[i+w+1]+diag)}
 }
 return d
}
const glslNoise=`
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise2(p)*.57+noise2(p*2.11+11.4)*.29+noise2(p*4.18-6.1)*.14;}
`
/** True heightfield visibility: test whether the light ray passes through
 * the actual sculpted elevation. This is terrain shadowing, not an artistic
 * painted shadow baked into the chart. Steps are bounded for mobile quality. */
const glslReliefLight=`
uniform sampler2D reliefMap; uniform float reliefMax; uniform int shadowSteps;
float terrainH(vec2 uv){if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)return 0.;vec2 encoded=texture2D(reliefMap,uv).rg;return (encoded.r*65280.+encoded.g*255.)/65535.*reliefMax;}
float terrainShadow(vec2 uv,float height,vec3 sun,vec2 worldSize){
  vec2 horizontal=sun.xz;float span=max(.001,length(horizontal));
  vec2 dir=horizontal/span/worldSize;float rise=max(.12,sun.y/span),shadow=0.;
  // A soft, exponentially increasing set of distances catches both nearby
  // ridgelines and long sunset shadows without marching across the whole map.
  for(int i=0;i<8;i++){
    if(i>=shadowSteps)break;
    float f=float(i),d=.18*pow(1.68,f);
    float obstruction=terrainH(uv+dir*d)-(height+rise*d+.046+d*.018);
    shadow=max(shadow,smoothstep(.015,.16+d*.055,obstruction)*(1.-smoothstep(4.,8.,d)*.21));
  }
  return shadow;
}
float valleyShade(vec2 uv,float height,vec2 worldSize){
  vec2 d=vec2(.43)/worldSize;
  float avg=(terrainH(uv+vec2(d.x,0.))+terrainH(uv-vec2(d.x,0.))+terrainH(uv+vec2(0.,d.y))+terrainH(uv-vec2(0.,d.y)))*.25;
  return smoothstep(.035,.32,avg-height);
}
`
const glslAtmosphere=`
 uniform vec3 atmosphereColor;uniform float atmosphereNear,atmosphereFar,atmosphereOn;
 vec3 atmosphericColor(vec3 c,vec3 point){if(atmosphereOn<.5)return c;float depth=-(viewMatrix*vec4(point,1.)).z;float fog=smoothstep(atmosphereNear,atmosphereFar,depth);return mix(c,atmosphereColor,fog);}
`
export type TerrainMaterials={meadow:THREE.Texture;granite:THREE.Texture;earth:THREE.Texture;forest?:THREE.Texture;shore?:THREE.Texture;snow?:THREE.Texture}
export function createStrategyTerrain(mask:ImageData,width:number,height:number,geography?:ImageData,palette?:ImageData,roadImage?:ImageData,materials?:TerrainMaterials,bakedRelief?:ImageData,roadProfile?:ImageData,shoreMSAA=true){
 const w=mask.width,h=mask.height,d=mask.data,count=w*h
 const land=new Uint8Array(count)
 for(let i=0;i<count;i++)land[i]=d[i*4+1]>190?1:0
 // Water connected to the chart boundary is sea; closed native-mask bodies
 // are calm inland lakes. Coordinates and shoreline remain unchanged.
 const ocean=new Uint8Array(count),queue=new Int32Array(count);let read=0,write=0
 const addOcean=(k:number)=>{if(!land[k]&&!ocean[k]){ocean[k]=1;queue[write++]=k}}
 for(let i=0;i<w;i++){addOcean(i);addOcean((h-1)*w+i)}
 for(let j=0;j<h;j++){addOcean(j*w);addOcean(j*w+w-1)}
 while(read<write){const k=queue[read++],x=k%w;if(x>0)addOcean(k-1);if(x<w-1)addOcean(k+1);if(k>=w)addOcean(k-w);if(k<count-w)addOcean(k+w)}
 const inland=distanceField(w,h,land,true),offshore=distanceField(w,h,land,false)
 const fresh=new Uint8Array(count);for(let k=0;k<count;k++)fresh[k]=!land[k]&&!ocean[k]?1:0;
 const freshDistance=distanceField(w,h,fresh,false),freshData=new Uint8Array(count);for(let k=0;k<count;k++)freshData[k]=Math.round(clamp(freshDistance[k]*width/w/2.4)*255);
 const freshwaterTex=new THREE.DataTexture(freshData,w,h,THREE.RedFormat);freshwaterTex.minFilter=THREE.LinearFilter;freshwaterTex.magFilter=THREE.LinearFilter;freshwaterTex.needsUpdate=true;
 const relief=new Float32Array(count),surface=new Uint8Array(count*4)
 // A separately encoded high-resolution sculpt is optional. Sample the same
 // geometry source for CPU placement, terrain tiles, and GPU shadow ray steps.
 const fineW=bakedRelief?.width??0,fineH=bakedRelief?.height??0
 const fine=bakedRelief&&fineW>=w&&fineH>=h?new Float32Array(fineW*fineH):null
 if(fine&&bakedRelief)for(let i=0;i<fine.length;i++)fine[i]=(bakedRelief.data[i*4]*256+bakedRelief.data[i*4+1])/65535*4.5
 const fineAt=(x:number,y:number)=>{if(!fine)return 0;const xx=clamp(x)*(fineW-1),yy=clamp(y)*(fineH-1),ix=Math.floor(xx),iy=Math.floor(yy);const nx=Math.min(fineW-1,ix+1),ny=Math.min(fineH-1,iy+1);return mix(mix(fine[iy*fineW+ix],fine[iy*fineW+nx],xx-ix),mix(fine[ny*fineW+ix],fine[ny*fineW+nx],xx-ix),yy-iy)}
 const geoW=geography?.width??1,geoH=geography?.height??1
 const geographyAt=(i:number,j:number,channel:number)=>geography?geography.data[(Math.round(j/(h-1)*(geoH-1))*geoW+Math.round(i/(w-1)*(geoW-1)))*4+channel]/255:0
 const geoData=geography?new Uint8Array(geography.data):new Uint8Array([0,0,0,255])
 // The authored river raster contains a few one-texel necks where
 // bilinear sampling can reveal a gap. A render-only opposed-neighbor closure reconnects
 // those thin channels without dilating a one-sided bank or modifying the
 // source mask, land/water geography, canonical crossings or the 2D map.
 let riverGapRepairs=0;
 if(geography){
   const input=geography.data,row=geoW*4,repaired:number[]=[];
   const pair=(a:number,b:number)=>{const lo=Math.min(a,b),hi=Math.max(a,b);return lo>=64&&hi>=150?Math.min(210,Math.round(Math.sqrt(lo*hi)*1.12)):0};
   for(let j=1;j<geoH-1;j++)for(let i=1;i<geoW-1;i++){
     const k=(j*geoW+i)*4,original=input[k];
     if(original>=100)continue;
     // Bridge only one texel, and only when the two opposed samples contain
     // an anti-aliased river edge AND a strongly registered water core.

     const value=Math.max(pair(input[k-4],input[k+4]),pair(input[k-row],input[k+row]),pair(input[k-row-4],input[k+row+4]),pair(input[k-row+4],input[k+row-4]));
     if(value>original){geoData[k]=value;riverGapRepairs++;repaired.push(k)}
   }
   // A second pass closes two-texel necks only when both endpoints are
   // strongly registered water, and both middle samples are existing
   // anti-aliased source river. This never adds a new channel.
   for(let j=2;j<geoH-2;j++)for(let i=2;i<geoW-2;i++){
     const k=(j*geoW+i)*4,original=input[k];if(original<2||original>=150)continue;
     let value=0;
     for(const d of [4,row,row+4,row-4])for(const sign of [-1,1]){
       const q=d*sign,a=input[k-q],b=input[k+q*2],mid=input[k+q];
       if(a>=150&&b>=150&&mid>=2&&mid<150)value=Math.max(value,Math.min(238,Math.round(Math.sqrt(a*b)*.91)));
     }
     if(value>geoData[k]){if(geoData[k]===original)riverGapRepairs++;geoData[k]=value;repaired.push(k)}
   }
   // Feather only existing anti-aliased river pixels next to a short
   // repaired neck; zero-valued source land never widens in this pass.
   for(const k of repaired)for(const d of [-4,4,-row,row]){
     const q=k+d,original=input[q];if(original<12||original>=110)continue;
     const value=Math.min(148,Math.round(geoData[k]*.78));
     if(value>geoData[q]){if(geoData[q]===original)riverGapRepairs++;geoData[q]=value}
   }
 }
 const paletteW=palette?.width??1,paletteH=palette?.height??1
 const paletteData=palette?new Uint8Array(palette.data):new Uint8Array([0,0,0,255])
 const paletteTex=new THREE.DataTexture(paletteData,paletteW,paletteH,THREE.RGBAFormat)
 paletteTex.magFilter=THREE.LinearFilter;paletteTex.minFilter=THREE.LinearFilter;paletteTex.needsUpdate=true
 const climate=(x:number,y:number)=>{
   const k=(Math.round(clamp(y)*(paletteH-1))*paletteW+Math.round(clamp(x)*(paletteW-1)))*4
   return {dry:paletteData[k]/255,ash:paletteData[k+1]/255,cold:paletteData[k+2]/255}
 }
 const riverCells=new Uint8Array(count)
 if(geography)for(let j=0;j<h;j++)for(let i=0;i<w;i++)riverCells[j*w+i]=geographyAt(i,j,0)>.22?1:0
 const riverDistance=geography?distanceField(w,h,riverCells,false):null
 const roadW=roadImage?.width??1,roadH=roadImage?.height??1,roadData=new Uint8Array(roadW*roadH)
 if(roadImage)for(let i=0;i<roadData.length;i++)roadData[i]=roadImage.data[i*4+3]
 const roadAt=(x:number,y:number)=>roadData[Math.round(clamp(y)*(roadH-1))*roadW+Math.round(clamp(x)*(roadW-1))]/255
 const roadCells=new Uint8Array(count)
 if(roadImage)for(let j=0;j<h;j++)for(let i=0;i<w;i++)roadCells[j*w+i]=roadAt(i/(w-1),j/(h-1))>.15?1:0
 const roadDistance=roadImage?distanceField(w,h,roadCells,false):null
 const roadTexture=new THREE.DataTexture(roadData,roadW,roadH,THREE.RedFormat);roadTexture.magFilter=THREE.LinearFilter;roadTexture.minFilter=THREE.LinearFilter;roadTexture.needsUpdate=true
 const profileW=roadProfile?.width??1,profileH=roadProfile?.height??1,profileData=new Uint8Array(profileW*profileH);if(roadProfile)for(let i=0;i<profileData.length;i++)profileData[i]=roadProfile.data[i*4];const profileTexture=new THREE.DataTexture(profileData,profileW,profileH,THREE.RedFormat);profileTexture.magFilter=THREE.LinearFilter;profileTexture.minFilter=THREE.LinearFilter;profileTexture.needsUpdate=true

 const geoTex=new THREE.DataTexture(geoData,geoW,geoH,THREE.RGBAFormat)
 geoTex.magFilter=THREE.LinearFilter;geoTex.minFilter=THREE.LinearFilter;geoTex.needsUpdate=true
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=j*w+i,x=i/(w-1)*width,y=j/(h-1)*height,guide=d[k*4]/255,forest=d[k*4+2]/255
   if(land[k]&&fine){
     // Two-channel 16-bit source avoids banding and removes runtime erosion cost.
     relief[k]=fineAt(i/(w-1),j/(h-1))
   }else if(land[k]){
     const coast=smooth(0,7,inland[k])
     const u=x*.72+1.4*(noise(x*.11+9,y*.11)-.5),v=y*.72+1.4*(noise(x*.11,y*.11+15)-.5)
     // Locally rotated, stretched ridges give the high terrain connected
     // drainage spines and saddles rather than identical pointed mounds.
     const ru=u*.83-v*.25+(noise(x*.064+12,y*.064)-.5)*2.0,rv=u*.29+v*1.13+(noise(x*.064,y*.064+15)-.5)*2.0
     const ridge=ridges(ru+.43*noise(x*.24,y*.24),rv+.43*noise(x*.24+5,y*.24))
     const erosion=noise(ru*1.9+10,rv*1.9-3)

     const mountain=smooth(.19,.42,guide)
     const broad=Math.pow(guide,1.34)*2.0+mountain*(noise(x*.18,y*.18)-.5)*.48
     const sharp=mountain*Math.pow(ridge,1.18)*(1.05+guide*3.35)*(.88+.24*erosion)
     // Erosion channels break the broad sculpt into interrupted rock shoulders.
     // Their amplitude is capped by the original mountain guide, never by invented geography.
     const fracture=1-Math.abs(noise(ru*2.7+8.4,rv*2.7-2.3)*2-1)
     const shoulder=(noise(ru*4.3+4,rv*4.3-9)-.5)*.28
     const ravines=mountain*guide*(Math.pow(fracture,2.4)*.28+shoulder)

     const rolling=(noise(x*.36,y*.36)-.48)*.34+(noise(x*1.6+9,y*1.6)-.5)*.095
     let heightValue=.10+broad+sharp+rolling*(1-mountain*.55)-ravines
     // Make valleys around recorded watercourses rather than paint a blue stroke
     // up the side of a generated ridge. No extra channel or position is invented.
     if(riverDistance){const valley=1-smooth(0,16,riverDistance[k]);heightValue=mix(heightValue,Math.min(heightValue,.21+guide*.36),valley*.96)}
     relief[k]=.035+coast*Math.max(.06,heightValue-geographyAt(i,j,0)*.09)
   }else relief[k]=0
   // Preserve the original mask's antialiased subpixel shoreline.
   surface[k*4]=Math.round(clamp(.5+(d[k*4+1]-190)/130)*255)
   surface[k*4+1]=land[k]?Math.round(guide*255):ocean[k]?0:255
   surface[k*4+2]=Math.round(forest*255)
   surface[k*4+3]=Math.round(clamp((land[k]?inland[k]:offshore[k])/255)*255)
 }
 let reliefMax=1;for(const z of relief)reliefMax=Math.max(reliefMax,z)
 const highSource=!!fine&&fineW>w&&fineH>h
 if(highSource)reliefMax=4.5
 const reliefData=highSource&&bakedRelief?new Uint8Array(bakedRelief.data):new Uint8Array(count*4)
 if(!highSource)for(let i=0;i<count;i++){const value=Math.round(relief[i]/reliefMax*65535);reliefData[i*4]=value>>8;reliefData[i*4+1]=value&255;reliefData[i*4+3]=255}
 const reliefTex=new THREE.DataTexture(reliefData,highSource?fineW:w,highSource?fineH:h,THREE.RGBAFormat);reliefTex.magFilter=THREE.LinearFilter;reliefTex.minFilter=THREE.LinearFilter;reliefTex.needsUpdate=true
 const idx=(x:number,y:number)=>Math.round(clamp(y)*(h-1))*w+Math.round(clamp(x)*(w-1))
 const elevation=(x:number,y:number)=>{
   // Keep the coast exactly registered: no additional land at subpixels.
   if(highSource&&land[idx(x,y)])return fineAt(x,y)
   const xx=clamp(x)*(w-1),yy=clamp(y)*(h-1),ix=Math.floor(xx),iy=Math.floor(yy)
   const nx=Math.min(w-1,ix+1),ny=Math.min(h-1,iy+1)
   return mix(mix(relief[iy*w+ix],relief[iy*w+nx],xx-ix),mix(relief[ny*w+ix],relief[ny*w+nx],xx-ix),yy-iy)
 }
 const region=(x:number,y:number):Region=>{const k=idx(x,y);return !land[k]?'sea':d[k*4]>=77?'mountain':d[k*4+2]>=105?'forest':'plains'}
 const tex=new THREE.DataTexture(surface,w,h,THREE.RGBAFormat)
 // DataTexture row zero corresponds to the image's north edge. Shader uses
 // (u,1-v) for world UV, so no mirrored geography.
 tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true
 // Separate display-only shore coverage, sampled at exactly registered
 // source pixel centers. The original guide remains the physics source.
 const visualShore=renderShoreCoverage(d,w,h)
 const visualShoreTex=new THREE.DataTexture(visualShore.samples,visualShore.width,visualShore.height,THREE.RedFormat)
 visualShoreTex.magFilter=THREE.LinearFilter;visualShoreTex.minFilter=THREE.LinearFilter;visualShoreTex.generateMipmaps=false;visualShoreTex.needsUpdate=true
 const sx=800,sy=Math.round(sx*height/width)
 const geometry=new THREE.PlaneGeometry(width,height,sx,sy);geometry.rotateX(-Math.PI/2)
 const pos=geometry.attributes.position,uv=geometry.attributes.uv
 for(let i=0;i<pos.count;i++)pos.setY(i,elevation(uv.getX(i),1-uv.getY(i)))
 pos.needsUpdate=true;geometry.computeVertexNormals()
 // Skip open-ocean surface cells entirely; the separate water mesh fills them.
 // Keep a conservative two-native-pixel land margin so tiny canonical islands survive.
 const activeIndices:number[]=[],riverIndices:number[]=[],roadIndices:number[]=[]
 const spanX=sx+1
 for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){
   const k=idx((i+.5)/sx,(j+.5)/sy)
   if(!land[k]&&offshore[k]>3.5)continue
   const a=j*spanX+i,b=a+spanX,c=b+1,e=a+1
   activeIndices.push(a,b,e,b,c,e)
   // A sparse subset of the real relief triangles. Sample a conservative
   // margin so narrow tributaries cannot fall through between vertices.
   if(geography&&riverDistance&&riverDistance[k]<6.5)riverIndices.push(a,b,e,b,c,e)
   if(roadImage&&roadDistance&&roadDistance[k]<6.5)roadIndices.push(a,b,e,b,c,e)
 }
 geometry.setIndex(activeIndices)

 const neutralMaterial=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1,THREE.RGBAFormat);neutralMaterial.needsUpdate=true
 const uniforms={atmosphereColor:{value:new THREE.Vector3(.5,.56,.58)},atmosphereNear:{value:125},atmosphereFar:{value:145},atmosphereOn:{value:0},structureMap:{value:neutralMaterial as THREE.Texture},structureMatrix:{value:new THREE.Matrix4()},structureShadow:{value:0},boundaryMap:{value:neutralMaterial as THREE.Texture},boundaryOpacity:{value:0},materialMeadow:{value:materials?.meadow??neutralMaterial},materialGranite:{value:materials?.granite??neutralMaterial},materialEarth:{value:materials?.earth??neutralMaterial},materialForest:{value:materials?.forest??materials?.meadow??neutralMaterial},materialShore:{value:materials?.shore??materials?.earth??neutralMaterial},materialSnow:{value:materials?.snow??neutralMaterial},ecosystemDetail:{value:materials?.forest&&materials?.shore&&materials?.snow?1:0},microDetail:{value:materials?1:0},reliefMap:{value:reliefTex},reliefMax:{value:reliefMax},shadowSteps:{value:8},lightDirection:{value:new THREE.Vector3(-.64,.85,-.52).normalize()},landTint:{value:new THREE.Vector3(1,1,1)},waterTint:{value:new THREE.Vector3(1,1,1)},reflectionTint:{value:new THREE.Vector3(.55,.55,.48)},lightAmbient:{value:.54},lightDirect:{value:.60},reflectionPower:{value:1},guide:{value:tex},visualShore:{value:visualShoreTex},visualShoreSize:{value:new THREE.Vector2(visualShore.width,visualShore.height)},visualShoreAA:{value:shoreMSAA?1:0},freshwaterMap:{value:freshwaterTex},roadMask:{value:roadTexture},roadProfile:{value:profileTexture},roadProfileOn:{value:roadProfile?1:0},roadProjectionOn:{value:roadImage?1:0},geoMap:{value:geoTex},paletteMap:{value:paletteTex},worldSize:{value:new THREE.Vector2(width,height)},time:{value:0},waves:{value:1},cloudsOn:{value:1},harborLightCount:{value:0},harborLight:{value:Array.from({length:4},()=>new THREE.Vector4())},cloudCount:{value:0},cloudBanks:{value:Array.from({length:12},()=>new THREE.Vector4())},cloudShapes:{value:Array.from({length:12},()=>new THREE.Vector4())}}
 const material=new THREE.ShaderMaterial({
   uniforms,side:THREE.FrontSide,alphaToCoverage:shoreMSAA,
   vertexShader:`
    varying vec2 mapUV; varying vec3 pWorld,nWorld;
    void main(){mapUV=vec2(uv.x,1.-uv.y);pWorld=position;nWorld=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    uniform vec2 visualShoreSize;uniform float visualShoreAA;
    uniform vec3 lightDirection,landTint;uniform float lightAmbient,lightDirect;uniform sampler2D guide,visualShore,geoMap,paletteMap,freshwaterMap,materialMeadow,materialGranite,materialEarth,materialForest,materialShore,materialSnow,roadMask,roadProfile; uniform float roadProfileOn,roadProjectionOn; uniform vec2 worldSize; uniform float time,cloudsOn,microDetail,ecosystemDetail; uniform int cloudCount; uniform vec4 cloudBanks[12],cloudShapes[12]; varying vec2 mapUV; varying vec3 pWorld,nWorld;
    ${glslNoise}
    ${glslReliefLight}
    ${glslAtmosphere}
    #include <packing>
    uniform sampler2D structureMap,boundaryMap;uniform mat4 structureMatrix;uniform float structureShadow,boundaryOpacity;
    float structureOcclusion(vec3 pos){
      if(structureShadow<.5)return 0.;
      vec4 q=structureMatrix*vec4(pos+vec3(0.,.018,0.),1.);vec3 p=q.xyz/q.w;
      if(p.x<.007||p.x>.993||p.y<.007||p.y>.993||p.z<0.||p.z>1.)return 0.;
      float shade=0.;vec2 delta=vec2(1.6)/1024.;
      for(int j=0;j<2;j++)for(int i=0;i<2;i++){
        float depth=unpackRGBAToDepth(texture2D(structureMap,p.xy+(vec2(float(i),float(j))-.5)*delta));
        shade+=smoothstep(.00003,.0012,p.z-depth-.00033);
      }
      return shade/4.;
    }
    float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    void main(){
      vec4 sampleMap=texture2D(guide,mapUV);
      // G=190 remains water and G=191 remains land. Exact native sample
      // centers survive interpolation; fwidth limits visible antialiasing
      // to about one output pixel. Opaque MSAA coverage preserves normal
      // depth interaction with the water surface rather than alpha blending.
      vec2 shoreUV=(clamp(mapUV,0.,1.)*(visualShoreSize-1.)+.5)/visualShoreSize;
      float shoreSigned=texture2D(visualShore,shoreUV).r-190.5/255.;
      float shoreAA=clamp(fwidth(shoreSigned)*.55,.001,.16);
      // A GPU without default-framebuffer MSAA gets the exact point-centered
      // threshold, never partial-coverage fragments admitted as solid land.
      float shoreCoverage=visualShoreAA>.5?smoothstep(-shoreAA,shoreAA,shoreSigned):step(0.,shoreSigned);
      if(shoreCoverage<.008)discard;
      vec3 n=normalize(nWorld);vec2 p=pWorld.xz;vec2 features=texture2D(geoMap,mapUV).rg;
      vec3 biome=texture2D(paletteMap,mapUV).rgb;
      float slope=1.-max(0.,n.y),alt=pWorld.y;
      vec2 warp=vec2(fbm(p*.24+2.3),fbm(p*.24-8.1))-.5;
      float coarse=fbm(p*.45+warp*.68),grain=fbm(p*6.5),fine=noise2(p*26.);
      float broadPatch=fbm(p*.25+warp*1.7);
      float meadowPatch=fbm(p*1.4+warp*.9);
      float pixelWorld=max(length(dFdx(p)),length(dFdy(p)));
      float microFade=1.-smoothstep(.045,.19,pixelWorld);
      float fineFade=1.-smoothstep(.018,.065,pixelWorld);
      // Local geographic colour only: no original forest/mountain artwork is projected.
      float dry=clamp(biome.r*1.45,0.,1.),ash=clamp(biome.g,0.,1.),cold=clamp(biome.b,0.,1.);
      float patches=fbm(p*.73+3.);
      dry=clamp(dry*(.77+.44*patches),0.,1.);
      ash=clamp(ash*(.80+.36*patches),0.,1.);

      float wood=smoothstep(.19,.64,sampleMap.b);
      vec3 grassy=mix(vec3(.165,.257,.127),vec3(.43,.455,.26),smoothstep(.14,.84,coarse));
      grassy=mix(grassy,mix(vec3(.168,.294,.168),vec3(.49,.462,.278),smoothstep(.22,.76,broadPatch)),.28);
      // Wet meadows and different annual growth on the same source biome.
      float meadowBands=smoothstep(.30,.73,fbm(p*.56+warp*2.1));
      float wetMeadow=(1.-dry)*(1.-ash)*(1.-cold*.6)*(1.-smoothstep(.5,1.4,alt));
      grassy=mix(grassy,vec3(.21,.39,.20)*(.86+.27*coarse),wetMeadow*meadowBands*.24);
      grassy*=.92+.18*meadowPatch;
      float exposedSoil=smoothstep(.63,.83,fbm(p*1.15+warp*2.3))*(1.-wood)*(1.-wetMeadow*.35)*(1.-cold*.45);
      grassy=mix(grassy,mix(vec3(.30,.255,.17),vec3(.43,.38,.25),coarse),exposedSoil*.24);
      vec3 drySoil=mix(vec3(.43,.33,.19),vec3(.66,.51,.29),coarse);
      vec3 ashSoil=mix(vec3(.19,.18,.17),vec3(.36,.31,.27),coarse);
      grassy=mix(grassy,drySoil,dry*.93);
      grassy=mix(grassy,ashSoil,ash*.94);
      grassy=mix(grassy,vec3(.45,.48,.41),cold*.36);
      // Forests read as a mosaic of sheltered moss, leaf litter and sunny
      // clearings rather than the same dark grey-green everywhere. Reuse the
      // existing world-scale fields so the broad patches remain stable at
      // strategic zoom and cost no additional texture or noise samples.
      float woodlandOpen=smoothstep(.32,.74,broadPatch*.68+meadowPatch*.32);
      float litter=smoothstep(.39,.72,meadowPatch*.58+patches*.42)*(1.-woodlandOpen*.65);
      vec3 moss=mix(vec3(.105,.193,.145),vec3(.255,.342,.171),smoothstep(.15,.82,coarse));
      vec3 leafMould=mix(vec3(.185,.169,.107),vec3(.365,.299,.157),coarse);
      vec3 deepWood=mix(moss,leafMould,litter*.72);
      deepWood=mix(deepWood,vec3(.345,.387,.198)*(.87+.24*coarse),woodlandOpen*.56);
      deepWood=mix(deepWood,vec3(.37,.32,.18),dry*.70);
      deepWood=mix(deepWood,vec3(.22,.215,.18),ash*.77);
      deepWood=mix(deepWood,vec3(.31,.37,.32),cold*.60);
      vec3 base=mix(grassy,deepWood,wood*.86);
      float rock=smoothstep(.16,.58,slope)*.91+smoothstep(.62,2.75,alt)*.45;
      rock=clamp(rock+(grain-.5)*.19,0.,1.);
      float sediment=fbm(vec2(dot(p,vec2(2.15,1.05)),alt*3.7+dot(p,vec2(.82,-.47)))+warp*.52);
      float fissures=1.-abs(noise2(vec2(dot(p,vec2(3.2,1.7)),alt*6.7+dot(p,vec2(.9,-.64)))+warp*.75)*2.-1.);
      float cliff=smoothstep(.23,.66,slope);
      vec3 stone=mix(vec3(.12,.17,.20),vec3(.43,.43,.40),smoothstep(.10,.93,grain*.14+sediment*.86));
      float mineral=fbm(vec2(p.x*1.6+p.y*.6,alt*2.2+p.y*.32));
      stone=mix(stone,vec3(.29,.35,.36),smoothstep(.33,.75,mineral)*cliff*.27);
      stone*=1.-smoothstep(.67,.96,fissures)*cliff*.31*microFade;
      stone=mix(stone,mix(vec3(.38,.27,.18),vec3(.56,.42,.28),grain),dry*.58);
      stone=mix(stone,mix(vec3(.16,.15,.15),vec3(.33,.29,.27),grain),ash*.85);
      // Weathered bedding seams and broken mineral veins, projected in 3D
      // so steep cliffs have vertical depth without smearing a flat texture.
      float geologyBend=noise2(p*.58+7.3)-.5;
      vec2 beddingUV=vec2(dot(p,vec2(1.24,.79)),(alt+dot(p,vec2(.22,-.14)))*7.8+geologyBend*1.85);
      float bed=noise2(beddingUV);
      float strata=bed*2.-1.;
      float seam=smoothstep(.34,.72,strata)*smoothstep(.22,.73,sediment)*cliff;
      stone*=1.-seam*.32*microFade;
      stone+=vec3(.043,.042,.035)*smoothstep(.36,.75,-strata)*cliff*microFade;
      // Irregular fracture sheets span several real 3D triangles without
      // repeating along a planar texture. Subtle warm and cold mineral bands
      // reveal the folds and ledges of exposed cliff faces.
      vec2 fractureUV=vec2(p.x*4.9+p.y*1.7,alt*6.2+p.y*.86);
      float fractures=1.-abs(noise2(fractureUV+vec2(grain*1.3,sediment*.9))*2.-1.);
      float fault=smoothstep(.69,.94,fractures)*cliff*microFade;
      float oxidized=smoothstep(.43,.82,fbm(vec2(p.x*2.2-p.y*.62,alt*3.4+p.y*.24)))*cliff;
      stone=mix(stone,stone*vec3(1.19,1.035,.88),oxidized*.34);
      stone*=1.-fault*.24;
      stone+=vec3(.046,.048,.044)*smoothstep(.58,.81,noise2(fractureUV*.72+9.))*cliff*microFade;
      base=mix(base,stone,rock);
      float snowline=2.60+mapUV.y*1.12+(coarse-.5)*.93-cold*1.29;
      float snow=smoothstep(snowline,snowline+.64,alt)*(1.-smoothstep(.45,.83,slope))*.96;
      snow=max(snow,smoothstep(snowline+.65,snowline+1.3,alt)*.48);
      snow=max(snow,features.g*(1.-smoothstep(.36,.82,slope)*.72));
      // Northern snow fills sheltered gullies; harsh rock remains exposed.
      float driftSnow=clamp(cold*.68+features.g*.62,0.,1.)*smoothstep(.23,.85,alt)*(1.-smoothstep(.33,.73,slope))*(.52+.48*broadPatch);
      snow=max(snow,driftSnow);
      // Karve's own illustrated winter harbor has lower coastal snowfields,
      // broken by wind-scoured ground and the original wet shoreline. This
      // affects only the real 3D material; never source geography or 2D art.
      float karveDistance=length((mapUV-vec2(.47701,.22608))*worldSize);
      float karveWinter=(1.-smoothstep(2.75,4.9,karveDistance))*smoothstep(.004,.020,sampleMap.a);
      if(karveWinter>.001){
        float windSnow=smoothstep(.24,.70,coarse*.39+grain*.22+fbm(p*2.7)*.39);
        float snowPatches=karveWinter*windSnow*(1.-smoothstep(.34,.79,slope))*.84;
        snow=max(snow,snowPatches);
      }
      // Snow settles in channels and sheltered slopes, but real steep rock
      // shoulders break through the snow cover. The regional snow mask stays
      // authoritative; this is local terrain interpretation.
      float exposure=smoothstep(.35,.82,slope)*smoothstep(.32,.78,fbm(vec2(p.x*1.5+p.y*.43,pWorld.y*3.2+p.y*.32)))*smoothstep(.35,1.1,alt);
      snow*=1.-exposure*(.42+.37*cliff);
      // Wind strips snow from exposed bedrock shoulders, leaving patches in sheltered channels.
      float scour=smoothstep(.19,.62,slope)*smoothstep(.36,.80,sediment)*smoothstep(.42,1.35,alt);
      snow*=1.-scour*.29;
      // Real cross-slope concavity catches snow in mountain gullies.
      // The heightfield remains untouched and the feature is limited to
      // cold highlands at a readable scale; steep exposed rock stays bare.
      if(cold>.23&&alt>.55&&pixelWorld<.18){
        vec2 side=normalize(vec2(-n.z,n.x)+vec2(.0001,0.));
        vec2 reach=side*.16/worldSize;
        float trough=(terrainH(mapUV+reach)+terrainH(mapUV-reach))*.5-alt;
        float pocket=smoothstep(.006,.063,trough)*smoothstep(.23,.62,cold);
        float broken=smoothstep(.20,.78,fbm(vec2(p.x*1.8+p.y*.65,alt*4.2+p.y*.34)));
        float runoff=pocket*(.56+.44*broken)*(1.-smoothstep(.52,.88,slope));
        snow=max(snow,runoff*.80);
      }
      snow=clamp(snow,0.,1.);
      float snowWeather=fbm(vec2(dot(p,vec2(2.45,.79)),dot(p,vec2(-.54,2.4))+alt*1.34)+warp*.42);
      base=mix(base,mix(vec3(.55,.65,.73),vec3(.91,.95,.95),smoothstep(.12,.87,snowWeather)),snow);
      // Three original painterly albedo tiles are detail materials only.
      // The actual geography and climate palette remain the registered map data.
      // Two rotated samples and mirrored wrapping suppress repetitive tile seams;
      // triplanar rock sampling remains vertical on real cliff geometry.
      float materialBump=0.;
      if(microDetail>.01&&pixelWorld<.25){
        vec2 uv0=p*.78+warp*.30,uv1=vec2(p.y,-p.x)*1.13+vec2(.37,.83);
        float m0=luma(texture2D(materialMeadow,uv0).rgb),m1=luma(texture2D(materialMeadow,uv1).rgb);
        float meadow=mix(m0,m1,.46)/.3143;
        float earth=mix(luma(texture2D(materialEarth,uv0*.86).rgb),luma(texture2D(materialEarth,uv1*.72).rgb),.42)/.5833;
        vec3 weights=pow(abs(n),vec3(3.0));weights/=max(.001,weights.x+weights.y+weights.z);
        // Rotate and gently warp each world-space projection independently. This breaks
        // mirror symmetry without planar stretching or more texture fetches.
        vec2 gx=vec2(pWorld.z*.82+alt*.26,alt*1.09-pWorld.z*.16)+warp*.14;
        vec2 gy=vec2(dot(p,vec2(.83,.39)),dot(p,vec2(-.39,.83)))+warp*.12;
        vec2 gz=vec2(pWorld.x*.89-alt*.29,alt*1.03+pWorld.x*.17)-warp*.13;
        vec3 granitePigment=texture2D(materialGranite,gx).rgb*weights.x+texture2D(materialGranite,gy).rgb*weights.y+texture2D(materialGranite,gz).rgb*weights.z;
        float granite=luma(granitePigment)/.3095;
        float sampleValue=mix(mix(meadow,earth,dry),granite,rock);
        float detailFade=(1.-smoothstep(.040,.21,pixelWorld))*microDetail;
        if(ecosystemDetail>.5&&pixelWorld<.13){
          float forest=mix(luma(texture2D(materialForest,uv0*.75).rgb),luma(texture2D(materialForest,uv1*.90).rgb),.44)/.2094;
          float shore=mix(luma(texture2D(materialShore,uv0*.92).rgb),luma(texture2D(materialShore,uv1*.78).rgb),.40)/.4217;
          float crust=mix(luma(texture2D(materialSnow,uv0*1.08).rgb),luma(texture2D(materialSnow,uv1*.86).rgb),.42)/.7423;
          float coast=(1.-smoothstep(.006,.026,sampleMap.a))*(1.-rock*.76);
          float eco=1.-smoothstep(.045,.13,pixelWorld);
          sampleValue=mix(sampleValue,forest,wood*(1.-dry*.8)*(1.-rock)*eco*.82);
          sampleValue=mix(sampleValue,shore,coast*eco*.85);
          sampleValue=mix(sampleValue,crust,snow*eco*.82);
        }
        base*=mix(1.,clamp(sampleValue,.47,1.70),detailFade*(.45+.45*rock)*(1.-snow*.20));
        base+=(granitePigment-vec3(luma(granitePigment)))*rock*(1.-snow)*(1.-dry*.72)*(1.-ash*.63)*detailFade*.19;
        materialBump=(sampleValue-1.)*.010*detailFade*mix(1.,.67,cliff);

      }

      float beach=1.-smoothstep(.006,.022,sampleMap.a);base=mix(base,vec3(.56,.50,.34),beach*.73);
      // Honar's existing arid palette receives wind-sculpted sand, not meadow.
      // Blend from the green north through dry scrub to the desert core. No
      // coast, rivers, landmarks or terrain height coordinates are changed.
      float honarMask=smoothstep(.105,.135,mapUV.x)*(1.-smoothstep(.245,.275,mapUV.x))*smoothstep(.645,.70,mapUV.y)*(1.-smoothstep(.91,.95,mapUV.y));
      float duneZone=honarMask*smoothstep(.54,.82,biome.r)*(1.-smoothstep(.85,1.15,alt))*(1.-beach);
      float sandMask=honarMask*smoothstep(.42,.86,biome.r)*(1.-rock*mix(.82,.24,duneZone))*(1.-beach*.48);
      // Match the actual wind direction and asymmetric native relief v11.
      // Color is only a surface interpretation; height is the encoded mesh.
      // The terrain generator uses absolute map coordinates, not the
      // centred WebGL plane. Compute the same phase so light and colour
      // track the dune crests rather than forming offset false ridges.
      vec2 desertXY=mapUV*worldSize;
      vec2 dunes=vec2(desertXY.x*.91+desertXY.y*.42,desertXY.y*.91-desertXY.x*.42);
      float sandFlow=fbm(dunes*.54+warp*.65);
      float dunePhase=fract(dunes.x*.49+.20*sin(dunes.y*.45)+.12*sin(dunes.y*.99+dunes.x*.13));
      float duneFace=smoothstep(.05,.69,dunePhase)*(1.-smoothstep(.70,.985,dunePhase));
      // Fine directional wind ripples are derivative-filtered at distance.
      // Long smooth undulations are no longer buried in generic gravel noise.
      float ripplePhase=dunes.x*74.+4.3*fbm(dunes*1.8)+3.8*sin(dunes.y*2.1);
      float rippleFootprint=max(abs(dFdx(ripplePhase)),abs(dFdy(ripplePhase)));
      float rippleAA=1.-smoothstep(.52,2.8,rippleFootprint);
      float rippleRidge=sin(ripplePhase)+.23*sin(ripplePhase*2.+.56);
      float ripplePatch=smoothstep(.20,.82,fbm(dunes*.96+1.9));
      float sandRipple=rippleRidge*rippleAA*fineFade*(.34+.66*ripplePatch);
      float sandSpeckle=noise2(dunes*23.)-.5;
      vec3 duneColor=mix(vec3(.59,.432,.263),vec3(.84,.683,.45),smoothstep(.10,.93,duneFace*.64+sandFlow*.36));
      duneColor*=.985+.019*sandRipple+.042*noise2(dunes*4.)+.012*sandSpeckle*fineFade;
      base=mix(base,duneColor,sandMask*.96);
      float wetBand=(1.-smoothstep(.002,.012,sampleMap.a))*(1.-rock*.72);
      vec3 honarWetSand=mix(vec3(.32,.27,.19),vec3(.65,.54,.33),smoothstep(.002,.022,sampleMap.a));
      base=mix(base,honarWetSand,honarMask*wetBand*.83);
      // Closed-water distance derives from flood-filling the actual map.
      // A mottled narrow moist bank surrounds existing fresh water only.
      float freshDist=texture2D(freshwaterMap,mapUV).r*2.4;
      float oasisBank=honarMask*smoothstep(.18,.66,biome.r)*(1.-smoothstep(.24,.75,freshDist))*smoothstep(.065,.14,freshDist)*(1.-rock*.85);
      float oasisPatch=smoothstep(.15,.84,fbm(p*3.5+warp*.5));
      vec3 oasisGreen=mix(vec3(.26,.30,.15),vec3(.36,.49,.23),oasisPatch);
      base=mix(base,oasisGreen,oasisBank*(.34+.48*oasisPatch));
      float gravel=smoothstep(.64,.86,noise2(p*18.+4.));
      float surfaceGrain=mix(grain,sediment,cliff*.82);
      base*=mix(.91+.18*surfaceGrain+.17*(fine-.5)*fineFade*(1.-cliff*.84),.985+.035*grain,sandMask);
      base=mix(base,base*1.18+vec3(.02,.018,.01),gravel*microFade*(.14+.29*rock+.18*dry)*(1.-sandMask*.88));
      // Roads are part of the actual terrain material, never a second mesh
      // suspended above its slopes. Source mask and profile are still exact.
      // Every road receives the same local slope, shadow, clouds and light.
      float roadBlend=0.,roadBump=0.;
      if(roadProjectionOn>.5){
        float roadAlpha=texture2D(roadMask,mapUV).r;
        if(roadAlpha>.10&&features.r<.56){
          float roadClose=1.-smoothstep(.045,.20,pixelWorld);
          float profile=texture2D(roadProfile,mapUV).r;
          float wear=roadClose*roadProfileOn;
          float roadDirtNoise=mix(coarse,grain,.38);
          vec3 dirt=mix(vec3(.42,.34,.26),vec3(.53,.47,.37),roadDirtNoise);
          dirt=mix(dirt,vec3(.42,.39,.33),biome.g*.78);
          dirt=mix(dirt,vec3(.58,.49,.36),biome.r*.56);
          float wheel=exp(-pow((profile-.55)/.22,2.))*(.78+.22*grain);
          float middle=smoothstep(.75,.98,profile)*smoothstep(.31,.75,grain);
          float soil=luma(texture2D(materialEarth,p*1.42+warp*.12).rgb)/.5833;
          dirt*=mix(1.,clamp(soil,.65,1.28),roadClose*microDetail*.38);
          dirt*=1.-wheel*(.14+.11*biome.r)*wear;
          dirt=mix(dirt,mix(dirt,base,.61),middle*wear*.30*(1.-biome.r*.72));
          float frostPatch=smoothstep(.22,.76,grain);
          float coldTrack=smoothstep(.24,.76,max(biome.b*.87,features.g*.88)+.14*smoothstep(1.05,1.9,alt))*(1.-biome.r*.75);
          float dryTrack=smoothstep(.28,.78,biome.r)*(1.-coldTrack);
          vec3 compactSand=mix(vec3(.48,.38,.27),vec3(.66,.54,.37),roadDirtNoise)*(1.-wheel*.12*wear);
          dirt=mix(dirt,compactSand,dryTrack*.76);
          vec3 slush=mix(vec3(.36,.37,.35),vec3(.49,.50,.47),roadDirtNoise)*(1.-wheel*.09*wear);
          dirt=mix(dirt,slush,coldTrack*.74);
          float snowShoulder=(1.-smoothstep(.15,.52,profile))*(.65+.35*frostPatch);
          float snowMiddle=smoothstep(.78,.98,profile)*(.48+.52*frostPatch);
          float snowCover=clamp((snowShoulder*.72+snowMiddle*.55)*(1.-wheel*.65)*coldTrack*roadProfileOn,0.,.74);
          vec3 packedSnow=mix(vec3(.57,.62,.61),vec3(.79,.83,.79),.25+.65*roadDirtNoise);
          dirt=mix(dirt,packedSnow,snowCover);
          // Fine gravel and worn twin tracks only where the original alpha
          // exists, softer at its edge and at strategic distance.
          float gravel=smoothstep(.77,.93,noise2(p*44.));
          dirt+=vec3(.048,.039,.030)*gravel*wear*(1.-snowCover);
          float shoulder=smoothstep(.20,.72,roadAlpha);
          dirt=mix(base,dirt,.72+.28*shoulder);
          roadBlend=smoothstep(.16,.77,roadAlpha)*(1.-smoothstep(.23,.56,features.r));
          base=mix(base,dirt,roadBlend*.94);
          roadBump=((soil-1.)*.002+middle*.0025-wheel*.0042+gravel*.002)*wear*(1.-snowCover*.58);
        }
      }
      // Screen-space bump derivative: geometry supplies the main slope.
      // Albedo tiles remain untouched; the finest diffuse contrast is not
      // necessarily physical height. Dampen only the soft, flat ground
      // normal response, where quad derivatives can create square stipple.
      float softGround=(1.-rock)*(1.-smoothstep(.08,.45,slope))*(1.-snow*.65);
      float fineNormalFade=mix(1.,1.-smoothstep(.22,.90,pixelWorld*26.),softGround);
      // A high-contrast thresholded fault field belongs in pigment, not in
      // the derivative normal: its square noise-cell contours became artificial
      // grooves on steep faces. Let the actual mesh shape the cliff and let
      // the existing granite tile supply its fine microrelief.
      float surfacePixel=max(length(dFdx(pWorld)),length(dFdy(pWorld)));
      float rockNormalFade=1.-smoothstep(.023,.10,surfacePixel);
      float proceduralBump=((surfaceGrain-.5)*.015*microFade*mix(1.,.65,softGround)+(fine-.5)*.003*fineFade*mix(1.,.25,softGround)*fineNormalFade)*(1.-cliff*.96);
      float rockBump=materialBump*mix(1.,.30,softGround)*mix(1.,rockNormalFade*.72,cliff);
      float bump=(proceduralBump+rockBump)*(1.-sandMask*.78)*(1.-snow*.56)+sandMask*sandRipple*.00065;
      bump=mix(bump,roadBump,roadBlend);
      vec3 q0=dFdx(pWorld),q1=dFdy(pWorld);
      vec3 r0=cross(q1,n),r1=cross(n,q0);
      float det=dot(q0,r0);
      if(abs(det)>.0000001){
        vec3 grad=(r0*dFdx(bump)+r1*dFdy(bump))/det;
        float normalLimit=mix(.34,.10,cliff);
        n=normalize(n-grad*min(1.,normalLimit/max(.001,length(grad))));
      }
      vec3 sun=lightDirection;
      float lit=max(0.,dot(n,sun));
      float shadow=terrainShadow(mapUV,alt,sun,worldSize);
      float ao=shadowSteps>=6?valleyShade(mapUV,alt,worldSize):0.;
      float shade=lightAmbient*(1.-ao*.38)+lightDirect*lit*(1.-shadow*.88);
      base*=shade;
      base*=1.-structureOcclusion(pWorld)*(.28+.18*lit);
      float cloudShadow=0.;
      if(cloudsOn>.5)for(int i=0;i<12;i++){
        if(i>=cloudCount)break;
        vec4 bank=cloudBanks[i];
        // Actual moving bank center (XZ), shadow density, and world altitude. Project
        // onto this terrain height along the current day/dusk/night sun ray.
        vec2 center=bank.xy-lightDirection.xz*max(0.,bank.w-alt)/max(.24,lightDirection.y);
        vec4 shape=cloudShapes[i];vec2 delta=p-center;
        // Conservative box bound avoids ellipse work for distant banks.
        if(max(abs(delta.x),abs(delta.y))*min(shape.x,shape.y)>1.60)continue;
        vec2 q=vec2(shape.z*delta.x-shape.w*delta.y,shape.w*delta.x+shape.z*delta.y)*shape.xy;
        vec2 q2=(q-vec2(.26,-.15))*vec2(1.18,.91);
        cloudShadow=max(cloudShadow,(1.-smoothstep(.12,1.06,min(dot(q,q),dot(q2,q2))))*bank.z);
      }
      base*=1.-cloudShadow*min(.23,lightDirect*.29);
      base+=vec3(.045,.053,.049)*(1.-lit)*(1.-shadow*.45);
      float river=smoothstep(.26,.83,features.r);
      base=mix(base,mix(vec3(.065,.20,.21),vec3(.16,.32,.31),grain),river*.94);
      // Snow reflects blue skylight even in warm dusk; the rest of the
      // atlas retains its chosen day/night colour grade.
      float warmGrade=clamp((landTint.r-landTint.b)*1.65,0.,1.);
      vec3 snowTint=mix(landTint,vec3(1.04,.99,.96),snow*.76*warmGrade);
      vec3 painted=base*snowTint;
      if(boundaryOpacity>.001){
        vec3 line=texture2D(boundaryMap,mapUV).rgb;
        // On close relief, ink is painted directly onto the visible slope,
        // not a second raised mesh. The double line remains distinguishable
        // on pale rock and dark forest soil without resembling a road.
        float margin=smoothstep(.04,.86,line.r)*boundaryOpacity;
        float core=smoothstep(.05,.87,line.g)*boundaryOpacity;
        float steep=smoothstep(.14,.50,slope);
        painted=mix(painted,painted*.67+vec3(.085,.025,.034),margin*.45);
        // Muted wine-red ink on dark rock; deeper oxblood on pale fields.
        // Only the actual source dots receive a stronger mark, and on steep
        // terrain the mark fades into the fine line instead of stretching.
        vec3 ink=mix(vec3(.58,.32,.29),vec3(.43,.17,.18),smoothstep(.20,.62,luma(painted)));
        painted=mix(painted,ink*landTint,core*mix(.64,.44,steep));
        float sourceDot=smoothstep(.05,.72,line.b)*boundaryOpacity*(1.-steep*.92);
        painted=mix(painted,ink*landTint,sourceDot*.66);
      }
      float cameraRange=length(cameraPosition-pWorld);float haze=smoothstep(26.,140.,cameraRange)*.075;painted=mix(painted,vec3(.43,.48,.47)*landTint,haze);gl_FragColor=vec4(atmosphericColor(painted,pWorld),shoreCoverage);
      // The palette above is authored in display-space for a muted, tactile atlas.
    }
   `
 })
 const waterMaterial=new THREE.ShaderMaterial({
  uniforms,side:THREE.FrontSide,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 mapUV; varying vec3 pWorld;uniform float time,waves;uniform vec2 worldSize;uniform sampler2D guide;
   attribute vec4 waveEdge;attribute float waveEdgeMix;
   // Integer-valued lattice arithmetic stays in the exact highp float range.
float waveHash21(vec2 p){
 vec2 a=mod(p,251.);float n=mod(a.x*73.+a.y*173.+19.,251.);
 return mod(n*n*17.+n*19.+23.,251.)/251.;
}
float waveNoise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(waveHash21(i),waveHash21(i+vec2(1,0)),f.x),mix(waveHash21(i+vec2(0,1)),waveHash21(i+vec2(1,1)),f.x),f.y);}
float waveFbm(vec2 p){return waveNoise2(p)*.57+waveNoise2(p*2.11+11.4)*.29+waveNoise2(p*4.18-6.1)*.14;}
   float waterHeight(vec2 xz){
     vec2 uv=xz/worldSize+.5,drift=vec2(time*.13,-time*.08);
     vec4 sampleMap=texture2D(guide,clamp(uv,0.,1.));
     float lake=smoothstep(.72,.97,sampleMap.g)*(1.-smoothstep(.3,.55,sampleMap.r));
     float phase=waveFbm(xz*.095)*4.2;
     float swell=sin(dot(xz,vec2(.86,.35))+time*.58+phase)*.041
        +sin(dot(xz,vec2(-.22,.74))-time*.45+phase*.7)*.031;
     float small=sin(dot(xz,vec2(2.22,3.33))+time*1.34+phase*.9)*.011
        +sin(dot(xz,vec2(-3.32,1.11))-time*1.04+phase*.7)*.008;
     // Hidden water vertices beneath land must not carry full ocean swell:
     // interpolation across the dry/wet triangle otherwise raises a jagged
     // ring on quiet inland shores. Freeze the dry edge and ease into swell
     // using the actual offshore distance, not distance *inland*.
     float wet=1.-smoothstep(.28,.66,sampleMap.r);
     float offshore=sampleMap.a*255.*wet;
     float shoreAmplitude=mix(.035,1.,smoothstep(.25,9.5,offshore))*wet;
     return waves*(swell+small+.052*(waveFbm(xz*.73+drift)-.5))*(1.-lake*.82)*shoreAmplitude;
   }
   void main(){
     mapUV=position.xz/worldSize+.5;vec3 p=position;
     float displaced=waterHeight(p.xz);
     if(waveEdgeMix>=0.)displaced=mix(waterHeight(waveEdge.xy),waterHeight(waveEdge.zw),waveEdgeMix);
     p.y+=displaced;pWorld=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:`
   uniform vec3 lightDirection,waterTint,reflectionTint,landTint;uniform float reflectionPower;uniform int harborLightCount;uniform vec4 harborLight[4];uniform sampler2D guide,paletteMap,geoMap;uniform vec2 worldSize;uniform float time,waves,cloudsOn;uniform int cloudCount;uniform vec4 cloudBanks[12],cloudShapes[12];varying vec2 mapUV; varying vec3 pWorld;
   ${glslNoise}
   ${glslReliefLight}
    ${glslAtmosphere}
   void main(){
    vec4 s=texture2D(guide,clamp(mapUV,0.,1.));
    float outside=max(max(-mapUV.x,mapUV.x-1.),max(-mapUV.y,mapUV.y-1.));
    if(outside>0.){float extra=length((mapUV-clamp(mapUV,0.,1.))*worldSize);s=vec4(0.,0.,0.,min(1.,s.a+extra/25.5));}
    vec2 p=pWorld.xz;
    float d=(s.r>.5?0.:s.a)*255.,near=1.-smoothstep(1.,28.,d),shelf=1.-smoothstep(16.,84.,d);
    float lake=smoothstep(.72,.97,s.g)*(1.-smoothstep(.3,.55,s.r));
    float clouds=fbm(p*.095);
    // Continuous distance-derived bathymetric colour. The broad blue-green
    // shelf and the narrow mineral-green shallows must remain distinguishable.
    float deepShelf=(1.-smoothstep(42.,178.,d))*.62;
    vec3 col=mix(vec3(.015,.045,.086),vec3(.039,.110,.159),deepShelf);
    col=mix(col,vec3(.058,.162,.199),shelf*.83);
    col=mix(col,vec3(.108,.251,.250),near*.73);
    // A shallow, geography-derived sea floor tint (not a claim about the
    // unknown underwater canon) and rippling refracted sun near the beach.
    float shallow=(1.-smoothstep(.3,7.2,d))*(1.-lake*.55);
    float sandPatch=fbm(p*3.3+fbm(p*.69)*3.7);
    vec3 seabed=mix(vec3(.19,.28,.23),vec3(.36,.39,.26),smoothstep(.2,.83,sandPatch));
    // A slightly more readable shallow-water bed; colour comes from the
    // coast-distance field, and never from broad decorative contour bands.
    col=mix(col,seabed,shallow*.32);
    // Patchy suspended-light shelf, purely optical. Source shore distance,
    // registered coast and actual displacement remain exactly unchanged.
    float shelfVariation=noise2(p*.43+vec2(7.3,13.9));
    float coastalScatter=(1.-smoothstep(4.,48.,d))*(1.-smoothstep(.25,.62,s.r))*(1.-lake);
    float scatterPatch=smoothstep(.25,.82,.64*shelfVariation+.36*sandPatch);
    col=mix(col,mix(vec3(.082,.180,.184),vec3(.166,.267,.232),scatterPatch),
       coastalScatter*(.055+.17*scatterPatch));
    // Warm water around Honar has a locally shallower, more luminous hue.
    // Source geography always wins; inland lakes retain calm freshwater color.
    float honarWater=smoothstep(.075,.125,mapUV.x)*(1.-smoothstep(.265,.32,mapUV.x))*smoothstep(.59,.66,mapUV.y)*(1.-smoothstep(.94,.99,mapUV.y))*(1.-lake);
    vec3 warmSea=mix(vec3(.025,.12,.21),vec3(.09,.37,.35),near*.78);
    warmSea=mix(warmSea,vec3(.35,.47,.34),shallow*.55);
    col=mix(col,warmSea,honarWater*.62);
    col*=.82+.32*clouds;
    // Closed inland water bodies get a quiet, visible shallow shelf and
    // deeper blue-green water. This reads as a lake rather than ocean foam
    // or a flat colour cutout, without changing its registered shore.
    float lakeShelf=1.-smoothstep(1.,19.,d);
    float lakeBank=1.-smoothstep(.36,5.8,d);
    float lakeBasin=1.-smoothstep(16.,67.,d);
    vec3 lakeDepth=mix(vec3(.019,.067,.106),vec3(.052,.150,.175),lakeBasin*.91);
    lakeDepth=mix(lakeDepth,vec3(.082,.203,.198),lakeShelf*.80);
    vec3 lakeBed=mix(vec3(.15,.245,.196),vec3(.29,.39,.27),sandPatch);
    lakeDepth=mix(lakeDepth,lakeBed,lakeBank*lakeBank*.35);
    col=mix(col,lakeDepth*(.82+.32*clouds),lake*.96);
    // Wind-driven reflection normals, not broad ornamental sine lines.
    // Three crossing wavelength bands are independently warped and attenuated
    // by projected pixel footprint. Lakes retain only a fraction of wind slope;
    // the fine band and intermittent gust patches supply natural quiet motion.
    vec2 drift=vec2(time*.10,-time*.065)*waves;
    float pixelWorld=max(length(dFdx(p)),length(dFdy(p)));
    float closeWater=1.-smoothstep(.060,.21,pixelWorld);
    vec2 dirA=normalize(vec2(.74,.67)),dirB=normalize(vec2(-.82,.57)),dirC=normalize(vec2(.32,-.95));
    vec2 warp=vec2(noise2(p*.64+vec2(9.2,1.6)+drift*.14),noise2(p*.73+vec2(-4.3,15.6)-drift*.18))*.83;
    vec2 field=p+warp;
    float windPatchValue=noise2(p*.72+drift*.22);
    float windPatches=smoothstep(.24,.79,windPatchValue);
    float finePatch=smoothstep(.28,.80,noise2(p*2.45+warp*.83-drift*.4));
    float ocean=1.-lake;
    // Broad phase A carries body motion only; the independently modulated
    // B/C packets carry the visible broken wind shoulders at close scale.
    float phaseA=dot(field,dirA)*11.2+noise2(p*.81+drift*.26)*4.8-time*.87*waves;
    float phaseB=dot(field,dirB)*21.6+noise2(p*1.43-drift*.33)*5.6+time*1.27*waves+1.6*ocean*(windPatchValue-.5);
    float phaseC=dot(field,dirC)*44.5+noise2(p*2.9+drift*.38)*5.3-time*1.76*waves+1.25*ocean*(finePatch-.5);
    // Derivatives also capture local phase warping, not merely the nominal
    // wavelength. At a distance the timbered-looking S bands dissolve.
    float aaA=1.-smoothstep(.44,2.2,max(pixelWorld*11.2,ocean*max(abs(dFdx(phaseA)),abs(dFdy(phaseA)))));
    float aaB=1.-smoothstep(.44,2.2,max(pixelWorld*21.6,ocean*max(abs(dFdx(phaseB)),abs(dFdy(phaseB)))));
    float aaC=1.-smoothstep(.44,2.2,max(pixelWorld*44.5,ocean*max(abs(dFdx(phaseC)),abs(dFdy(phaseC)))));
    float waveA=sin(phaseA),waveB=sin(phaseB),waveC=sin(phaseC);
    // Finest short chop bends along the two existing swell phases, so it
    // cannot form mechanical parallel lines. Its own projected derivatives
    // fade glints before they alias when the atlas is zoomed out.
    vec2 dirD=normalize(vec2(.61,-.79));
    float phaseD=dot(field,dirD)*83.+2.9*waveA+1.8*waveB-time*2.34*waves;
    float aaD=1.-smoothstep(.34,1.76,max(abs(dFdx(phaseD)),abs(dFdy(phaseD))));
    float waveD=sin(phaseD);
    // Ocean chop is an independently bent, irregular facet field,
    // not a continuous sine contour. Its small packets use world coordinates.
    vec2 facetAcross=vec2(-dirA.y,dirA.x);
    vec2 seaUV=vec2(dot(p,dirA)*3.6,dot(p,facetAcross)*14.0)+warp*.58
        +vec2(windPatchValue-.5,finePatch-.5)*vec2(.62,.83)+drift*vec2(.85,1.6);
    vec2 lakeUV=p*4.8+warp*.7+drift*.85;
    vec2 nUV=mix(seaUV,lakeUV,lake);
    float facetAA=1.-smoothstep(.35,1.36,max(length(dFdx(nUV)),length(dFdy(nUV))));
    float baseWave=noise2(nUV),stepN=mix(.21,.065,lake);
    vec2 noiseDelta=vec2(noise2(nUV+vec2(stepN,0.)),noise2(nUV+vec2(0.,stepN)))-baseWave;
    vec2 irregularSlope=(dirA*noiseDelta.x+facetAcross*noiseDelta.y)*.29*facetAA;
    vec2 noiseSlope=mix(irregularSlope,noiseDelta*.17*aaB,lake);
    // A second, independent crossing chop octave feeds the actual optical
    // normal and paired crest/trough reflectance. Its middle-scale envelope
    // survives common atlas camera footprints, unlike sub-pixel glitter.
    vec2 fineAxis=normalize(vec2(.98,.20)),fineAcross=vec2(-fineAxis.y,fineAxis.x);
    vec2 fineSeaUV=vec2(dot(p,fineAxis)*8.5,dot(p,fineAcross)*18.7)+warp*vec2(.86,.68)
       +vec2(windPatchValue-.5,baseWave-.5)*vec2(.40,.48)+vec2(waveB*.12,waveA*.19)-drift*vec2(.75,1.10);
    vec2 fineLakeUV=p*4.8+warp-drift*.2;
    float fineSample=noise2(mix(fineSeaUV,fineLakeUV,lake));
    vec2 fineDiff=vec2(noise2(fineSeaUV+vec2(.19,0.)),noise2(fineSeaUV+vec2(0.,.24)))-fineSample;
    float fineDelta=fineDiff.y;
    float fineFacetAA=1.-smoothstep(.38,1.78,max(length(dFdx(fineSeaUV)),length(dFdy(fineSeaUV))));
    float crossingPacket=(.30+.70*smoothstep(.28,.76,windPatchValue))*(.38+.62*finePatch);
    vec2 crossingSlope=(fineAxis*fineDiff.x+fineAcross*fineDiff.y)*fineFacetAA*crossingPacket*.19*(1.-lake);
    float broadPacket=smoothstep(.39,.79,windPatchValue)*(.25+.75*finePatch);
    float shoulderPacket=smoothstep(.22,.78,baseWave)*(.36+.64*finePatch);
    vec2 gradient=dirA*cos(phaseA)*mix(.002,.032,lake)*aaA*mix(.20+.80*broadPacket,.45+.55*windPatches,lake)*(1.-lake*.66)
       +dirB*cos(phaseB)*mix(.007,.024,lake)*aaB*mix(.25+.75*shoulderPacket,.30+.70*finePatch,lake)*(1.-lake*.64)
       +dirC*cos(phaseC)*mix(.009,.023,lake)*aaC*mix(.23+.77*shoulderPacket,.36+.64*windPatches,lake)*(1.-lake*.54)
       +dirD*cos(phaseD)*mix(.009,.016,lake)*aaD*(.22+.78*finePatch)*(1.-lake*.58)
       +noiseSlope*(.45+.55*windPatches)*(1.-lake*.61)
       +crossingSlope;
    // Long gust lanes measured along and across the prevailing wind. Two
    // independent stretched noise bands break up the regular short phases.
    vec2 alongWind=normalize(vec2(.85,.53)),acrossWind=vec2(-alongWind.y,alongWind.x);
    vec2 windUV=vec2(dot(p,alongWind),dot(p,acrossWind));
    float windLane=noise2(windUV*vec2(.33,2.45)+vec2(-time*.037,time*.014)*waves+warp*.38);
    float windVeil=noise2(windUV*vec2(.17,1.05)+vec2(-time*.014,time*.005)*waves);
    float laneStrength=smoothstep(.26,.80,windLane)*(.42+.58*windVeil);
    float laneAA=1.-smoothstep(.24,1.1,pixelWorld*2.45);
    float microCurrent=dot(field,dirA)*13.9+noise2(p*.88+warp)*6.6-time*.72*waves;
    float microAA=1.-smoothstep(.34,2.15,pixelWorld*13.9);
    // Visually break the long current ribbons without changing actual swell.
    gradient+=dirA*cos(microCurrent)*microAA*laneStrength*mix(.001,.027,lake)
        +acrossWind*((windLane-.5)*mix(.013,.042*.79,lake)*laneAA);
    gradient*=waves*(.34+.66*closeWater);
    vec3 normal=normalize(vec3(-gradient.x,1.,-gradient.y));
    vec3 geometricNormal=normalize(cross(dFdx(pWorld),dFdy(pWorld)));
    geometricNormal*=geometricNormal.y<0.?-1.:1.;
    // Swell remains in native geometry, but a much lighter fragment blend
    // avoids stretched specular reflection stripes from coarse triangles.
    normal=normalize(mix(normal,geometricNormal,mix(.003,.065,lake)*closeWater*(1.-near*.92)*(1.-lake*.97)));
    vec3 eye=normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)),sun=lightDirection;
    float fresnel=.035+.66*pow(1.-max(0.,dot(normal,eye)),4.);
    vec3 halfVector=normalize(sun+eye);
    float glint=pow(max(0.,dot(normal,halfVector)),42.);
    float softGlint=pow(max(0.,dot(normal,halfVector)),10.);
    // Broader rough-water lobe under the same actual sun and surface normal.
    // No fixed screen-space highlight or raster overlay is involved.
    float satinGlint=pow(max(0.,dot(normal,halfVector)),mix(5.,7.,lake));
    // A broad rough-water reflection rises under the real sky direction.
    // Fine slopes vary the lobe locally, so this is not a screen-space glow.
    float silverSpread=pow(max(0.,dot(normal,halfVector)),mix(3.2,7.,lake));
    float silverPacket=(.26+.74*windVeil)*(.50+.50*windPatches);
    // Slate-blue horizon lobe; softer than the continuous bright satin
    // ribbon. Existing freshwater reflection is unchanged.
    col=mix(col,mix(vec3(.32,.42,.51),vec3(.29,.42,.47),lake),fresnel*mix(.79,.94,lake));
    col+=reflectionTint*reflectionPower*satinGlint*(mix(.008,.012,lake)+mix(.015,.032,lake)*laneStrength)*waves*laneAA;
    col+=reflectionTint*reflectionPower*silverSpread*(.018+.055*silverPacket)*ocean*waves*laneAA;
    // A reflected sky lobe changes with the actual view and surface normal.
    // The horizon's lighter tone supplies visible short reflection streaks
    // even when the sun's specular half vector is outside the camera view.
    vec3 skyRay=reflect(-eye,normal);
    float skyHorizon=pow(1.-clamp(skyRay.y,0.,1.),1.8);
    vec3 skyTone=mix(vec3(.24,.34,.45),vec3(.41,.52,.56),skyHorizon);
    col=mix(col,skyTone,fresnel*.12);
    // The same drifting cloud-bank coordinates shade land and reflect in
    // actual displaced water. Trace the reflection ray to the cloud layer.
    float reflectedCloud=0.;
    if(cloudsOn>.5&&closeWater>.12&&shadowSteps>=6){
      // Distant cloud silhouettes use a softer normal than local highlights:
      // they should drift as spacious masses, not stripe the water.
      vec3 cloudNormal=normalize(mix(vec3(0.,1.,0.),normal,mix(.60,.32,lake)));
      vec3 reflected=reflect(-eye,cloudNormal);
      for(int i=0;i<12;i++){if(i>=cloudCount)break;vec4 bank=cloudBanks[i];
        vec2 projected=p+reflected.xz*max(.6,bank.w-pWorld.y)/max(.08,reflected.y);
        vec4 shape=cloudShapes[i];vec2 delta=projected-bank.xy;
        if(max(abs(delta.x),abs(delta.y))*min(shape.x,shape.y)>1.10)continue;
        vec2 q=vec2(shape.z*delta.x-shape.w*delta.y,shape.w*delta.x+shape.z*delta.y)*shape.xy;
        float q2=dot(q,q);if(q2>=1.06)continue;
        // The old expression evaluated expensive fBm even outside each footprint.
        reflectedCloud=max(reflectedCloud,(1.-smoothstep(.14,1.06,q2))*(.62+.38*fbm(projected*.38+bank.w))*bank.z);
      }
    }
    col=mix(col,mix(vec3(.25,.34,.37),reflectionTint,.34),reflectedCloud*(.085+fresnel*.35));
    // A bounded mirror ray through the very same 16-bit relief used for
    // geometry and terrain shadows. It catches the silhouette of nearby
    // coastline ridges and hills without a second whole-scene render pass.
    // This is a terrain reflection (not a reflection of buildings or ships).
    if(shadowSteps>=6&&closeWater>.13&&outside<.015&&(near>.035||lake>.60)){
      vec3 ray=reflect(-eye,normal);
      float span=length(ray.xz);
      if(ray.y>.035&&span>.08){
        vec2 direction=ray.xz/span/worldSize;
        float rise=ray.y/span,origin=pWorld.y-.09,previous=0.,hit=-1.;
        for(int i=0;i<8;i++){
          if(i>=shadowSteps)break;
          float lengthWorld=.16*pow(1.65,float(i));
          vec2 uv=mapUV+direction*lengthWorld;
          float h=terrainH(uv);
          if(h>origin+rise*lengthWorld+.019&&texture2D(guide,clamp(uv,0.,1.)).r>.56){hit=lengthWorld;break;}
          previous=lengthWorld;
        }
        if(hit>0.){
          float lo=previous,hi=hit;
          for(int j=0;j<3;j++){
            float mid=(lo+hi)*.5;vec2 uv=mapUV+direction*mid;
            if(terrainH(uv)>origin+rise*mid+.019&&texture2D(guide,clamp(uv,0.,1.)).r>.54)hi=mid;else lo=mid;
          }
          vec2 hitUV=mapUV+direction*hi,delta=vec2(.092)/worldSize;
          float altHit=terrainH(hitUV);vec3 hitBiome=texture2D(paletteMap,hitUV).rgb;
          vec4 hitMap=texture2D(guide,hitUV);
          float dx=(terrainH(hitUV+vec2(delta.x,0.))-terrainH(hitUV-vec2(delta.x,0.)))/.184;
          float dz=(terrainH(hitUV+vec2(0.,delta.y))-terrainH(hitUV-vec2(0.,delta.y)))/.184;
          vec3 nHit=normalize(vec3(-dx,1.,-dz));
          float stone=smoothstep(.21,.95,length(vec2(dx,dz)))*.86;
          vec3 ground=mix(vec3(.23,.32,.18),vec3(.12,.20,.15),smoothstep(.15,.60,hitMap.b));
          ground=mix(ground,vec3(.48,.36,.22),hitBiome.r*.8);
          ground=mix(ground,vec3(.24,.23,.20),hitBiome.g*.75);
          ground=mix(ground,vec3(.31,.34,.35),stone);
          float snow=smoothstep(1.65-hitBiome.b*.95,2.35-hitBiome.b*.96,altHit)*(1.-smoothstep(.40,2.3,length(vec2(dx,dz))));
          snow=max(snow,texture2D(geoMap,hitUV).g*.67);
          ground=mix(ground,vec3(.66,.75,.77),clamp(snow,0.,.86));
          ground*=.48+.40*max(0.,dot(nHit,sun));
          ground=mix(ground*landTint,vec3(.14,.22,.27),.22+smoothstep(.7,4.6,hi)*.42);
          float strength=(.13+.49*pow(1.-max(0.,dot(normal,eye)),1.5))*closeWater*(1.-smoothstep(3.7,5.5,hi));
          strength*=mix(.80,1.23,lake);
          col=mix(col,ground,clamp(strength,0.,.46));
        }
      }
    }
    vec2 causticWarp=warp*3.1;
    vec2 causticUV=p*5.7+causticWarp+vec2(time*.14,-time*.09)*waves;
    float causticField=smoothstep(.65,.88,fbm(causticUV))*smoothstep(.28,.80,noise2(p*2.8+causticWarp));
    col+=vec3(.075,.10,.060)*causticField*shallow*closeWater*(.35+.45*waves)*(1.-lake*.76);

    // A few coherent highlights on real wave shoulders, rather than long
    // cyan outlines. Ocean gusts alter their intensity and the finer wind
    // bands cross at a different angle. Quiet lakes have minute broken silver
    // flecks and no ocean crest/whitecap layer. All bands are screen-filtered.
    float oceanWind=(1.-lake)*waves*closeWater;
    float calmWind=lake*waves*closeWater;
    // Non-periodic colour masses replace the repetitive bright/dark S
    // contours: cooler offshore slate and subtle teal in gust patches.
    // Reuse the already evaluated wind noise (no extra texture samples).
    float seaPigment=clamp(.56*windVeil+.44*windPatchValue,0.,1.);
    vec3 seaVariation=mix(vec3(.96,1.02,1.13),vec3(1.09,1.12,1.01),seaPigment);
    col=mix(col,col*seaVariation,ocean*(.36-.16*honarWater));
    col*=1.+ocean*((windVeil-.5)*.070+(windPatchValue-.5)*.040);
    float waveBody=waveA*.23*aaA+waveB*.47*aaB+waveC*.30*aaC;
    float crestPatch=smoothstep(.44,.82,windPatchValue)*(.14+.86*shoulderPacket);
    float oceanCrests=smoothstep(.58,.94,waveBody)*crestPatch*aaA;
    float crossRipple=smoothstep(.52,.94,waveB*.60+waveC*.40)*shoulderPacket*aaB;
    // Small wind facets light on one shoulder and shade on the other.
    // Light tint follows the actual sky/sun, not flat white painted stripes.
    float facetGroup=(.33+.67*windPatches)*(.35+.65*shoulderPacket);
    float forwardFacet=smoothstep(.018,.18,noiseDelta.y)*facetGroup*facetAA;
    float shadedFacet=smoothstep(.020,.20,-noiseDelta.y)*facetAA;
    float facetTop=smoothstep(.58,.88,baseWave)*(.35+.65*finePatch)*facetAA;
    vec3 waterLight=mix(vec3(.18,.30,.36),reflectionTint,.38);
    // Independent finer crossing packets preserve close-up surface detail.
    // Re-use the previous lake-silver and whitecap noise evaluations.
    float fineGroup=(.26+.74*smoothstep(.24,.81,windPatches))*(.42+.58*finePatch)*fineFacetAA;
    float fineLight=smoothstep(.016,.16,fineDelta)*smoothstep(.28,.69,fineSample)*fineGroup;
    float fineShade=smoothstep(.026,.20,-fineDelta)*fineGroup;
    float sporadicGleam=smoothstep(.72,.93,fineSample)*smoothstep(.50,.85,finePatch)*fineGroup;
    col*=1.+oceanWind*(waveBody*.010+(baseWave-.5)*.19*facetAA-shadedFacet*.075-fineShade*.055)
           +calmWind*(waveB*.030*aaB+waveC*.015*aaC+(baseWave-.5)*.024*aaB);
    col+=waterLight*reflectionPower*oceanWind*(forwardFacet*.14+facetTop*.070+fineLight*.18+sporadicGleam*.09)*(.53+.47*fresnel);
    col+=reflectionTint*oceanWind*(oceanCrests*(.004+.008*fresnel)+crossRipple*.013)*(.30+.70*windPatches);
    col+=glint*reflectionTint*reflectionPower*(.024+.061*windPatches)*(.32+.68*closeWater)*mix(.10+.90*shoulderPacket,.26+.74*finePatch,lake);
    col+=softGlint*reflectionTint*mix(.014,.021,lake)*reflectionPower;
    // Gust lanes subtly disturb the reflected sky colour across measurable
    // world distances; short broken highlights remain bound to wind shoulders.
    float laneRipple=smoothstep(.28,.90,sin(microCurrent)*.65+waveB*.35)*microAA;
    float streakShade=(windLane-.5)*mix(.010+.018*windVeil,.055+.075*windVeil,lake)*laneAA*waves;
    col*=1.+streakShade;
    col+=reflectionTint*reflectionPower*laneRipple*laneStrength*mix(.003,.032,lake)*(.40+.60*closeWater)*waves;
    float fineLakePatch=smoothstep(.32,.81,fineSample);
    float quietSilver=smoothstep(.56,.96,waveC*.63+waveB*.37)*max(aaC,.48*aaB)*fineLakePatch;
    col+=reflectionTint*quietSilver*calmWind*(.032+.024*fresnel);
    // Paired narrow bright crest and dark trough, derived from animated
    // short wave shoulders. Wind packets interrupt both ends; two independent
    // scales give irregular, legible little currents rather than uniform lines.
    float packet=smoothstep(.22,.72,finePatch)*(.35+.65*laneStrength)*mix(.20+.80*shoulderPacket,1.,lake);
    float fineCrest=smoothstep(.59,.95,sin(phaseC+1.28*waveA))*aaC*packet;
    float fineTrough=smoothstep(.46,.95,sin(phaseC+1.28*waveA+1.31))*aaC*packet;
    float shortCrest=smoothstep(.68,.96,waveD)*aaD*smoothstep(.18,.80,windPatches)*(.38+.62*finePatch)*mix(.28+.72*shoulderPacket,1.,lake);
    float shortTrough=smoothstep(.48,.96,sin(phaseD+1.29))*aaD*smoothstep(.21,.79,windPatches);
    float oceanChop=(fineCrest*.018+shortCrest*.016)*(.40+.60*closeWater);
    float lakeChop=(fineCrest*.021+shortCrest*.023)*(.64+.36*windPatches);
    // Keep subtle blue-green body colour in troughs and use light/time tint
    // for glints; highlights are not neutral white speckle or a screen overlay.
    col*=1.-waves*(1.-lake*.63)*(fineTrough*mix(.022,.075,lake)+shortTrough*mix(.013*(.28+.72*shoulderPacket),.048,lake))*closeWater;
    vec3 creaseTint=mix(skyTone,reflectionTint,.62);
    col+=creaseTint*reflectionPower*waves*mix(oceanChop,lakeChop,lake)*(.60+.40*fresnel);
    float whitecap=smoothstep(.68,.93,waveBody)*smoothstep(.71,.90,fineSample)*smoothstep(.58,.89,windPatches)*(1.-near*.87);
    float capChop=whitecap*shortCrest*(1.-near*.75);
    col=mix(col,vec3(.43,.57,.64),(whitecap*.065+capChop*.075)*oceanWind);

    // Source coast distance remains fixed. Narrow, intermittent surf is
    // confined to the first one or two source texels; no repeated concentric
    // foam rings around islands. Freshwater has only a faint damp shore lip.
    float shoreBreak=noise2(p*6.7+warp+drift*.60);
    float shoreGrain=noise2(p*12.8+warp*.83-drift*.37);
    float waveShore=max(0.,d+(shoreBreak-.5)*.75*(1.-smoothstep(1.5,4.0,d)));
    float clusters=smoothstep(.34,.79,shoreBreak)*smoothstep(.18,.78,shoreGrain);
    float lip=(1.-smoothstep(.05,1.35,waveShore))*clusters;
    float washDistance=.46+.38*sin(time*.83*waves+noise2(p*1.9+warp)*5.7);
    float thinWash=(1.-smoothstep(.05,.30,abs(waveShore-washDistance)))*(1.-smoothstep(.75,2.13,waveShore))*clusters;
    float warmWash=honarWater*(1.-smoothstep(.12,2.3,waveShore))*clusters;
    // Estimate exposure from the registered shore-distance field: coastal
    // normal points offshore, and a farther sample detects sheltered channels.
    // Only exposed ocean-facing stretches can receive these brighter breakers.
    float exposure=0.;
    if(lake<.10&&d<5.&&outside<.003&&closeWater>.15){
      vec2 stepUV=vec2(.075)/worldSize;
      float dx=texture2D(guide,mapUV+vec2(stepUV.x,0.)).a-texture2D(guide,mapUV-vec2(stepUV.x,0.)).a;
      float dz=texture2D(guide,mapUV+vec2(0.,stepUV.y)).a-texture2D(guide,mapUV-vec2(0.,stepUV.y)).a;
      vec2 offshoreDir=normalize(vec2(dx,dz)+vec2(.000001));
      vec4 fetchMap=texture2D(guide,clamp(mapUV+offshoreDir*.74/worldSize,0.,1.));
      vec4 outerFetchMap=texture2D(guide,clamp(mapUV+offshoreDir*1.32/worldSize,0.,1.));
      float fetch=(1.-smoothstep(.36,.62,fetchMap.r))*smoothstep(.010,.043,fetchMap.a);
      float outerFetch=(1.-smoothstep(.36,.62,outerFetchMap.r))*smoothstep(.025,.086,outerFetchMap.a);
      exposure=fetch*outerFetch*(.32+.68*max(0.,dot(offshoreDir,alongWind)));
    }
    float breaker=(1.-smoothstep(.10,.48,abs(waveShore-(.75+.26*waveB))))*clusters*exposure*aaA;
    // The washing water reads as a slightly brighter, shallow green skirt
    // inside the single breaker. Short, irregular pieces of foam follow the
    // native coast and disintegrate along the small moving ripple shoulders.
    float surfWash=(1.-smoothstep(.5,3.9,waveShore))*exposure*(.26+.74*clusters);
    col=mix(col,vec3(.22,.35,.34),surfWash*.12*(1.-lake)*closeWater);
    float edgeFragment=smoothstep(.35,.82,shoreBreak+waveB*.095+waveD*.045);
    float crestWash=(1.-smoothstep(.07,.49,abs(waveShore-(1.12+.29*waveB))))*edgeFragment*exposure;
    // Exposed breaker stays readable, but its short blue-grey fragments
    // do not stack into a bright uniform rim around every island.
    float oceanFoam=(lip*(.075+.18*exposure)+thinWash*(.060+.13*exposure)*waves+warmWash*.09+breaker*.12*waves+crestWash*.10*waves)*closeWater*(1.-lake);
    col=mix(col,mix(vec3(.43,.57,.56),vec3(.63,.72,.70),exposure),clamp(oceanFoam,0.,.27));
    float lakeLip=lake*(1.-smoothstep(.05,1.24,d))*(.3+.7*shoreGrain)*closeWater;
    col=mix(col,vec3(.19,.32,.28),lakeLip*.10);
    // Glowing real window/lantern fixtures reflected by the moving water.
    // Each source is an actual world-space anchor on a visible city model;
    // camera-relative mirror position is recalculated from its true height.
    if(harborLightCount>0&&closeWater>.15&&s.r<.5&&near>.02){
      vec2 eyeDir=eye.xz/max(.12,eye.y),axis=normalize(eye.xz+vec2(.00001)),side=vec2(-axis.y,axis.x);
      for(int i=0;i<4;i++){
        if(i>=harborLightCount)break;
        vec4 lamp=harborLight[i];
        float sourceHeight=max(.035,lamp.y-(pWorld.y-.09));
        vec2 mirror=lamp.xz+eyeDir*sourceHeight;
        vec2 q=p-mirror+normal.xz*sourceHeight*.73;
        float dist=length(q);
        if(dist<1.1){
          float longitudinal=dot(q,axis),across=dot(q,side);
          float width=.043+sourceHeight*.074,lengthwise=.17+sourceHeight*.28;
          float core=exp(-pow(across/width,2.)-pow(longitudinal/lengthwise,2.));
          float envelope=exp(-pow(across/(width*2.2),2.)-pow(longitudinal/(lengthwise*1.7),2.));
          float flicker=.40+.60*smoothstep(.23,.82,noise2(vec2(dot(p,axis)*23.+time*.47*waves,dot(p,side)*36.-time*.58*waves)));
          // Narrow elongated mirror ribbons break into cross-wave lines
          // rather than a diffuse orange decal. Fade the finest crests
          // below the raster Nyquist limit so zoomed-out water remains calm.
          float phase=longitudinal*84.+2.7*noise2(vec2(across*27.,longitudinal*7.))+time*2.1*waves;
          float band=pow(.5+.5*sin(phase),3.3),bandFade=1.-smoothstep(.009,.033,pixelWorld);
          float ribbons=mix(.37,.11+.89*band,bandFade);
          float strength=lamp.w*closeWater*(core*ribbons*flicker+envelope*.038);
          col+=vec3(.81,.43,.105)*strength;
        }
      }
    }
    float marginX=max(0.,abs(mapUV.x-.5)-.5)/.14,marginY=max(0.,abs(mapUV.y-.5)-.5)/.20;
    float edgeFade=1.-smoothstep(0.,1.,length(vec2(marginX,marginY)));
    // Seamless falloff beyond the canonical extent; no land or coastline changes.
    float inward=min(min(mapUV.x,1.-mapUV.x),min(mapUV.y,1.-mapUV.y));
    float depthFade=clamp(.22+.78*smoothstep(-.11,.11,inward)+near*.44,0.,1.);
    col=mix(vec3(.012,.030,.043),col,depthFade);
    if(near>.04&&outside<.02)col*=1.-terrainShadow(mapUV,pWorld.y,sun,worldSize)*near*.24;
    gl_FragColor=vec4(atmosphericColor(col*waterTint,pWorld),s.r>.5?1.:edgeFade);
   }
  `
 })
 const waterTiles=createWaterTiles(width,height,waterMaterial,(x,y)=>x>=0&&x<=1&&y>=0&&y<=1&&Boolean(land[idx(x,y)])),water=waterTiles.root
 // Recorded river pixels become their own slightly raised water surface,
 // aligned to the same triangle interpolation as the sculpted valley.
 // The mask clips the geometry exactly; roads and borders remain above it.
 const sparseSurface=(indices:number[],offset:number)=>{
   const geo=new THREE.BufferGeometry(),positions:number[]=[],uvs:number[]=[],normals:number[]=[],faces:number[]=[]
   const vertexMap=new Map<number,number>(),norm=geometry.attributes.normal
   for(const v of indices){
     let k=vertexMap.get(v)
     if(k===undefined){k=vertexMap.size;vertexMap.set(v,k);positions.push(pos.getX(v),pos.getY(v)+offset,pos.getZ(v));uvs.push(uv.getX(v),uv.getY(v));normals.push(norm.getX(v),norm.getY(v),norm.getZ(v))}
     faces.push(k)
   }
   geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setIndex(faces)
   return geo
 }
 const riverGeometry=sparseSurface(riverIndices,.025)
 const riverMaterial=new THREE.ShaderMaterial({
   uniforms,side:THREE.FrontSide,transparent:true,depthWrite:false,
   vertexShader:`
    varying vec2 mapUV;varying vec3 pWorld,nWorld;
    void main(){mapUV=vec2(uv.x,1.-uv.y);pWorld=position;nWorld=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    uniform sampler2D geoMap,guide;uniform float time,waves,reflectionPower;uniform vec3 lightDirection,waterTint,reflectionTint;uniform vec2 worldSize;
    varying vec2 mapUV; varying vec3 pWorld,nWorld;
    ${glslNoise}
    ${glslReliefLight}
    ${glslAtmosphere}
    void main(){
      float mask=texture2D(geoMap,mapUV).r;
      if(mask<.13||texture2D(guide,mapUV).r<.5)discard;
      vec2 p=pWorld.xz;
      float px=max(length(dFdx(p)),length(dFdy(p)));
      float detail=1.-smoothstep(.055,.20,px);
      // Sample a smooth regional downhill vector from the actual heightfield.
      // Do not normalize tiny per-triangle normals or multiply them by an
      // unbounded time: that made flat, close-up rivers fold into jagged waves.
      vec2 stepUV=vec2(.25)/worldSize;
      vec2 fall=vec2(terrainH(mapUV-vec2(stepUV.x,0.))-terrainH(mapUV+vec2(stepUV.x,0.)),
                    terrainH(mapUV-vec2(0.,stepUV.y))-terrainH(mapUV+vec2(0.,stepUV.y)));
      vec2 current=fall/(.24+length(fall));
      vec2 drift=vec2(.19,-.11)+current*.62;
      float phase=fract(time*.12*waves),phaseB=fract(phase+.5),blend=1.-abs(phase*2.-1.);
      // Two overlapping advection phases keep the visible current continuous.
      vec2 flowA=p*5.-drift*phase*3.0,flowB=p*5.-drift*phaseB*3.0;
      float broad=mix(fbm(flowB),fbm(flowA),blend);
      vec2 fineA=p*19.-drift*phase*9.,fineB=p*19.-drift*phaseB*9.;
      float fine=mix(noise2(fineB),noise2(fineA),blend);
      float bank=1.-smoothstep(.32,.85,mask);
      // Gentle dark body colour, not large moving teal paint blotches.
      // Short broken ripples are resolved at high zoom and screen-filtered
      // at distance; the source raster coverage is exactly untouched.
      // Anisotropic, finite noise facets instead of periodic sine bands:
      // each highlight has a dark shoulder and breaks at different lengths.
      // Two cross-faded bounded phases advect the patches without accumulating
      // an ever-growing spatial distortion from the varying downhill vector.
      vec2 axis=vec2(.60,.80),across=vec2(-.80,.60);
      vec2 axis2=vec2(-.86,.51),across2=vec2(-.51,-.86);
      vec2 q=vec2(dot(p,axis)*19.,dot(p,across)*7.5)+vec2(noise2(p*6.2)*1.85,noise2(p*4.1)*1.3);
      vec2 q2=vec2(dot(p,axis2)*40.,dot(p,across2)*14.)+vec2(13.2+fine*1.10,8.9+broad*.80);
      vec2 v=vec2(dot(drift,axis)*7.,dot(drift,across)*2.5);
      vec2 v2=vec2(dot(drift,axis2)*9.,dot(drift,across2)*3.);
      vec2 a1=q-v*phase,b1=q-v*phaseB,a2=q2-v2*phase,b2=q2-v2*phaseB;
      float n1=mix(noise2(b1),noise2(a1),blend);
      float n2=mix(noise2(b2),noise2(a2),blend);
      float delta1=n1-mix(noise2(b1+vec2(.46,0.)),noise2(a1+vec2(.46,0.)),blend);
      float delta2=n2-mix(noise2(b2+vec2(.40,0.)),noise2(a2+vec2(.40,0.)),blend);
      float aa1=1.-smoothstep(.52,1.8,max(fwidth(q.x),fwidth(q.y)));
      float aa2=1.-smoothstep(.48,1.6,max(fwidth(q2.x),fwidth(q2.y)));
      float ripplePacket=.32+.68*smoothstep(.22,.76,fine);
      float ridge=smoothstep(.045,.24,delta1)*smoothstep(.32,.72,n1)*aa1*ripplePacket;
      float trough=smoothstep(.043,.27,-delta1)*aa1*ripplePacket;
      float smallRidge=smoothstep(.060,.28,delta2)*smoothstep(.36,.76,n2)*aa2;
      float smallTrough=smoothstep(.045,.26,-delta2)*aa2;
      float ripples=(delta1*aa1+.55*delta2*aa2)*waves;
      vec3 n=normalize(vec3(nWorld.x*.075+delta1*aa1*.14*waves,1.,nWorld.z*.075+delta2*aa2*.11*waves));
      vec3 eye=normalize(cameraPosition-pWorld);
      float fresnel=pow(1.-max(0.,dot(n,eye)),3.);
      float glint=pow(max(0.,dot(n,normalize(lightDirection+eye))),24.);
      vec3 color=mix(vec3(.038,.129,.137),vec3(.105,.230,.226),broad);
      // Muted shallow bed; irregular bank pigment is stable, not a travelling
      // reflection stripe. No feedback into waterline or elevation.
      float bed=fbm(p*8.9+vec2(.7,1.8));
      vec3 shallow=mix(vec3(.13,.235,.192),vec3(.205,.300,.226),bed);
      color=mix(color,shallow,bank*.48);
      color=mix(color,mix(vec3(.22,.32,.34),reflectionTint,.26),fresnel*.31);
      vec3 skyLight=mix(vec3(.18,.30,.33),reflectionTint,.50);
      color*=1.-waves*(trough*.135+smallTrough*.075);
      color+=skyLight*reflectionPower*waves*(ridge*.165+smallRidge*.105)*(.72+.28*fresnel);
      color+=skyLight*glint*reflectionPower*(.035+.026*ripples);
      float rapids=smoothstep(.20,.66,length(fall))*smoothstep(.68,.91,fine)*ridge*detail*waves;
      color=mix(color,vec3(.43,.56,.52),rapids*.22);
      color*=1.-terrainShadow(mapUV,pWorld.y,lightDirection,worldSize)*.27;
      gl_FragColor=vec4(atmosphericColor(color*waterTint,pWorld),smoothstep(.13,.75,mask));
    }
   `
 })
 const rivers=new THREE.Mesh(riverGeometry,riverMaterial);rivers.name='Animated freshwater channels traced from the original chart';rivers.renderOrder=2
 const clearSurface=(x:number,y:number)=>{const k=idx(x,y);return (roadDistance?.[k]??1e6)<2.8||(riverDistance?.[k]??1e6)<2.8}
 const waveMod=(v:number)=>((v%251)+251)%251
 const waveHash=(x:number,z:number)=>{const n=waveMod(waveMod(x)*73+waveMod(z)*173+19);return waveMod(n*n*17+n*19+23)/251}
 const waveNoise=(x:number,z:number)=>{const ix=Math.floor(x),iz=Math.floor(z);let u=x-ix,v=z-iz;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(waveHash(ix,iz),waveHash(ix+1,iz),u),mix(waveHash(ix,iz+1),waveHash(ix+1,iz+1),u),v)}
 const waveFbm=(x:number,z:number)=>waveNoise(x,z)*.57+waveNoise(x*2.11+11.4,z*2.11+11.4)*.29+waveNoise(x*4.18-6.1,z*4.18-6.1)*.14
 const guideSample=(x:number,y:number,c:number)=>{const a=clamp(x*w-.5,0,w-1),b=clamp(y*h-.5,0,h-1),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,k=Math.min(w-1,i+1),l=Math.min(h-1,j+1);return mix(mix(surface[(j*w+i)*4+c],surface[(j*w+k)*4+c],u),mix(surface[(l*w+i)*4+c],surface[(l*w+k)*4+c],u),v)/255}
 const waveDisplacement=(px:number,pz:number,time:number,waves:boolean)=>{
  if(!waves)return 0
  const x=px/width+.5,y=pz/height+.5,r=guideSample(x,y,0),green=guideSample(x,y,1),alpha=guideSample(x,y,3)
  const lake=smooth(.72,.97,green)*(1-smooth(.3,.55,r)),phase=waveFbm(px*.095,pz*.095)*4.2
  const swell=Math.sin(px*.86+pz*.35+time*.58+phase)*.041+Math.sin(-px*.22+pz*.74-time*.45+phase*.7)*.031
  const small=Math.sin(px*2.22+pz*3.33+time*1.34+phase*.9)*.011+Math.sin(-px*3.32+pz*1.11-time*1.04+phase*.7)*.008
  const wet=1-smooth(.28,.66,r),off=alpha*255*wet,shoreAmplitude=mix(.035,1,smooth(.25,9.5,off))*wet
  return (swell+small+.052*(waveFbm(px*.73+time*.13,pz*.73-time*.08)-.5))*(1-lake*.82)*shoreAmplitude
 }
 // Sample the triangles actually selected by the rendered water LOD, including stitched edges.
 const waterSurface=(x:number,y:number,time:number,waves:boolean)=>waves?waterTiles.sampleWorld((x-.5)*width,(y-.5)*height,(px,pz)=>waveDisplacement(px,pz,time,true)):-.09
 const setHarborLights=(lights:THREE.Vector4[])=>{uniforms.harborLightCount.value=Math.min(4,lights.length);for(let i=0;i<uniforms.harborLightCount.value;i++)uniforms.harborLight.value[i].copy(lights[i])}
 const setCloudBanks=(banks:THREE.Vector4[],shapes:THREE.Vector4[])=>{uniforms.cloudCount.value=Math.min(12,banks.length,shapes.length);for(let i=0;i<uniforms.cloudCount.value;i++){uniforms.cloudBanks.value[i].copy(banks[i]);uniforms.cloudShapes.value[i].copy(shapes[i])}}
 const update=(time:number,waves:boolean|number,clouds=true)=>{uniforms.time.value=time;uniforms.waves.value=waves?1:0;uniforms.cloudsOn.value=clouds?1:0}
 const setAtmosphere=(color:THREE.Vector3,near:number,far:number,active:boolean)=>{uniforms.atmosphereColor.value.copy(color);uniforms.atmosphereNear.value=near;uniforms.atmosphereFar.value=far;uniforms.atmosphereOn.value=active?1:0}
 const setLighting=(l:LightingState)=>{uniforms.lightDirection.value.copy(l.sun);uniforms.landTint.value.copy(l.tint);uniforms.waterTint.value.copy(l.water);uniforms.reflectionTint.value.copy(l.reflection);uniforms.lightAmbient.value=l.ambient;uniforms.lightDirect.value=l.direct;uniforms.reflectionPower.value=l.glow}
 const setRoadProjection=(enabled:boolean)=>{uniforms.roadProjectionOn.value=enabled&&roadImage?1:0}
 const setBoundaryProjection=(map:THREE.Texture|null,opacity:number)=>{uniforms.boundaryMap.value=map??neutralMaterial;uniforms.boundaryOpacity.value=opacity}
 const setStructureShadow=(map:THREE.Texture|null,matrix:THREE.Matrix4,active:boolean)=>{uniforms.structureMap.value=map??neutralMaterial;uniforms.structureMatrix.value=matrix;uniforms.structureShadow.value=active&&map?1:0}
 const setQuality=(q:'low'|'balanced'|'high')=>{uniforms.shadowSteps.value=q==='low'?4:q==='balanced'?6:8;uniforms.microDetail.value=materials?(q==='low'?0:q==='balanced'?.72:1):0;return uniforms.shadowSteps.value}
 const dispose=()=>{neutralMaterial.dispose();if(materials)Object.values(materials).forEach(t=>t?.dispose());geometry.dispose();reliefTex.dispose();material.dispose();waterTiles.dispose();waterMaterial.dispose();tex.dispose();visualShoreTex.dispose();freshwaterTex.dispose();geoTex.dispose();paletteTex.dispose();water.removeFromParent();riverGeometry.dispose();riverMaterial.dispose();rivers.removeFromParent();roadTexture.dispose();profileTexture.dispose()}
 return {geometry,material,water,waterTiles,riverGapRepairs,riverBank:(x:number,y:number)=>(riverDistance?.[idx(x,y)]??1e6)*width/w,shoreBank:(x:number,y:number)=>land[idx(x,y)]?inland[idx(x,y)]*width/w:0,freshwaterBank:(x:number,y:number)=>freshDistance[idx(x,y)]*width/w,roadDistance:(x:number,y:number)=>(roadDistance?.[idx(x,y)]??1e6)*width/w,rivers,riverTriangleCount:riverIndices.length/3,roadTriangleCount:roadIndices.length/3,clearSurface,elevation,region,climate,update,setAtmosphere,setLighting,setQuality,setCloudBanks,setHarborLights,setStructureShadow,setBoundaryProjection,setRoadProjection,waterSurface,dispose}
}
