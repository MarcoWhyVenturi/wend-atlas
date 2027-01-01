import {kerrotZone,kerrotZoneIds,kerrotCutX,kerrotCutZ} from './kerrot-layout'
import {helziverScale,helziverDistricts} from './helziver-layout'
import {hearthShiftZ} from './hearth-layout'
import {osgroveDistricts,osgroveScale} from './osgrove-layout'
import {rizerialDistricts} from './rizerial-layout'
import {hvellaDistricts} from './hvella-layout'
import {revirriumDistricts} from './revirrium-layout'
import {emarittDistricts,emarittStairs,emarittScale} from './emaritt-layout'
/** Procedural, regionally varied architecture. Real geometry, world-scale masonry and batched surfaces. */
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {getHeraldicEnamel} from './scene-heraldry'
import {yandenPassModel} from './scene-yanden-crossing'
type Surface='stone'|'slate'|'wood'|'plaster'|'paving'|'metal'|'glass'|'dark'|'cloth'|'banner'|'snow'|'leaf'
type Palette={wall:string;trim:string;shadow:string;roof:string;wood:string;plaster:string;metal:string;cloth:string;floor:string;snow:boolean}
const TAU=Math.PI*2
const box=new THREE.BoxGeometry(1,1,1),chamfer=new RoundedBoxGeometry(1,1,1,1,.045),cyl=new THREE.CylinderGeometry(1,1,1,16),cyl8=new THREE.CylinderGeometry(1,1,1,8),smallCone=new THREE.ConeGeometry(1,1,12)
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed:number){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
const tone=(n:number,a=1)=>'rgba('+Math.round(n)+','+Math.round(n)+','+Math.round(n)+','+a+')'
function texture(c:HTMLCanvasElement,srgb:boolean){const t=new THREE.CanvasTexture(c);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
const authoredSurfaces=new Map<Surface,{map:THREE.Texture;bumpMap:THREE.Texture}>()
let authoredPromise:Promise<void>|null=null
export const countArchitecturalSurfaces=()=>authoredSurfaces.size
export const getArchitecturalSurface=(s:'stone'|'slate'|'paving')=>authoredSurfaces.get(s)
/** Original generated WEND material sheet, normalized for regional pigments.
 * The deterministic procedural texture remains available if an asset fails. */
export function preloadArchitecturalSurfaces(){
 if(authoredPromise)return authoredPromise;
 const loader=new THREE.TextureLoader()
 const configure=(t:THREE.Texture,srgb:boolean)=>{t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
 authoredPromise=Promise.all((['stone','slate','paving'] as Surface[]).map(async kind=>{
  try{const base=new URL('map/3d/materials/architecture/',document.baseURI).href
   const [map,height]=await Promise.all([loader.loadAsync(base+kind+'.webp'),loader.loadAsync(base+kind+'-height.png')])
   const asset={map:configure(map,true),bumpMap:configure(height,false)};authoredSurfaces.set(kind,asset)
   const current=mats.get(kind);if(current){current.map=asset.map;current.bumpMap=asset.bumpMap;current.needsUpdate=true}
  }catch(error){console.warn('WEND texture fallback:',kind,error)}
 })).then(()=>undefined);return authoredPromise
}
function surfaceTexture(kind:Surface){
 const authored=authoredSurfaces.get(kind);if(authored)return authored
 const c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=512
 const ctx=c.getContext('2d')!,bump=b.getContext('2d')!,r=rng(hash(kind)),N=512
 const base=kind==='wood'?196:kind==='slate'?202:kind==='plaster'?227:217
 ctx.fillStyle=tone(kind==='stone'||kind==='paving'?168:base);ctx.fillRect(0,0,N,N);bump.fillStyle='#777';bump.fillRect(0,0,N,N)
 const polygon=(g:CanvasRenderingContext2D,p:number[][],fill:string)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill()}
 if(kind==='stone'||kind==='paving'){
  const rows=kind==='stone'?14:11,rh=N/rows
  for(let row=0;row<rows;row++){
   const y=row*rh,shift=row%2?29:0,pts=[0]
   while(pts.at(-1)!<512){const left=512-pts.at(-1)!;pts.push(left<96?512:pts.at(-1)!+43+r()*43)}
   for(let j=0;j<pts.length-1;j++){
    const x=pts[j]+shift,w=pts[j+1]-pts[j],m=.8+r()*.8,k=2+r()*4,val=base-29+r()*46
    const ps=[[x+m+k,y+m],[x+w-m-k,y+m+r()*1.6],[x+w-m,y+m+k],[x+w-m,y+rh-m-k],[x+w-m-k,y+rh-m],[x+m+k,y+rh-m-r()*1.6],[x+m,y+rh-m-k],[x+m,y+m+k]]
    for(const off of [-N,0,N]){
      const q=ps.map(([a,b])=>[a+off,b]);polygon(ctx,q,tone(val));polygon(bump,q,tone(172+r()*42))
      ctx.strokeStyle=tone(251,.25);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]+1);ctx.lineTo(q[1][0],q[1][1]+1);ctx.stroke()
      ctx.strokeStyle=tone(40,.2);ctx.beginPath();ctx.moveTo(q[4][0],q[4][1]-1);ctx.lineTo(q[5][0],q[5][1]-1);ctx.stroke()
    }
   }
  }
 }else if(kind==='slate'){
  const rh=32,cw=N/12
  for(let j=0;j<16;j++)for(let i=-1;i<=12;i++){
   const x=i*cw+(j%2)*cw/2,y=j*rh,v=base-32+r()*48,k=1.3+r()
   const q=[[x+k,y+1],[x+cw-k,y+1],[x+cw-k,y+rh-3],[x+cw-k-3,y+rh-1],[x+k+3,y+rh-1],[x+k,y+rh-3]]
   polygon(ctx,q,tone(v));polygon(bump,q,tone(169+r()*34));ctx.fillStyle=tone(36,.23);ctx.fillRect(x+k,y+rh-3,cw-k*2,1.6)
   ctx.fillStyle=tone(251,.14);ctx.fillRect(x+k,y+1,cw-k*2,1.2)
  }
 }else if(kind==='wood'){
  for(let x=0;x<N;x+=32){ctx.fillStyle=tone(base-22+r()*34);ctx.fillRect(x,0,30.3,N);bump.fillStyle='#aaa';bump.fillRect(x,0,30,N)
    for(let i=0;i<9;i++){const xx=x+2+r()*27,dr=r()*5;ctx.beginPath();ctx.strokeStyle=tone(55,.06+r()*.13);ctx.lineWidth=.6+r();ctx.moveTo(xx,-2);ctx.bezierCurveTo(xx+dr,150,xx-dr,350,xx,514);ctx.stroke()}
  }
 }else{bump.fillStyle='#aaa';bump.fillRect(0,0,N,N)}
 for(let i=0;i<6800;i++){const x=r()*N,y=r()*N,d=.5+r()*2.2;ctx.fillStyle=tone(r()>.5?45:250,.02+r()*.065);ctx.fillRect(x,y,d,d*(kind==='wood'?3:1));if(kind!=='wood'){bump.fillStyle=tone(r()>.5?114:205,.06);bump.fillRect(x,y,d,d)}}
 return {map:texture(c,true),bumpMap:texture(b,false)}
}
const mats=new Map<Surface,THREE.MeshStandardMaterial>(),bannerTime={value:0}
export function setArchitectureWind(t:number){bannerTime.value=t}
function mat(s:Surface){
 let m=mats.get(s);if(m)return m
 const textured=['stone','slate','wood','paving','plaster'].includes(s),t=textured?surfaceTexture(s):null
 m=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,map:t?.map,bumpMap:t?.bumpMap,bumpScale:s==='stone'?.0046:s==='slate'?.0032:.0021,roughness:s==='metal'?.65:s==='glass'?.5:.91,metalness:s==='metal'?.22:.015,emissive:s==='glass'?'#f9af50':'#000',emissiveIntensity:s==='glass'?.15:0,side:s==='banner'?THREE.DoubleSide:THREE.FrontSide})
 if(textured||s==='snow'){
  m.customProgramCacheKey=()=> 'wend-weathered-'+s
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 wendArchitecturePos;\n'+shader.vertexShader
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       wendArchitecturePos=position;`)
   shader.fragmentShader=`varying vec3 wendArchitecturePos;
    float wendMaterialHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453123);}
    float wendMaterialNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(wendMaterialHash(i),wendMaterialHash(i+vec3(1,0,0)),f.x),mix(wendMaterialHash(i+vec3(0,1,0)),wendMaterialHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(wendMaterialHash(i+vec3(0,0,1)),wendMaterialHash(i+vec3(1,0,1)),f.x),mix(wendMaterialHash(i+vec3(0,1,1)),wendMaterialHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
   `+shader.fragmentShader
   const kind=s==='stone'||s==='paving'?0:s==='slate'?1:s==='wood'?2:s==='snow'?4:3
   const stain=kind===0?`float moss=(1.-smoothstep(.04,.48,ap.y))*smoothstep(.56,.82,wendMaterialNoise(ap*vec3(24.,14.,24.)))*grainFade;
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.45,.70,.43),moss*.37);
       float runoff=wendMaterialNoise(ap*vec3(91.,7.,91.));
       diffuseColor.rgb *= 1.-smoothstep(.56,.89,runoff)*(.09+.13*grainFade);`:
    kind===1?`float slateBand=wendMaterialNoise(ap*vec3(36.,24.,36.));
       diffuseColor.rgb *= .88+.19*slateBand;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.70,.83,.93),smoothstep(.62,.86,slateBand)*.20);`:
    kind===2?`diffuseColor.rgb*=.87+.21*wendMaterialNoise(ap*vec3(60.,8.,60.));`:
    kind===4?`float frost=wendMaterialNoise(ap*vec3(49.,23.,57.));diffuseColor.rgb*=.95+.095*frost;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.81,.91,1.025),smoothstep(.42,.82,wendMaterialNoise(ap*17.))*grainFade*.19);`:
     `float patina=wendMaterialNoise(ap*vec3(36.,10.,36.));diffuseColor.rgb*=.90+.20*patina;`
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 ap=wendArchitecturePos;
       float grainFade=1.-smoothstep(.007,.040,length(fwidth(ap)));
       float macro=wendMaterialNoise(ap*13.5),fine=wendMaterialNoise(ap*86.);
       diffuseColor.rgb *= .90+.18*macro+grainFade*(fine-.5)*.15;
       ${stain}
   `)
  }
 }
 if(s==='banner')m.onBeforeCompile=shader=>{
   shader.uniforms.bannerTime=bannerTime;shader.vertexShader='uniform float bannerTime;attribute float bannerBend;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float phase=position.x*19.2+position.z*17.6;
     transformed.z+=(sin(bannerTime*2.0+phase*1.6+bannerBend*3.7)*.010+sin(bannerTime*3.1+phase*2.5-bannerBend*2.0)*.004)*bannerBend*bannerBend;
     transformed.x+=cos(bannerTime*1.5+phase)*.004*bannerBend;
   `)
  }
 mats.set(s,m);return m
}
export function getBridgeSurface(s:'stone'|'paving'|'wood'){const m=mat(s);return {map:m.map,bumpMap:m.bumpMap}}
// Only confirmed cities receive a realm standard; no guessed sovereignty.
const bannerRealms:Record<string,string>={'psd-131':'psd-76','psd-137':'psd-67','psd-141':'psd-66','psd-145':'psd-65','psd-146':'psd-65','psd-147':'psd-65','psd-162':'psd-74','psd-168':'psd-70','psd-173':'psd-68','psd-181':'psd-73'}
const bannerMaterials=new Map<string,THREE.MeshStandardMaterial>()
function realmBanner(realm:string,col:string){
 const key=realm+':'+col,existing=bannerMaterials.get(key);if(existing)return existing
 const source=getHeraldicEnamel(realm)?.image as HTMLImageElement|undefined;if(!source?.width)return mat('banner')
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=384;const ctx=canvas.getContext('2d')!
 ctx.fillStyle=col;ctx.fillRect(0,0,256,384)
 const fold=ctx.createLinearGradient(0,0,256,0);fold.addColorStop(0,'#160c0888');fold.addColorStop(.34,'#e7c18b13');fold.addColorStop(.64,'#190c0833');fold.addColorStop(1,'#160c0865');ctx.fillStyle=fold;ctx.fillRect(0,0,256,384)
 ctx.strokeStyle='#cba065';ctx.lineWidth=4;ctx.strokeRect(11,7,234,368);ctx.strokeStyle='#685031';ctx.lineWidth=2;ctx.strokeRect(17,13,222,357)
 // Clip only the existing shield, not the title parchment. The source
 // enamel design is never redrawn or replaced with a made-up coat of arms.
 ctx.save();ctx.translate(128,165);ctx.beginPath();ctx.moveTo(-80,-57);ctx.quadraticCurveTo(0,-93,80,-57);ctx.quadraticCurveTo(76,39,0,97);ctx.quadraticCurveTo(-76,39,-80,-57);ctx.closePath();ctx.clip()
 ctx.drawImage(source,source.width*.165,source.height*.246,source.width*.67,source.height*.739,-82,-84,164,184);ctx.restore()
 ctx.strokeStyle='#e4ba73';ctx.lineWidth=4;ctx.save();ctx.translate(128,165);ctx.beginPath();ctx.moveTo(-80,-57);ctx.quadraticCurveTo(0,-93,80,-57);ctx.quadraticCurveTo(76,39,0,97);ctx.quadraticCurveTo(-76,39,-80,-57);ctx.closePath();ctx.stroke();ctx.restore()
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4
 const base=mat('banner'),m=base.clone();m.onBeforeCompile=base.onBeforeCompile;m.vertexColors=false;m.color.set('#ffffff');m.map=tex;m.roughness=.94;m.needsUpdate=true;bannerMaterials.set(key,m);return m
}
/** Only existing glazed/lantern geometry emits; stone, dark openings and roofs stay unlit. */
const signatureGlass:THREE.MeshStandardMaterial[]=[]
// Surface patina follows the actual authored geometry, never replaces its
// embedded albedo or normal maps. Use continuous local coordinates so the
// neighboring stone and trim batches weather together.
const treatedLandmarkMaterials=new WeakSet<THREE.MeshStandardMaterial>()
function weatherSignatureMaterial(m:THREE.MeshStandardMaterial){
 if(treatedLandmarkMaterials.has(m))return
 treatedLandmarkMaterials.add(m)
 const stone=m.name.startsWith('stone'),slate=m.name.startsWith('slate')
 if(!stone&&!slate)return
 if(m.normalMap)m.normalScale.set(.94,.94)
 m.customProgramCacheKey=()=>stone?'wend-landmark-stone-weather-v1':'wend-landmark-slate-weather-v1'
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 wendSignaturePosition; varying vec3 wendSignatureNormal;\n'+shader.vertexShader
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wendSignaturePosition=position; wendSignatureNormal=normal;')
  shader.fragmentShader=`varying vec3 wendSignaturePosition; varying vec3 wendSignatureNormal;
   float wsHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453123);}
   float wsNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(mix(wsHash(i),wsHash(i+vec3(1,0,0)),f.x),mix(wsHash(i+vec3(0,1,0)),wsHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(wsHash(i+vec3(0,0,1)),wsHash(i+vec3(1,0,1)),f.x),mix(wsHash(i+vec3(0,1,1)),wsHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  `+shader.fragmentShader
  const patina=stone?`float rain=wsNoise(p*vec3(57.,4.5,57.));
    float lowerWall=1.-smoothstep(.065,.37,p.y);
    float damp=lowerWall*smoothstep(.40,.80,wsNoise(p*vec3(22.,10.,22.)));
    float ledge=smoothstep(.42,.9,abs(n.y))*smoothstep(.46,.79,weather);
    diffuseColor.rgb*=1.-smoothstep(.52,.91,rain)*(.10+.14*fade);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.70,.48),damp*.50+ledge*.10);
    diffuseColor.rgb*=.89+.24*weather+(.13*fade)*(grain-.5);`:
    `float runoff=wsNoise(p*vec3(39.,13.,39.));diffuseColor.rgb*=.76+.35*weather+.14*runoff;
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.71,.79,.88),smoothstep(.55,.86,runoff)*.22);
     diffuseColor.rgb*=1.+(grain-.5)*fade*.13;`
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 p=wendSignaturePosition,n=normalize(wendSignatureNormal);
   float fade=1.-smoothstep(.009,.045,length(fwidth(p)));
   float weather=wsNoise(p*17.),grain=wsNoise(p*122.);
   ${patina}
  `)
 }
 m.needsUpdate=true
}
/** The authored textiles keep their original guild/fortress artwork. Each
 *  real mesh vertex receives a stable bend amount; the pole stays fixed and
 *  the cloth and its trim use the same movement field. */
function animateNativeCloth(o:THREE.Mesh,top:number,bottom:number){
 const materials=Array.isArray(o.material)?o.material:[o.material]
 if(!materials.some(m=>m.name.startsWith('cloth-')))return
 const p=o.geometry.getAttribute('position'),bend=new Float32Array(p.count)
 for(let i=0;i<p.count;i++)bend[i]=THREE.MathUtils.clamp((top-p.getY(i))/(top-bottom),0,1)
 o.geometry.setAttribute('nativeClothBend',new THREE.BufferAttribute(bend,1));o.userData.nativeCloth=true
 const shaderMod=(shader:THREE.WebGLProgramParametersWithUniforms)=>{
  shader.uniforms.bannerTime=bannerTime
  shader.vertexShader='uniform float bannerTime;attribute float nativeClothBend;\n'+shader.vertexShader
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float b=nativeClothBend,ph=position.x*24.;
    transformed.z+=b*b*(sin(bannerTime*2.1+ph+b*3.1)*.007+sin(bannerTime*3.3-ph+b*5.0)*.003);
    transformed.x+=b*sin(bannerTime*1.4+ph)*.002;
  `)
 }
 for(const m of materials)if(m.name.startsWith('cloth-')){m.onBeforeCompile=shaderMod;m.customProgramCacheKey=()=>'wend-native-cloth';m.needsUpdate=true}
 const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});depth.onBeforeCompile=shaderMod;depth.customProgramCacheKey=()=>'wend-native-cloth-depth';o.customDepthMaterial=depth
}
let signatureCathedral:THREE.Group|null=null,signaturePending:Promise<boolean>|null=null,signatureFailed=false
export const vigervalCathedralReady=()=>!!signatureCathedral
export const vigervalCathedralFailed=()=>signatureFailed
let arkheitGate:THREE.Group|null=null,arkheitGatePending:Promise<boolean>|null=null,arkheitGateLoadFailed=false
export const arkheitGateReady=()=>!!arkheitGate
export const arkheitGateFailed=()=>arkheitGateLoadFailed
export function preloadArkheitGate(){
 if(arkheitGatePending)return arkheitGatePending;
 arkheitGatePending=new GLTFLoader().loadAsync(new URL('map/3d/landmarks/arkheit-river-gate.glb',document.baseURI).href).then(gltf=>{
  let count=0;gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){count++;o.castShadow=o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){m.side=THREE.DoubleSide;weatherSignatureMaterial(m);if(m.name.startsWith('glass-'))signatureGlass.push(m)}}})
  if(count<7)throw Error('Arkheit authored gate incomplete');arkheitGate=gltf.scene;return true
 }).catch(error=>{arkheitGateLoadFailed=true;console.warn('WEND Arkheit optional gate fallback',error);return false});return arkheitGatePending
}

let seismitHall:THREE.Group|null=null,seismitHallPending:Promise<boolean>|null=null,seismitHallLoadFailed=false
export const seismitHallReady=()=>!!seismitHall
export const seismitHallFailed=()=>seismitHallLoadFailed
export function preloadSeismitHall(){
 if(seismitHallPending)return seismitHallPending
 seismitHallPending=new GLTFLoader().loadAsync(new URL('map/3d/landmarks/seismit-merchant-hall.glb',document.baseURI).href).then(gltf=>{
  let count=0;gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){count++;o.castShadow=o.receiveShadow=true;animateNativeCloth(o,.163,.080);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){m.side=THREE.DoubleSide;weatherSignatureMaterial(m);if(m.name.startsWith('glass-'))signatureGlass.push(m)}}})
  if(count<12)throw Error('Seismit authored merchant hall incomplete');seismitHall=gltf.scene;return true
 }).catch(error=>{seismitHallLoadFailed=true;console.warn('WEND Seismit optional hall fallback',error);return false});return seismitHallPending
}
let metronusPalace:THREE.Group|null=null,metronusPalacePending:Promise<boolean>|null=null,metronusPalaceLoadFailed=false
export const metronusPalaceReady=()=>!!metronusPalace
export const metronusPalaceFailed=()=>metronusPalaceLoadFailed
export function preloadMetronusPalace(){
 if(metronusPalacePending)return metronusPalacePending
 metronusPalacePending=new GLTFLoader().loadAsync(new URL('map/3d/landmarks/metronus-domed-palace.glb',document.baseURI).href).then(gltf=>{
  let count=0;gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){count++;o.castShadow=o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){m.side=THREE.DoubleSide;weatherSignatureMaterial(m);if(m.name.startsWith('glass-'))signatureGlass.push(m)}}})
  if(count<10)throw Error('Metronus authored palace incomplete');metronusPalace=gltf.scene;return true
 }).catch(error=>{metronusPalaceLoadFailed=true;console.warn('WEND Metronus optional palace fallback',error);return false});return metronusPalacePending
}
let ferKeep:THREE.Group|null=null,ferKeepPending:Promise<boolean>|null=null,ferKeepLoadFailed=false
export const ferKeepReady=()=>!!ferKeep
export const ferKeepFailed=()=>ferKeepLoadFailed
export function preloadFerKeep(){
 if(ferKeepPending)return ferKeepPending
 ferKeepPending=new GLTFLoader().loadAsync(new URL('map/3d/landmarks/fer-citadel-keep.glb',document.baseURI).href).then(gltf=>{
  let count=0;gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){count++;o.castShadow=o.receiveShadow=true;animateNativeCloth(o,.323,.170);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){m.side=THREE.DoubleSide;weatherSignatureMaterial(m);if(m.name.startsWith('glass-')||m.name==='brazier-glow')signatureGlass.push(m)}}})
  if(count<8)throw Error('Fer authored citadel keep incomplete');ferKeep=gltf.scene;return true
 }).catch(error=>{ferKeepLoadFailed=true;console.warn('WEND Fer optional keep fallback',error);return false});return ferKeepPending
}
type RegionalSignature={file:string;minimum:number;label:string;group:THREE.Group|null;pending:Promise<boolean>|null;failed:boolean}
const councilSignature:RegionalSignature={file:'asaliy-council-hall.glb',minimum:8,label:'Asaliy council hall',group:null,pending:null,failed:false}
const winterSignature:RegionalSignature={file:'karve-winter-hall.glb',minimum:8,label:'Karve winter hall',group:null,pending:null,failed:false}
function loadRegionalSignature(item:RegionalSignature){
 if(item.pending)return item.pending
 item.pending=new GLTFLoader().loadAsync(new URL('map/3d/landmarks/'+item.file,document.baseURI).href).then(gltf=>{
  let count=0;gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){count++;o.castShadow=o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){m.side=THREE.DoubleSide;weatherSignatureMaterial(m);if(m.name.startsWith('glass-'))signatureGlass.push(m)}}})
  if(count<item.minimum)throw Error(item.label+' incomplete');item.group=gltf.scene;return true
 }).catch(error=>{item.failed=true;console.warn('Optional WEND '+item.label+' fallback',error);return false});return item.pending
}
export const asaliyHallReady=()=>!!councilSignature.group
export const asaliyHallFailed=()=>councilSignature.failed
export const preloadAsaliyHall=()=>loadRegionalSignature(councilSignature)
export const karveHallReady=()=>!!winterSignature.group
export const karveHallFailed=()=>winterSignature.failed
export const preloadKarveHall=()=>loadRegionalSignature(winterSignature)
export function preloadVigervalCathedral(){
 if(signaturePending)return signaturePending
 const url=new URL('map/3d/landmarks/vigerval-cathedral.glb',document.baseURI).href
 signaturePending=new GLTFLoader().loadAsync(url).then(gltf=>{
  let count=0;gltf.scene.traverse(o=>{if(!(o instanceof THREE.Mesh))return;count++;o.castShadow=o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){m.side=THREE.DoubleSide;weatherSignatureMaterial(m);if(m.name.startsWith('glass-'))signatureGlass.push(m)}})
  if(count<9)throw Error('Vigerval authored component incomplete');signatureCathedral=gltf.scene;return true
 }).catch(error=>{signatureFailed=true;console.warn('Vigerval optional authored model fallback',error);return false});return signaturePending
}
export function setArchitectureLight(sky:number){const glass=mat('glass');glass.emissiveIntensity=.12+Math.pow(THREE.MathUtils.clamp(sky/2,0,1),1.25)*1.7;for(const m of signatureGlass)m.emissiveIntensity=(m.name==='brazier-glow'?.65:.12)+Math.pow(THREE.MathUtils.clamp(sky/2,0,1),1.25)*2.3}

class Sculpt{
 root=new THREE.Group()
 constructor(readonly g:THREE.Group=new THREE.Group()){this.root=g}
 at(x=0,y=0,z=0,ry=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;this.g.add(g);return new Sculpt(g)}
 add(geo:THREE.BufferGeometry,s:Surface,color:string,x:number,y:number,z:number,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,uv?:[number,number]){
  const m=new THREE.Mesh(geo,mat(s));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.userData={s,color,uv};this.g.add(m);return m
 }
 b(s:Surface,color:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,bevel=false){return this.add(bevel?chamfer:box,s,color,x,y,z,w,h,d,0,ry)}
 c(s:Surface,color:string,x:number,y:number,z:number,r:number,h:number,r2=r){return this.add(r2===r?cyl:new THREE.CylinderGeometry(r2/r,1,1,16),s,color,x,y,z,r,h,r)}
 rod(s:Surface,color:string,a:THREE.Vector3,b:THREE.Vector3,r:number){const d=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5),m=this.add(cyl8,s,color,c.x,c.y,c.z,r,d.length(),r);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m}
 mesh(geo:THREE.BufferGeometry,s:Surface,color:string,x=0,y=0,z=0,ry=0,uv?:[number,number]){return this.add(geo,s,color,x,y,z,1,1,1,0,ry,0,uv)}
}
function geom(points:number[],uv?:number[]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g}
function quad(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3,reverse=false){return geom((reverse?[a,c,b,a,d,c]:[a,b,c,a,c,d]).flatMap(v=>v.toArray()),reverse?[0,0,1,1,1,0,0,0,0,1,1,1]:[0,0,1,0,1,1,0,0,1,1,0,1])}
function bake(root:THREE.Group){
 const batches=new Map<string,{surface:Surface;pos:number[];nor:number[];uv:number[];col:number[];bend:number[]}>()
 const a=new THREE.Vector3(),n=a.clone(),l=a.clone(),tm=new THREE.Matrix3(),color=new THREE.Color(),pig=new THREE.Color(),lamps:{position:number[];priority:number}[]=[],chimneys:number[][]=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  if(!(o instanceof THREE.Mesh))return
  const {s,color:hex,uv:scale}=o.userData as {s:Surface;color:string;uv?:[number,number]};if(!s)return
  const batchKey=s+(o.userData.terrainApron===true?':terrain-apron':'');let q=batches.get(batchKey);if(!q){q={surface:s,pos:[],nor:[],uv:[],col:[],bend:[]};batches.set(batchKey,q)}
  const g=o.geometry,p=g.getAttribute('position'),norm=g.getAttribute('normal'),uv=g.getAttribute('uv'),ix=g.index
  if(!g.boundingBox)g.computeBoundingBox();const bounds=g.boundingBox!,dy=Math.max(.001,bounds.max.y-bounds.min.y)
  // Keep exact local glass / lantern anchors before batched meshes are merged.
  if(s==='glass'){const center=bounds.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld),explicit=o.userData.localLantern===true;
    if(explicit||center.y<.34){const normal=new THREE.Vector3(0,0,1).transformDirection(o.matrixWorld);center.addScaledVector(normal,explicit?.037:.025);lamps.push({position:center.toArray(),priority:explicit?2:1})}}
  if(o.userData.chimney===true){const center=bounds.getCenter(new THREE.Vector3());center.y=bounds.max.y;chimneys.push(center.applyMatrix4(o.matrixWorld).toArray())}
  tm.getNormalMatrix(o.matrixWorld);pig.set(hex)
  const t=s==='stone'?.285:s==='slate'?.20:s==='wood'?.34:s==='paving'?.28:1
  for(let i=0;i<(ix?ix.count:p.count);i++){const j=ix?ix.getX(i):i;l.fromBufferAttribute(p,j);a.copy(l).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(norm,j).applyMatrix3(tm).normalize()
    q.pos.push(a.x,a.y,a.z);q.nor.push(n.x,n.y,n.z)
    if(scale&&uv)q.uv.push(uv.getX(j)*scale[0],uv.getY(j)*scale[1]);else if(Math.abs(n.y)>.65)q.uv.push(a.x/t,a.z/t);else if(Math.abs(n.x)>Math.abs(n.z))q.uv.push(a.z/t,a.y/t);else q.uv.push(a.x/t,a.y/t)
    const f=THREE.MathUtils.clamp((l.y-bounds.min.y)/dy,0,1),ao=s==='stone'?(.78+f*.22)*(.92+.08*THREE.MathUtils.smoothstep(a.y,.02,.22)):s==='glass'?1:s==='snow'?(.95+.038*Math.sin(a.z*53+a.x*37)+.012*Math.cos(a.x*79+a.y*41)):.91+f*.09
    color.copy(pig).multiplyScalar(ao);q.col.push(color.r,color.g,color.b);if(s==='banner')q.bend.push(1-f)
  }
 })
 const out=new THREE.Group();out.userData.lanternAnchors=lamps;out.userData.chimneyAnchors=chimneys
 for(const [batchKey,q]of batches){const s=q.surface,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(q.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(q.col,3));if(s==='banner')g.setAttribute('bannerBend',new THREE.Float32BufferAttribute(q.bend,1));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat(s));m.name='Wend architecture · '+s;if(batchKey.endsWith(':terrain-apron')){m.name='Wend terrain-conforming entrance apron';m.userData.terrainApron=true}out.add(m)}
 return out
}
const P:Palette[]=[
 {wall:'#b3a68f',trim:'#d0be9e',shadow:'#747366',roof:'#384b53',wood:'#6d4b36',plaster:'#cebea5',metal:'#74715f',cloth:'#8b4c42',floor:'#9d947d',snow:false},
 {wall:'#a9b1a9',trim:'#cad1c7',shadow:'#67736c',roof:'#3f555e',wood:'#695548',plaster:'#bfc6b8',metal:'#797d70',cloth:'#776e57',floor:'#b0b6a7',snow:true},
 {wall:'#c3af89',trim:'#d7c4a1',shadow:'#89745a',roof:'#765445',wood:'#74523b',plaster:'#d2bea0',metal:'#8a755a',cloth:'#986439',floor:'#b09b7f',snow:false},
 {wall:'#a0a7a3',trim:'#bec4b8',shadow:'#616964',roof:'#404e5a',wood:'#64523e',plaster:'#b9b7a5',metal:'#787c6d',cloth:'#766777',floor:'#8e9384',snow:false},
 {wall:'#b7b19b',trim:'#cfcab0',shadow:'#797e71',roof:'#4a615a',wood:'#70523c',plaster:'#d7cbb1',metal:'#7c826b',cloth:'#a17a4b',floor:'#9d9580',snow:false}
]
function palette(id:string,arch:string){if(id.startsWith('supp-irvainen-'))return {...P[2],wall:'#d0b98c',trim:'#e5cd9f',shadow:'#90724d',roof:'#a46137',wood:'#674a31',plaster:'#d9c494'};const n=Number(id.split('-').at(-1));if([179,180,182].includes(n))return {...P[2],wall:n===179?'#cbb084':n===180?'#c9b58d':'#c6ac83',trim:'#e0ca9a',shadow:'#8c795c',roof:n===179?'#9a644b':'#935f45',floor:'#b6a389'};
if([157,158,159,160,161].includes(n))return {...(n===161?P[3]:P[2]),wall:n===161?'#828b8c':n===157?'#ab9980':n===158?'#bdb6a2':n===159?'#a79b81':'#b0a38a',trim:n===161?'#a8a99f':'#d0c0a1',roof:n===161?'#3b4651':n===158?'#575d5b':'#665145',cloth:'#73584b'};
if([162,163,164].includes(n))return {...P[2],wall:n===162?'#c3b392':n===163?'#b4aa97':'#b6aa91',roof:n===163?'#4e5e60':'#955e44',trim:'#d0bf9e',cloth:'#696b53'};
if(n===142)return {...P[4],wall:'#8e958e',trim:'#c1bdb0',shadow:'#5b6461',roof:'#39484b',wood:'#665542',plaster:'#a5a391'};
if(n===140||n===143)return {...P[4],wall:n===140?'#878e76':'#a2a08d',trim:'#b6b49b',roof:'#485447',wood:'#5f4f3c',plaster:'#a7a78d',cloth:'#64724e'};
if(n===138)return {...P[4],wall:'#a19a84',roof:'#4e5b59',trim:'#c9c0a6'};
if(n===144||n===151)return {...P[3],wall:n===144?'#a2a7a2':'#a8a18d',roof:'#46545d',trim:'#c1b7a0'};
if(n===170)return {...P[3],wall:'#8f9996',roof:'#44575e',wood:'#665849',trim:'#b9c2b8'};
if(n===154)return {...P[4],wall:'#a9a398',roof:'#535d61',trim:'#c6bba6'};
if(n===181)return {...P[2],wall:'#cfb88c',trim:'#e3cba1',shadow:'#967e5c',roof:'#915d43',floor:'#b4a080',metal:'#ad8c56'};if(n===141)return {...P[0],wall:'#b5a68a',trim:'#d4c2a0',roof:'#5b5147'};if(n===145)return {...P[2],wall:'#cbbd9d',trim:'#e0ccb0',roof:'#4d6067'};if(n===146)return {...P[2],wall:'#817a6a',trim:'#a99a82',roof:'#4e4546',shadow:'#57574f',cloth:'#963a34'};if(n===147)return {...P[2],wall:'#bbab91',roof:'#775542'};if(n===131)return {...P[0],wall:'#73797b',trim:'#aaa28f',shadow:'#4c5359',plaster:'#94938e',roof:'#283c49'};if(n===132)return {...P[2],wall:'#b7a58b',roof:'#824f3e'};if(n===133)return {...P[0],wall:'#a69b82',roof:'#495a5f'};if((arch==='ruined-city'||arch==='verd-coastal-ruins')&&[134,135].includes(n))return {...P[3],wall:'#81776a',trim:'#a29079',shadow:'#58544c',roof:'#625854'};if(arch==='northern'||arch==='refuge'||[171,173,174,175,176,177,178].includes(n))return P[1];if(arch.includes('harbor')||[136,137,138,139,162,163,164].includes(n))return P[4];if(n>=145&&n<=161)return P[2];if([168,169,172].includes(n))return P[3];return P[hash(id)%4===1?3:0]}
function foundation(g:Sculpt,p:Palette,w:number,d:number){g.b('stone',p.shadow,0,.012,0,w*1.04,.028,d*1.04);g.b('stone',p.trim,0,.031,0,w*1.015,.014,d*1.015)}
function archPath(sh:THREE.Shape|THREE.Path,w:number,h:number,reverse=false,x=0,y=0){
 const r=w/2,spring=h*.53,arch=h-spring
 if(reverse){sh.moveTo(x-r,y);sh.lineTo(x-r,y+spring);sh.quadraticCurveTo(x-r,y+spring+arch*.50,x,y+h);sh.quadraticCurveTo(x+r,y+spring+arch*.5,x+r,y+spring);sh.lineTo(x+r,y)}
 else{sh.moveTo(x-r,y);sh.lineTo(x+r,y);sh.lineTo(x+r,y+spring);sh.quadraticCurveTo(x+r,y+spring+arch*.5,x,y+h);sh.quadraticCurveTo(x-r,y+spring+arch*.5,x-r,y+spring);sh.lineTo(x-r,y)}
 sh.closePath()
}
const inner=new THREE.Shape();archPath(inner,.72,.92,false,0,.02)
const outer=new THREE.Shape();archPath(outer,1,1.07,false,0,-.015);const hole=new THREE.Path();archPath(hole,.72,.92,true,0,.02);outer.holes.push(hole)
const darkOpening=new THREE.ShapeGeometry(inner,8),stoneFrame=new THREE.ExtrudeGeometry(outer,{depth:.09,bevelEnabled:false,curveSegments:7,steps:1})
function windowArch(g:Sculpt,p:Palette,x:number,y:number,z:number,w:number,h:number,ry=0,lit=false,isDoor=false){
 const a=g.at(x,y,z,ry)
 a.add(darkOpening,isDoor?'wood':'dark',isDoor?p.wood:'#333a36',0,0,.002,w,h,1)
 a.add(stoneFrame,'stone',p.trim,0,0,.004,w,h,.11)
 if(isDoor){a.b('metal',p.metal,0,h*.31,.012,w*.033,h*.58,.005);a.b('wood',p.shadow,0,h*.31,.014,w*.70,.009,.007)}
 else{
  for(const s of [-1,1])a.b(lit?'glass':'dark',lit?'#bd985b':'#56666a',s*w*.144,h*.34,.017,w*.23,h*.40,.004)
  a.b('stone',p.shadow,0,h*.36,.016,w*.06,h*.65,.005)
  a.b('metal',p.metal,0,h*.39,.019,w*.54,.004,.004)
 }
 a.b('stone',p.trim,0,-.005,.016,w*1.13,.015,.027)
}
function door(g:Sculpt,p:Palette,x:number,y:number,z:number,w:number,h:number,ry=0){windowArch(g,p,x,y,z,w,h,ry,false,true)}
/** A physical, closed-edge snow mantle, not alternating flat white decals.
 * Coverage responds to roof pitch/width and an asymmetrical prevailing wind.
 * The deterministic surface changes with roof proportions, never with frame time. */
function roofSnow(g:Sculpt,ww:number,dd:number,base:number,h:number,s:number){
 const nz=30,nr=9,seed=(ww*17.3+dd*27.7+h*41.2),positions:number[]=[],indices:number[]=[];
 const z0=-dd*.94,z1=dd*.93,maxDepth=Math.min(.019,.008+h*.038);
 const extent=(v:number)=>{
  const wind=s===1?.08:-.07,baseCover=.64+wind-h*.31;
  return THREE.MathUtils.clamp(baseCover+.12*Math.sin(v*TAU*1.4+seed)+.071*Math.sin(v*TAU*3.8+seed*.71+s*.4)+.035*Math.sin(v*TAU*7.7+seed*.39),.27,.87)
 };
 for(let j=0;j<=nz;j++){
  const v=j/nz,z=THREE.MathUtils.lerp(z0,z1,v),cover=extent(v),endFade=.77+.23*Math.sin(Math.PI*v);
  for(let i=0;i<=nr;i++){
   const u=i/nr,edge=i===nr,rad=cover*(edge?1:Math.pow(u,.94));
   // Rounded compressed snow volume, thinning to a narrow rim at the slate.
   const ridge=maxDepth*(.76+.09*Math.sin(v*TAU*2+seed));
   const drift=maxDepth*(.24*Math.sin(Math.PI*u)+.14*Math.sin(v*TAU*3.2+u*3+seed)*Math.sin(Math.PI*u));
   const depth=edge?.0018:Math.max(.0025,(ridge+drift)*Math.pow(1-u,.36)*endFade);
   positions.push(s*ww*rad,base+h*(1-rad)+depth,z);
  }
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nr;i++){
  const a=j*(nr+1)+i,b=a+1,c=a+nr+1,d=c+1;
  // Winding is reversed on the positive slope to keep all faces upward.
  if(s===1)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c)
 }
 // Cap the exposed drift rim and both short ends down to the real slate;
 // the underside is hidden by the roof. Duplicated rim verts preserve normals.
 const cap=(first:number,second:number,normal:THREE.Vector3)=>{
  const a=V(...positions.slice(first*3,first*3+3) as [number,number,number]),b=V(...positions.slice(second*3,second*3+3) as [number,number,number]);
  const low=(p:THREE.Vector3)=>V(p.x,base+h*(1-Math.abs(p.x)/ww)+.0006,p.z);
  const c=low(b),d=low(a),n=V(0,0,0).crossVectors(b.clone().sub(a),c.clone().sub(a)),k=positions.length/3;
  positions.push(...a.toArray(),...b.toArray(),...c.toArray(),...d.toArray());
  if(n.dot(normal)>0)indices.push(k,k+1,k+2,k,k+2,k+3);else indices.push(k,k+2,k+1,k,k+3,k+2)
 };
 for(let j=0;j<nz;j++)cap(j*(nr+1)+nr,(j+1)*(nr+1)+nr,V(s,.3,0));
 for(let i=0;i<nr;i++){cap(i,i+1,V(0,0,-1));cap(nz*(nr+1)+i,nz*(nr+1)+i+1,V(0,0,1))}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 g.mesh(geometry,'snow','#aebfc6');
 // Snow hugs rather than floats above the ridge, and the rounded edges meet
 // the existing roof at the last two millimetres of the modeled layer.
}
function pitched(g:Sculpt,p:Palette,w:number,d:number,base:number,h:number,snow=p.snow,over=.022){
 const ww=w/2+over,dd=d/2+over,len=Math.hypot(ww,h)
 for(const s of [-1,1]){
  const a=V(s*ww,base,-dd),b=V(s*ww,base,dd),c=V(0,base+h,dd),e=V(0,base+h,-dd)
  g.mesh(quad(a,b,c,e,s===1),'slate',p.roof,0,0,0,0,[dd*2/.22,len/.22])
  g.rod('wood',p.wood,a,b,.009)
  for(const z of [-dd,dd])g.rod('wood',p.shadow,V(s*ww,base,z),V(0,base+h,z),.009)
  if(snow)roofSnow(g,ww,dd,base,h,s)
 }
 g.rod('slate',p.roof,V(0,base+h,-dd-.004),V(0,base+h,dd+.004),.011)
 const a=[-w/2,base,0,w/2,base,0,0,base+h,0]
 g.mesh(geom(a),'plaster',p.plaster,0,0,d/2+.001)
 g.mesh(geom([...a.slice(3,6),...a.slice(0,3),...a.slice(6,9)]),'plaster',p.plaster,0,0,-d/2-.001)
}
function hip(g:Sculpt,p:Palette,w:number,d:number,base:number,h:number){
 const x=w/2+.018,z=d/2+.018,ridge=Math.max(.009,z-x*.51),a=V(-x,base,-z),b=V(-x,base,z),c=V(x,base,z),e=V(x,base,-z),r1=V(0,base+h,-ridge),r2=V(0,base+h,ridge)
 g.mesh(quad(a,b,r2,r1),'slate',p.roof,0,0,0,0,[2*z/.22,Math.hypot(x,h)/.22])
 g.mesh(quad(c,e,r1,r2),'slate',p.roof,0,0,0,0,[2*z/.22,Math.hypot(x,h)/.22])
 g.mesh(geom([...b.toArray(),...c.toArray(),...r2.toArray()],[0,0,1,0,.5,1]),'slate',p.roof,0,0,0,0,[2*x/.22,Math.hypot(z-ridge,h)/.22])
 g.mesh(geom([...e.toArray(),...a.toArray(),...r1.toArray()],[0,0,1,0,.5,1]),'slate',p.roof,0,0,0,0,[2*x/.22,Math.hypot(z-ridge,h)/.22])
 g.rod('slate',p.roof,r1,r2,.009)
}
function timber(g:Sculpt,p:Palette,w:number,h:number,ry:number,x:number,y:number,z:number){
 const a=g.at(x,y,z,ry);a.b('wood',p.wood,0,0,.008,w,.012,.012);a.b('wood',p.wood,0,h-.008,.008,w,.012,.012)
 for(const u of [-.46,0,.46])a.b('wood',p.wood,u*w,h*.49,.01,.012,h,.011)
 a.rod('wood',p.wood,V(-w*.44,.01,.012),V(-w*.06,h*.91,.012),.006);a.rod('wood',p.wood,V(w*.44,.01,.012),V(w*.06,h*.91,.012),.006)
}
function house(parent:Sculpt,p:Palette,x:number,z:number,w:number,d:number,h:number,rh:number,turn=0,half=false,k=0){
 const roofTint=new THREE.Color(p.roof).multiplyScalar(.81+((k*53)%23)/50),wallTint=new THREE.Color(p.wall).multiplyScalar(.91+((k*23)%13)/65);p={...p,roof:'#'+roofTint.getHexString(),wall:'#'+wallTint.getHexString()}
 const g=parent.at(x,.003,z,turn),b=.035,sh=half?h*.59:h,top=b+h
 foundation(g,p,w,d);g.b('stone',p.wall,0,b+sh*.5,0,w,sh,d)
 if(half){const up=h-sh;g.b('plaster',p.plaster,0,b+sh+up*.5,0,w*1.04,up,d*1.04)
 timber(g,p,w*1.04,up,0,0,b+sh,d*.521);timber(g,p,w*1.04,up,Math.PI,0,b+sh,-d*.521)
 for(const s of [-1,1])timber(g,p,d*1.04,up,s*Math.PI/2,s*w*.522,b+sh,0)
 }
 g.b('stone',p.trim,0,top-.006,0,w*1.04,.017,d*1.04)
 if(k%5===0&&!half&&!p.snow)hip(g,p,w,d,top,rh);else pitched(g,p,w,d,top,rh)
 door(g,p,0,b,d*.504,w*.28,h*.54)
 for(const s of [-1,1]){
  windowArch(g,p,s*w*.30,b+h*.45,d*.504,w*.16,h*.31,0,s>0)
  windowArch(g,p,s*w*.24,b+h*.43,-d*.504,w*.17,h*.29,Math.PI,s<0)
  const n=Math.max(1,Math.floor(d/.15));for(let j=0;j<n;j++)windowArch(g,p,s*w*.504,b+h*.40,(-.5+(j+.5)/n)*d,w*.16,h*.32,s*Math.PI/2,(j+k)%3===0)
 }
 if(k%5!==0||half||p.snow)windowArch(g,p,0,top+rh*.120,d*.504,w*.17,rh*.36,0,k%2===0)
 const chx=w*.23,chy=top+rh*.43,chz=-d*.29,ch=rh*.70
 g.b('stone',p.shadow,chx,chy+ch/2,chz,.034,ch,.032,0,true)
 g.b('stone',p.trim,chx,chy+ch,chz,.042,.014,.040);g.b('dark','#3d4440',chx,chy+ch+.008,chz,.024,.004,.022).userData.chimney=true
 return g
}
function crenels(g:Sculpt,p:Palette,x:number,y:number,z:number,len:number,d:number,ry=0){
 const a=g.at(x,y,z,ry);a.b('stone',p.shadow,0,-.012,0,len*1.03,.026,d*1.12);a.b('stone',p.trim,0,.003,0,len*1.03,.014,d*1.13)
 const n=Math.max(2,Math.floor(len/.077))
 for(let i=0;i<n;i++){const xx=(-.5+(i+.5)/n)*len;a.b('stone',p.wall,xx,.04,0,len/n*.56,.073,d*.92,0,true);a.b('stone',p.trim,xx,.081,0,len/n*.61,.012,d*1.00);if(i%2===0)a.b('stone',p.shadow,xx,-.034,d*.57,len/n*.40,.039,.023)}
}
function roundTower(g:Sculpt,p:Palette,x:number,z:number,r:number,h:number,spire=false,k=0){
 const a=g.at(x,.014,z)
 a.c('stone',p.shadow,0,.027,0,r*1.17,.054,r*1.02)
 a.c('stone',p.wall,0,h*.47,0,r,h*.94,r*.95)
 for(const y of [h*.30,h*.72,h*.91])a.c('stone',p.trim,0,y,0,r*(y>h*.85?1.06:.99),.017)
 for(let i=0;i<6;i++){const t=i*TAU/6;windowArch(a,p,Math.sin(t)*r*.966,h*.37,Math.cos(t)*r*.966,r*.33,h*.22,t,i===k%6)}
 a.c('stone',p.shadow,0,h-.01,0,r*1.12,.051);a.c('stone',p.trim,0,h+.027,0,r*1.15,.018)
 if(spire){
  const rh=r*2.36,rr=r*1.16
  const geo=new THREE.LatheGeometry([new THREE.Vector2(rr,0),new THREE.Vector2(rr*.93,.013),new THREE.Vector2(rr*.56,rh*.51),new THREE.Vector2(rr*.13,rh*.93),new THREE.Vector2(.004,rh)],24)
  a.mesh(geo,'slate',p.roof,0,h+.038,0,0,[rr*TAU/.22,rh/.22]);a.rod('metal',p.metal,V(0,h+.038+rh,0),V(0,h+.09+rh,0),.004)
 }else{
  a.c('paving',p.floor,0,h+.038,0,r*.94,.015)
  for(let i=0;i<10;i++){const t=i*TAU/10,xx=Math.sin(t)*r*.96,zz=Math.cos(t)*r*.96;a.b('stone',p.wall,xx,h+.075,zz,r*.43,.073,r*.30,t,true);a.b('stone',p.trim,xx,h+.118,zz,r*.49,.014,r*.35,t)}
 }
}
function squareTower(g:Sculpt,p:Palette,x:number,z:number,w:number,h:number,spire=true,k=0){
 const a=g.at(x,.012,z),d=w*.94
 foundation(a,p,w,d);a.b('stone',p.wall,0,h*.5,0,w,h,d)
 for(const sx of [-1,1])for(const sz of [-1,1]){
  a.b('stone',p.trim,sx*w*.456,h*.47,sz*d*.456,w*.115,h*.89,d*.115)
  for(let j=1;j<4;j++)a.b('stone',p.shadow,sx*w*.457,h*j*.21,sz*d*.457,w*.124,.013,d*.124)
 }
 for(let i=0;i<4;i++){const t=i*Math.PI/2,xx=Math.sin(t)*w*.504,zz=Math.cos(t)*d*.504;windowArch(a,p,xx,h*.34,zz,w*.27,h*.27,t,i===k%4);if(spire)windowArch(a,p,xx,h*.67,zz,w*.17,h*.16,t,i===1)}
 a.b('stone',p.shadow,0,h-.032,0,w*1.12,.054,d*1.12);a.b('stone',p.trim,0,h,0,w*1.14,.024,d*1.14)
 if(spire){const rh=w*(1.3+(k%2)*.22);hip(a,p,w*1.08,d*1.08,h+.015,rh)
  a.rod('metal',p.metal,V(0,h+rh,0),V(0,h+rh+.063,0),.005)
  for(const sx of [-1,1])for(const sz of [-1,1]){const xx=sx*w*.49,zz=sz*d*.49;a.b('stone',p.trim,xx,h+.038,zz,w*.19,.087,w*.19);a.add(smallCone,'slate',p.roof,xx,h+.107,zz,w*.12,.07,w*.12)}
 }else{a.b('paving',p.floor,0,h+.013,0,w,.020,d);for(const s of [-1,1]){crenels(a,p,0,h+.026,s*d*.49,w*1.03,.039);crenels(a,p,s*w*.49,h+.026,0,d*1.03,.039,Math.PI/2)}}
}
function wall(g:Sculpt,p:Palette,a:[number,number],b:[number,number],h=.20,d=.058){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),q=g.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,-Math.atan2(dz,dx))
 q.b('stone',p.shadow,0,.019,0,l,.038,d*1.21);q.b('stone',p.wall,0,h/2+.018,0,l,h,d)
 crenels(q,p,0,h+.020,0,l,d)
 for(let i=0,n=Math.max(1,Math.floor(l/.18));i<n;i++){const xx=(-.5+(i+.5)/n)*l;q.b('dark','#414b43',xx,h*.73,d*.505,.014,.044,.003)}
}
function gate(g:Sculpt,p:Palette,x:number,z:number,w=.33,h=.24,d=.14){
 const a=g.at(x,.014,z),f=w*.48,apex=h*.87,spring=h*.50
 // Solid masonry with an actual, open, Gothic-arched tunnel.
 const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h);s.lineTo(w/2,h);s.lineTo(w/2,0);s.lineTo(f/2,0);s.lineTo(f/2,spring);s.quadraticCurveTo(f/2,(spring+apex)/2,0,apex);s.quadraticCurveTo(-f/2,(spring+apex)/2,-f/2,spring);s.lineTo(-f/2,0);s.closePath()
 const sg=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:1,bevelSize:.003,bevelThickness:.003,curveSegments:12,steps:1});sg.translate(0,0,-d/2)
 a.mesh(sg,'stone',p.wall);for(const ss of [-1,1])a.add(stoneFrame,'stone',p.trim,0,0,ss*(d*.5+.003),f*1.40,h*.92,.095,0,ss===1?0:Math.PI)
 crenels(a,p,0,h+.02,0,w,d*.95)
 for(let i=0;i<5;i++)a.b('wood',p.shadow,(-.4+i*.2)*f,h*.67,0,.007,h*.43,.007)
 a.b('wood',p.shadow,0,h*.52,0,f*.98,.011,.008)
}
function road(g:Sculpt,p:Palette,x:number,z:number,w:number,d:number,ry=0){g.b('paving',p.floor,x,.008,z,w,.016,d,ry)}
/** Keep these few external approach slabs separately batched, subdivided
 * for map-only terrain fitting. The unchanged flat studio / export template
 * remains available, and other roads/buildings keep their existing batches. */
const approachSlab=new THREE.BoxGeometry(1,1,1,3,1,8)
function terrainApron(g:Sculpt,p:Palette,x:number,z:number,w:number,d:number,ry=0){
 const mesh=g.add(approachSlab,'paving',p.floor,x,.006,z,w,.012,d,0,ry);
 mesh.userData.terrainApron=true;
}
function step(g:Sculpt,p:Palette,x:number,z:number,w:number){
 const a=g.at(x,0,z);for(let i=0;i<3;i++)a.b('stone',p.trim,0,(i+1)*.008,-i*.018,w*(1-i*.055),(i+1)*.016,.076-i*.014)
}
function flag(g:Sculpt,p:Palette,x:number,y:number,z:number,w=.04,h=.12){
 const a=g.at(x,y,z),uCount=12,vCount=16,positions:number[]=[],uv:number[]=[],indices:number[]=[]
 // A genuinely tessellated swallow-point standard. Cloth starts firmly on the
 // rod, then its weighted folds can bend independently in the gust shader.
 for(let j=0;j<=vCount;j++)for(let i=0;i<=uCount;i++){
  const u=i/uCount,v=j/vCount,zz=.004*Math.sin(u*Math.PI*3.2)*v*v+.006*v,tail=1-.28*Math.abs(u*2-1)
  positions.push((u-.5)*w,-h*v*tail,zz);uv.push(u,1-v*tail)
  if(j<vCount&&i<uCount){const k=j*(uCount+1)+i,q=k+uCount+1;indices.push(k,q,k+1,k+1,q,q+1)}
 }
 const shape=new THREE.BufferGeometry();shape.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));shape.setIndex(indices);shape.computeVertexNormals();a.mesh(shape,'banner',p.cloth,0,0,0,0,[1,1])
 a.rod('metal',p.metal,V(-w*.64,.004,.005),V(w*.64,.004,.005),.004)
}
/** Amligelme's secluded order: the source building glyph is registered
 * separately from its printed name. This compact pale-stone precinct rests
 * on the measured native shelf; a cuttable rope access spans the steep
 * approach without rewriting the original relief or road. No realm banners:
 * the recorded claim over the temple is not established control. */
function amligelmeRopeTemple(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#b9b4a6',trim:'#d2c9b6',shadow:'#777970',roof:'#364652',wood:'#6b5138',plaster:'#bdb5a5',metal:'#a58a55',floor:'#a7a498',snow:true}
 // Surveyed shelf: top above the highest native footprint, retaining
 // masonry down into the downhill terrain. The narrow west/east pilasters
 // and caps reveal real depth without introducing an imaginary cliff.
 const cx=.18,cz=-.04,top=.09,bottom=-.29,w=.365,d=.365;
 g.b('stone',p.shadow,cx,(top+bottom)/2,cz,w,top-bottom,d,0,true);
 g.b('stone',p.wall,cx,(top+bottom)/2+.018,cz,w*1.015,top-bottom-.036,d*1.015,0,true);
 g.b('stone',p.trim,cx,top-.008,cz,.378,.017,.378,0,true);
 g.b('paving',p.floor,cx,top+.003,cz,.352,.008,.352);
 // Shallow projecting retaining pilasters and a masonry course articulate
 // the exposed downhill wall while remaining inside the surveyed shelf.
 g.b('stone',p.trim,cx,-.061,cz,.379,.012,.379,0,true);
 for(const side of [-1,1])for(const z of [-.175,-.041,.092]){
  g.b('stone',p.shadow,cx+side*.185,-.116,z,.018,.324,.046,0,true);
  g.b('stone',p.trim,cx+side*.185,.047,z,.023,.018,.051);
 }
 for(const x of [.067,.293]){g.b('stone',p.shadow,x,-.116,.145,.042,.324,.018,0,true);g.b('stone',p.trim,x,.047,.145,.047,.018,.024)}
 const court=g.at(cx,top+.007,cz);
 // Low buttressed enclosure, open only at the rope approach.
 for(const side of [-1,1]){
  court.b('stone',p.wall,side*.169,.028,-.025,.022,.056,.300,0,true);
  court.b('stone',p.trim,side*.169,.060,-.025,.032,.010,.306);
  for(const z of [-.145,.005,.125]){
   court.b('stone',p.shadow,side*.169,.034,z,.033,.067,.034,0,true);
   court.b('stone',p.trim,side*.169,.073,z,.038,.012,.038);
  }
  court.b('stone',p.wall,side*.115,.028,.164,.095,.056,.023,0,true);
  court.b('stone',p.trim,side*.115,.060,.164,.099,.010,.031);
 }
 // Tall gabled sanctuary, quiet rounded side chapels and a smaller
 // vestibule: pale masonry, lit lancets, slate with real snow edges.
 const nave=court.at(0,0,-.033),ww=.222,dd=.236,h=.235,b=.020;
 nave.b('stone',p.shadow,0,.011,0,ww*1.04,.024,dd*1.04);
 nave.b('stone',p.wall,0,b+h/2,0,ww,h,dd);
 nave.b('stone',p.trim,0,b+h-.007,0,ww*1.04,.015,dd*1.04);
 pitched(nave,p,ww,dd,b+h,.139,true,.014);
 windowArch(nave,p,0,b+.108,dd*.506,.062,.136,0,true);
 for(const side of [-1,1]){
  for(const z of [-.064,.058]){
   windowArch(nave,p,side*ww*.505,b+.068,z,.036,.126,side*Math.PI/2,true);
   nave.b('stone',p.shadow,side*.123,.074,z-.034,.018,.148,.032,0,true);
   nave.b('stone',p.trim,side*.123,.153,z-.034,.024,.014,.036);
  }
  for(const z of [-.117,.117]){
   nave.b('stone',p.trim,side*.110,.151,z,.025,.300,.023,0,true);
   nave.add(smallCone,'metal',p.metal,side*.110,.319,z,.017,.038,.017);
  }
  const apse=court.at(side*.123,0,-.065);
  apse.c('stone',p.shadow,0,.010,0,.047,.022);
  apse.c('stone',p.wall,0,.059,0,.045,.102);
  apse.add(smallCone,'slate',p.roof,0,.133,0,.0525,.046,.0525);
  for(const a of [side*Math.PI/2,0])windowArch(apse,p,Math.sin(a)*.044,.041,Math.cos(a)*.044,.021,.047,a,true);
 }
 const porch=court.at(0,0,.107);
 porch.b('stone',p.wall,0,.067,0,.105,.134,.096);
 pitched(porch,p,.105,.096,.134,.068,false,.009);
 door(porch,p,0,.010,.050,.065,.100);
 // The short eastern landing is surveyed independently; its foot is
 // embedded, not suspended. The source road remains outside the footprint.
 const lx=.21,lz=.49,landingTop=.012,landingBottom=-.28;
 g.b('stone',p.shadow,lx,(landingTop+landingBottom)/2,lz,.104,landingTop-landingBottom,.104,0,true);
 g.b('stone',p.trim,lx,landingTop-.004,lz,.110,.010,.110,0,true);
 // Three short stone treads meet the native approach just east of its
 // registered road edge: no isolated vertical block at the bridge foot.
 for(const [x,cap,foot,w] of [[.125,-.050,-.12,.022],[.139,-.029,-.13,.022],[.151,-.008,-.145,.022]])
  g.b('stone',p.trim,x,(cap+foot)/2,.475,w,cap-foot,.050,0,true);
 // A real sagging plank deck, two rope rails and support lines: the
 // boarding ends sit on masonry and the intermediate deck stays clear
 // of the native slope. The original strategic road is never altered.
 const N=14,ax=.18,az=.151,bx=.21,bz=.439,dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),ux=dz/len,uz=-dx/len,turn=Math.atan2(dx,dz);
 const deck=(t:number,side=0,lift=0)=>V(ax+dx*t+ux*side,.104*(1-t)+.020*t-.018*4*t*(1-t)+lift,az+dz*t+uz*side);
 for(let i=0;i<N;i++){
  const q=deck((i+.5)/N),slope=(-.084-.072*(1-2*(i+.5)/N))/len;
  g.add(box,'wood',i%3===0?'#9b815b':'#b39870',q.x,q.y,q.z,.088,.010,len/N*.94,-Math.atan(slope),turn,0);
 }
 for(const side of [-1,1]){
  const x=side*.044;
  for(let i=0;i<=N;i++){
   const t=i/N,foot=deck(t,x,-.006),rail=deck(t,x,.050);
   if(i<N){g.rod('wood','#795d3c',foot,deck((i+1)/N,x,-.006),.0045);g.rod('wood','#c1a172',rail,deck((i+1)/N,x,.050),.0045)}
   if(i%2===0)g.rod('wood','#9f8057',foot,rail,.0032);
  }
  for(const t of [0,1]){const q=deck(t,x,.035);g.b('wood',p.wood,q.x,q.y,q.z,.016,.094,.016,turn,true);g.c('metal',p.metal,q.x,q.y+.030,q.z,.010,.009)}
 }
}
function cathedral(g:Sculpt,p:Palette,x:number,z:number,k:number,rich=false){
 const a=g.at(x,0,z),w=.29,d=.60,h=.30,b=.039
 foundation(a,p,w,d);a.b('stone',p.wall,0,b+h*.5,0,w,h,d);a.b('stone',p.wall,0,b+h*.42,-.09,.49,h*.84,.207)
 pitched(a,p,w,d,b+h,.198,false);const tran=a.at(0,0,-.09,Math.PI/2);pitched(tran,p,.205,.49,b+h*.84,.155,false)
 a.c('stone',p.wall,0,b+h*.38,-d*.46,.135,h*.76)
 a.add(smallCone,'slate',p.roof,0,b+h*.76+.085,-d*.46,.155,.17,.155)
 for(const ss of [-1,1])for(let i=0;i<4;i++){const zz=-.22+i*.145
  windowArch(a,p,ss*w*.505,b+.058,zz,.052,.185,ss*Math.PI/2,rich?i!==0:i===1)
  // Stone plinth, buttress mass and separate diagonally flying brace.
  a.b('stone',p.shadow,ss*.204,.036,zz,.061,.072,.057)
  a.b('stone',p.wall,ss*.197,.10,zz,.043,.184,.047)
  a.b('stone',p.trim,ss*.196,.198,zz,.046,.022,.05)
  a.rod('stone',p.trim,V(ss*.197,.194,zz),V(ss*.145,.295,zz),.013)
 }
 door(a,p,0,b,d*.504,.106,.19)
 const disk=new THREE.CircleGeometry(1,24),rim=new THREE.RingGeometry(.73,1,24)
 a.add(disk,rich?'glass':'dark',rich?'#b9a273':'#3d5659',0,b+h-.013,d*.509,.047,.047,1)
 a.add(rim,'stone',p.trim,0,b+h-.013,d*.53,.055,.055,1)
 for(let i=0;i<8;i++){const t=i*TAU/8;a.rod('stone',p.trim,V(0,b+h-.013,d*.533),V(Math.cos(t)*.045,b+h-.013+Math.sin(t)*.045,d*.533),.004)}
 squareTower(a,p,-.215,.177,.145,.412,true,k);squareTower(a,p,.215,.177,.145,.412,true,k+1)
 flag(a,p,-.216,.27,.246);flag(a,p,.216,.27,.246);step(a,p,0,.344,.16)
 if(rich){
   // Layered pointed entrance archivolts and engaged columns ornament only the
   // cathedral of Vigerval, keeping other regional silhouettes distinctive.
   for(const [i,ww,hh] of [[0,.148,.229],[1,.126,.211]]){
    a.add(stoneFrame,'stone',i===0?p.shadow:p.trim,0,b-.006,d*.525+i*.005,ww,hh,.075)
   }
   for(const ss of [-1,1]){
    a.rod('stone',p.trim,V(ss*.077,b,d*.54),V(ss*.077,b+.17,d*.54),.009)
    a.b('stone',p.shadow,ss*.077,b+.015,d*.54,.027,.020,.024)
    a.b('stone',p.trim,ss*.077,b+.173,d*.54,.025,.012,.024)
    // Three small flying arches beneath crest pinnacles, with stone ribs.
    for(let j=0;j<3;j++){
      const zz=-.21+j*.143,points:Array<THREE.Vector3>=[]
      for(let i=0;i<=5;i++){const u=i/5;points.push(V(ss*(.205-.059*u),.20+.105*u+.031*Math.sin(u*Math.PI),zz))}
      for(let i=0;i<points.length-1;i++)a.rod('stone',p.wall,points[i],points[i+1],.010)
      a.b('stone',p.trim,ss*.202,.222,zz,.026,.031,.025)
      a.add(smallCone,'stone',p.shadow,ss*.202,.259,zz,.018,.050,.018)
      a.b('stone',p.trim,ss*.202,.285,zz,.009,.013,.009)
    }
   }
   // Actual slender radial stained-glass panes in the existing rose opening.
   const center=V(0,b+h-.013,d*.537)
   for(let j=0;j<12;j++){
    const r0=.009,r1=.043,t0=j*TAU/12+.055,t1=(j+1)*TAU/12-.055
    const pt=(r:number,t:number)=>V(center.x+r*Math.cos(t),center.y+r*Math.sin(t),center.z)
    a.mesh(quad(pt(r0,t0),pt(r1,t0),pt(r1,t1),pt(r0,t1),false),'glass',j%3===0?'#ba8255':j%3===1?'#587b87':'#87704c')
   }
   a.add(disk,'glass','#d9ac65',center.x,center.y,center.z+.002,.008,.008,1)
   // Raised stone coping, small pinnacles, and a delicate roof crest
   // strengthen the cathedral's Gothic silhouette on the distant strategic map.
   for(const side of [-1,1])for(let j=0;j<4;j++){
     const zz=-.23+j*.145,xx=side*.145
     a.b('stone',p.shadow,xx,b+h+.007,zz,.034,.021,.040)
     a.add(smallCone,'stone',p.trim,xx,b+h+.052,zz,.020,.07,.020)
     a.c('stone',p.shadow,xx,b+h+.093,zz,.006,.012)
   }
   for(let j=0;j<9;j++){const zz=-.28+j*.07;a.rod('metal',p.metal,V(0,b+h+.194,zz),V(0,b+h+.216,zz),.003);if(j<8)a.rod('metal',p.metal,V(0,b+h+.211,zz),V(0,b+h+.211,zz+.07),.0022)}
   // Carved stone frieze, each tiny arch is geometry rather than an icon.
   for(let j=0;j<7;j++){
    const xx=(j-3)*.034;const o=a.at(xx,b+h+.014,d*.505)
    o.add(stoneFrame,'stone',p.trim,0,0,0,.026,.043,.07);o.add(darkOpening,'dark','#444b4b',0,0,-.001,.026,.043,1)
   }
 }
}
function market(g:Sculpt,p:Palette,x:number,z:number,k:number){
 const a=g.at(x,0,z);road(a,p,0,0,.25,.26)
 for(let i=0;i<3;i++){
  const xx=(i-1)*.075,zz=(i%2)*.03-.023
  for(const sx of [-1,1])for(const sz of [-1,1])a.b('wood',p.wood,xx+sx*.028,.060,zz+sz*.032,.009,.116,.009)
  a.b('wood',p.wood,xx,.043,zz,.055,.014,.059)
  a.mesh(quad(V(xx-.038,.126,zz-.043),V(xx+.038,.126,zz-.043),V(xx+.038,.109,zz+.048),V(xx-.038,.109,zz+.048),true),'cloth',i===1?'#bc975a':p.cloth)
  for(let j=0;j<3;j++)a.b('wood',p.wood,xx-.02+j*.02,.057,zz,.014,.011,.016)
 }
}
function citadel(g:Sculpt,p:Palette,k:number){
 const pts:[number,number][]=[[-.44,-.36],[.37,-.39],[.46,.27],[.17,.39],[-.17,.39],[-.46,.28]]
 for(let i=0;i<pts.length;i++)if(i!==3)wall(g,p,pts[i],pts[(i+1)%pts.length],.207+(i%3)*.017)
 for(let i=0;i<pts.length;i++)if(i!==3&&i!==4)roundTower(g,p,pts[i][0],pts[i][1],.088+(i%2)*.007,.31+(i%3)*.027,i===0||i===2,k+i)
 gate(g,p,0,.39,.352,.23,.13)
 road(g,p,0,.20,.24,.38);road(g,p,0,-.14,.20,.37)
 house(g,p,-.10,-.18,.27,.30,.27,.15,-.02,false,k)
 squareTower(g,p,.15,-.16,.167,.43,true,k)
 house(g,p,-.27,.09,.17,.215,.18,.12,.15,true,k+1);house(g,p,.25,.09,.17,.23,.17,.12,-.15,true,k+2)
 house(g,p,.27,-.24,.135,.18,.15,.09,.12,true,k+3)
 flag(g,p,.15,.32,-.084,.04,.11);step(g,p,0,.455,.143)
}
function northern(g:Sculpt,p:Palette,k:number){
 // Northern fortified hall precinct: a elongated timber roofline, stout stone towers,
 // courtyards and asymmetrical defensive walls, not the southern citadel in blue.
 const pts:[number,number][]=[[-.46,-.31],[.42,-.35],[.49,.24],[.19,.38],[-.19,.38],[-.47,.23]]
 for(let i=0;i<pts.length;i++)if(i!==3)wall(g,p,pts[i],pts[(i+1)%pts.length],.17+(i%2)*.019)
 for(const [i,x,z] of [[0,-.45,-.305],[1,.43,-.335],[2,.47,.235],[3,-.46,.23]])roundTower(g,p,x,z,.088,.30+(i%2)*.021,i===1,k+i)
 gate(g,p,0,.375,.379,.214,.131)
 road(g,p,0,.23,.28,.31);road(g,p,0,-.12,.23,.39)
 house(g,p,0,-.16,.43,.37,.245,.218,Math.PI/2,true,k+1)
 house(g,p,-.275,.12,.172,.21,.16,.146,.13,true,k+2)
 house(g,p,.274,.105,.16,.225,.157,.134,-.16,true,k+3)
 squareTower(g,p,.31,-.23,.138,.34,false,k)
 step(g,p,0,.44,.15)
}
function district(g:Sculpt,p:Palette,k:number,capital=false){
 const f=capital?1:.81,slots=[[-.30,-.26,.20,.23,.20,.134,-.14],[.31,-.29,.20,.24,.195,.13,.16],[-.30,-.01,.173,.19,.18,.105,0],[.29,-.01,.18,.24,.22,.12,.13],[-.32,.30,.174,.22,.16,.13,.26],[.32,.32,.19,.19,.17,.105,-.21],[.0,-.43,.19,.23,.20,.13,1.56],[.46,.09,.13,.18,.14,.105,.36],[-.47,.09,.13,.17,.145,.09,-.35]]
 const r=rng(79499+k*1931),n=capital?9:6
 road(g,p,0,0,.17*f,.79*f);road(g,p,0,.18*f,.83*f,.147*f)
 for(let i=0;i<n;i++){const [x,z,w,d,h,rh,a]=slots[i],sc=.93+r()*.15;house(g,p,x*f,z*f,w*f*sc,d*f,h*f*sc,rh*f,a+(r()-.5)*.13,i%3!==1,k+i)}
 house(g,p,0,-.09*f,.21*f,.27*f,.25*f,.14*f,0,false,k+1)
 if(capital)squareTower(g,p,.09,-.28,.105,.33,true,k)
 else roundTower(g,p,.075*f,-.245*f,.075*f,.32*f,true,k)
 market(g,p,0,.20*f,k)
}
function gothicTown(g:Sculpt,p:Palette,k:number){
 cathedral(g,p,0,-.055,k);road(g,p,0,.397,.25,.255)
 for(const ss of [-1,1]){
  house(g,p,ss*.425,-.18,.16,.25,.205,.13,ss*.11,true,k+1)
  house(g,p,ss*.415,.095,.16,.18,.21,.115,-ss*.22,false,k+2)
  house(g,p,ss*.345,.37,.175,.215,.16,.11,ss*.30,true,k+3)
  wall(g,p,[ss*.52,-.36],[ss*.55,.235],.106,.04)
 }
}
function cityRamparts(g:Sculpt,p:Palette,k:number,scale=1){
 const x=.62*scale,z=.56*scale,h=.155*scale,d=.053*scale,r=.094*scale
 for(const sx of [-1,1])for(const sz of [-1,1])roundTower(g,p,sx*x,sz*z,r,.33*scale,true,k+(sx+sz+4))
 wall(g,p,[-x,-z],[x,-z],h,d)
 for(const sx of [-1,1]){wall(g,p,[sx*x,-z],[sx*x,z],h,d);wall(g,p,[sx*.16*scale,z],[sx*x,z],h,d)}
 gate(g,p,0,z,.32*scale,.23*scale,.13*scale)
 squareTower(g,p,-.19*scale,z,.11*scale,.30*scale,true,k+1);squareTower(g,p,.19*scale,z,.11*scale,.30*scale,true,k+2)
 road(g,p,0,z+.12*scale,.19*scale,.22*scale)
}
function gothicFortress(g:Sculpt,p:Palette,k:number){
 gothicTown(g,p,k);cityRamparts(g,p,k,1.03)
 for(const sx of [-1,1])squareTower(g,p,sx*.49,-.46,.115,.39,true,k+3)
}
function walledMarket(g:Sculpt,p:Palette,k:number){
 district(g,p,k,true);cityRamparts(g,p,k,1.04)
 for(const sx of [-1,1])flag(g,p,sx*.20,.34,.59)
}
/** Kerrot's original glyph occupies a slender riverbank, not its printed
 * label. This map-only fabrication preserves the warm roofs and walled
 * market identity, with a compact riverside street and an actual east gate.
 * The independent archival studio model is untouched. */
let kerrotMapTemplate:THREE.Group|undefined
export function kerrotMapModel(){
 if(!kerrotMapTemplate){
  const wards=Object.fromEntries(kerrotZoneIds.map(id=>[id,new Sculpt()])) as Record<string,Sculpt>,p:Palette={...palette('psd-132','walled-market'),wall:'#b2a183',trim:'#d1bfa0',shadow:'#776957',roof:'#8d4d38',wood:'#614939',plaster:'#c5ad91',metal:'#9c8056',cloth:'#7c3436',floor:'#b3a58c',snow:false}
  const scaled=(x:number,z:number,s:number,f:(q:Sculpt)=>void,ry=0)=>{const q=wards[kerrotZone(x,z)].at(x,0,z,ry);q.root.scale.setScalar(s);f(q)}
  // The ramparts follow the taper of the real dry site. Each building is
  // rigid and separately modeled; nothing is squashed into the river.
  const boundary:[number,number][]=[[-.65,-.215],[-.45,-.263],[-.232,-.197],[-.121,-.120],[-.110,-.044],[-.110,.104],[-.158,.236],[-.297,.503],[-.407,.588],[-.625,.546],[-.688,.299],[-.677,-.050]]
  for(let i=0;i<boundary.length;i++){if(i===4)continue;const a=boundary[i],b=boundary[(i+1)%boundary.length],dx=b[0]-a[0],dz=b[1]-a[1],cuts=[0,1];for(const t of [dx?(kerrotCutX-a[0])/dx:-1,dz?(kerrotCutZ-a[1])/dz:-1])if(t>.02&&t<.98)cuts.push(t);cuts.sort((a,b)=>a-b)
    for(let j=0;j<cuts.length-1;j++){const t=cuts[j],u=cuts[j+1],A=[a[0]+dx*t,a[1]+dz*t],B=[a[0]+dx*u,a[1]+dz*u],x=(A[0]+B[0])/2,z=(A[1]+B[1])/2;scaled(x,z,.51,q=>wall(q,p,[(A[0]-x)/.51,(A[1]-z)/.51],[(B[0]-x)/.51,(B[1]-z)/.51],.18,.047))}
  }
  for(const [i,pt]of boundary.entries())if([0,2,7,9].includes(i))scaled(pt[0],pt[1],.51,q=>roundTower(q,p,0,0,.071,.29,true,i))
  // Main arch and paired square gate houses look east to the real trade road.
  scaled(-.110,.030,.53,q=>gate(q,p,0,0,.275,.245,.105),Math.PI/2)
  for(const z of [-.050,.110])scaled(-.145,z,.49,q=>squareTower(q,p,0,0,.122,.26,false,5))
  // A paved cross-street connects the eastern arch to the market square.
  road(wards.market,p,-.290,.030,.36,.092)
  road(wards.market,p,-.426,.177,.083,.30)
  road(wards.market,p,-.426,-.080,.083,.23)
  road(wards.south,p,-.426,.462,.083,.21)
  const dwellings:[number,number,number,number,number,number,number,boolean][]=[
   [-.547,-.124,.196,.205,.204,.132,.09,true],[-.319,-.120,.17,.19,.19,.11,-.10,false],
   [-.562,.075,.184,.21,.19,.12,.02,true],[-.560,.250,.17,.20,.18,.11,-.03,true],
   [-.322,.258,.174,.19,.21,.13,.06,false],[-.550,.432,.19,.17,.17,.10,-.08,true],
   [-.365,.449,.165,.17,.18,.10,.13,true]
  ]
  dwellings.forEach(([x,z,w,d,h,rh,ry,half],i)=>scaled(x,z,.53,q=>house(q,p,0,0,w,d,h,rh,ry,half,i+2)))
  // Tall civic hall with clerestory and an open market courtyard.
  scaled(-.427,-.147,.53,q=>house(q,{...p,roof:'#a56346'},0,0,.190,.234,.25,.132,Math.PI/2,false,9))
  scaled(-.42,-.198,.46,q=>squareTower(q,p,0,0,.108,.382,true,2))
  scaled(-.305,.149,.44,q=>market(q,p,0,0,4),Math.PI/2)
  for(const z of [-.05,.11])scaled(-.126,z,.47,q=>flag(q,p,0,.31,0,.045,.105),Math.PI/2)
  kerrotMapTemplate=new THREE.Group();kerrotMapTemplate.userData.lanternAnchors=[];kerrotMapTemplate.userData.chimneyAnchors=[];for(const id of kerrotZoneIds){const part=bake(wards[id].root);part.name='kerrot-ward-'+id;kerrotMapTemplate.add(part);kerrotMapTemplate.userData.lanternAnchors.push(...(part.userData.lanternAnchors??[]));kerrotMapTemplate.userData.chimneyAnchors.push(...(part.userData.chimneyAnchors??[]))}kerrotMapTemplate.userData.modelArchetype='kerrot-river-market';kerrotMapTemplate.userData.harborFacing=false;kerrotMapTemplate.userData.architectureV3=true;kerrotMapTemplate.userData.mapVisualOffset=[-.395,.17];kerrotMapTemplate.userData.bannerRealm='psd-76';kerrotMapTemplate.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry.getAttribute('bannerBend'))o.material=realmBanner('psd-76',p.cloth)})
  const b=new THREE.Box3().setFromObject(kerrotMapTemplate);kerrotMapTemplate.userData.atlasLift=b.max.y+.085;kerrotMapTemplate.userData.footprint=Math.max(b.max.x-b.min.x,b.max.z-b.min.z)
 }
 return kerrotMapTemplate.clone(true)
}
function harbor(g:Sculpt,p:Palette,k:number,fortified=false){
 road(g,p,0,-.09,.61,.40)
 house(g,p,-.24,-.13,.25,.31,.20,.135,-.03,true,k)
 house(g,p,.105,-.25,.24,.30,.21,.145,.10,true,k+1)
 house(g,p,.37,-.08,.17,.22,.17,.12,-.06,true,k+3)
 roundTower(g,p,.37,-.29,.084,.31,fortified,k)
 if(fortified){wall(g,p,[-.39,-.36],[.37,-.36],.16,.047);squareTower(g,p,-.40,-.29,.13,.31,false,k)}
 for(const x of (fortified?[-.285,.04,.31]:[-.23,.23])){
  const wd=.13,len=.47+.09*(x>0?1:0),zz=.12+len/2
  g.b('wood',p.wood,x,.043,zz,wd,.024,len)
  for(let z=.147;z<.12+len;z+=.068){for(const s of [-1,1])g.c('wood',p.shadow,x+s*wd*.44,.041,z,.008,.10);g.b('wood',p.shadow,x,.059,z,wd*.99,.006,.009)}
  g.b('stone',p.shadow,x,.029,.103,wd*1.16,.055,.12)
 }
 const a=g.at(.09,0,.18);a.b('wood',p.wood,0,.115,0,.022,.21,.024);a.b('wood',p.shadow,0,.025,0,.063,.049,.064)
 a.rod('wood',p.wood,V(0,.211,0),V(.17,.237,.04),.011);a.rod('wood',p.wood,V(0,.17,0),V(.134,.23,.032),.007)
 a.rod('wood',p.shadow,V(.17,.237,.04),V(.17,.06,.04),.003)
 a.b('wood',p.wood,.17,.047,.04,.039,.039,.043)
 for(let i=0;i<6;i++){const x=-.08+i*.035;g.c('wood',p.wood,x,.032,.12,.014,.052);g.c('metal',p.metal,x,.043,.12,.016,.007)}
}
/** Compact inhabited isle. The island's measured dry footprint is much
 * smaller than the generic harbour's plaza. Only the quay arm and supported
 * timber fingers extend toward/over water; dwelling and tower pads are inland. */
function yanteymIslandHarbor(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#c6b392',trim:'#e2cba1',shadow:'#89795e',roof:'#ad6744',wood:'#68503a',floor:'#a99a7d',plaster:'#d0bea2',metal:'#81765e'}
 house(g,p,-.18,-.185,.135,.14,.145,.071,0,false,k)
 house(g,p,-.21,.015,.14,.125,.109,.068,0,false,k+1)
 house(g,p,.025,-.155,.13,.115,.122,.068,0,false,k+2)
 house(g,p,.155,.025,.14,.112,.105,.060,0,false,k+3)
 const tower={...p,roof:'#40545c',wall:'#bdb09a',trim:'#d4c7aa'}
 roundTower(g,tower,.225,-.18,.072,.257,true,k)
 road(g,p,-.014,.118,.42,.070)
 road(g,p,-.047,-.033,.047,.244)
 // Waterfront built as a low stone quay sitting against the island shelf.
 g.b('stone',p.shadow,0,-.041,.167,.51,.115,.104,0,true)
 g.b('paving',p.floor,0,.020,.168,.51,.025,.101)
 g.b('stone',p.trim,0,.025,.212,.51,.024,.018)
 // An L-shaped protective seawall, not a new island/shoreline polygon.
 // Brown support masonry continues below the water surface and the timber
 // landing is visibly held by piles all the way to the seabed.
 const seawall=(a:[number,number],b:[number,number])=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),q=g.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,yaw)
  q.b('stone',p.shadow,0,-.103,0,.070,.25,length+.044,0,true)
  q.b('stone',p.wall,0,.016,0,.069,.071,length+.036,0,true)
  q.b('stone',p.trim,0,.055,0,.081,.022,length+.044,0,true)
 }
 seawall([-.238,.192],[-.27,.344]);seawall([-.27,.344],[-.21,.446]);seawall([-.21,.446],[-.105,.475])
 const pier=(x:number,end:number)=>{
  const start=.184,wd=.098,len=end-start,zz=(start+end)/2
  g.b('wood',p.wood,x,.029,zz,wd,.020,len)
  for(let z=start+.022;z<end-.012;z+=.046){
   g.b('wood','#806347',x,.041,z,wd,.006,.038)
   for(const d of [-1,1]){
    const xx=x+d*wd*.40;g.c('wood',p.shadow,xx,-.105,z,.010,.29)
    g.b('wood',p.wood,xx,.049,z,.016,.034,.016,0,true)
   }
  }
 }
 pier(.115,.466);pier(-.077,.374)
 for(let i=0;i<4;i++){const x=-.12+i*.067;g.c('wood',p.wood,x,.044,.143,.011,.048);g.c('metal',p.metal,x,.071,.143,.013,.008)}
 g.b('wood',p.wood,.22,.054,.14,.042,.052,.040,0,true)
}
function hamlet(g:Sculpt,p:Palette,k:number){
 road(g,p,0,0,.12,.49,.1);house(g,p,-.15,.08,.16,.22,.14,.11,-.18,true,k);house(g,p,.15,-.13,.16,.23,.15,.10,.23,true,k+1);house(g,p,.18,.13,.13,.17,.12,.09,-.19,true,k+2)
 for(let i=0;i<6;i++){g.b('wood',p.wood,-.25+i*.043,.039,.23,.008,.073,.008);if(i<5)g.rod('wood',p.wood,V(-.25+i*.043,.050,.23),V(-.25+(i+1)*.043,.050,.23),.004)}
 g.c('stone',p.shadow,-.17,.029,-.19,.034,.049);g.c('stone',p.trim,-.17,.058,-.19,.039,.014);g.c('dark','#4c5550',-.17,.066,-.19,.029,.003)
}
/** Small domestic settlement at the creator-confirmed approximate source-B
 * Raven's March anchor. The surveyed local roof footprints avoid the existing
 * eastern/southern road; no new road, fortification, symbol or institution. */
function ravenMarchVillage(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#96958a',trim:'#b8b2a4',shadow:'#5c605c',roof:'#39464c',wood:'#59483e',plaster:'#b7ae98',metal:'#887961',cloth:'#773e48',floor:'#939184'}
 // Modest masonry basement blocks meet the original sloping land at each
 // footprint without altering the native elevation field or source anchor.
 // Local base and drop were surveyed using the registered .8692 map scale.
 const cottage=(x:number,z:number,w:number,d:number,h:number,rh:number,turn:number,timbered:boolean,seed:number,y:number,drop:number)=>{
   const a=g.at(x,y,z,turn)
   a.b('stone',p.shadow,0,-drop*.51,0,w*1.03,drop,d*1.03)
   a.b('stone',p.trim,0,-.005,0,w*1.045,.017,d*1.045)
   const b=house(a,p,0,0,w,d,h,rh,0,timbered,seed)
   // Simple weathered painted shutters. The color is decorative; no device,
   // guild insignia, badge, cross or asserted heraldry.
   for(const sx of [-1,1])for(const side of [-1,1])
     b.b('wood',p.cloth,sx*w*.30+side*w*.115,.035+h*.45+h*.13,d*.504+.008,w*.065,h*.27,.008)
   return b
 }
 const main=cottage(-.13,-.09,.19,.21,.145,.125,.05,true,k+1,.064,.110)
 const stone=cottage(.10,-.175,.155,.18,.155,.105,-.12,false,k+2,.041,.110)
 const annex=cottage(-.32,.015,.12,.13,.10,.083,-.08,true,k+3,.043,.090)
 // One domestic porch, simple burgundy cloth and warm glazed lanterns.
 // Their compact eaves remain inside the surveyed dry, road-clear footprint.
 main.b('cloth',p.cloth,0,.122,.124,.082,.008,.036,0,true)
 for(const side of [-1,1])main.b('wood',p.wood,side*.033,.077,.140,.006,.088,.007)
 for(const [b,z] of [[main,.105],[stone,.090]] as const){
   b.b('wood',p.wood,.025,.126,z+.006,.019,.009,.018)
   b.b('glass','#d5a360',.025,.115,z+.012,.012,.022,.009).userData.localLantern=true
   b.b('metal',p.metal,.025,.130,z+.012,.016,.005,.014)
 }
 // Small domestic supplies beneath the low annex eave (not public road).
 for(let i=0;i<3;i++)annex.b('wood',i%2?p.shadow:p.wood,-.038+i*.026,.015,-.080,.019,.028,.022,0,true)
}
/** Hidden Ponds: compact stone-roof village silhouette on the documented island. */
function hiddenPondsVillage(g:Sculpt,p:Palette,k:number){
 // The masked elite of Ebb: closed island precinct, stately mansions and a guarded entrance.
 p={...p,wall:'#737b79',trim:'#aba89d',shadow:'#464f50',roof:'#2c3b42',wood:'#55453a',plaster:'#aaa392',metal:'#a18457'}
 const center=terrace(g,p,0,0,.74,.62,.054);road(center,p,0,.08,.13,.49);road(center,p,0,.055,.60,.095,Math.PI/2)
 const manor=center.at(0,.005,-.14);house(manor,p,0,-.025,.28,.23,.24,.16,0,false,k);squareTower(manor,p,-.13,-.08,.09,.32,true,k+1);squareTower(manor,p,.13,-.08,.09,.32,true,k+2)
 house(center,p,-.23,.045,.17,.24,.20,.13,-.07,false,k+3);house(center,p,.23,.035,.17,.24,.19,.13,.07,false,k+4)
 house(center,p,-.24,.20,.15,.14,.12,.075,-.06,false,k+5);house(center,p,.24,.20,.15,.14,.12,.075,.08,false,k+6)
 for(const side of [-1,1]){wall(center,p,[side*.35,-.28],[side*.35,.28],.145,.043);wall(center,p,[side*.35,-.28],[0,-.28],.145,.043);wall(center,p,[side*.35,.28],[side*.125,.28],.145,.043);roundTower(center,p,side*.35,-.28,.048,.205,false,k)}
 gate(center,p,0,.28,.25,.202,.11);center.b('wood','#473b35',0,.081,.338,.126,.13,.015);for(const side of [-1,1])center.b('metal',p.metal,side*.028,.076,.348,.003,.103,.004)
 // Discreet lanterns and a formal enclosed fountain; no invented sect emblem.
 for(const side of [-1,1]){center.c('stone',p.shadow,side*.09,.023,.10,.035,.045);center.c('stone',p.trim,side*.09,.05,.10,.039,.013);center.c('leaf','#435548',side*.09,.073,.10,.031,.045)}
 step(g,p,0,.337,.14)
}

/** Match the small red roof cluster of Arnill, without inventing civic lore. */
/** Five anonymous source glyphs; differentiate the visible building forms
 * and materials without assigning a purpose, faction, name or resident.
 * These are compact interpretations of the marked clusters, not new docks,
 * monuments or background history on the unknown islands. */
function irvainenVillage(g:Sculpt,p:Palette,k:number,id:string){
 const name=id.replace('supp-irvainen-','')
 if(name==='north-city'){
  // Dense, warm sandstone and terracotta city cluster, larger than villages.
  p={...p,snow:false,wall:'#c4ab83',trim:'#e0c49a',shadow:'#887359',roof:'#a65d3b',wood:'#6d503b',plaster:'#d4b992',floor:'#b39b79'}
  road(g,p,0,.045,.14,.60);road(g,p,0,.045,.61,.095,Math.PI/2)
  house(g,{...p,roof:'#955435'},-.015,-.247,.235,.205,.216,.128,Math.PI/2,false,k)
  house(g,p,-.23,-.117,.195,.225,.178,.116,.08,true,k+1);house(g,{...p,roof:'#8d624a'},.225,-.129,.185,.208,.18,.121,-.10,false,k+2)
  house(g,p,-.24,.132,.18,.18,.135,.090,-.10,true,k+3);house(g,{...p,roof:'#ae754e'},.245,.12,.17,.19,.148,.094,.11,true,k+4)
  house(g,p,-.045,.225,.145,.126,.12,.081,Math.PI/2,false,k+5)
  // Different weathered street edges, low retaining stones only.
  for(const side of [-1,1])g.b('stone',p.shadow,side*.108,.012,.07,.016,.018,.20)
  return
 }
 if(name==='east-village'){
  // Three narrow high gables, staggered perpendicular on a short stone lane.
  p={...p,snow:false,wall:'#d1c0a1',trim:'#e7d5b4',shadow:'#8b8374',roof:'#59656a',wood:'#705b47',plaster:'#d9cbb0',floor:'#b9b6a0'}
  road(g,p,0,.015,.105,.39,.06)
  house(g,p,-.106,-.10,.155,.204,.149,.159,Math.PI/2,false,k)
  house(g,{...p,roof:'#716c63'},.12,-.035,.132,.224,.163,.127,-.08,false,k+1)
  house(g,p,-.083,.133,.129,.169,.118,.120,.10,true,k+2)
  for(const x of [-.068,.069])g.b('stone',p.shadow,x,.013,.16,.016,.025,.095)
  return
 }
 if(name==='innereast-village'){
  // Lower irregular reddish tile buildings around a small paved opening.
  p={...p,snow:false,wall:'#b8a78a',trim:'#d4bda0',shadow:'#82755e',roof:'#8b5141',wood:'#73543f',plaster:'#c7b092',floor:'#ab997e'}
  road(g,p,0,.025,.23,.21)
  house(g,{...p,roof:'#935e45'},-.145,-.105,.172,.19,.139,.085,-.18,false,k)
  house(g,p,.133,-.10,.17,.183,.136,.088,.12,false,k+1)
  house(g,{...p,roof:'#a77755'},.105,.133,.145,.135,.105,.064,Math.PI/2,false,k+2)
  house(g,p,-.128,.10,.135,.148,.119,.078,-.14,true,k+3)
  return
 }
 if(name==='west-village'){
  // Weathered timber-fronted row, muted green-gray roofs and low foundations.
  p={...p,snow:false,wall:'#999482',trim:'#c4b59c',shadow:'#686b60',roof:'#51665c',wood:'#655544',plaster:'#bdb69d',floor:'#a29b87'}
  const lane=g.at(0,0,0,-.19);road(lane,p,0,.058,.11,.41)
  house(lane,p,-.112,-.114,.155,.178,.146,.109,.07,true,k)
  house(lane,{...p,roof:'#6d6e5d'},-.106,.095,.156,.17,.136,.091,-.05,true,k+1)
  house(lane,p,.112,.02,.174,.206,.145,.097,.02,true,k+2)
  for(const z of [-.165,.17])lane.b('wood',p.wood,-.095,.024,z,.119,.012,.019)
  return
 }
 // Southern group: pale plaster, sun-weathered ochre clay roof, elongated
 // low buildings offset along the lane, not a duplicate village template.
 p={...p,snow:false,wall:'#ccb88f',trim:'#e0cba5',shadow:'#99836a',roof:'#b18550',wood:'#805f44',plaster:'#d7c4a0',floor:'#c1ad90'}
 road(g,p,0,.031,.33,.10,Math.PI/2)
 house(g,p,-.133,-.072,.174,.212,.106,.073,Math.PI/2,false,k)
 house(g,{...p,roof:'#986b47'},.118,-.078,.142,.182,.12,.077,Math.PI/2,false,k+1)
 house(g,p,.02,.143,.215,.147,.113,.069,.18,true,k+2)
 for(const x of [-.08,.075])g.b('stone',p.trim,x,.012,.063,.041,.023,.036)
}

function arnillPondsVillage(g:Sculpt,p:Palette,k:number){
 // A young woodworking settlement around the old lake; lumber and open workstations are visible.
 p={...p,roof:'#8a5037',wall:'#ad9d78',trim:'#d2c29a',wood:'#69513b'};road(g,p,0,0,.13,.49)
 house(g,p,-.18,-.10,.22,.23,.17,.125,-.10,true,k);house(g,p,.15,-.15,.18,.22,.15,.10,.14,true,k+1);house(g,p,.20,.17,.16,.17,.13,.10,-.18,true,k+2)
 const work=g.at(-.17,.015,.145);for(const side of [-1,1])for(const z of [-.08,.08])work.b('wood',p.wood,side*.09,.075,z,.014,.15,.014)
 pitched(work,p,.22,.19,.15,.06,p.snow);work.b('wood',p.wood,0,.052,0,.19,.018,.085);for(const x of [-.07,.07])work.b('wood',p.wood,x,.028,0,.013,.056,.073)
 for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){const x=.19+(i-(3-j)*.5)*.027,y=.018+j*.025;g.rod('wood','#a38a63',V(x,y,-.005),V(x,y,.10),.012)}
 for(let i=0;i<5;i++){const x=-.08+i*.032;g.b('wood','#987553',x,.032,.28,.022,.022,.15)}
 g.c('stone',p.shadow,.01,.028,.20,.037,.056);g.c('stone',p.trim,.01,.06,.20,.042,.013);g.c('dark','#384845',.01,.068,.20,.030,.004)
}

/** Source glyph is a tower standing on a pointed rock; the council's history is described separately. */
function indramPeakTower(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#c4b49a',trim:'#dcccb4',shadow:'#867c70',roof:'#a96a42',metal:'#9b784c'}
 // An irregular rock peak, tall round shaft and open belvedere match the source tower silhouette.
 const rock=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<9;i++){const a=i*TAU/9;g.add(rock,'stone',i%3===0?p.shadow:p.wall,Math.cos(a)*.13,.075+Math.sin(a*3)*.025,Math.sin(a)*.13,.13,.14,.14,.13,a,.22)}
 const a=g.at(0,.145,0),r=.066,h=.31; a.c('stone',p.shadow,0,.018,0,r*1.45,.036);a.c('stone',p.trim,0,.043,0,r*1.28,.014);a.c('stone',p.wall,0,.175,0,r,.26)
 for(const y of [.082,.19,.282])a.c('stone',p.trim,0,y,0,r*1.025,.010);for(let i=0;i<6;i++){const q=i*TAU/6;windowArch(a,p,Math.sin(q)*r*.97,.16+(i%2)*.065,Math.cos(q)*r*.97,.022,.045,q,i===k%6)}
 a.c('stone',p.shadow,0,h+.006,0,r*1.27,.030);a.c('stone',p.trim,0,h+.025,0,r*1.40,.016);const galleryR=r*1.14;
 for(let i=0;i<10;i++){const q=i*TAU/10,x=Math.sin(q)*galleryR,z=Math.cos(q)*galleryR; a.c('stone',p.trim,x,h+.063,z,.0085,.071);a.c('stone',p.shadow,x,h+.030,z,.012,.010);a.c('stone',p.trim,x,h+.101,z,.013,.015);const next=(i+1)*TAU/10;for(let j=0;j<5;j++){const t=j/5,u=(j+1)/5;const pt=(v:number)=>V(galleryR*Math.sin(q+(next-q)*v),h+.084+.023*Math.sin(Math.PI*v),galleryR*Math.cos(q+(next-q)*v));a.rod('stone',p.trim,pt(t),pt(u),.005)}}
 a.c('stone',p.shadow,0,h+.116,0,r*1.41,.022);a.c('stone',p.trim,0,h+.131,0,r*1.46,.013); const roof=new THREE.LatheGeometry([new THREE.Vector2(r*1.60,0),new THREE.Vector2(r*1.54,.013),new THREE.Vector2(r*.86,.058),new THREE.Vector2(r*.22,.119),new THREE.Vector2(.003,.145)],20);a.mesh(roof,'slate',p.roof,0,h+.137,0,0,[.9,1.2]);a.rod('metal',p.metal,V(0,h+.279,0),V(0,h+.316,0),.003)
 step(g,p,0,.22,.12)
}
/** The colony appears as a compact gray cluster on its coastal peninsula. */
function impColony(g:Sculpt,p:Palette,k:number){
 // The canon pirate city is compact on its peninsula: timber quays, colorful market cloth and tavern lanterns.
 p={...p,wall:'#958e79',trim:'#c0aa87',roof:'#49565c',wood:'#65503b',shadow:'#4b4c46',cloth:'#873c3e'}
 house(g,{...p,roof:'#504548'},0,-.20,.24,.28,.22,.135,.07,true,k);house(g,{...p,roof:'#8b573d'},-.20,-.03,.15,.20,.16,.10,.18,true,k+1);house(g,{...p,roof:'#52615b'},.20,-.045,.17,.21,.17,.10,-.17,true,k+2)
 house(g,p,-.19,.19,.17,.17,.125,.08,.12,true,k+3);house(g,{...p,roof:'#754d49'},.19,.16,.17,.18,.14,.10,-.1,true,k+4);roundTower(g,p,.16,-.24,.055,.22,false,k+5)
 road(g,p,0,.09,.13,.57);market(g,{...p,cloth:'#9b6944'},-.015,.13,k);wall(g,p,[-.29,-.30],[.29,-.30],.11,.035)
 // Quay faces the nearest source coastline. Plank pier extends away from the buildings.
 g.b('wood',p.wood,0,.033,.326,.55,.026,.095);for(let i=0;i<10;i++)g.b('wood',i%3?p.wood:'#85694f',-.25+i*.055,.05,.326,.052,.012,.096)
 g.b('wood',p.wood,0,.037,.46,.125,.030,.22);for(let j=0;j<5;j++){g.b('wood',j%2?'#8b7156':p.wood,0,.055,.375+j*.04,.134,.012,.037);for(const side of [-1,1])g.c('wood',p.shadow,side*.055,.006,.375+j*.04,.009,.11)}
 for(const side of [-1,1]){g.c('wood',p.wood,side*.18,.071,.331,.026,.06);g.c('metal',p.metal,side*.18,.073,.331,.027,.006);g.b('wood',p.wood,side*.10,.078,.32,.048,.044,.047);g.b('glass','#bb8744',side*.19,.125,.236,.014,.024,.012).userData.localLantern=true}
}

/** Small, named northern fishing village: warm houses, winter road and
 * fish-drying racks and smokehouse. No assumption about an unseen shrine. */
function coldHearthVillage(g:Sculpt,p:Palette,k:number){
 g=g.at(0,0,hearthShiftZ)
 p={...p,snow:true,wall:'#968f80',trim:'#c2bda8',shadow:'#5d655f',roof:'#4b575a',wood:'#6b533b',plaster:'#c4b897',floor:'#969b90'}
 road(g,p,0,0,.125,.63,.08)
 house(g,p,-.19,-.15,.20,.24,.16,.137,-.12,true,k)
 house(g,{...p,roof:'#775342'},.18,-.145,.18,.22,.145,.127,.10,true,k+1)
 house(g,p,.18,.15,.19,.22,.16,.135,-.09,true,k+2)
 // Working smokehouse with stone hearth, broad soot chimney and snow roof.
 const smoke=g.at(-.21,.003,.16,-.12),sp={...p,wall:'#877c68',shadow:'#50463e',wood:'#574637'}
 foundation(smoke,sp,.16,.17)
 smoke.b('wood',sp.wood,0,.094,0,.16,.12,.17);for(const side of [-1,1])for(let j=0;j<5;j++)smoke.b('wood','#79624b',side*.081,.046+j*.022,0,.008,.01,.171)
 pitched(smoke,sp,.16,.17,.154,.102,true,.018);door(smoke,sp,0,.033,.087,.063,.103)
 smoke.b('stone',sp.shadow,.049,.196,-.048,.042,.14,.039);smoke.b('stone',sp.trim,.049,.268,-.048,.051,.013,.048)
 smoke.b('dark','#332c27',.049,.277,-.048,.028,.005,.028).userData.chimney=true
 for(const side of [-1,1]){
  smoke.b('glass','#e4a35f',side*.075,.105,.09,.013,.026,.009).userData.localLantern=true
  smoke.b('wood',sp.wood,side*.076,.123,.092,.024,.006,.024)
 }
 // Real hanging fish silhouettes read as fisherman gear at close zoom.
 const fishShape=new THREE.Shape();fishShape.moveTo(0,.013);fishShape.quadraticCurveTo(-.010,.013,-.009,-.006);fishShape.lineTo(-.004,-.017);fishShape.lineTo(-.011,-.023);fishShape.lineTo(.011,-.023);fishShape.lineTo(.004,-.017);fishShape.quadraticCurveTo(.012,-.006,.008,.008);fishShape.quadraticCurveTo(.004,.015,0,.013);fishShape.closePath()
 const fish=new THREE.ExtrudeGeometry(fishShape,{depth:.003,bevelEnabled:false,curveSegments:5})
 for(const x of [-.05,.065]){
  const rack=g.at(x,0,.24,x>0?.2:-.1)
  for(const side of [-1,1]){rack.b('wood',p.wood,side*.047,.063,0,.010,.126,.013);rack.rod('wood',p.shadow,V(side*.047,.06,0),V(side*.047,.005,.035),.004)}
  rack.b('wood',p.wood,0,.115,0,.111,.010,.01)
  for(let j=0;j<4;j++){const fx=-.035+j*.023;rack.rod('wood','#9b8f75',V(fx,.11,0),V(fx,.096,.001),.0015);rack.add(fish,'metal',j%2?'#7d9295':'#b0aca0',fx,.082,0,.73,.77,1,0,.09*(j-1))}
 }
 // Firewood and weathered snow banks, not an invented institutional building.
 for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){const x=-.29+i*.022,y=.012+j*.021;g.rod('wood','#8d775d',V(x,y,.04),V(x,y,.105),.010)}
 for(const [x,z,w,d] of [[-.285,-.06,.12,.035],[.28,.24,.14,.045],[-.08,-.28,.13,.041]]){
  g.add(new THREE.IcosahedronGeometry(1,2),'snow','#c8d8d9',x,.011,z,w*.5,.018,d)
 }
}
/** Border sentinel: open gate, defensive masonry, barrack and observation
 * platform. The unknown masked attackers have no visual or heraldic claim. */
function lodaOutpost(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#8f8b79',trim:'#c1b49a',shadow:'#5e615b',roof:'#505b58',wood:'#65513c',metal:'#8d7959',floor:'#a39b85'}
 road(g,p,0,.04,.115,.66)
 const base=terrace(g,p,0,-.055,.52,.40,.021)
 road(base,p,0,.05,.115,.37)
 // One prominent, high watchtower flanks an accessible real gate tunnel.
 squareTower(base,p,-.18,-.06,.155,.395,false,k)
 const watch=base.at(-.18,0,-.06);watch.b('wood',p.wood,0,.422,0,.17,.015,.17)
 for(const x of [-.072,.072])for(const z of [-.072,.072])watch.b('wood',p.wood,x,.473,z,.012,.104,.012)
 pitched(watch,p,.184,.184,.528,.073,false,.013)
 watch.b('glass','#d3a36b',0,.470,.073,.017,.027,.01).userData.localLantern=true
 gate(base,p,0,.094,.24,.208,.115)
 roundTower(base,p,.161,.094,.055,.225,false,k+1)
 wall(base,p,[-.25,.095],[-.25,-.21],.145,.042);wall(base,p,[-.25,-.21],[.23,-.21],.145,.042);wall(base,p,[.23,-.21],[.23,.095],.145,.042)
 wall(base,p,[-.25,.094],[-.12,.094],.145,.042);wall(base,p,[.12,.094],[.23,.094],.145,.042)
 house(base,p,.10,-.075,.16,.18,.13,.087,Math.PI/2,false,k+2)
 for(const x of [-.084,.084])base.b('glass','#c49e65',x,.112,.16,.014,.022,.010).userData.localLantern=true
 // Boundary watch palisade wings: plain timber, not invented faction emblems.
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=side*(.26+i*.034);g.b('wood',p.wood,x,.047,.10,.012,.10,.012);g.rod('wood',p.shadow,V(x,.071,.10),V(x+side*.026,.051,.10),.003)
 }
}
/** Nafaret's known antiques market. Movable ceramics, metalware, boxes and
 * mysterious trade rather than invented magical artifact or faction design. */
function nafaretCurioTown(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#a7a18d',trim:'#cbbca0',shadow:'#6e6e60',roof:'#536359',wood:'#5f4c3c',cloth:'#8b7057',floor:'#a9a190'}
 const plaza=terrace(g,p,0,-.04,.69,.63,.033)
 road(plaza,p,0,.07,.47,.28);road(plaza,p,0,-.13,.12,.42)
 house(plaza,{...p,roof:'#475957'},0,-.24,.255,.18,.24,.13,Math.PI/2,true,k)
 house(plaza,p,-.26,-.11,.18,.22,.18,.12,.11,true,k+1)
 house(plaza,{...p,roof:'#755d4e'},.25,-.13,.17,.20,.17,.11,-.10,true,k+2)
 house(plaza,p,-.26,.19,.14,.17,.145,.10,.09,true,k+3)
 house(plaza,p,.27,.185,.15,.17,.147,.10,-.08,true,k+4)
 // Antiquarian stalls use individual cloth awnings, display tables and
 // glazed vessels of different profiles, not duplicate empty market blocks.
 const ware=new THREE.LatheGeometry([new THREE.Vector2(.0,0),new THREE.Vector2(.010,0),new THREE.Vector2(.019,.009),new THREE.Vector2(.018,.021),new THREE.Vector2(.008,.029),new THREE.Vector2(.009,.034),new THREE.Vector2(.012,.034),new THREE.Vector2(.012,.038),new THREE.Vector2(.006,.038),new THREE.Vector2(.006,.029)],12)
 for(let i=0;i<4;i++){
  const a=plaza.at((i%2?1:-1)*.105,0,i<2?-.055:.143,i%2?-.08:.08)
  for(const side of [-1,1])for(const z of [-.043,.043])a.b('wood',p.wood,side*.043,.077,z,.008,.154,.008)
  a.b('wood','#80684e',0,.057,0,.090,.015,.076)
  const cloth=['#826d48','#647d70','#925a47','#a09161'][i]
  a.mesh(quad(V(-.052,.151,-.052),V(.052,.151,-.052),V(.051,.127,.055),V(-.051,.127,.055),true),'cloth',cloth)
  a.b('cloth',cloth,0,.119,.054,.103,.018,.004)
  for(let j=0;j<3;j++){
   const scales=[.54,.74,.63],s=scales[j],x=-.026+j*.026
   a.add(ware,j===1?'metal':'plaster',['#80674d','#8d916e','#baa383'][j],x,.065,-.012,s,s,s)
  }
  a.b('wood',i%2?'#6f5942':'#988267',-.021,.075,.021,.031,.019,.022);a.b('metal','#b29c61',-.021,.085,.031,.006,.012,.003)
  a.add(new THREE.TorusGeometry(.009,.0026,6,12),'metal','#a28f57',.024,.071,.020,1,1,1,Math.PI/2)
 }
 // The original source glyph is a compact walled market on dry ground,
 // above the shore. Keep its real approach open, rather than carrying a
 // timber pier over the grass and placing the town on its printed label.
 const enclosure={...p,wall:'#979784',trim:'#c2bba2',shadow:'#656a5d'}
 wall(plaza,enclosure,[-.34,-.302],[.34,-.302],.082,.030)
 wall(plaza,enclosure,[-.34,-.302],[-.34,.278],.082,.030)
 wall(plaza,enclosure,[.34,-.302],[.34,.278],.082,.030)
 for(const side of [-1,1]){wall(plaza,enclosure,[side*.34,.278],[side*.09,.278],.082,.030);for(const z of [-.302,.278])roundTower(plaza,enclosure,side*.327,z,.029,.126,false,k+3)}
 gate(plaza,enclosure,0,.278,.184,.145,.047)
 for(const x of [-.045,.045])plaza.b('glass','#caa568',x,.120,.282,.014,.026,.012).userData.localLantern=true
}
 /** Irbil is a resting place for passing sailors, not a cargo metropolis. */
function irbilSailorsVillage(g:Sculpt,p:Palette,k:number){
 p={...p,snow:false,wall:'#b7ab92',trim:'#dbcbae',shadow:'#646761',roof:'#a0654f',wood:'#6a5943',plaster:'#c0b6a0',floor:'#a2a08f'}
 road(g,p,0,.005,.12,.47)
 house(g,{...p,roof:'#805c46'},-.14,-.12,.23,.22,.173,.125,.10,true,k)
 house(g,p,.17,-.12,.17,.19,.15,.102,-.1,true,k+1)
 house(g,p,.17,.12,.145,.17,.126,.091,.04,true,k+2)
 // A modest seafarers' tavern with bright doorway lamps, entry bench and
 // unpainted hanging sign; no invented tavern name.
 for(const side of [-1,1]){
  g.b('glass','#d5a361',-.14+side*.074,.104,.006,.018,.027,.011).userData.localLantern=true
  g.b('wood',p.shadow,-.14+side*.074,.124,.008,.024,.006,.015)
 }
 g.b('wood',p.wood,-.23,.026,.033,.105,.018,.027);g.b('wood',p.shadow,-.275,.014,.033,.012,.028,.025);g.b('wood',p.shadow,-.185,.014,.033,.012,.028,.025)
 g.rod('wood',p.wood,V(-.225,.147,-.004),V(-.225,.147,.052),.005);g.b('wood','#70563a',-.225,.115,.045,.043,.049,.006)
 // Open shore workshop for repairing gear: covered bench, coils, nets,
 // spare floats/crates. Only a short timber landing.
 const work=g.at(-.15,.003,.155,.08)
 for(const side of [-1,1])for(const z of [-.066,.066])work.b('wood',p.wood,side*.067,.067,z,.010,.134,.010)
 pitched(work,p,.153,.148,.132,.071,p.snow,.016)
 work.b('wood','#8b7153',0,.047,0,.125,.017,.058)
 for(const x of [-.04,.04])work.b('wood',p.shadow,x,.024,0,.011,.049,.051)
 for(let j=0;j<3;j++)work.add(new THREE.TorusGeometry(.019,.003,7,16),'cloth','#ae9575',-.035+j*.034,.058,0,1,1,1,Math.PI/2)
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
  const x=-.051+i*.026,y=.033+j*.021
  if(i<4&&j<3){work.rod('cloth','#ac9270',V(x,y,.077),V(x+.025,y+.020,.077),.0016);work.rod('cloth','#ac9270',V(x+.025,y,.077),V(x,y+.020,.077),.0015)}
 }
 g.b('wood',p.wood,0,.032,.268,.40,.023,.075)
 for(let i=0;i<7;i++)g.b('wood',i%2?'#8e7659':p.wood,-.174+i*.058,.048,.268,.052,.011,.078)
 g.b('wood',p.wood,0,.038,.374,.113,.026,.18)
 for(let i=0;i<5;i++){const z=.296+i*.036;g.b('wood',i%2?'#8b7459':p.wood,0,.055,z,.119,.011,.031);for(const side of [-1,1])g.c('wood',p.shadow,side*.047,.010,z,.007,.090)}
 for(const x of [-.14,.14]){g.c('wood',p.wood,x,.063,.268,.021,.047);g.c('metal','#928371',x,.067,.268,.023,.006);g.b('wood','#8e7659',x*.59,.062,.26,.036,.040,.038)}
}

function riverTown(g:Sculpt,p:Palette,k:number){
 // Compact dry core east of the author's road, within the source glyph.
 p={...p,wall:'#99988b',trim:'#d1c4a9',shadow:'#697068',roof:'#596963',wood:'#684e3c',floor:'#a39d88'}
 const q=g.at(.38,0,-.035)
 q.b('stone',p.shadow,0,.013,0,.31,.026,.46)
 road(q,p,0,.015,.075,.41);road(q,p,-.14,.015,.188,.07)
 house(q,p,-.054,-.146,.145,.16,.16,.095,-.04,true,k)
 house(q,{...p,roof:'#775e49'},.127,-.105,.145,.18,.175,.105,.08,true,k+1)
 house(q,p,-.065,.125,.15,.165,.145,.088,0,true,k+2)
 squareTower(q,p,.126,.122,.09,.27,false,k+1)
 q.b('wood','#957657',.085,.047,.012,.05,.05,.076)
 q.c('wood','#8d7455',.105,.032,.057,.023,.060)
}
function eskopBankMill(p:Palette,k:number){
 const g=new Sculpt(),x=.365,z=.325
 g.b('stone',p.shadow,0,-.042,0,.188,.084,.16)
 house(g,{...p,roof:'#56665e'},0,0,.17,.17,.18,.115,0,true,k+2)
 const mill=bake(g.root);mill.name='eskop-bank-mill';mill.position.set(x,0,z)
 const support=new Sculpt()
 // The axle approaches the mill from the bank; two tall posts carry it,
 // with the paddle wheel itself independent for continuous rotation.
 for(const dz of [-.056,.056]){
   support.b('wood',p.wood,0,-.075,dz,.022,.205,.022)
   support.b('wood',p.shadow,0,.006,dz,.04,.019,.04)
   support.rod('wood',p.wood,V(0,-.145,dz),V(-.045,-.075,dz),.007)
 }
 support.rod('wood',p.wood,V(0,0,-.31),V(0,0,.081),.009)
 const mount=bake(support.root);mount.name='eskop-wheel-mount';mount.rotation.y=.526;mount.position.set(.150,.129,.258)
 const wheel=waterWheel(p);wheel.position.set(0,0,0);mount.add(wheel);mill.add(mount)
 return mill
}
function waterWheel(p:Palette){
 const g=new Sculpt(),r=.122
 for(const z of [-.037,.037]){
  g.add(new THREE.TorusGeometry(r,.009,8,28),'wood',p.wood,0,0,z)
  for(let j=0;j<8;j++){const a=j*TAU/8;g.rod('wood',p.wood,V(0,0,z),V(Math.cos(a)*r,Math.sin(a)*r,z),.006)}
 }
 for(let j=0;j<12;j++){const a=j*TAU/12;g.add(box,'wood',p.wood,Math.cos(a)*r,Math.sin(a)*r,0,.019,.056,.088,0,0,a)}
 g.add(cyl,'metal',p.metal,0,0,0,.015,.092,.015,Math.PI/2,0,0)
 const m=bake(g.root);m.name='atlas-water-wheel';m.position.set(.19,.139,.30);return m
}
function palace(g:Sculpt,p:Palette,k:number){
 road(g,p,0,.27,.39,.24);house(g,p,0,-.07,.385,.40,.27,.171,0,false,k);squareTower(g,p,-.256,-.20,.142,.36,true,k);squareTower(g,p,.256,-.20,.142,.36,true,k+1)
 for(const s of [-1,1])house(g,p,s*.26,.11,.15,.21,.18,.125,s*.09,false,k+3)
 step(g,p,0,.18,.23);flag(g,p,-.19,.255,.14);flag(g,p,.19,.255,.14)
}
/** Laiti's frontier painting: squat pale limestone enclosure, low
 * roofed keep, square corner towers and compact forked entrance apron.
 * No claim about a present garrison, faction flag or political status. */
function laitiFrontierOutpost(g:Sculpt,p:Palette,k:number){
 p={...p,snow:false,wall:'#b8ad93',trim:'#d8c9ad',shadow:'#80796a',roof:'#4d5559',wood:'#695a48',floor:'#ac9678',metal:'#988569'}
 const base=terrace(g,p,0,-.075,.64,.45,.018)
 // Wide low curtain walls, open arch in the centre and shallow hipped roof
 // silhouettes echo the painting rather than Loda's tall watchtower.
 wall(base,p,[-.292,-.20],[.292,-.20],.128,.043)
 for(const side of [-1,1]){
  wall(base,p,[side*.292,-.20],[side*.292,.19],.128,.043)
  wall(base,p,[side*.292,.19],[side*.111,.19],.128,.043)
  squareTower(base,p,side*.292,.19,.129,.234,false,k+side)
  const a=base.at(side*.292,.012,.19)
  // Roof clears the actual merlon height (.234+.026+.087).
  // Slender uprights carry a shallow roof above the battlement, with
  // a shaded observation opening rather than stone penetrating the slate.
  for(const x of [-.053,.053])for(const z of [-.053,.053])a.b('wood',p.wood,x,.338,z,.011,.108,.011)
  a.b('wood',p.shadow,0,.394,0,.147,.014,.147)
  hip(a,p,.147,.147,.403,.047)
 }
 gate(base,p,0,.19,.222,.165,.103)
 const keep=base.at(0,0,-.084);foundation(keep,p,.258,.205)
 keep.b('stone',p.wall,0,.148,0,.258,.226,.205,0,true)
 for(const side of [-1,1])for(const x of [-.082,.082])windowArch(keep,p,x,.116,side*.104,.029,.059,side<0?Math.PI:0,false)
 for(const side of [-1,1])for(const z of [-.075,.075])keep.b('stone',p.trim,side*.122,.161,z,.016,.245,.017,0,true)
 keep.b('stone',p.trim,0,.266,0,.274,.023,.22,0,true);hip(keep,p,.26,.21,.282,.071)
 for(const side of [-1,1]){
  house(base,p,side*.205,-.035,.124,.135,.10,.055,Math.PI/2,false,k+2+side)
  house(base,p,side*.205,.096,.108,.125,.094,.052,.05*side,false,k+4+side)
 }
 // Continuous ground-level Y junction within model footprint. Paths are a
 // local entrance apron, not roads added to the source atlas network.
 road(base,p,0,.126,.104,.17);terrainApron(g,p,0,.218,.099,.115)
 for(const side of [-1,1]){
  const from=V(0,.007,.269),to=V(side*.108,.007,.353),m=from.clone().lerp(to,.5),dx=to.x-from.x,dz=to.z-from.z
  terrainApron(g,p,m.x,m.z,.066,Math.hypot(dx,dz)+.018,Math.atan2(dx,dz))
 }
 terrainApron(g,p,0,.267,.078,.065,Math.PI/4)
}
/** Kollos Azur Gate is a formal guarded mountain entrance into Kotenton.
 * A genuinely open vertical tunnel, high square flanking towers and stepped
 * stone wings give a distinct monumental silhouette; no unconfirmed crest. */
function kollosAzurGate(g:Sculpt,p:Palette,k:number){
 p={...p,snow:false,wall:'#9e9e95',trim:'#c2c0b1',shadow:'#686f6d',roof:'#3e5660',wood:'#655b4f',floor:'#a9aca0',metal:'#92938a'}
 // A small solid stone threshold at the registered mountain entrance. Both
 // ends of the passage are open; the surrounding landform is unchanged.
 terrainApron(g,p,0,0,.143,.49)
 const main=g.at(0,0,0),width=.39,height=.43,opening=.174,spring=.242,depth=.187
 const sh=new THREE.Shape();sh.moveTo(-width/2,.012);sh.lineTo(-width/2,height);sh.lineTo(width/2,height);sh.lineTo(width/2,.012)
 sh.lineTo(opening/2,.012);sh.lineTo(opening/2,spring)
 sh.quadraticCurveTo(opening/2,.315,0,.365);sh.quadraticCurveTo(-opening/2,.315,-opening/2,spring)
 sh.lineTo(-opening/2,.012);sh.closePath()
 const tunnel=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,curveSegments:12,steps:1});tunnel.translate(0,0,-depth/2)
 main.mesh(tunnel,'stone',p.wall)
 // Individually modelled stone voussoirs and deep jambs on each open face.
 // Use independent arch ring, leaving no opaque plaque in the aperture.
 for(const front of [-1,1]){
  const a=main.at(0,.011,front*(depth*.5+.005),front>0?0:Math.PI)
  for(const side of [-1,1]){
   a.b('stone',p.trim,side*.104,.118,.012,.034,.206,.028,0,true)
   for(const y of [.043,.094,.145,.196])a.b('stone',p.shadow,side*.104,y,.029,.033,.003,.003)
  }
  const ringInner:THREE.Vector3[]=[]
  const ringOuter:THREE.Vector3[]=[]
  for(let j=0;j<=12;j++){
   const t=j*Math.PI/12;ringInner.push(V(Math.cos(t)*.088,.227+Math.sin(t)*.127,.015));ringOuter.push(V(Math.cos(t)*.12,.224+Math.sin(t)*.155,.021))
  }
  for(let j=0;j<12;j++)a.mesh(quad(ringInner[j],ringOuter[j],ringOuter[j+1],ringInner[j+1],false),'stone',j%3===0?p.shadow:p.trim)
  // Deep lateral buttresses with no obstruction inside the walk-through.
  for(const side of [-1,1]){
   a.b('stone',p.shadow,side*.165,.107,.022,.042,.213,.070,0,true)
   a.b('stone',p.trim,side*.165,.221,.022,.047,.023,.073,0,true)
  }
 }
 main.b('stone',p.shadow,0,.419,0,.42,.025,.206,0,true)
 main.b('stone',p.trim,0,.44,0,.436,.024,.218,0,true)
 for(const front of [-1,1])crenels(main,p,0,.466,front*.094,.419,.040)
 for(const side of [-1,1]){
  // Higher watchtowers frame the arch, standing clear of its opening.
  const x=side*.257;squareTower(g,p,x,-.01,.158,.56,false,k+side)
  // Unroofed crenellated upper platforms distinguish Kollos's massive
  // formal gate from the roofed frontier watchtowers of Laiti.
  // Two stepped wing walls taper toward the pass, rather than broad castle.
  wall(g,p,[side*.313,-.04],[side*.423,-.11],.244,.055)
  wall(g,p,[side*.423,-.11],[side*.465,-.18],.158,.047)
  // Short structural buttresses at base outside the actual open lane.
  for(const z of [-.13,.12]){
   const b=g.at(side*.260,0,z);b.b('stone',p.shadow,0,.055,0,.196,.11,.09,0,true);b.b('stone',p.trim,0,.113,0,.182,.015,.078)
  }
 }
}

function outpost(g:Sculpt,p:Palette,k:number,isGate=false){
 if(isGate){roundTower(g,p,-.21,0,.078,.31,false,k);roundTower(g,p,.21,0,.078,.31,false,k+1);gate(g,p,0,0,.31,.225,.15);wall(g,p,[-.29,0],[-.42,0],.17,.047);wall(g,p,[.29,0],[.42,0],.17,.047)}
 else{squareTower(g,p,.035,-.06,.18,.32,false,k);house(g,p,-.16,.13,.13,.18,.135,.09,-.21,true,k);wall(g,p,[-.245,-.20],[.20,-.18],.115,.045);wall(g,p,[.20,-.18],[.23,.20],.115,.045)}
}
function ruin(g:Sculpt,p:Palette,k:number){
 const r=rng(k+1173)
 for(const s of [-1,1])for(let i=0;i<5;i++){const h=.09+r()*.17,z=-.15+i*.065;g.b('stone',i%2?p.shadow:p.wall,s*.16,h/2,z,.056,h,.065,.018*(i-2),true)}
 for(let i=0;i<6;i++){const h=.05+r()*.13;g.b('stone',p.wall,-.155+i*.059,h*.5,-.15,.055,h,.059,0,true)}
 for(let i=0;i<17;i++)g.b('stone',i%2?p.shadow:p.trim,(r()-.5)*.43,.019,(r()-.5)*.32,.025+r()*.026,.019+r()*.02,.027+r()*.025,r()*TAU,true)
}
/** Roofless Gothic tower and broken arcades based on the existing Idis art.
 * Architectural interpretation only; the date and cause remain unknown.
 * Every archway is open through to the other side. */
function idisRuin(g:Sculpt,p:Palette,k:number){
 const r=rng(5172+k),stone=['#b8a78d','#ae9e84','#baaa90','#a19177','#b2a287','#c0ad8f'],choose=()=>stone[Math.floor(r()*stone.length)]
 const rock=(q:Sculpt,x:number,y:number,z:number,w:number,h:number,d:number)=>q.b('stone',choose(),x,y,z,w,h,d,(r()-.5)*.031,true)
 function course(q:Sculpt,a:number,b:number,y:number,h:number,d:number,z=0){
  if(b-a<.009)return
  const n=Math.max(1,Math.round((b-a)/(.036+r()*.015))),step=(b-a)/n;
  for(let j=0;j<n;j++)rock(q,a+step*(j+.5),y,z,step-.0012,h-.0011,d*(.96+r()*.075))
 }
 function pointed(q:Sculpt,cx:number,base:number,w:number,h:number,depth:number,thick:number,broken=0){
  const half=w/2,spring=h*.57,arch=h-spring;
  const pos=(side:number,t:number,outer=false)=>{const d=outer?thick:0;return new THREE.Vector2(side*(half+d)*(1-t*t),spring+(arch+d)*t)};
  for(const side of [-1,1]){
   for(let i=0;i<8;i++){
    if(broken===1&&i>=4&&side===1||broken===2&&i>=3)continue
    const a=i/8+.006,b=(i+1)/8-.006,i0=pos(side,a),i1=pos(side,b),o0=pos(side,a,true),o1=pos(side,b,true),sh=new THREE.Shape();
    sh.moveTo(i0.x,i0.y);sh.lineTo(o0.x,o0.y);sh.lineTo(o1.x,o1.y);sh.lineTo(i1.x,i1.y);sh.closePath();
    const geo=new THREE.ExtrudeGeometry(sh,{depth:depth+.003,bevelEnabled:true,bevelThickness:.0013,bevelSize:.0013,bevelSegments:1,steps:1});
    q.add(geo,'stone',choose(),cx,base,-depth*.5)
   }
   const n=Math.max(2,Math.round(spring/.031)),hh=spring/n;
   for(let i=0;i<n;i++)rock(q,cx+side*(half+thick*.5),base+(i+.5)*hh,0,thick,hh-.0012,depth+.007)
  }
 }
 function wallPanel(q:Sculpt,width:number,height:number,depth:number,windows:{base:number;w:number;h:number}[],topPhase:number){
  const n=Math.ceil(height/.036),hh=height/n;
  for(let i=0;i<n;i++){
   const low=i*hh,mid=low+hh*.5,high=low+hh;
   const active=windows.find(v=>high>v.base&&low<v.base+v.h);
   if(!active){course(q,-width*.5,width*.5,mid,hh,depth);continue}
   const spring=active.h*.57,dy=Math.max(0,low-active.base-spring),arc=active.h-spring;
   const outer=active.w*.5*(1-Math.pow(Math.min(1,dy/arc),2))+.018;
   course(q,-width*.5,-outer,mid,hh,depth);course(q,outer,width*.5,mid,hh,depth)
  }
  for(const v of windows)pointed(q,0,v.base,v.w,v.h,depth+.003,.018)
  for(let i=0;i<7;i++)if((i+topPhase)%5!==2){const h=.019+r()*.02;rock(q,-width*.5+width*(i+.5)/7,height+h*.5,0,width/7-.002,h,depth+.008)}
 }
 const tower=g.at(-.16,.015,-.11),tw=.275,td=.255,th=.53;
 tower.b('stone','#8b7d68',0,.018,0,tw+.049,.036,td+.05,0,true);
 tower.b('stone','#b5a68b',0,.040,0,tw+.026,.013,td+.028,0,true);
 const front=[{base:.047,w:.120,h:.164},{base:.276,w:.128,h:.197}];
 for(const s of [-1,1]){
  wallPanel(tower.at(0,.032,s*td*.5,s===1?0:Math.PI),tw,th,.039,front,s>0?0:1);
  wallPanel(tower.at(s*tw*.5,.032,0,s>0?Math.PI/2:-Math.PI/2),td,th,.039,[{base:.076,w:.083,h:.139},{base:.279,w:.098,h:.177}],s>0?3:2)
 }
 for(const s of [-1,1])for(const z of [-1,1]){
  for(let j=0;j<13;j++)rock(tower,s*tw*.49,.048+j*.039,z*td*.49,.050,.038,.050);
  tower.b('stone','#bfb095',s*tw*.49,.281,z*td*.49,.058,.018,.055,0,true)
 }
 for(const s of [-1,1]){
  tower.b('stone','#b7a587',0,.283,s*td*.52,tw+.020,.015,.025,0,true);
  tower.b('stone','#b7a587',s*tw*.52,.283,0,.025,.014,td+.022,0,true)
 }
 const aisle=g.at(.05,0,.005,.06),bays=[{x:-.005,y:.018,w:.148,h:.256,c:0},{x:.185,y:.013,w:.143,h:.215,c:1},{x:.353,y:.008,w:.112,h:.142,c:2}];
 for(const [j,a] of bays.entries()){
  const q=aisle.at(0,a.y,0),d=.071;
  for(const side of [-1,1]){
   const x=a.x+side*(a.w*.5+.025),h=a.h*(side===1&&j===2?.53:.61);
   for(let row=0;row<Math.ceil(h/.035);row++){const hh=h/Math.ceil(h/.035);rock(q,x,(row+.5)*hh,0,.044,hh-.0014,d)}
   q.b('stone','#9c896e',x,.019,0,.064,.038,d+.02,0,true)
  }
  pointed(q,a.x,.013,a.w,a.h,d,.022,a.c);
  // Surviving spandrel masonry gives the arches real wall thickness; the
  // second bay keeps only its left crown and the final bay is a low remnant.
  const top=a.h+.051,base=.013,spring=a.h*.57,arc=a.h-spring,half=a.w*.5;
  for(let row=0;row<Math.ceil((top-base)/.029);row++){
   const low=base+row*.029,dy=Math.max(0,low-base-spring),mid=low+.0135;
   const edge=Math.max(.005,half*(1-Math.pow(Math.min(1,dy/arc),2))+.021);
   const l=a.x-half-.041,rr=a.x+half+.041;
   if(j===0||j===1&&low<a.h*.87)course(q,l,a.x-edge,mid,.027,d);
   if(j===0||j===1&&low<a.h*.62)course(q,a.x+edge,rr,mid,.027,d);
   if(j===0&&low>base+a.h+.012)course(q,a.x-edge,a.x+edge,mid,.027,d)
  }
 }
 const back=g.at(0,.002,-.245,.035)
 for(let i=0;i<15;i++){const xx=-.32+i*.043,rows=1+Math.floor(r()*3);for(let j=0;j<rows;j++)rock(back,xx,.015+j*.029,0,.041,.027,.052)}
 const rubble=new THREE.IcosahedronGeometry(1,0)
 for(let i=0;i<56;i++){
  const x=(r()-.5)*.72,z=(r()-.5)*.44;
  if(x<-.045&&x>-.31&&z<.043&&z>-.250)continue
  const h=.013+r()*.026;
  g.add(rubble,'stone',choose(),x,.009+h*.35,z,.017+r()*.021,h,.013+r()*.02,(r()-.5)*.7,r()*TAU,(r()-.5)*.6)
 }
}
function bridge(g:Sculpt,p:Palette){
 const w=.21,r=.23;for(const s of [-1,1]){g.b('stone',p.shadow,0,.03,s*.28,w+.06,.06,.12);g.b('stone',p.wall,0,.07,s*.265,w+.03,.104,.12)}
 for(let i=0;i<14;i++){const a=-Math.PI/2+i*Math.PI/14,b=-Math.PI/2+(i+1)*Math.PI/14,az=Math.sin(a)*r,bz=Math.sin(b)*r,ay=.138*Math.cos(a)+.058,by=.138*Math.cos(b)+.058,d=V(0,by-ay,bz-az)
  const m=g.b('stone',i%3===0?p.trim:p.wall,0,(ay+by)/2,(az+bz)/2,w,.052,d.length()+.006,0,true);m.quaternion.setFromUnitVectors(V(0,0,1),d.normalize())
  for(const s of [-1,1]){g.rod('stone',p.trim,V(s*w*.487,ay+.043,az),V(s*w*.487,by+.043,bz),.012);if(i%4===0)g.b('stone',p.wall,s*w*.487,ay+.052,az,.025,.070,.026)}
 }
}
function brokenArcade(g:Sculpt,p:Palette,k:number){
 const a=g.at(-.06,0,-.075),r=.108,th=.033,spring=.205,span=.245
 for(let j=0;j<3;j++){
  const cx=(j-1)*span
  for(const s of [-1,1]){
   const x=cx+s*r
   a.b('stone',p.shadow,x,.018,0,.072,.036,.095,0,true)
   a.c('stone',p.wall,x,.112,0,.023,.172)
   a.b('stone',p.trim,x,.204,0,.059,.032,.082,0,true)
  }
  for(let i=0;i<9;i++){
    if(j===1&&(i===3||i===4||i===5)||j===2&&i>5)continue
    const u=i*Math.PI/9+.012,v=(i+1)*Math.PI/9-.012,outer=r+th
    const shape=new THREE.Shape()
    shape.moveTo(Math.cos(u)*r,Math.sin(u)*r);shape.lineTo(Math.cos(u)*outer,Math.sin(u)*outer);shape.lineTo(Math.cos(v)*outer,Math.sin(v)*outer);shape.lineTo(Math.cos(v)*r,Math.sin(v)*r);shape.closePath()
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.043,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1})
    a.add(geo,'stone',i%3?p.wall:p.trim,cx,spring,-.022)
  }
 }
}
/** Verd's roofless Gothic ruins occupy the dry western foot of the slope.
 * The approach road remains open; this is a reading of the original ruin
 * glyph and painting, not a claim about historic building names or layout. */
function verdRuins(g:Sculpt,p:Palette,k:number){
 const r=rng(13631+k),q=g.at(-.352,0,.355),tones=['#776d61','#84796a','#978570','#625d56','#a4937c'],tone=()=>tones[Math.floor(r()*tones.length)]
 const block=(x:number,y:number,z:number,w:number,h:number,d:number)=>q.b('stone',tone(),x,y,z,w,h,d,(r()-.5)*.035,true)
 // Two roofless tower fragments of unequal height; the inward side and
 // pointed openings remain open, not solid intact castle blocks.
 for(const [cx,cz,rows] of [[-.19,-.075,12],[.16,-.083,8]]){
  const ww=.077,dd=.072
  for(const side of [-1,1])for(let j=0;j<rows-(side===1?2:0);j++){
   block(cx+side*.063,.017+j*.028,cz,ww,.027,dd)
   if(j<rows-2)block(cx+side*.063,.017+j*.028,cz+.059,.050,.027,.049)
  }
  for(let j=0;j<3;j++)block(cx,.018+j*.028,cz-.045,.068,.027,.034)
  for(let j=rows-4;j<rows-2;j++)block(cx,.017+j*.028,cz-.045,.075,.027,.039)
  for(const side of [-1,1])block(cx+side*.063,.027,cz,.088,.054,.095)
 }
 // One intact pointed arch and its collapsed companion along the frontage.
 const arch=(cx:number,z:number,h:number,w:number,broke:boolean)=>{
  const half=w*.5,thick=.022,spring=h*.56
  for(const side of [-1,1]){
   const n=5;for(let j=0;j<n;j++)block(cx+side*(half+thick*.5),(j+.5)*spring/n,z,thick,spring/n-.001,.056)
   for(let j=0;j<8;j++){
    if(broke&&side===1&&j>2)continue
    const at=(t:number,out:boolean)=>new THREE.Vector2(side*(half+(out?thick:0))*(1-t*t),spring+(h-spring+(out?thick:0))*t)
    const a=at(j/8+.004,false),b=at(j/8+.004,true),c=at((j+1)/8-.004,true),d=at((j+1)/8-.004,false),shape=new THREE.Shape();shape.moveTo(a.x,a.y);shape.lineTo(b.x,b.y);shape.lineTo(c.x,c.y);shape.lineTo(d.x,d.y);shape.closePath()
    q.add(new THREE.ExtrudeGeometry(shape,{depth:.042,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:1}),'stone',tone(),cx,0,z-.021)
   }
  }
 }
 arch(-.105,.072,.191,.123,false);arch(.073,.072,.157,.104,true)
 // Ragged boundary wall, fallen columns, stone shards and a visible aisle.
 for(let i=0;i<9;i++){const cx=-.245+i*.058,n=1+Math.floor(r()*3);for(let j=0;j<n;j++)block(cx,.015+j*.026,-.126,.056,.025,.038)}
 const debris=new THREE.IcosahedronGeometry(1,0)
 for(let i=0;i<39;i++){const x=(r()-.5)*.49,z=(r()-.5)*.22;if(Math.abs(x)<.035&&z>0)continue;q.add(debris,'stone',tone(),x,.013+r()*.010,z,.012+r()*.021,.010+r()*.017,.014+r()*.019,(r()-.5)*.65,r()*TAU,(r()-.5)*.7)}
 // Isolated ruined piers and fallen masonry climb the western slope, as
 // in the painted ruins. They are terrain-fitted only in the map instance.
 for(const [x,z,n] of [[-.47,-.26,4],[-.28,-.20,5],[-.54,-.045,3],[-.18,.02,3]]){
   for(let i=0;i<n;i++)g.b('stone',tone(),x,.014+i*.028,z,.050,.027,.047,(r()-.5)*.06,true)
   g.b('stone',tone(),x,.015,z,.077,.030,.073,0,true)
 }
 for(let i=0;i<25;i++){const x=-.53+r()*.36,z=-.28+r()*.44;g.add(debris,'stone',tone(),x,.012,z,.019+r()*.018,.010+r()*.014,.017+r()*.019,(r()-.5)*.2,r()*TAU,(r()-.5)*.4)}
}
/** Rifus is the ruined arcaded complex on the original volcanic hillside,
 * not a populated city. Each masonry fragment remains independently seatable
 * on the actual slope, so open pointed arches retain their shape. */
function rifusHighlandRuins(p:Palette,k:number){
 const ruin=new THREE.Group();ruin.name='rifus-hillside-ruins'
 const r=rng(41813+k),tones=['#615e60','#77716d','#958979','#514e50','#83766d'],tone=()=>tones[Math.floor(r()*tones.length)]
 let index=0
 const place=(q:Sculpt,x:number,z:number,rotation=0)=>{
   const piece=bake(q.root);piece.name='rifus-fragment-'+index++;piece.position.set(x,0,z);piece.rotation.y=rotation;ruin.add(piece)
 }
 const arc=(cx:number,cz:number,h:number,w:number,brokenSide=0,rotation=0)=>{
  const q=new Sculpt(),half=w*.5,thick=.022,spring=h*.59
  const block=(x:number,y:number,z:number,w:number,h:number,d:number)=>q.b('stone',tone(),x,y,z,w,h,d,0,true)
  for(const side of [-1,1]){
   const xx=side*(half+thick*.5)
   block(xx,.027,0,.046,.054,.077)
   const n=5-(brokenSide===side?1:0)
   for(let j=0;j<n;j++)block(xx,.045+(j+.5)*(spring-.045)/5,0,thick*1.12,(spring-.045)/5-.001,.058)
   for(let j=0;j<8;j++){
    if(brokenSide===side&&j>1)continue
    const at=(t:number,out:boolean)=>new THREE.Vector2(side*(half+(out?thick:0))*(1-t*t),spring+(h-spring+(out?thick:0))*t)
    const a=at(j/8+.005,false),b=at(j/8+.005,true),c=at((j+1)/8-.005,true),d=at((j+1)/8-.005,false),shape=new THREE.Shape()
    shape.moveTo(a.x,a.y);shape.lineTo(b.x,b.y);shape.lineTo(c.x,c.y);shape.lineTo(d.x,d.y);shape.closePath()
    if(brokenSide!==side)q.add(new THREE.ExtrudeGeometry(shape,{depth:.046,bevelEnabled:true,bevelSize:.0014,bevelThickness:.0014,bevelSegments:1}),'stone',tone(),0,0,-.023)
   }
  }
  place(q,cx,cz,rotation)
 }
 arc(-.18,-.23,.33,.145,0);arc(.055,-.25,.405,.145,0);arc(.245,-.195,.30,.105,1,.10)
 arc(-.17,-.005,.235,.14,-1,.07);arc(.075,.015,.265,.16,0)
 arc(-.115,.20,.185,.13,0);arc(.12,.195,.18,.115,1,-.10)
 for(const side of [-1,1]){
  const q=new Sculpt()
  for(let i=0;i<6;i++){const z=-.095+i*.034,rows=2+Math.floor(r()*4);for(let j=0;j<rows;j++)q.b('stone',tone(),0,.012+j*.024,z,.038,.024,.034,0,true)}
  place(q,side*.285,.006,0)
 }
 for(let i=0;i<15;i++){
  const q=new Sculpt();const x=(r()-.5)*.56,z=(r()-.5)*.52,sz=.015+r()*.023
  q.add(new THREE.DodecahedronGeometry(1,0),'stone',tone(),0,sz*.45,0,sz,sz*.6,sz*.85,.18,r()*TAU,.25)
  place(q,x,z)
 }
 return ruin
}
function ruinedCity(g:Sculpt,p:Palette,k:number){
 ruin(g.at(-.23,0,-.19),p,k);ruin(g.at(.23,0,.14,.25),p,k+2);brokenArcade(g,p,k)
 const r=rng(88921+k)
 for(const sx of [-1,1])for(let i=0;i<7;i++){
   const z=-.43+i*.123,h=.09+r()*.17;g.b('stone',i%3?p.wall:p.shadow,sx*.43,h*.5,z,.07,h,.12,(r()-.5)*.09,true)
 }
 for(let i=0;i<7;i++){const x=-.43+i*.142,h=.08+r()*.15;g.b('stone',p.wall,x,h*.5,-.43,.14,h,.06,(r()-.5)*.08,true)}
 for(const [x,z] of [[-.42,-.40],[.42,-.40],[.42,.40]]){
   const h=.19+r()*.12;g.b('stone',p.shadow,x,h*.5,z,.13,h,.13,0,true);g.b('stone',p.wall,x,h*.86,z,.145,.035,.145,.1,true)
 }
 const debris=new THREE.IcosahedronGeometry(1,0)
 for(let i=0;i<54;i++){const x=(r()-.5)*.88,z=(r()-.5)*.81;g.add(debris,'stone',i%3?p.shadow:p.trim,x,.013+r()*.018,z,.014+r()*.027,.012+r()*.025,.014+r()*.026,r()*.3,r()*TAU,r()*.4)}
}
/** Signature city dioramas: architectural interpretations of the painted atlas,
 * not canon claims about the exact plan of each city. All surfaces are baked. */
function terrace(g:Sculpt,p:Palette,x:number,z:number,w:number,d:number,h:number){
 const q=g.at(x,0,z);q.b('stone',p.shadow,0,h/2,0,w,h,d,0,true)
 q.b('stone',p.wall,0,h*.57,0,w*1.015,h*.74,d*1.015,0,true)
 q.b('stone',p.trim,0,h-.008,0,w*1.035,.026,d*1.035,0,true)
 q.b('paving',p.floor,0,h+.004,0,w*.98,.012,d*.98)
 return g.at(x,h+.011,z)
}
function stairway(g:Sculpt,p:Palette,x:number,z:number,w:number,run:number,rise:number,n=7){
 const a=g.at(x,0,z);for(let j=0;j<n;j++){const h=rise*(j+1)/n;a.b('stone',p.trim,0,h/2,run/2-(j+.5)*run/n,w,h,run/n+.003,0,true)}
 for(const side of [-1,1]){a.rod('stone',p.shadow,V(side*w*.53,.018,run/2),V(side*w*.53,rise+.018,-run/2),.012)}
}
function gothicPinnacle(g:Sculpt,p:Palette,x:number,z:number,r:number,h:number,k:number){
 // Slender octagonal belfry, engaged columns, sharp tracery and a tall slate spire.
 const a=g.at(x,0,z);a.c('stone',p.shadow,0,.025,0,r*1.30,.05,r*1.18);a.c('stone',p.wall,0,h*.44,0,r,h*.86,r*.91);
 for(const y of [h*.22,h*.53,h*.78,h*.86]){a.c('stone',p.trim,0,y,0,r*1.08,.013);a.c('stone',p.shadow,0,y-.008,0,r*1.02,.008)}
 for(let j=0;j<8;j++){const t=j*TAU/8,xx=Math.sin(t)*r*.89,zz=Math.cos(t)*r*.89;a.rod('stone',p.trim,V(xx,.035,zz),V(xx,h*.82,zz),r*.13);if(j%2===0)windowArch(a,p,Math.sin(t)*r*.975,h*.39,Math.cos(t)*r*.975,r*.42,h*.28,t,(j+k)%3===0)}
 a.c('stone',p.shadow,0,h*.87,0,r*1.20,.045);a.c('stone',p.trim,0,h*.90,0,r*1.18,.015);
 const rh=r*3.9,geo=new THREE.LatheGeometry([new THREE.Vector2(r*1.14,0),new THREE.Vector2(r*.96,.022),new THREE.Vector2(r*.55,rh*.48),new THREE.Vector2(r*.25,rh*.78),new THREE.Vector2(.004,rh)],8);a.mesh(geo,'slate',p.roof,0,h*.9+.012,0,0,[r*TAU/.12,rh/.12]);
 // WEND has no real-world religious crosses: a turned bronze spear finial,
 // with a narrow collar and taper, completes every Gothic pinnacle instead.
 const tip=h*.9+rh+.008,finial=new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.004,0),new THREE.Vector2(.004,.021),new THREE.Vector2(.009,.026),new THREE.Vector2(.010,.032),new THREE.Vector2(.006,.039),new THREE.Vector2(.007,.049),new THREE.Vector2(.0035,.066),new THREE.Vector2(0,.077)],12);a.mesh(finial,'metal',p.metal,0,tip,0)
}
function tallGothicCity(g:Sculpt,p:Palette,k:number,authored=false){
 // Vigerval's authored identity is a cathedral city rather than a solitary
 // castle. Three nested precincts rise from a populated lower town to the
 // monumental skyline; distinct narrow urban buildings create a dense silhouette.
 p={...p,wall:'#70797b',trim:'#aaa89d',shadow:'#465055',roof:'#27343f',wood:'#57443a',plaster:'#a49a88',metal:'#8d795a',cloth:'#733b37',floor:'#7a7c72'}
 const lower=terrace(g,p,0,0,1.28,1.17,.068);
 const middle=terrace(lower,p,0,-.23,1.09,.66,.14);
 const upper=terrace(middle,p,0,-.18,.73,.61,.095);
 if(!authored)cathedral(upper,p,0,.022,k,true);else{const a=upper.at(0,0,.022);flag(a,p,-.216,.27,.246);flag(a,p,.216,.27,.246)}gothicPinnacle(upper,p,0,-.265,.098,.66,k+2)
 for(const side of [-1,1]){
  gothicPinnacle(middle,p,side*.46,-.23,.072,.47,k+3);gothicPinnacle(upper,p,side*.30,-.20,.043,.35,k+1);
  house(middle,p,side*.37,.07,.16,.24,.31,.13,side*.04,true,k+side+5)
  house(middle,p,side*.36,.27,.16,.17,.23,.13,side*.035,false,k+3)
  // Buttressed upper retaining wall, corner stairs and four densely arranged
  // merchant / residential roofs instead of an empty courtyard.
  for(const z of [-.34,-.10,.12]){const x=side*.527;lower.b('stone',p.shadow,x,.072,z,.07,.144,.085,0,true);lower.b('stone',p.trim,x,.14,z,.077,.018,.089)}
  house(lower,p,side*.44,.215,.19,.21,.24,.145,side*.045,true,k+5)
  house(lower,p,side*.235,.238,.15,.18,.22,.11,side*.02,true,k+6)
  house(lower,p,side*.41,.43,.18,.17,.19,.13,side*.10,true,k+7)
  house(lower,p,side*.22,.46,.14,.15,.18,.09,side*.03,false,k+8)
  // Processional route flanked by arched stone galleries and wrought sign poles.
  for(let j=0;j<3;j++){const x=side*.19,z=.045+j*.07;lower.b('stone',p.trim,x,.052,z,.025,.104,.023);lower.rod('metal',p.metal,V(x,.104,z),V(x,.145,z),.004);lower.b('metal',p.metal,x,.137,z,.018,.016,.017);lower.b('glass','#d7a959',x,.139,z+.010,.012,.014,.006).userData.localLantern=true}
 }
 road(lower,p,0,.38,.185,.41);stairway(lower,p,0,.07,.165,.24,.149,9);stairway(middle,p,0,.04,.175,.16,.103,7);
 market(lower,p,-.46,.025,k+3);market(lower,{...p,cloth:'#6b5141'},.46,.025,k+7)
 const outline:[number,number][]=[[-.64,-.48],[-.42,-.61],[.43,-.61],[.64,-.45],[.64,.47],[.23,.61],[-.23,.61],[-.64,.47]];
 for(let i=0;i<outline.length;i++)if(i!==5)wall(g,p,outline[i],outline[(i+1)%outline.length],.205+(i%2)*.024,.061)
 for(const [i,pt] of outline.entries())if(i!==5&&i!==6)roundTower(g,p,pt[0],pt[1],.084+(i%2)*.007,.30+(i%3)*.035,i%3!==1,k+i);
 gate(g,p,0,.61,.40,.245,.14);gothicPinnacle(g,p,-.225,.60,.053,.335,k+1);gothicPinnacle(g,p,.225,.60,.053,.335,k+2)
 // Heraldic banners above the entrance, Gothic gate piers and broken tonal
 // variation in the masonry come from the WEND architectural surface system.
 flag(g,p,-.225,.285,.667,.063,.135);flag(g,p,.225,.285,.667,.063,.135)
}
function merchantRoof(g:Sculpt,p:Palette,w:number,d:number,base:number,rh:number){
 const hw=w/2+.022,hd=d/2+.022
 // Subtle raised slate joints and individually varied weathered rows.
 for(const side of [-1,1])for(let j=0;j<8;j++){
  const u=j/8,v=(j+.09)/8,y0=base+rh*(1-u)+.003,y1=base+rh*(1-v)+.003
  const step=hd/4
  for(let i=0;i<8;i++){const z=-hd+i*step+(j%2?.008:0),end=Math.min(hd,z+step*.92);if(end<=z)continue
   const tint=new THREE.Color(p.roof).multiplyScalar(.83+.24*(.5+.5*Math.sin(j*7.1+i*2.8+side)))
   g.mesh(quad(V(side*hw*u,y0,z),V(side*hw*u,y0,end),V(side*hw*v,y1,end),V(side*hw*v,y1,z),side<0),'slate','#'+tint.getHexString(),0,0,0,0,[.3,.11])
  }
 }
 for(const z of [-hd+.022,hd-.022])g.rod('metal',p.metal,V(0,base+rh,z),V(0,base+rh+.042,z),.0035)
}
function seismitTradeCity(g:Sculpt,p:Palette,k:number,authoredHall=false){
 // The source names Seismit as an international market. An actual vaulted
 // merchant arcade, market square and elaborate gables distinguish this
 // interpretive model from the fortress and cathedral capitals.
 p={...p,wall:'#8d8372',trim:'#c1b099',shadow:'#59574f',roof:'#3d4444',wood:'#5f4131',plaster:'#c3b29c',metal:'#8f795a',cloth:'#914e3c',floor:'#8b8170'}
 const upper=terrace(g,p,0,-.32,.88,.44,.078),hall=upper.at(0,.007,-.035),w=.45,d=.29,rh=.155
 if(!authoredHall){
 foundation(hall,p,w,d)
 colonnade(hall,p,0,d*.48,4,.111,.118,0);colonnade(hall,p,0,-d*.48,4,.111,.118,Math.PI)
 for(const side of [-1,1])colonnade(hall,p,side*w*.49,0,3,.095,.118,side*Math.PI/2)
 hall.b('wood',p.wood,0,.146,0,w*.99,.025,d*.99);hall.b('plaster',p.plaster,0,.205,0,w*1.025,.105,d*1.04)
 for(const side of [-1,1]){
  timber(hall,p,w*1.04,.105,side===1?0:Math.PI,0,.153,side*d*.526);timber(hall,p,d*1.04,.105,side*Math.PI/2,side*w*.518,.153,0)
  for(let j=0;j<4;j++)windowArch(hall,p,(-.37+j*.245)*w,.183,side*d*.531,.037,.059,side===1?0:Math.PI,(j+k)%3!==1)
 }
 hall.b('stone',p.trim,0,.264,0,w*1.06,.019,d*1.09);pitched(hall,p,w,d,.272,rh,false);merchantRoof(hall,p,w,d,.272,rh)
 for(let j=0;j<3;j++){
  const x=(j-1)*.139,q=hall.at(x,.263,d*.30),gw=.115,gd=.142,gh=.043+j%2*.018,r=.094+j%2*.021
  q.b('plaster',p.plaster,0,gh*.5,0,gw,gh,gd);pitched(q,{...p,roof:j===1?'#2e4145':'#53514b'},gw,gd,gh,r,false,.007);windowArch(q,p,0,.012,gd*.51,.033,.054,0,true)
  q.rod('wood',p.wood,V(-gw*.49,.012,gd*.53),V(0,gh+r*.78,gd*.53),.005);q.rod('wood',p.wood,V(gw*.49,.012,gd*.53),V(0,gh+r*.78,gd*.53),.005)
 }
 }
 squareTower(upper,p,.327,-.044,.115,.41,true,k+2);squareTower(upper,{...p,roof:'#544c40'},-.327,-.042,.115,.285,true,k+1)
 const warm={...p,roof:'#574b3c',cloth:'#995b43'}
 for(const side of [-1,1]){
  house(g,warm,side*.42,-.01,.17,.22,.205+.025*(side>0?1:0),.12,side*.03,true,k+2)
  house(g,{...warm,roof:side>0?'#3f5151':'#685147'},side*.425,.26,.17,.22,.17,.105,-side*.10,true,k+3)
  house(g,{...warm,roof:'#514a40'},side*.475,-.25,.122,.17,.16,.085,side*.12,true,k+4)
  const sign=g.at(side*.325,.045,.26,side*Math.PI/2);sign.rod('wood',p.wood,V(0,.11,0),V(0,.11,.08),.006);sign.rod('metal',p.metal,V(0,.105,.073),V(0,.075,.073),.0025);sign.b('metal',p.metal,0,.072,.073,.037,.025,.006);sign.b('glass','#c59a53',0,.067,.079,.026,.017,.003).userData.localLantern=true
  for(let q=0;q<3;q++){const x=side*(.29+q*.028),z=.065+(q%2)*.028;g.c('wood',p.wood,x,.021,z,.013,.038,.011);g.c('metal',p.metal,x,.011,z,.014,.004);g.c('metal',p.metal,x,.031,z,.014,.004)}
 }
 stairway(g,p,0,-.02,.23,.16,.088,5);road(g,warm,0,.21,.63,.38)
 market(g,warm,-.15,.175,k+1);market(g,{...warm,cloth:'#526965'},.15,.29,k+3)
 g.c('stone',p.shadow,0,.027,.087,.045,.041);g.c('stone',p.trim,0,.052,.087,.052,.018);g.c('dark','#4b6264',0,.063,.087,.039,.004);g.c('stone',p.trim,0,.087,.087,.011,.053);g.c('stone',p.trim,0,.115,.087,.021,.009)
 for(const side of [-1,1]){wall(g,p,[side*.52,-.51],[side*.52,.39],.093,.043);wall(g,p,[side*.52,.39],[side*.20,.45],.092,.043);squareTower(g,p,side*.516,-.47,.112,.208,false,k+1);squareTower(g,p,side*.195,.465,.110,.225,false,k+3);flag(g,warm,side*.195,.226,.53,.043,.095)}
 wall(g,p,[-.51,-.51],[.51,-.51],.103,.043);road(g,p,0,.49,.25,.25)
}
function colonnade(g:Sculpt,p:Palette,x:number,z:number,n:number,span=.105,h=.135,ry=0){
 const a=g.at(x,0,z,ry),len=n*span,w=span*.75,d=.057
 for(let j=0;j<n;j++){
  const xx=(-.5+(j+.5)/n)*len
  const sh=new THREE.Shape();sh.moveTo(-span/2,0);sh.lineTo(-span/2,h);sh.lineTo(span/2,h);sh.lineTo(span/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h*.54)
  sh.quadraticCurveTo(w/2,h*.77,0,h*.85);sh.quadraticCurveTo(-w/2,h*.77,-w/2,h*.54);sh.lineTo(-w/2,0);sh.closePath()
  const geo=new THREE.ExtrudeGeometry(sh,{depth:d,curveSegments:7,bevelEnabled:false});geo.translate(0,0,-d/2);a.mesh(geo,'stone',p.wall,xx,0,0)
 }
 for(let j=0;j<=n;j++){
  const xx=(-.5+j/n)*len
  a.b('stone',p.trim,xx,.013,0,.034,.026,.076)
  a.b('stone',p.trim,xx,h*.60,0,.023,h*.95,.068,0,true)
 }
 a.b('stone',p.trim,0,h+.007,0,len+.024,.027,.086,0,true)
}
function dome(g:Sculpt,p:Palette,x:number,y:number,z:number,r:number,h:number){
 const a=g.at(x,y,z),n=32
 a.c('stone',p.shadow,0,.025,0,r*1.035,.05)
 a.c('stone',p.wall,0,.079,0,r,.078)
 for(let j=0;j<12;j++){const t=j*TAU/12;windowArch(a,p,Math.sin(t)*r*.995,.055,Math.cos(t)*r*.995,r*.23,.043,t,j%3===1)}
 a.c('stone',p.trim,0,.122,0,r*1.06,.017)
 const pts:Array<THREE.Vector2>=[]
 for(let j=0;j<=14;j++){const u=j*Math.PI/28;pts.push(new THREE.Vector2(Math.max(.003,r*Math.cos(u)),.13+h*Math.sin(u)))}
 a.mesh(new THREE.LatheGeometry(pts,n),'metal','#916b37',0,0,0,0,[r*TAU/.22,h/.22])
 for(let j=0;j<12;j++){const a0=j*TAU/12
  for(let i=0;i<9;i++){const u=i*Math.PI/18,v=(i+1)*Math.PI/18;const pt=(s:number)=>V((r+.003)*Math.cos(s)*Math.sin(a0),.13+(h+.004)*Math.sin(s),(r+.003)*Math.cos(s)*Math.cos(a0));a.rod('metal','#c09b55',pt(u),pt(v),.0035)}
 }
 a.c('metal',p.metal,0,.139+h,0,.012,.020);a.rod('metal','#bb9556',V(0,.145+h,0),V(0,.198+h,0),.0045)
}
// City garden trees use the same footprint and triangle budgets as their
// earlier ornamental trees, but irregular overlapping foliage tufts rather
// than six giant smooth spheres. Keep all trunks, paths and surveyed bases.
const gardenLeaf=new THREE.IcosahedronGeometry(1,0)
function smallTree(g:Sculpt,p:Palette,x:number,z:number,cypress=false,k=0,olive=false){
 const a=g.at(x,0,z),r=rng(hash('garden:'+x+':'+z+':'+k))
 a.c('wood',p.wood,0,.034,0,.006,.068)
 const shades=olive?['#4b5b38','#69774a','#89925a','#617141']:['#314c37','#486440','#607948','#526d3d']
 if(cypress){
  const geo=new THREE.LatheGeometry([[.018,0],[.03,.036],[.024,.077],[.014,.135],[.003,.168]].map(([r,y])=>new THREE.Vector2(r,y)),9)
  const pos=geo.getAttribute('position')
  for(let i=0;i<pos.count;i++){
   const X=pos.getX(i),Y=pos.getY(i),Z=pos.getZ(i),t=Math.atan2(Z,X)
   const edge=.89+.07*Math.cos(t*3+Y*36+k)+.04*Math.sin(t*5-Y*47)
   pos.setXYZ(i,X*edge,Y,Z*edge)
  }
  geo.computeVertexNormals()
  a.mesh(geo,'leaf',olive?'#394f33':'#2c4637',0,.03,0)
  // Four irregular sprays per tier, tapering towards the tip.
  for(let j=0;j<12;j++){
   const tier=Math.floor(j/4),t=j*2.399+k*.55,rad=.014-tier*.003
   a.add(gardenLeaf,'leaf',shades[(j+Math.abs(k))%4],Math.sin(t)*rad,.070+tier*.037+r()*.017,Math.cos(t)*rad,.014-tier*.002,.023-tier*.002,.012-tier*.001,.22,t,.15)
  }
 }else{
  for(let j=0;j<6;j++){
   const t=j*TAU/6,cx=Math.sin(t)*.029,cz=Math.cos(t)*.029
   a.rod('wood',p.wood,V(0,.04,0),V(cx,.089,cz),.003)
   const crownY=.096+(j%3)*.011
   for(let l=0;l<4;l++){
    const angle=t+(l-1.5)*1.0+r()*.46,rad=l===0?.005:.011+r()*.005
    const y=crownY+(l===0?.009: -.003+r()*.012)
    a.add(gardenLeaf,'leaf',shades[(j+l+Math.abs(k))%4],cx*.83+Math.sin(angle)*rad,y,cz*.83+Math.cos(angle)*rad,.014+r()*.004,.009+r()*.006,.012+r()*.004,.18*(r()-.5),angle,.35*(r()-.5))
   }
  }
 }
}
function metronusTerraces(g:Sculpt,p:Palette,k:number,authoredPalace=false){
 const high=terrace(g,p,0,-.28,.76,.43,.19)
 const middle=terrace(g,p,0,.05,.99,.32,.095)
 const q=high.at(0,0,-.035)
 if(!authoredPalace){
 q.b('stone',p.wall,0,.11,0,.44,.22,.29,0,true)
 q.b('stone',p.trim,0,.223,0,.46,.025,.31,0,true)
 for(const side of [-1,1])for(let i=0;i<4;i++){windowArch(q,p,(i-1.5)*.101,.039,side*.147,.057,.127,side>0?0:Math.PI,i%2===0)}
 dome(q,p,0,.235,0,.134,.10)
 }
 for(const side of [-1,1]){
  const t=high.at(side*.29,0,-.03)
  t.b('stone',p.wall,0,.16,0,.105,.31,.108,0,true)
  for(const z of [-.055,.055])windowArch(t,p,0,.204,z,.041,.071,z>0?0:Math.PI,true)
  t.b('stone',p.trim,0,.318,0,.126,.02,.126)
  hip(t,p,.11,.11,.33,.045)
  house(middle,p,side*.32,.025,.22,.22,.16,.065,side*.05,false,k+1)
  house(g,p,side*.45,.25,.19,.24,.15,.07,side*.12,false,k+1)
  house(g,p,side*.35,.45,.17,.16,.12,.07,side*.07,false,k+3)
  colonnade(middle,p,side*.27,.163,4,.084,.103)
  smallTree(high,p,side*.205,.155,true,k+1,true)
  smallTree(middle,p,side*.15,.11,true,k,true)
  smallTree(g,p,side*.53,.39,false,k+2,true)
  smallTree(g,p,side*.214,.45,false,k+3,true)
 }
 stairway(g,p,0,.27,.21,.26,.106,7)
 stairway(middle,p,0,-.077,.18,.16,.095,6)
 road(g,p,0,.44,.25,.3)
}
function karveHarbor(g:Sculpt,p:Palette,k:number,authoredWinter=false){
 // A cold fortified port, timber great-house and quay beneath a stone watch keep.
 const high=terrace(g,p,0,-.30,.92,.44,.08)
 if(!authoredWinter)house(high,p,0,-.01,.43,.34,.255,.218,Math.PI/2,true,k)
 for(const side of [-1,1]){
  roundTower(high,p,side*.355,-.08,.092,.41,true,k+side+1)
  // Sculpted roof-end posts and carved wooden gables on the northern hall.
  if(!authoredWinter){const pole=high.at(side*.215,.33,.02)
  pole.rod('wood',p.wood,V(0,-.05,0),V(side*.014,.09,0),.013)
  pole.rod('wood',p.wood,V(side*.014,.09,0),V(side*.032,.078,0),.009)}
  house(g,p,side*.35,.02,.21,.28,.19,.16,side*.04,true,k+2)
  house(g,p,side*.35,.29,.18,.18,.15,.12,-side*.04,true,k+3)
  wall(g,p,[side*.5,-.49],[side*.5,.18],.145,.045)
 }
 wall(g,p,[-.5,-.52],[.5,-.52],.17,.05);stairway(g,p,0,-.01,.214,.18,.095,5)
 road(g,p,0,.14,.19,.30)
 // Deep, snow-rimmed wooden jetties and stone sea-defense pier.
 for(const x of [-.30,.0,.30]){
  const q=g.at();q.root.name='karve-pier-'+x
  q.b('stone',p.shadow,x,.028,.354,.16,.058,.10);q.b('wood',p.wood,x,.048,.51,.132,.023,.26)
  for(let z=.396;z<=.64;z+=.075)for(const side of [-1,1]){
   q.c('wood',p.shadow,x+side*.06,.05,z,.009,.11);q.b('snow','#c4ced0',x+side*.059,.11,z,.022,.009,.022)
  }
 }
}

// Regional silhouettes inspired by the atlas's illustrated environments.
function civicCapital(g:Sculpt,p:Palette,k:number,authoredCouncil=false){
 road(g,p,0,.13,.65,.69)
 const upper=terrace(g,p,0,-.24,.72,.35,.075)
 const council=upper.at(0,0,-.01)
 if(!authoredCouncil){
 council.b('stone',p.wall,0,.13,0,.52,.26,.26,0,true)
 hip(council,p,.53,.28,.27,.14)
 colonnade(council,p,0,.144,5,.104,.16)
 }
 for(const side of [-1,1]){
  squareTower(upper,p,side*.30,-.105,.118,.32,true,k+side+1)
  house(g,p,side*.37,.04,.22,.25,.19,.11,-side*.05,false,k+2)
  house(g,p,side*.35,.30,.19,.21,.16,.095,side*.11,false,k+3)
  colonnade(g,p,side*.20,.29,3,.075,.10,Math.PI/2)
  if(authoredCouncil)flag(g,p,side*.27,.18,.18,.043,.095);else flag(g,p,side*.11,.23,-.09,.044,.095)
 }
 stairway(g,p,0,.035,.26,.17,.09,5)
 g.c('stone',p.shadow,0,.028,.25,.065,.045);g.c('stone',p.trim,0,.06,.25,.074,.018);g.c('dark','#49656b',0,.07,.25,.054,.004)
}
function lowMerlons(g:Sculpt,p:Palette,x:number,y:number,z:number,len:number,depth:number,ry=0){
 const a=g.at(x,y,z,ry),n=Math.max(3,Math.round(len/.056))
 a.b('stone',p.shadow,0,-.012,0,len*1.02,.019,depth*1.1)
 a.b('stone',p.trim,0,.001,0,len*1.04,.012,depth*1.10)
 for(let i=0;i<n;i++){const xx=(-.5+(i+.5)/n)*len;a.b('stone',p.wall,xx,.024,0,len/n*.53,.043,depth,0,true);a.b('stone',p.trim,xx,.048,0,len/n*.62,.009,depth*1.1)}
}
function militaryWall(g:Sculpt,p:Palette,a:[number,number],b:[number,number],h=.16,d=.05){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),q=g.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,-Math.atan2(dz,dx))
 q.b('stone',p.shadow,0,.016,0,len,.032,d*1.3);q.b('stone',p.wall,0,.031+h*.5,0,len,h,d,0,true)
 for(let i=0;i<Math.ceil(len/.21);i++){const x=(-.5+(i+.5)/Math.ceil(len/.21))*len;q.b('dark','#383935',x,h*.73,d*.505,.012,.038,.002)}
 lowMerlons(q,p,0,h+.031,0,len,d)
}
function bastion(g:Sculpt,p:Palette,x:number,z:number,w:number,h:number,k:number){
 const a=g.at(x,0,z);foundation(a,p,w,w)
 a.b('stone',p.wall,0,h*.5,0,w,h,w,0,true)
 for(const side of [-1,1]){
  a.b('stone',p.trim,0,h*.80,side*w*.50,w*1.03,.023,.014)
  windowArch(a,p,0,h*.33,side*w*.506,w*.19,h*.34,side>0?0:Math.PI,k%2===0)
  windowArch(a,p,side*w*.506,h*.33,0,w*.19,h*.34,side*Math.PI/2,k%2===1)
  lowMerlons(a,p,0,h,side*w*.49,w,.034)
  lowMerlons(a,p,side*w*.49,h,0,w,.034,Math.PI/2)
 }
 for(const sx of [-1,1])for(const sz of [-1,1])a.b('stone',p.shadow,sx*w*.46,h*.40,sz*w*.46,.024,h*.80,.024,0,true)
 a.b('paving',p.floor,0,h-.003,0,w*.92,.018,w*.92)
}
function warCapital(g:Sculpt,p:Palette,k:number,authoredKeep=false){
 // Broader stone blocks, recessed lancets, thin merlons and an austere keep.
 const high=terrace(g,p,0,-.25,.72,.42,.10),keep=high.at(0,0,0)
 if(!authoredKeep){
 keep.b('stone',p.wall,0,.19,0,.39,.38,.32,0,true)
 keep.b('stone',p.trim,0,.349,0,.41,.018,.34)
 keep.b('paving',p.floor,0,.379,0,.38,.019,.31)
 door(keep,p,0,.018,.163,.09,.155)
 for(const x of [-.13,0,.13])windowArch(keep,p,x,.214,.163,.038,.108,0,x===0)
 for(const side of [-1,1]){
  flag(keep,p,side*.145,.205,.172,.046,.12)
  for(const z of [-.10,.10])windowArch(keep,p,side*.197,.19,z,.031,.084,side*Math.PI/2,false)
  lowMerlons(keep,p,0,.389,side*.16,.4,.036)
  lowMerlons(keep,p,side*.194,.389,0,.32,.036,Math.PI/2)
 }
 }
 for(const side of [-1,1]){
  bastion(high,p,side*.30,-.05,.16,.43,k+side+1)
  house(g,p,side*.37,.08,.22,.24,.17,.11,0,true,k+1)
  militaryWall(g,p,[side*.51,-.49],[side*.51,.38],.18,.055)
  bastion(g,p,side*.44,.38,.16,.31,k+2)
  militaryWall(g,p,[side*.44,.38],[side*.17,.40],.17,.05)
 }
 militaryWall(g,p,[-.51,-.49],[.51,-.49],.18,.055)
 gate(g,p,0,.40,.34,.245,.14)
 for(const side of [-1,1])flag(g,p,side*.117,.246,.48,.042,.11)
 stairway(g,p,0,.025,.20,.21,.11,6);road(g,p,0,.23,.28,.23)
 for(const side of [-1,1])for(let i=0;i<3;i++)g.b('wood',p.wood,side*.19,.042,.16+i*.065,.041,.052,.039,0,true)
}
function mirrMarket(g:Sculpt,p:Palette,k:number){
 // The surviving military keep and original wall/market ground remain.
 // A distinct trading hall interprets Mirr's existing commerce illustration,
 // not an assertion of a particular named building or exact town plan.
 roundTower(g,p,-.27,-.25,.145,.42,false,k)
 wall(g,p,[-.43,-.43],[.39,-.43],.16,.05);wall(g,p,[-.44,-.42],[-.44,.05],.14,.043)
 const exchange=g.at(.17,0,-.235),hall={...p,roof:'#43535a',wood:'#6b4c35',trim:'#d4bfa0',plaster:'#bda98c',cloth:'#984837'}
 foundation(exchange,hall,.39,.26)
 exchange.b('stone',hall.wall,0,.150,0,.39,.23,.26)
 exchange.b('stone',hall.trim,0,.262,0,.403,.019,.273)
 pitched(exchange,hall,.39,.26,.265,.151,false,.015)
 // Tall central traceried window and the carved timber gable above the arcade.
 windowArch(exchange,hall,0,.145,.133,.153,.174,0,true)
 for(const s of [-1,1]){
  windowArch(exchange,hall,s*.137,.143,.133,.059,.103,0,true)
  exchange.rod('wood',hall.wood,V(s*.183,.270,.144),V(0,.408,.144),.008)
  exchange.rod('wood',hall.wood,V(s*.091,.281,.146),V(s*.035,.354,.146),.0055)
  exchange.b('wood',hall.wood,s*.172,.199,.142,.011,.135,.012)
  flag(exchange,hall,s*.171,.269,.153,.036,.085)
  const side=exchange.at(s*.196,0,0,s*Math.PI/2)
  for(const z of [-.072,.072])windowArch(side,hall,z,.118,0,.060,.104,0,true)
 }
 exchange.b('wood',hall.wood,0,.395,.149,.010,.035,.014)
 // Shallow covered arcade, contained within the old building frontage;
 // preserves the original plaza and road coordinates and a walkable opening.
 const porch=exchange.at(0,.022,.174)
 porch.b('paving',hall.floor,0,.008,0,.365,.016,.086)
 colonnade(porch,hall,0,0,4,.082,.105)
 porch.mesh(quad(V(-.189,.148,-.038),V(.189,.148,-.038),V(.189,.120,.054),V(-.189,.120,.054),true),'slate',hall.roof)
 for(const x of [-.123,-.041,.041,.123]){
  porch.b('glass','#d1a05b',x,.085,.040,.009,.017,.009).userData.localLantern=true
 }
 // Small open roof lantern, not another generic castle spire or religious finial.
 const cupola=exchange.at(.083,.340,-.064)
 cupola.b('stone',hall.trim,0,.014,0,.090,.028,.086)
 for(const x of [-.034,.034])for(const z of [-.031,.031])cupola.b('wood',hall.wood,x,.064,z,.013,.100,.013)
 cupola.b('stone',hall.trim,0,.113,0,.095,.016,.092)
 hip(cupola,hall,.095,.091,.121,.040)
 // Warm stalls and a few loading crates on the same square, with circulation untouched.
 house(g,p,-.35,.19,.21,.23,.16,.115,-.14,true,k+3)
 house(g,p,.38,.24,.20,.23,.18,.105,.12,true,k+4)
 road(g,p,0,.17,.62,.51);market(g,{...p,cloth:'#a35a3e'},-.10,.10,k);market(g,{...p,cloth:'#526965'},.11,.29,k+2)
 for(const [x,z] of [[.260,.031],[.294,.051]]){
  g.b('wood',hall.wood,x,.022,z,.035,.044,.035)
  g.b('wood','#a28258',x,.047,z,.037,.008,.037)
  for(const s of [-1,1])g.b('wood',p.shadow,x+s*.014,.022,z+.018,.006,.044,.004)
 }
 g.c('wood','#9c7a50',.262,.063,.031,.014,.028)
 for(const y of [.052,.074])g.c('metal',p.metal,.262,y,.031,.015,.005)
 g.c('stone',p.shadow,-.13,.025,.32,.046,.05);g.c('stone',p.trim,-.13,.058,.32,.053,.015);g.c('dark','#445c60',-.13,.066,.32,.036,.004)
}
function courtPalace(g:Sculpt,p:Palette,k:number){
 const high=terrace(g,p,0,-.25,.92,.50,.13)
 const palace=high.at(0,0,-.035)
 palace.b('stone',p.wall,0,.17,0,.43,.34,.30,0,true)
 hip(palace,p,.46,.32,.35,.14);colonnade(palace,p,0,.157,4,.11,.19)
 palace.b('stone',p.trim,0,.337,.156,.44,.019,.025)
 for(let i=0;i<5;i++)windowArch(palace,p,(i-2)*.079,.204,.156,.041,.104,0,i%2===0)
 for(const side of [-1,1]){
  squareTower(high,p,side*.35,-.12,.155,.40,true,k+side+1)
  house(high,p,side*.33,.13,.16,.15,.17,.10,0,false,k+2)
  house(g,p,side*.33,.24,.22,.24,.19,.14,side*.07,true,k+3)
  wall(g,p,[side*.49,-.45],[side*.49,.25],.115,.043)
  for(let i=0;i<3;i++)smallTree(g,p,side*(.22+i*.08),.44,false,k+i)
 }
 stairway(g,p,0,.10,.26,.23,.145,8);road(g,p,0,.30,.37,.22)
 colonnade(g,p,-.31,.37,3,.08,.11);colonnade(g,p,.31,.37,3,.08,.11)
}
function arcadedHouse(g:Sculpt,p:Palette,x:number,z:number,w:number,d:number,h:number,k:number,ry=0){
 const a=g.at(x,0,z,ry);foundation(a,p,w,d)
 a.b('stone',p.wall,0,.036+h/2,0,w,h,d,0,true)
 a.b('stone',p.trim,0,h+.04,0,w*1.04,.019,d*1.04)
 if(k%3===0){a.b('paving',p.floor,0,h+.053,0,w*.96,.017,d*.96);for(const side of [-1,1])a.b('stone',p.trim,0,h+.073,side*d*.48,w*1.02,.044,.017)}
 else hip(a,p,w,d,h+.046,Math.min(.065,w*.24))
 door(a,p,0,.035,d*.504,w*.33,h*.61)
 for(const side of [-1,1])windowArch(a,p,side*w*.29,.035+h*.38,d*.507,w*.18,h*.40,0,side>0)
 return a
}
/** Interpret the three existing regional paintings in actual geometry:
 * Rizerial's market and fortified city; Hvella's stepped coastal hillside;
 * Ulgenton's stone quays and warehouses. All remain the original locations. */
function honarBellTower(g:Sculpt,p:Palette,x:number,z:number,h:number,k:number){
 const a=g.at(x,.008,z),w=.096,d=.096
 a.b('stone',p.shadow,0,.022,0,w*1.14,.044,d*1.14,0,true)
 a.b('stone',p.wall,0,h*.34,0,w,h*.68,d,0,true)
 for(const s of [-1,1])for(const zz of [-1,1])a.b('stone',p.trim,s*w*.43,h*.5,zz*d*.43,.015,h,.015,0,true)
 for(let j=0;j<4;j++){const angle=j*Math.PI/2;windowArch(a,p,Math.sin(angle)*w*.506,h*.30,Math.cos(angle)*d*.506,.024,.040,angle,j===k%4)
  colonnade(a.at(0,h*.67,0),p,Math.sin(angle)*w*.49,Math.cos(angle)*d*.49,2,.046,.068,angle)}
 a.b('stone',p.trim,0,h+.004,0,w*1.1,.026,d*1.1);hip(a,p,w,d,h+.015,.050)
 a.rod('metal',p.metal,V(0,h+.061,0),V(0,h+.083,0),.0035)
}
function honarMarketCourtyard(g:Sculpt,p:Palette,x:number,z:number,w=.26){
 const a=g.at(x,0,z);road(a,p,0,0,w,w*.82)
 const stone=p.trim;a.c('stone',p.shadow,0,.018,0,.055,.036);a.c('stone',stone,0,.037,0,.052,.022)
 a.c('glass','#448d8a',0,.050,0,.039,.004);a.c('stone',stone,0,.059,0,.013,.023)
 a.c('glass','#7dc4bf',0,.083,0,.003,.041)
 for(let j=0;j<12;j++){const t=j*TAU/12;a.b('stone',p.wall,Math.cos(t)*.049,.047,Math.sin(t)*.049,.018,.014,.018,-t)}
 for(const side of [-1,1]){
  const q=a.at(side*.10,0,.02)
  market(q,p,0,0,side);for(const z of [-.077,.084]){q.c('plaster','#b47545',side*.037,.016,z,.016,.032);smallTree(q,p,side*.037,z,false,side)}
 }
}
/** Rizerial is the foremost academy of Honar's desert mages, the Ignites.
 * Its scholarly precinct interprets that confirmed role through distinctive
 * tall study towers, shaded courtyards and sandstone, without depicting
 * unconfirmed magical practices, faction insignia or religious symbols. */

/** The principal Ignites academy keeps its characteristic arched study
 * tower and domes, but now occupies the two dry sides of the authored road.
 * No new named school, magic technique, or canonical event is implied. */
function rizerialAcademyCourts(p:Palette,k:number){
 p={...p,snow:false,wall:'#c4a477',trim:'#e2c399',shadow:'#94785a',roof:'#91573b',wood:'#765237',floor:'#bcaa85',metal:'#b19664',cloth:'#b28d5d'}
 const root=new THREE.Group();root.name='rizerial-districts'
 const models=rizerialDistricts.map(d=>{
   const g=new Sculpt();g.b('stone',p.shadow,0,.008,0,d.w,.016,d.d)
   g.b('paving',p.floor,0,.017,0,d.w-.006,.006,d.d-.006);return {d,g}
 })
 const academy=models[0].g,reading=models[1].g
 // Original tall, layered study tower and two distinctive domed satellites.
 const main=academy.at(-.075,.020,-.175),w=.154,depth=.154
 main.b('stone',p.shadow,0,.023,0,w*1.23,.046,depth*1.23,0,true)
 main.b('stone',p.wall,0,.185,0,w,.33,depth,0,true)
 for(const side of [-1,1])for(const z of [-1,1])main.b('stone',p.trim,side*w*.458,.18,z*depth*.458,.017,.35,.017,0,true)
 for(let j=0;j<4;j++){
  const phi=j*TAU/4,x=Math.sin(phi)*w*.506,z=Math.cos(phi)*depth*.506
  windowArch(main,p,x,.090,z,.041,.074,phi,j%2===0)
  windowArch(main,p,x,.229,z,.033,.060,phi,true)
  colonnade(main.at(0,.334,0),p,x,z,2,.072,.103,phi)
 }
 main.b('stone',p.trim,0,.333,0,w*1.17,.025,depth*1.17,0,true)
 main.b('paving',p.floor,0,.351,0,w*.99,.022,depth*.99)
 main.b('stone',p.trim,0,.452,0,w*1.26,.026,depth*1.26,0,true)
 hip(main,{...p,roof:'#7f6751'},w*1.07,depth*1.07,.47,.076)
 main.c('stone',p.trim,0,.554,0,.021,.016);main.c('metal',p.metal,0,.563,0,.009,.008)
 const scholarTower=(g:Sculpt,side:number,x:number,z:number)=>{
  const t=g.at(x,.020,z),r=side<0?.053:.064,h=side<0?.35:.31
  t.c('stone',p.shadow,0,.018,0,r*1.34,.036);t.c('stone',p.wall,0,h*.48,0,r,h*.91)
  for(const y of [.048,h*.68,h])t.c('stone',p.trim,0,y,0,r*1.16,.018)
  for(let j=0;j<6;j++){const phi=j*TAU/6;windowArch(t,p,Math.sin(phi)*r*.97,h*.38+(j%2)*.06,Math.cos(phi)*r*.97,.023,.043,phi,j%2===0)}
  t.c('stone',p.wall,0,h+.035,0,r*.94,.066)
  for(let j=0;j<8;j++){const phi=j*TAU/8;t.c('stone',p.trim,Math.sin(phi)*r,.070+h,Math.cos(phi)*r,.006,.057)}
  t.c('stone',p.trim,0,h+.101,0,r*1.19,.018)
  dome(t,{...p,roof:side<0?'#796e50':'#b07849'},0,h+.11,0,r*1.11,.057)
 }

 scholarTower(academy,-1,-.166,.142)
 scholarTower(reading,1,.135,-.158)
 const west=academy.at(0,.020,0),east=reading.at(0,.020,0)
 const parapet=(g:Sculpt,x0:number,z0:number,x1:number,z1:number)=>{
   const dx=x1-x0,dz=z1-z0,w=Math.hypot(dx,dz),r=Math.atan2(-dz,dx),x=(x0+x1)/2,z=(z0+z1)/2
   g.b('stone',p.wall,x,.018,z,w,.036,.023,r);g.b('stone',p.trim,x,.038,z,w,.009,.031,r)
 }
 arcadedHouse(west,{...p,roof:'#956245'},.116,-.026,.198,.165,.16,k)
 colonnade(west,p,.116,.074,3,.054,.112)
 parapet(west,-.252,-.324,.252,-.324)
 parapet(west,-.252,-.324,-.252,.320)
 parapet(west,-.252,.320,.252,.320)
 parapet(west,.252,-.324,.252,.020)
 parapet(west,.252,.152,.252,.320)
 road(west,p,.164,.087,.171,.077)
 // Open study courtyard: shaded seats and a modest geometric paving inlay.
 west.c('paving',p.floor,.025,.004,.190,.074,.008)
 west.add(new THREE.TorusGeometry(.061,.005,5,20),'stone',p.trim,.025,.011,.190,1,1,1,Math.PI/2)
 for(const xx of [-.055,.110]){west.b('stone',p.shadow,xx,.015,.212,.043,.030,.080);west.b('wood',p.wood,xx,.032,.212,.050,.012,.086)}
 smallTree(west,p,.177,.226,true,k+1,true)
 // Sheltered reading courtyard with book tables and a water basin.
 arcadedHouse(east,{...p,roof:'#6a7669'},-.105,-.052,.205,.18,.135,k+2)
 colonnade(east,p,-.105,.067,3,.053,.103)
 const shade=east.at(.114,.004,.008)
 for(const x of [-.047,.047])for(const z of [-.050,.050])shade.b('wood',p.wood,x,.060,z,.011,.120,.011)
 shade.b('cloth','#bdad83',0,.124,0,.108,.010,.117)
 for(const z of [-.032,.032]){shade.b('wood',p.wood,0,.046,z,.059,.016,.026);shade.b('plaster','#d5c59b',-.008,.058,z,.028,.006,.020)}
 const basin=east.at(.014,0,.154)
 basin.c('stone',p.shadow,0,.017,0,.064,.034);basin.c('stone',p.trim,0,.034,0,.061,.018);basin.c('glass','#517d78',0,.044,0,.048,.004)
 basin.c('stone',p.trim,0,.049,0,.014,.012)
 parapet(east,-.224,-.271,.224,-.271)
 parapet(east,.224,-.271,.224,.271)
 parapet(east,-.224,.271,.224,.271)
 parapet(east,-.224,-.271,-.224,-.082)
 parapet(east,-.224,.052,-.224,.271)
 road(east,p,-.166,.018,.115,.066)
 smallTree(east,p,.157,.190,true,k+3,true)
 for(const {d,g} of models){const b=bake(g.root);b.name='rizerial-district-'+d.id;b.position.set(d.x,d.studioY,d.z);root.add(b)}
 const base=new Sculpt(),d=rizerialDistricts[0];base.b('stone',p.shadow,d.x,d.studioY/2,d.z,d.w,d.studioY,d.d)
 // Studio only: open street and short approach steps. The actual map
 // replaces these with the unchanged road and surveyed shoulder links.
 base.b('paving',p.floor,.085,.006,-.04,.25,.012,.77)
 const westEdge=d.x+d.w/2,wstreet=-.04;stairway(base.at((westEdge+wstreet)/2,0,.086,Math.PI/2),p,0,0,.075,wstreet-westEdge,d.studioY,5)
 const eastEdge=rizerialDistricts[1].x-rizerialDistricts[1].w/2,estreet=.21
 base.b('paving',p.floor,(eastEdge+estreet)/2,.008,-.043,eastEdge-estreet,.016,.076)
 const studio=bake(base.root);studio.name='rizerial-studio-stairs';root.add(studio);return root
}

function honarTown(g:Sculpt,p:Palette,k:number,coastal=false,id=''){
 p={...p,wall:'#c0a178',trim:'#dfc39b',shadow:'#8c765d',roof:'#a45c3a',cloth:'#d6b98b',floor:'#b29a7d'}
 if(!coastal){
  const upper=terrace(g,p,0,-.24,.77,.43,.106),court=terrace(g,p,0,.12,.81,.34,.055)
  const hall=upper.at(0,0,-.016);hall.b('stone',p.wall,0,.098,0,.265,.196,.225,0,true);hall.b('stone',p.trim,0,.196,0,.29,.024,.25,0,true)
  hip(hall,p,.265,.225,.205,.069);dome(hall,p,0,.252,0,.077,.085);colonnade(hall,p,0,.135,3,.086,.142);colonnade(hall,p,.145,0,2,.10,.142,Math.PI/2)
  for(const side of [-1,1]){arcadedHouse(upper,p,side*.265,-.059,.16,.20,.18,k+side);squareTower(upper,p,side*.355,-.155,.095,.28,false,k+side);arcadedHouse(court,p,side*.29,.072,.16,.17,.135,k+side+2);smallTree(court,p,side*.29,.17,false,k+side,true)}
  wall(upper,p,[-.37,-.21],[.37,-.21],.145,.04);wall(upper,p,[-.37,-.21],[-.37,.15],.14,.038);wall(upper,p,[.37,-.21],[.37,.15],.14,.038)
  stairway(g,p,0,-.018,.20,.19,.105,7);honarMarketCourtyard(court,p,0,.035,.40)
  for(const side of [-1,1]){smallTree(g,p,side*.40,.24,true,k+side,true);smallTree(g,p,side*.27,.41,false,k+3,true)}
  road(g,p,0,.34,.18,.25);return
 }

}
/** Hvella's open shaded courts, on the green/arid transition of Honar.
 * The bell tower evokes the existing city silhouette; the fountain and
 * covered seats are an illustrative setting for remembered scholarship. */
function hvellaTerracedCourts(p:Palette,k:number){
 p={...p,wall:'#c1a37e',trim:'#e4cda5',shadow:'#8c755d',roof:'#a66043',wood:'#75513c',cloth:'#a8bbaa',floor:'#b8aa90'}
 const root=new THREE.Group();root.name='hvella-districts'
 const models=hvellaDistricts.map(d=>{
   const g=new Sculpt();g.b('stone',p.shadow,0,.008,0,d.w,.016,d.d)
   g.b('paving',p.floor,0,.017,0,d.w-.006,.006,d.d-.006);return {d,g}
 })
 const court=models[0].g.at(0,.02,0),shore=models[1].g.at(0,.02,0)
 honarBellTower(court,p,-.08,-.117,.295,k)
 arcadedHouse(court,p,.061,-.10,.178,.142,.14,k+1)
 colonnade(court,p,.061,-.014,3,.045,.105)
 const pergola=court.at(-.06,.005,.116)
 for(const x of [-.052,.052])for(const z of [-.038,.038])pergola.b('wood',p.wood,x,.062,z,.010,.124,.010)
 for(let i=0;i<5;i++)pergola.b('wood',p.wood,-.05+i*.025,.130,0,.012,.016,.108)
 pergola.b('cloth','#b4c4ae',0,.137,-.015,.124,.009,.065)
 pergola.b('wood',p.shadow,0,.025,-.019,.084,.031,.023)
 court.c('stone',p.trim,.098,.024,.107,.042,.047)
 court.c('paving','#6c9b91',.098,.049,.107,.031,.005)
 court.c('stone',p.trim,.098,.058,.107,.013,.020)
 wall(court,p,[-.174,-.202],[.174,-.202],.058,.024)
 wall(court,p,[-.174,-.202],[-.174,.202],.056,.022)
 wall(court,p,[-.174,.202],[-.057,.202],.054,.022)
 wall(court,p,[.071,.202],[.174,.202],.054,.022)
 wall(court,p,[.174,-.202],[.174,-.012],.057,.022)
 road(court,p,.014,.175,.078,.078)

 arcadedHouse(shore,p,-.062,-.112,.174,.142,.134,k+2)
 house(shore,{...p,roof:'#b26d48'},.096,.039,.124,.166,.125,.072,0,false,k+3)
 colonnade(shore,p,-.06,-.025,2,.072,.094)
 // A shaded waterfront bench and planted vessel, with a clear northern exit.
 shore.b('wood',p.wood,-.087,.031,.112,.093,.018,.032)
 for(const x of [-.12,-.052])shore.b('stone',p.shadow,x,.012,.112,.014,.026,.027)
 shore.c('stone',p.wall,.094,.022,-.133,.024,.044)
 shore.c('stone',p.trim,.094,.046,-.133,.025,.008)
 shore.c('stone','#697d62',.094,.062,-.133,.026,.029,.015)
 road(shore,p,.002,-.155,.077,.150)
 wall(shore,p,[-.165,.208],[.165,.208],.058,.021)
 for(const {d,g} of models){const b=bake(g.root);b.name='hvella-district-'+d.id;b.position.set(d.x,d.studioY,d.z);root.add(b)}
 const studio=new Sculpt(),d=hvellaDistricts[0];studio.b('stone',p.shadow,d.x,d.studioY/2,d.z,d.w,d.studioY,d.d)
 const a=(d.x+d.w/2),b=(hvellaDistricts[1].x-hvellaDistricts[1].w/2),z0=.045,z1=-.112,dx=b-a,dz=z1-z0
 stairway(studio.at((a+b)/2,0,(z0+z1)/2,Math.atan2(dx,dz)),p,0,0,.075,Math.hypot(dx,dz),d.studioY,6)
 const base=bake(studio.root);base.name='hvella-studio-stairs';root.add(base);return root

}
/** Fortified Ulgenton: an open terracotta coastal ward, watchtower and a
 * small, interpretive arcaded working court for its documented mages.
 * Quays are separate, genuinely shore-registered map structures. */
function ulgentonWard(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#c3a580',trim:'#e0c49c',shadow:'#90765e',roof:'#a45c3a',cloth:'#b2b8a5',floor:'#b6a083',metal:'#a98c60'}
 // Continuous inset paving is visible both on the surveyed foundation and
 // in the collection view rather than leaving a hole through the courtyard.
 const outline=[[-.30,-.25],[.12,-.25],[.24,-.09],[.25,.23],[-.29,.24],[-.34,.08],[-.34,-.14]],ps:number[]=[]
 for(let i=0;i<outline.length;i++){const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];ps.push(0,.002,0,u,.002,v,x,.002,z)}
 g.mesh(geom(ps),'paving',p.floor)
 honarBellTower(g,p,-.202,-.175,.31,k)
 arcadedHouse(g,p,.044,-.158,.190,.155,.155,k+1)
 colonnade(g,p,.044,-.064,3,.048,.104)
 // A modest open circular work court alludes to the coastal magical
 // endeavour without inventing its method, name or historical outcome.
 const court=g.at(.115,0,.059)
 court.c('paving',p.floor,0,.005,0,.076,.012)
 court.c('stone',p.trim,0,.017,0,.057,.018)
 court.add(new THREE.TorusGeometry(.047,.003,5,24),'metal',p.metal,0,.029,0,1,1,1,Math.PI/2)
 for(let j=0;j<4;j++){
   const a=j*Math.PI*.5,x=Math.cos(a)*.065,z=Math.sin(a)*.065
   court.b('stone',p.shadow,x,.025,z,.022,.05,.022,0,true)
   court.b('stone',p.trim,x,.053,z,.026,.012,.026,0,true)
 }
 house(g,{...p,roof:'#98543b'},-.22,.038,.125,.135,.13,.072,0,false,k+2)
 squareTower(g,p,.225,.19,.083,.26,false,k+3)
 roundTower(g,p,-.275,.215,.042,.173,false,k+4)
 road(g,p,-.034,.118,.106,.28)
 road(g,p,-.206,.105,.22,.075,Math.PI/2)
 wall(g,p,[-.30,-.27],[.12,-.27],.105,.028)
 wall(g,p,[.12,-.27],[.247,-.10],.105,.028)
 wall(g,p,[.247,-.10],[.27,.22],.108,.027)
 wall(g,p,[.27,.22],[.035,.255],.10,.028)
 wall(g,p,[-.30,-.27],[-.36,-.15],.108,.028)
 wall(g,p,[-.36,-.15],[-.36,.041],.105,.028)
 wall(g,p,[-.36,.171],[-.29,.255],.10,.028)
 wall(g,p,[-.29,.255],[-.105,.255],.10,.028)
 gate(g,p,-.035,.255,.14,.147,.043)
 gate(g.at(-.36,0,.103,-Math.PI/2),p,0,0,.135,.153,.041)
}

/** Revirrium's formerly capital-scale civic wing and mercantile courts
 * sit on dry terraces flanking the original street. Its real quays are
 * attached to the separate surveyed shoreline, not the miniature. */
function revirriumSplitPort(p:Palette,k:number){
 p={...p,wall:'#c8b594',trim:'#e2d1ad',shadow:'#8b7862',roof:'#94553c',wood:'#6d4b33',cloth:'#688175',floor:'#b6a48a',metal:'#a88d62'}
 const root=new THREE.Group();root.name='revirrium-districts'
 const models=revirriumDistricts.map(d=>{
   const b=new Sculpt()
   b.b('stone',p.shadow,0,.008,0,d.w,.016,d.d)
   b.b('paving',p.floor,0,.017,0,d.w-.006,.006,d.d-.006)
   return {d,b}
 })
 const civic=models[0].b.at(0,.02,0),merchant=models[1].b.at(0,.02,0),ware=models[2].b.at(0,.02,0)
 roundTower(civic,p,-.063,-.224,.064,.32,true,k)
 arcadedHouse(civic,p,.018,-.098,.215,.188,.20,k+1)
 colonnade(civic,p,.008,.018,3,.050,.108)
 arcadedHouse(civic,{...p,roof:'#805040'},-.035,.193,.19,.15,.145,k+2)
 squareTower(civic,p,.108,.234,.090,.228,false,k+3)
 wall(civic,p,[-.166,-.305],[.166,-.305],.104,.025)
 wall(civic,p,[-.166,-.305],[-.166,.303],.104,.025)
 wall(civic,p,[-.166,.303],[.166,.303],.104,.025)
 wall(civic,p,[.166,-.305],[.166,-.018],.083,.025)
 wall(civic,p,[.166,.148],[.166,.303],.083,.025)
 gate(civic.at(.166,0,.067,Math.PI/2),p,0,0,.156,.162,.040)
 civic.b('paving',p.floor,.080,.008,.067,.17,.012,.073)

 arcadedHouse(merchant,p,-.036,-.035,.174,.15,.165,k+1)
 squareTower(merchant,p,.101,-.069,.075,.235,false,k+3)
 colonnade(merchant,p,-.035,.063,2,.069,.097)
 wall(merchant,p,[-.148,-.116],[.148,-.116],.070,.022)
 wall(merchant,p,[.148,-.116],[.148,.116],.071,.022)
 for(const x of [.101,-.101])merchant.b('stone',p.trim,x,.019,.10,.028,.038,.028,0,true)
 merchant.b('paving',p.floor,-.115,.007,0,.08,.014,.084)

 house(ware,p,-.042,-.060,.183,.131,.115,.073,0,true,k+2)
 // Timber canopy and crates for the coastal freight court.
 const shed=ware.at(.083,0,.073)
 for(const x of [-.055,.055])for(const z of [-.043,.043])shed.b('wood',p.wood,x,.043,z,.010,.086,.010)
 shed.b('paving',p.cloth,0,.096,0,.125,.012,.103)
 for(const x of [-.037,.037]){
   shed.b('wood',p.wood,x,.019,0,.037,.038,.042,0,true)
   shed.b('wood',p.shadow,x,.041,0,.039,.008,.045)
 }
 ware.c('wood',p.wood,-.072,.025,.102,.023,.051)
 ware.c('wood',p.wood,-.022,.018,.102,.016,.036)
 wall(ware,p,[.146,-.134],[.146,.135],.063,.021)
 wall(ware,p,[-.148,-.134],[-.148,-.044],.062,.021)
 road(ware,p,-.10,.041,.069,.17)

 for(const {d,b} of models){const part=bake(b.root);part.name='revirrium-district-'+d.id;part.position.set(d.x,d.studioY,d.z);root.add(part)}
 // Studio-only masonry bases keep the display model grounded. The live
 // map replaces them with independently surveyed retaining walls.
 const base=new Sculpt();for(const d of revirriumDistricts)if(d.studioY>0){base.b('stone',p.shadow,d.x,d.studioY/2,d.z,d.w,d.studioY,d.d);base.b('stone',p.trim,d.x,.009,d.z,d.w,.018,d.d)}
 // The collection view includes an open paved street and shoulder stairs;
 // these are hidden in the live map, where the genuine source road is used.
 base.b('paving',p.floor,0,.006,-.034,.215,.012,.77)
 for(const d of revirriumDistricts){
   const inner=d.x<0?d.x+d.w/2:d.x-d.w/2,street=d.x<0?-.104:.104,run=Math.abs(inner-street),z=d.id==='civic'?.042:d.id==='merchant'?-.154:.223
   if(d.studioY>0)stairway(base.at((inner+street)/2,0,z,street>inner?Math.PI/2:-Math.PI/2),p,0,0,.076,run,d.studioY,5)
   else base.b('paving',p.floor,(inner+street)/2,.008,z,run,.016,.076)
 }
 const studio=bake(base.root);studio.name='revirrium-studio-bases';root.add(studio)
 return root
}

function tradePortCapital(g:Sculpt,p:Palette,k:number,cream=false,authoredGate=false){
 if(authoredGate)p={...p,roof:'#344552',wood:'#594b40',cloth:'#263947',wall:'#8f9691',trim:'#c0bca9'}
 const high=terrace(g,p,0,-.29,.92,.44,.12)
 if(authoredGate){
  const banner={...p,cloth:'#263947'};for(const side of [-1,1]){flag(high,banner,side*.283,.385,.119,.068,.156);const x=side*.196;high.b('metal',p.metal,x,.154,.125,.025,.021,.02);high.b('glass','#d7a959',x,.155,.141,.015,.013,.005).userData.localLantern=true}
 }else if(cream&&k%2){
  roundTower(high,p,0,-.075,.145,.39,true,k)
  for(const s of [-1,1])house(high,p,s*.30,-.02,.22,.23,.22,.12,s*.09,false,k+s+2)
 }else{
  house(high,p,0,-.035,.39,.32,.28,.17,Math.PI/2,false,k)
  squareTower(high,p,.31,-.08,.139,.36,true,k+1);roundTower(high,p,-.31,-.08,.094,.32,false,k+2)
 }
 for(const s of [-1,1]){
  house(g,p,s*.37,.01,.23,.29,.19,.125,s*.08,true,k+2)
  house(g,p,s*.30,.24,.20,.18,.16,.10,-s*.11,true,k+3)
  wall(g,p,[s*.50,-.5],[s*.50,.24],.14,.05)
 }
 stairway(g,p,0,-.015,.23,.21,.13,7);road(g,p,0,.24,.35,.31)
 // The studio harbour includes its own demonstration docks. On the
 // surveyed Asgin map, the real piers instead meet the original shoreline.
 const creamDocks=cream?g.at():null;if(creamDocks)creamDocks.root.name='cream-studio-docks'
 for(const x of [-.33,0,.33]){
  // Separate baked groups preserve studio geometry and map-only placement.
  const dock=creamDocks??g.at();if(!cream)dock.root.name='arkheit-pier-'+x
  dock.b('stone',p.shadow,x,.025,.365,.18,.051,.12,0,true);dock.b('wood',p.wood,x,.046,.51,.15,.026,.285)
  for(let i=0;i<4;i++)for(const side of [-1,1])dock.c('wood',p.wood,x+side*.065,.055,.40+i*.07,.009,.13)
 }
 market(g,{...p,cloth:'#ad8958'},0,.19,k)
 if(authoredGate){
   // A genuine quayside district echoes the gates and warehouses in the
   // existing illustration. The port remains an interpretive miniature.
   const quay=g.at();quay.root.name='arkheit-quayside'
   quay.b('stone',p.shadow,0,.027,.385,.93,.056,.086,0,true);quay.b('paving',p.floor,0,.059,.385,.92,.015,.092)
   for(const side of [-1,1]){
     const x=side*.30,a=quay.at(x,.064,.400,0);
     a.b('stone',p.wall,0,.042,0,.21,.084,.085,0,true);pitched(a,p,.216,.094,.087,.050,false,.006);
     for(const u of [-.066,0,.066])windowArch(a,p,u,.013,.044,.038,.057,0,u===0)
     const q=quay.at(side*.33,.050,.535,side*.12)
     // Two modest working timber cargo cranes, with actual pulleys, diagonal
     // braces and hanging loads. No extra mapped building or lore is asserted.
     q.b('wood',p.wood,0,.012,0,.06,.024,.060,0,true)
     q.rod('wood',p.wood,V(0,.018,0),V(0,.215,0),.014)
     q.rod('wood',p.wood,V(0,.201,-.045),V(0,.200,.144),.010)
     q.rod('wood',p.wood,V(0,.112,0),V(0,.200,.115),.007)
     q.c('metal',p.metal,0,.184,.131,.014,.012);q.rod('dark','#51473d',V(0,.179,.132),V(0,.052,.132),.0018)
     q.b('wood','#76634c',0,.041,.129,.032,.031,.036,0,true)
     for(let i=0;i<3;i++){const bx=side*(.20+i*.047),z=.405+(i%2)*.033
       quay.c('wood','#76624e',bx,.067,z,.012,.025,.011);quay.c('metal',p.metal,bx,.059,z,.013,.004);quay.c('metal',p.metal,bx,.073,z,.013,.003)
     }
   }
 }
}
/** Shtavern's source glyph sits in Kotenton's wooded corridor, not in
 * the lake. Steep slate roofs and a tall watchtower distinguish the town. */
function shtavernForestTown(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#8e9894',trim:'#bac1b5',shadow:'#566560',roof:'#3d5661',wood:'#604c3b',plaster:'#a6ada2',floor:'#989d8c'}
 house(g,p,-.075,-.195,.24,.19,.202,.145,0,true,k)
 squareTower(g,p,.17,-.18,.119,.333,true,k+1)
 house(g,{...p,roof:'#5b6662'},-.245,-.095,.135,.16,.15,.105,-.05,true,k+2)
 house(g,p,.222,-.045,.145,.12,.142,.105,.08,true,k+3)
 road(g,p,.027,-.047,.093,.21)
 wall(g,p,[-.315,-.31],[.30,-.31],.078,.026)
 wall(g,p,[-.315,-.31],[-.315,.065],.078,.026)
 wall(g,p,[.30,-.31],[.30,-.02],.078,.026)
 wall(g,p,[-.315,.065],[-.044,.061],.078,.026)
 wall(g,p,[.30,-.02],[.112,.053],.078,.026)
 gate(g,p,.033,.059,.158,.156,.052)
 for(const x of [-.11,.12])g.b('wood',p.wood,x,.036,-.005,.05,.045,.035)
}
/** Rata's warm Indram townscape is a compact civic court, with public
 * arcades and shelter for travelers evoking the recorded refuge story. */
function rataCivicTown(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#b9aa90',trim:'#d6c2a1',shadow:'#8b7f6d',roof:'#935d46',wood:'#765540',plaster:'#cfc1a7',floor:'#b3a083'}
 arcadedHouse(g,p,.055,-.19,.24,.205,.185,1)
 colonnade(g,p,.055,-.079,3,.064,.110)
 squareTower(g,{...p,roof:'#8c5946'},.255,-.18,.103,.31,true,k+2)
 house(g,p,-.185,-.19,.145,.17,.142,.091,-.06,false,k)
 house(g,{...p,roof:'#b07855'},.21,.056,.147,.132,.142,.087,0,false,k+1)
 road(g,p,.045,.025,.11,.25)
 g.b('wood',p.wood,-.035,.026,.058,.07,.024,.028)
 for(const x of [-.016,.033])g.c('wood','#92785c',x,.036,.015,.018,.063)
 wall(g,p,[-.29,-.31],[.33,-.31],.088,.026)
 wall(g,p,[.33,-.31],[.33,.12],.088,.026)
 wall(g,p,[.33,.12],[.135,.17],.088,.026)
 wall(g,p,[-.29,-.31],[-.29,-.13],.088,.026)
 wall(g,p,[-.29,-.13],[-.19,.015],.088,.026)
 wall(g,p,[-.19,.015],[-.035,.142],.088,.026)
 gate(g,p,.052,.16,.173,.164,.048)
}

/** Bassena's eastern city has a compact pale masonry skyline on its native
 * inland glyph. No pier or water-facing layout is implied by the coast. */
function rineilanBassenaTown(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#c3b69e',trim:'#e3d1b0',shadow:'#918779',roof:'#82604e',wood:'#71523d',plaster:'#d1c6ae',floor:'#b9a790'}
 squareTower(g,{...p,roof:'#66534d'},-.186,-.178,.146,.39,true,k)
 arcadedHouse(g,p,.073,-.205,.24,.21,.185,1)
 colonnade(g,p,.073,-.087,3,.066,.108)
 house(g,{...p,roof:'#94664a'},.224,-.055,.125,.16,.144,.104,0,false,k+1)
 house(g,{...p,roof:'#71665e'},-.225,-.018,.117,.13,.141,.09,0,false,k+2)
 road(g,p,.025,.03,.12,.22)
 wall(g,p,[-.31,-.31],[.31,-.31],.095,.027)
 wall(g,p,[-.31,-.31],[-.31,.12],.095,.027)
 wall(g,p,[.31,-.31],[.31,.12],.095,.027)
 wall(g,p,[-.31,.12],[-.048,.12],.095,.027)
 wall(g,p,[.31,.12],[.10,.12],.095,.027)
 gate(g,p,.026,.12,.168,.177,.053)
}


/** The renowned village on the Evr: weathered timber around a shared
 * river-country yard, with no invented river crossing or offshore deck. */

/** Osgrove is a small coastal village in the succession account, not a
 * royal castle. Cottages occupy the real narrow dry ground on either
 * side of the source road; no platform extends into the sea. */
function osgroveCoastalHamlet(p:Palette,k:number){
 p={...p,wall:'#bba78c',trim:'#d8c7a5',shadow:'#86745e',roof:'#815041',wood:'#725138',cloth:'#77836e',floor:'#ac9b81'}
 const root=new THREE.Group();root.name='osgrove-districts'
 const models=osgroveDistricts.map(d=>{
   const g=new Sculpt();g.b('stone',p.shadow,0,.008,0,d.w,.016,d.d)
   g.b('paving',p.floor,0,.017,0,d.w-.004,.006,d.d-.004);return {d,g}
 })
 const west=models[0].g.at(0,.020,0),east=models[1].g.at(0,.020,0)
 house(west,p,0,-.136,.118,.150,.143,.080,0,false,k)
 house(west,{...p,roof:'#596760'},0,.100,.113,.145,.112,.064,0,false,k+1)
 west.b('wood',p.wood,0,.022,.004,.095,.025,.045,0,true)
 for(const x of [-.057,.057])west.b('wood',p.shadow,x,.026,.003,.009,.052,.055)
 // Small weathered cottage and open supply rack, not a fabricated harbour.
 house(east,p,-.008,-.028,.141,.141,.13,.075,0,false,k+2)
 const rack=east.at(0,0,.065)
 for(const x of [-.052,.052])rack.b('wood',p.wood,x,.037,0,.010,.074,.010)
 rack.b('wood',p.wood,0,.077,0,.116,.012,.012)
 rack.b('wood',p.trim,0,.037,0,.095,.014,.027)
 for(const x of [-.04,.04])rack.c('wood',p.wood,x,.016,.038,.014,.032)
 for(const {d,g} of models){const b=bake(g.root);b.name='osgrove-district-'+d.id;b.position.set(d.x,d.studioY,d.z);root.add(b)}
 // A display-only road bends between the houses. The live map uses
 // the original road and real surveyed shoulder approaches instead.
 const studio=new Sculpt()
 road(studio,p,.02,-.08/osgroveScale,.18,.30/osgroveScale,-.26)
 road(studio,p,-.05/osgroveScale,.14/osgroveScale,.18,.24/osgroveScale,-.26)
 studio.b('paving',p.floor,-.25/osgroveScale,.006,-.07/osgroveScale,.20/osgroveScale,.012,.07)
 studio.b('paving',p.floor,.195/osgroveScale,.006,.215/osgroveScale,.29/osgroveScale,.012,.07)
 const b=bake(studio.root);b.name='osgrove-studio-road';root.add(b);return root
}

/** The Winter Bears academy is three actual slope-fitted courts, not a
 * monolithic fortress sitting across the source road. */
function helziverMountainCourts(p:Palette,k:number){
 p={...p,snow:true,roof:'#465b66',wood:'#624b38',wall:'#929d9e',trim:'#bcc6bf',plaster:'#b4aea0',floor:'#a3b0b2'}
 const root=new THREE.Group();root.name='helziver-districts'
 const models=helziverDistricts.map(d=>{const g=new Sculpt();g.b('stone',p.shadow,0,.008,0,d.w,.016,d.d);g.b('paving',p.floor,0,.017,0,d.w-.004,.006,d.d-.004);return {d,g}})
 const hall=models[0].g.at(0,.020,0),yard=models[1].g.at(0,.020,0),lodges=models[2].g.at(0,.020,0)
 const long=house(hall,p,0,-.024,.183,.148,.163,.104,0,true,k+1)
 // Carved, warm timber gable and deep porch carry the existing illustrated hall's identity.
 for(const side of [-1,1]){
  long.rod('wood','#a28a62',V(side*.084,.201,.081),V(0,.288,.081),.0055)
  long.rod('wood',p.wood,V(side*.051,.203,.083),V(side*.017,.245,.083),.004)
  long.b('stone',p.trim,side*.055,.016,.091,.021,.032,.021)
  long.b('wood',p.wood,side*.055,.078,.091,.012,.124,.012)
  long.rod('wood',p.wood,V(side*.055,.104,.091),V(side*.033,.139,.091),.005)
 }
 pitched(long.at(0,0,.091),p,.144,.052,.140,.038,true,.008)
 long.b('wood',p.shadow,0,.014,.085,.13,.028,.05)
 // The open east court preserves the Winter Bears' practice dummies, log hurdle and shelter.
 for(let i=0;i<3;i++){
  const x=-.065+i*.065,g=yard.at(x,0,-.052)
  g.b('wood',p.wood,0,.034,0,.007,.068,.007)
  g.c('wood','#ae946d',0,.064,0,.012,.035,.012)
  g.b('wood','#8e7859',0,.070,0,.031,.008,.013)
  g.c('wood','#b49a75',0,.093,0,.011,.019,.010)
  for(const side of [-1,1])g.rod('wood',p.wood,V(side*.011,.069,0),V(side*.021,.059,0),.004)
 }
 for(const x of [-.057,.018]){yard.b('wood',p.wood,x,.015,.021,.009,.03,.009);yard.b('wood',p.wood,x,.015,.052,.009,.03,.009)}
 yard.rod('wood','#9b7850',V(-.065,.031,.021),V(.026,.031,.021),.006)
 yard.rod('wood','#9b7850',V(-.065,.031,.052),V(.026,.031,.052),.006)
 const shed=yard.at(.065,0,.032)
 for(const x of [-.019,.019])for(const z of [-.020,.020])shed.b('wood',p.wood,x,.033,z,.006,.066,.006)
 pitched(shed,p,.05,.051,.066,.028,true,.005)
 for(const x of [-.092,.092]){yard.b('wood',p.wood,x,.020,-.073,.009,.040,.009);yard.b('wood',p.wood,x,.020,.073,.009,.040,.009);yard.rod('wood',p.wood,V(x,.032,-.073),V(x,.032,.073),.004)}
 // A lower, narrow lodge terrace stays wholly north of the road.
 house(lodges,{...p,roof:'#526471'},-.039,0,.065,.071,.082,.054,0,true,k+2)
 house(lodges,{...p,roof:'#6c6258'},.043,.001,.066,.075,.071,.050,0,true,k+3)
 for(const {d,g} of models){const b=bake(g.root);b.name='helziver-district-'+d.id;b.position.set(d.x,d.studioY,d.z);root.add(b)}
 const studio=new Sculpt()
 // The gallery version shows all three levels resting on their own masonry,
 // rather than floating above the inspection plinth. Map terraces replace these.
 for(const d of helziverDistricts)if(d.studioY>0)studio.b('stone',p.shadow,d.x,d.studioY/2,d.z,d.w,d.studioY,d.d)
 studio.b('stone',p.shadow,.18/helziverScale,.044,-.03/helziverScale,.024/helziverScale,.088,.056/helziverScale)
 for(let i=0;i<4;i++)studio.b('paving',p.floor,(-.11-i*.013)/helziverScale,.043-i*.011,(-.145-i*.006)/helziverScale,.037/helziverScale,.086-i*.022,.042/helziverScale)
 const b=bake(studio.root);b.name='helziver-studio-road';root.add(b);return root
}

function evrRiverHamlet(g:Sculpt,p:Palette,k:number){
 p={...p,wall:'#a49781',trim:'#c0b397',shadow:'#716b58',roof:'#46545a',wood:'#66513b',plaster:'#b7ab8d',cloth:'#81785f',floor:'#9d9278'}
 house(g,p,-.108,-.114,.235,.184,.155,.104,0,true,k)
 house(g,{...p,roof:'#5d6560'},.161,-.103,.146,.156,.132,.085,.10,true,k+1)
 house(g,{...p,roof:'#6c5750'},-.186,.105,.120,.115,.111,.064,-.10,true,k+2)
 road(g,p,.028,.065,.090,.235)
 // Open timber rack, small stacked barrels and a communal stone well.
 const rack=g.at(.162,0,.107)
 for(const x of [-.052,.052])rack.b('wood',p.wood,x,.046,0,.012,.092,.012)
 rack.b('wood',p.wood,0,.088,0,.119,.014,.014)
 for(const z of [-.02,.02])rack.b('wood',p.trim,0,.044,z,.094,.012,.011)
 for(let j=0;j<3;j++)rack.c('wood',p.wood,-.047+j*.045,.019,.043,.018,.038)
 g.c('stone',p.shadow,.027,.024,-.035,.034,.048)
 g.c('stone',p.trim,.027,.051,-.035,.039,.012)
 g.c('dark','#333b39',.027,.059,-.035,.027,.003)
 for(const x of [-.278,.275]){
    for(let j=0;j<4;j++)g.b('wood',p.wood,x,.035,-.216+j*.092,.012,.070,.013)
    g.b('wood',p.shadow,x,.046,-.078,.009,.014,.28)
 }
 for(const x of [-.074,.078])g.b('wood',p.wood,x,.026,.172,.012,.052,.015)
}

function lakesideTown(g:Sculpt,p:Palette,k:number){
 road(g,p,0,.02,.16,.60)
 house(g,p,-.18,-.16,.22,.24,.19,.125,-.16,true,k)
 house(g,p,.22,-.18,.20,.25,.18,.14,.10,true,k+1)
 house(g,p,0,-.34,.25,.19,.20,.13,0,false,k+2)
 house(g,p,-.24,.15,.18,.21,.145,.11,.18,true,k+3)
 house(g,p,.23,.11,.18,.17,.14,.11,-.12,true,k+4)
 for(const x of [-.17,.17]){
  g.b('wood',p.wood,x,.035,.38,.11,.020,.28)
  for(let j=0;j<3;j++)for(const side of [-1,1])g.c('wood',p.wood,x+side*.048,.05,.28+j*.1,.007,.082)
 }
 for(const side of [-1,1])smallTree(g,p,side*.36,-.03,false,k+side)
}
/** Astravar's inland trading city is described with a renowned tavern,
 * passing caravans and a busy central market. The approved illustration
 * suggests stone and timber, slate roofs, a square tower and cloth awnings.
 * This is a compact interpretation, not a claim about its exact floor plan. */
function astravarMarket(g:Sculpt,p:Palette,k:number){
 p={...p,snow:false,wall:'#a8a49a',trim:'#cec3ad',shadow:'#74766d',roof:'#3e515b',wood:'#6d5038',plaster:'#b7ae98',metal:'#967b55',cloth:'#804f50',floor:'#a29b8c'}
 // Every independently surveyed foundation lies clear of the diagonal
 // native road. The original road itself remains unobstructed.
 const base=(x:number,z:number,w:number,d:number,y:number,drop:number)=>{
   const q=g.at(x,y,z);q.b('stone',p.shadow,0,-drop*.5,0,w,drop,d,0,true)
   q.b('stone',p.trim,0,.002,0,w*1.012,.012,d*1.012,0,true);return q
 }
 const inn=base(-.37,-.46,.270,.306,-.044,.073)
 const h=house(inn,p,0,-.030,.217,.190,.212,.129,0,true,1)
 // A deep timber canopy fronts the tavern, with warm lanterns and a
 // restrained blank hanging sign rather than an invented establishment name.
 const porch=inn.at(0,0,.097)
 for(const x of [-.097,.097]){
  porch.b('wood',p.wood,x,.064,.025,.012,.128,.012)
  porch.rod('wood',p.wood,V(x,.088,.025),V(x*.78,.119,.025),.004)
  porch.b('metal',p.metal,x,.112,.026,.015,.007,.015)
  porch.b('glass','#e0ad65',x,.096,.026,.011,.023,.010).userData.localLantern=true
 }
 porch.mesh(quad(V(-.112,.126,.048),V(.112,.126,.048),V(.112,.157,-.040),V(-.112,.157,-.040)),'slate',p.roof,0,0,0,0,[.34,.22])
 porch.rod('wood',p.wood,V(-.112,.126,.048),V(.112,.126,.048),.005)
 porch.b('wood',p.wood,0,.027,.020,.196,.018,.055)
 for(const x of [-.062,.062])porch.b('wood',p.shadow,x,.015,.020,.012,.025,.046)
 h.rod('metal',p.metal,V(-.087,.140,.097),V(-.087,.140,.151),.004)
 h.b('wood','#805f42',-.087,.112,.142,.047,.035,.008)
 h.b('wood',p.trim,-.087,.129,.142,.048,.008,.009)
 // A square stone tower with paired upper lancets gives the city a readable
 // silhouette without adding a wall, military claim or religious symbol.
 const tower=base(.35,-.035,.143,.147,.005,.078)
 const w=.109,th=.270,d=w*.94
 squareTower(tower,p,0,0,w,th,false,k)
 for(const side of [-1,1])for(const u of [-.026,.026]){
   windowArch(tower,p,u,.186,side*d*.507,.019,.049,side===1?0:Math.PI,side===1)
   windowArch(tower,p,side*w*.507,.186,u,.019,.049,side*Math.PI/2,side===-1)
 }
 const annex=base(.43,.22,.145,.155,.080,.091)
 house(annex,{...p,roof:'#48565a'},0,0,.108,.118,.136,.079,0,false,3)
 // Broad, low terraced marketplace, open through the middle. Three cloth
 // stalls show crates, local produce baskets and covered merchandise, not
 // invented trade specialties; no source road is drawn underneath.
 const square=base(.16,.19,.325,.173,.083,.100)
 square.b('paving',p.floor,0,.009,0,.309,.015,.159)
 for(const [i,x,z] of [[0,-.112,-.037],[1,.112,-.037],[2,.112,.043]]){
  const stall=square.at(x,.018,z)
  for(const sx of [-1,1])for(const sz of [-1,1])stall.b('wood',p.wood,sx*.032,.047,sz*.026,.006,.095,.006)
  stall.b('wood',p.wood,0,.036,0,.064,.014,.050)
  stall.mesh(quad(V(-.039,.105,-.033),V(.039,.105,-.033),V(.039,.085,.039),V(-.039,.085,.039),true),'cloth',['#8e474c','#465f76','#b49a6d'][i],0,0,0,0,[.24,.22])
  for(let j=0;j<3;j++)stall.b('wood',p.wood,-.019+j*.018,.050,-.002,.014,.012,.018)
  stall.c('wood','#976f48',.021,.051,.012,.012,.018)
 }
 // Inward apron steps articulate the square's small difference in elevation,
 // but do not reach the registered diagonal through-road.
 for(let i=0;i<3;i++)square.b('paving',p.trim,-.126,-.034+i*.013,.063,.047,.013,.024)
 const store=base(-.135,.35,.140,.141,.119,.095)
 house(store,{...p,roof:'#526367'},0,0,.102,.106,.123,.072,0,false,1)
 for(const x of [-.027,.010]){
  store.c('wood','#96734c',x,.023,.052,.014,.038)
  for(const y of [.012,.034])store.c('metal',p.metal,x,y,.052,.015,.003)
 }
}

function woodlandHall(g:Sculpt,p:Palette,k:number){
 road(g,p,0,.12,.19,.56)
 house(g,p,0,-.13,.37,.36,.25,.21,Math.PI/2,true,k)
 for(const s of [-1,1]){
  house(g,p,s*.32,-.10,.20,.25,.16,.14,s*.21,true,k+2)
  house(g,p,s*.24,.23,.18,.21,.14,.12,-s*.12,true,k+3)
  smallTree(g,p,s*.43,.05,false,k+1)
  smallTree(g,p,s*.42,.28,true,k+2)
 }
 for(let i=0;i<7;i++)g.b('wood',p.wood,-.39+i*.12,.048,-.39,.015,.096,.015,0,true)
 market(g,{...p,cloth:'#627659'},0,.24,k+2)
}
/** Three different highland town plans, based on the existing landscape illustrations.
 * These are artistic silhouettes, not additions to the canonical city histories. */

/** Emaritt's native mining city, with separate fortified exchange, working
 * headframe and freight/sorting court. The terrain seats the three districts
 * individually; the collection model retains a coherent stepped presentation. */
function emarittMiningTown(p:Palette,k:number){
 p={...p,wall:'#ada99c',trim:'#d5c7ac',shadow:'#77746b',roof:'#525c62',wood:'#70543b',metal:'#a98a5b',floor:'#a9a298'}
 const root=new THREE.Group();root.name='emaritt-mining-districts'
 const models=emarittDistricts.map(d=>{
   const base=new Sculpt()
   const compression=d.id==='yard'?1:.85
   base.root.scale.z=compression
   base.b('stone',p.shadow,0,.008,0,d.w,.016,d.d/compression)
   base.b('paving',p.floor,0,.017,0,d.w-.006,.006,(d.d-.006)/compression)
   return {d,base}
 })
 const exchange=models[0].base,mine=models[1].base,yard=models[2].base
 const civic=exchange.at(0,.020,0)
 arcadedHouse(civic,p,-.034,-.038,.224,.16,.17,k)
 colonnade(civic,p,-.036,.054,3,.052,.105)
 squareTower(civic,p,.132,-.068,.086,.29,true,k+1)
 wall(civic,p,[-.192,-.12],[.192,-.12],.079,.023)
 wall(civic,p,[-.192,-.12],[-.192,.115],.067,.023)
 wall(civic,p,[-.192,.115],[-.084,.115],.057,.022)
 wall(civic,p,[.192,-.12],[.192,.09],.067,.023)
 for(const x of [-.159,.155])civic.b('stone',p.trim,x,.048,.103,.031,.096,.033,0,true)
 // Keep the original headframe, pulley and mine mouth motif.
  const works=mine.at(.035,.020,-.035),rock=new THREE.IcosahedronGeometry(1,0)
  works.b('stone',p.shadow,0,.025,-.010,.218,.05,.15)
  works.b('dark','#242a2b',0,.092,-.041,.151,.145,.027)
  for(const side of [-1,1]){
   works.add(rock,'stone',p.wall,side*.087,.103,-.040,.036,.109,.06,.08,side*.35,side*.14)
   works.b('stone',p.shadow,side*.092,.084,-.008,.028,.13,.09)
   works.b('wood',p.wood,side*.078,.094,.048,.020,.177,.022)
   works.rod('wood',p.wood,V(side*.078,.136,.048),V(side*.042,.178,.048),.006)
   works.b('wood',p.wood,side*.047,.010,.059,.009,.009,.106)
   for(const z of [-.007,.027,.061,.095])works.b('wood',p.shadow,0,.008,z,.119,.006,.008)
  }
  works.add(rock,'stone',p.wall,0,.191,-.045,.11,.048,.053,.12,.36,.12)
  works.b('wood',p.wood,0,.185,.048,.183,.023,.027)
  works.b('wood','#b08d60',0,.190,.061,.178,.009,.005)
  // Tall timber headframe and a readable pulley, silhouetted above the small mine entrance.
  for(const z of [-.047,.033]){
   for(const side of [-1,1]){
    works.rod('wood',p.wood,V(side*.085,.03,z),V(side*.031,.314,z),.010)
    works.rod('wood',p.wood,V(side*.074,.156,z),V(-side*.031,.284,z),.0055)
   }
   works.b('wood',p.wood,0,.293,z,.098,.014,.018)
  }
  works.b('wood',p.wood,0,.319,-.007,.090,.018,.112)
  const pulley=works.at(0,.295,.049)
  pulley.add(new THREE.TorusGeometry(.051,.005,6,12),'wood','#9b7950',0,0,0)
  for(let j=0;j<6;j++){const a=j*TAU/6;pulley.rod('wood',p.wood,V(0,0,0),V(Math.cos(a)*.047,Math.sin(a)*.047,0),.0035)}
  pulley.add(cyl8,'metal',p.metal,0,0,0,.012,.018,.012,Math.PI/2)
  works.rod('wood','#b09a78',V(.042,.293,.057),V(.042,.222,.057),.0025)
  works.b('wood',p.wood,.042,.210,.057,.040,.025,.032)
  works.b('wood',p.shadow,.042,.224,.057,.043,.005,.035)

 const worksWall=mine.at(0,.02,0)
 wall(worksWall,p,[-.191,-.121],[.19,-.121],.084,.025)
 wall(worksWall,p,[.19,-.121],[.19,.118],.065,.024)
 wall(worksWall,p,[-.191,-.121],[-.191,.055],.066,.024)
 house(worksWall,{...p,roof:'#696056'},-.124,.028,.103,.104,.105,.061,0,true,k+2)
 // Ore sorting shed, crates and carts from the existing mining design.
  const shed=yard.at(.232,.021,-.012,0)
  for(const side of [-1,1])for(const z of [-.035,.035]){shed.b('wood',p.wood,side*.073,.063,z,.012,.126,.012);shed.rod('wood',p.wood,V(side*.073,.108,z),V(side*.044,.13,z),.004)}
  // Warm canvas canopy, not another slate-roofed castle building; preserves the carriageway.
  for(const s of [-1,1]){
   shed.mesh(quad(V(s*.091,.128,-.045),V(s*.091,.128,.045),V(0,.165,.045),V(0,.165,-.045),s===1),'cloth',s===1?'#aa6c3e':'#8e5431')
   shed.rod('wood',p.wood,V(s*.091,.128,-.049),V(s*.091,.128,.049),.004)
  }
  shed.rod('wood',p.wood,V(0,.165,-.049),V(0,.165,.049),.004)
  shed.b('wood',p.wood,0,.042,0,.143,.014,.067)
  for(const x of [-.052,.052])shed.b('wood',p.shadow,x,.022,0,.013,.044,.061)
  const oreRock=new THREE.IcosahedronGeometry(1,0),oreColors=['#8d8c87','#b0a792','#8e6951','#a29d73','#627d77']
  const oreRng=rng(881+k)
  for(let j=0;j<3;j++){
   const x=-.175+j*.064,z=-.023+(j%2)*.004
   yard.b('wood',p.wood,x,.030,z,.061,.021,.075)
   for(const side of [-1,1])yard.b('wood',p.shadow,x+side*.029,.046,z,.007,.035,.078)
   for(let i=0;i<4;i++){
    const r=.015+oreRng()*.008;yard.add(oreRock,'stone',oreColors[(j+i)%oreColors.length],x+(oreRng()-.5)*.034,.055+oreRng()*.016,z+(oreRng()-.5)*.046,r,r*.8,r*.9,oreRng()*2,oreRng()*4,oreRng())
   }
  }
  // Two compact miner carts with real wooden spoked wheels and ore loads.
  for(const [i,x,z] of [[0,-.24,.014],[1,.067,.010]]){
   const cart=yard.at(x,.020,z,Math.PI/2);cart.root.scale.setScalar(.68)
   cart.b('wood',p.shadow,0,.035,0,.047,.014,.076)
   for(const side of [-1,1]){
    cart.b('wood',p.wood,side*.024,.052,0,.008,.031,.082)
    const wheel=cart.at(side*.031,.022,0,Math.PI/2)
    wheel.add(new THREE.TorusGeometry(.019,.0036,6,12),'wood',p.wood,0,0,0)
    for(let j=0;j<6;j++){const a=j*TAU/6;wheel.rod('wood',p.wood,V(0,0,0),V(Math.cos(a)*.017,Math.sin(a)*.017,0),.0018)}
    wheel.add(cyl8,'metal',p.metal,0,0,0,.005,.01,.005,Math.PI/2)
   }
   for(const zz of [-.037,.037])cart.b('wood',p.wood,0,.052,zz,.047,.031,.008)
   for(let j=0;j<6;j++)cart.add(oreRock,'stone',oreColors[(i+j)%oreColors.length],(oreRng()-.5)*.030,.053+oreRng()*.014,(oreRng()-.5)*.059,.012,.010,.010,.6*j,j*.2)
   cart.rod('wood',p.wood,V(0,.037,.038),V(0,.028,.093),.0045)
  }

 const front=yard.at(0,.02,0)
 wall(front,p,[-.365,.042],[-.104,.042],.066,.020)
 wall(front,p,[.038,.042],[.365,.042],.066,.020)
 gate(front,p,-.033,.040,.14,.147,.040)
 for(const x of [-.33,.33])roundTower(front,p,x,.004,.042,.142,false,k+3)
 for(const {d,base} of models){
   const b=bake(base.root);b.name='emaritt-district-'+d.id;b.position.set(d.x,d.studioY,d.z);root.add(b)
 }
 const entry=new Sculpt(),frontZ=emarittDistricts[2].z-emarittDistricts[2].d/2
 for(const d of emarittDistricts.slice(0,2)){
   if(d.id==='yard')continue
   const back=d.z+d.d/2,lx=emarittStairs.lowerX[d.id],dx=lx-d.x,dz=frontZ-back,run=Math.hypot(dx,dz),heading=Math.atan2(dx,dz)
   // The collection model sits on compact masonry risers instead of
   // hanging in space. On the map the surveyed skirts replace these.
   entry.b('stone',p.shadow,d.x,d.studioY/2,d.z,d.w,d.studioY,d.d)
   entry.b('stone',p.trim,d.x,.010,d.z,d.w,.020,d.d)
   stairway(entry.at((d.x+lx)/2,0,(back+frontZ)/2,heading),p,0,0,2*emarittStairs.half/emarittScale,run,d.studioY,6)
 }
 const studio=bake(entry.root);studio.name='emaritt-studio-stairs';root.add(studio)
 return root
}

function mountainTown(g:Sculpt,p:Palette,k:number,id:string){
 const parapet=(a:Sculpt,x:number,z:number,w:number,ry=0)=>{const q=a.at(x,.006,z,ry);q.b('stone',p.wall,0,.033,0,w,.066,.025);q.b('stone',p.trim,0,.071,0,w*1.015,.014,.035)}
 if(id==='psd-151'){
  // Lok Igan: a fortified through-road into the eastern highlands.
  p={...p,wall:'#b5a58b',trim:'#d3c3a5',shadow:'#6f685b',roof:'#76574a',cloth:'#875742',plaster:'#c2b29a'}
  const front=.393,rear=-.405
  for(const side of [-1,1])wall(g,p,[side*.115,front],[side*.455,.363],.175,.052)
  gate(g,p,0,front,.235,.23,.112)
  wall(g,p,[.455,-.355],[.455,.365],.174,.052)
  wall(g,p,[-.455,-.19],[-.455,.365],.174,.052)
  wall(g,p,[-.22,rear],[.455,-.355],.175,.052)
  // The second entrance faces the actual oblique western road. Chamfered
  // masonry joins the two side walls without covering the open arch.
  const a=V(-.455,0,-.19),b=V(-.22,0,rear),mid=a.clone().lerp(b,.5),tan=b.clone().sub(a).normalize(),halfGate=.103;
  wall(g,p,[a.x,a.z],[mid.x-tan.x*halfGate,mid.z-tan.z*halfGate],.175,.052)
  wall(g,p,[mid.x+tan.x*halfGate,mid.z+tan.z*halfGate],[b.x,b.z],.175,.052)
  gate(g.at(mid.x,0,mid.z,Math.atan2(-tan.z,-tan.x)),p,0,0,.206,.218,.102)
  for(const side of [-1,1])roundTower(g,p,side*.455,.36,.072,.275,false,k+2)
  roundTower(g,p,.455,-.355,.068,.29,true,k+3)
  // A continuous carriageway bends through the open western gate.
  road(g,p,0,.19,.145,.43);road(g,p,-.15,-.13,.132,.43,-2.26)
  const l=terrace(g,p,-.276,.080,.28,.34,.059)
  house(l,p,0,-.075,.19,.135,.195,.117,0,false,k)
  house(l,p,0,.090,.197,.13,.148,.105,0,true,k+5)
  stairway(g.at(-.095,0,.07,Math.PI/2),p,0,0,.115,.075,.065,5)
  const r=terrace(g,p,.277,-.113,.275,.46,.085)
  squareTower(r,p,.051,-.069,.14,.37,true,k+1)
  house(r,p,-.035,.088,.165,.186,.20,.11,0,false,k+2)
  stairway(g.at(.107,0,-.035,-Math.PI/2),p,0,0,.13,.075,.093,6)
  house(g,p,.285,.228,.177,.16,.145,.105,-.04,true,k+5)
  // Open colonnaded staging porch, lattice and masonry piers at the gate.
  for(const s of [-1,1]){
   for(const z of [.25,-.25]){
    g.b('stone',p.trim,s*.101,.038,z,.022,.076,.024,0,true)
    g.b('wood',p.wood,s*.12,.103,z,.016,.10,.016)
   }
   flag(g,p,s*.10,.20,front+.057,.034,.073)
  }
  return
 }
 // Helziver: snowy northern timber town with a prominent carved long hall,
 // an open covered porch, pointed wooden gateway and several irregular lodges.
 p={...p,roof:'#465b66',wood:'#5b493c',wall:'#939d99',trim:'#b4c1bd',plaster:'#aeafa0',snow:true}
 const upper=terrace(g,p,-.02,-.224,.72,.39,.082),hall=house(upper,p,-.04,-.033,.37,.32,.24,.226,0,true,k+1)
 // Timber gable joinery, carved ridge finials, projecting porch on stone piers.
 const gz=.163,top=.275
 for(const s of [-1,1]){
  hall.rod('wood',p.wood,V(s*.18,top+.005,gz+.006),V(0,top+.226,gz+.006),.012)
  hall.rod('wood','#a88d64',V(s*.135,top+.045,gz+.012),V(0,top+.195,gz+.012),.005)
  hall.rod('wood',p.wood,V(s*.105,top+.046,gz+.013),V(s*.048,top+.121,gz+.013),.006)
  hall.rod('wood',p.wood,V(s*.16,top+.026,gz+.014),V(s*.16,top+.076,gz+.014),.005)
  // Carved gable tips, not intersecting cross-shaped finials.
  hall.rod('wood',p.wood,V(s*.029,top+.205,-gz-.015),V(s*.023,top+.254,-gz-.015),.008)
  hall.rod('wood',p.wood,V(s*.029,top+.205,gz+.024),V(s*.023,top+.254,gz+.024),.008)
 }
 hall.b('wood',p.shadow,0,.045,.227,.273,.045,.139)
 for(const s of [-1,1]){hall.b('stone',p.trim,s*.115,.021,.265,.048,.042,.046,0,true);hall.b('wood',p.wood,s*.113,.152,.265,.025,.238,.025)
  hall.rod('wood',p.wood,V(s*.113,.170,.265),V(s*.060,.239,.265),.009)
  hall.rod('wood',p.wood,V(s*.113,.17,.265),V(s*.113,.239,.21),.008)}
 // The porch's small independent roof rests on a translated frame, not on the hall origin.
 const porch=hall.at(0,0,.229);pitched(porch,p,.286,.118,.245,.096,true,.012)
 // Two rows of individually varied houses with a timber/store building.
 house(upper,p,.247,-.012,.138,.205,.155,.12,.12,true,k+4)
 house(g,p,-.29,.047,.18,.22,.146,.141,-.21,true,k+2)
 // Eastern approach is an open lane, not obstructed by a copy of a lodge.
 house(g,p,-.29,.29,.18,.16,.113,.12,.19,true,k+4)
 // Winter Bears training courtyard: the wooden practice dummies and low
 // log hurdles follow the existing Helziver illustration. No unit heraldry.
 road(g,{...p,floor:'#a6b3b2'},.275,.273,.24,.19)
 for(const side of [-1,1]){
  for(let j=0;j<5;j++)g.b('wood',p.wood,.275+side*.119,.031,.192+j*.035,.011,.062,.011)
  g.rod('wood',p.wood,V(.275+side*.119,.041,.192),V(.275+side*.119,.041,.349),.005)
 }
 for(let j=0;j<3;j++){
  const x=.20+j*.067,zz=.337,dummy=g.at(x,0,zz,(j-1)*.04)
  // Broad bound wooden/straw torsos, rounded head and short angled arms
  // make the exercise figures read distinctly from simple fence posts.
  dummy.b('wood',p.wood,0,.058,0,.011,.104,.012)
  for(const s of [-1,1]){
   dummy.rod('wood',p.wood,V(0,.055,0),V(s*.021,.008,.010),.004)
   dummy.rod('wood',p.wood,V(s*.014,.096,0),V(s*.024,.082,0),.009)
  }
  dummy.rod('wood',p.wood,V(0,.055,0),V(0,.008,-.018),.004)
  dummy.c('wood','#a68d67',0,.085,0,.018,.057,.021)
  dummy.b('wood','#8e7653',0,.113,0,.042,.015,.027)
  dummy.c('wood','#a68d67',0,.134,0,.014,.028,.013)
  for(const y of [.070,.092])dummy.b('wood','#705c43',0,y,0,.039,.004,.037)
 }
 // Paired low log obstacles fit entirely in the existing open yard;
 // no change to the two carriageways, gateway apertures or snow shelter.
 for(const [z,h] of [[.216,.040],[.263,.054]]){
  for(const x of [.185,.275]){
   g.b('wood',p.wood,x,h*.42,z,.012,h*.84,.017)
   g.b('stone',p.trim,x,.006,z,.024,.012,.025)
  }
  g.rod('wood','#8f7654',V(.177,h,z),V(.283,h,z),.008)
 }
 const shelter=g.at(.351,0,.232,0)
 for(const x of [-.040,.040])for(const z of [-.025,.025])shelter.b('wood',p.wood,x,.05,z,.009,.10,.009)
 pitched(shelter,p,.095,.068,.10,.058,true,.012)
 shelter.b('glass','#d6a265',0,.070,.030,.013,.025,.009).userData.localLantern=true
 road(g,p,0,.23,.15,.39);road(g,p,.24,.09,.11,.48,Math.PI/2);stairway(g,p,-.025,.058,.16,.12,.094,7)
 for(const s of [-1,1]){
  wall(g,p,[s*.43,-.32],[s*.46,s>0?-.01:.11],.105,.039)
  parapet(g,s*.38,.43,.18,0)
  g.b('stone',p.shadow,s*.13,.053,.40,.083,.106,.078,0,true)
  g.b('wood',p.wood,s*.13,.138,.40,.049,.171,.054)
  g.rod('wood',p.wood,V(s*.13,.210,.40),V(0,.292,.40),.014)
  g.rod('wood','#8a7557',V(s*.127,.178,.412),V(s*.066,.224,.412),.007)
 }
 const gateRoof=g.at(0,0,.40);pitched(gateRoof,p,.31,.095,.217,.083,true,.011);
 const sideGate=g.at(.45,0,.09,Math.PI/2);for(const side of [-1,1]){sideGate.b('stone',p.shadow,side*.067,.041,0,.061,.082,.061,0,true);sideGate.b('wood',p.wood,side*.067,.112,0,.038,.137,.038)}pitched(sideGate,p,.19,.075,.181,.069,true,.009)
}
/** Urnas: renowned hunters' lodges and small carved animal-spirit effigies.
 * These decorative natural forms do not imply an invented deity's name. */
function urnasHuntingVillage(g:Sculpt,p:Palette,k:number){
 p={...p,snow:true,wall:'#8c8b7e',trim:'#c0bdae',shadow:'#5a635d',roof:'#46595b',wood:'#69523c',plaster:'#b3a78d',floor:'#949e97'}
 road(g,p,0,.01,.11,.56,.07)
 const lodge=house(g,{...p,roof:'#735741'},-.13,-.14,.255,.25,.174,.159,.03,true,k)
 house(g,p,.18,-.13,.174,.191,.135,.124,.12,true,k+1)
 house(g,p,.18,.155,.15,.179,.129,.11,-.12,true,k+2)
 // Heavy hunting lodge porch, bench and wooden racks for skins.
 for(const side of [-1,1]){
  lodge.b('wood',p.wood,side*.095,.082,.159,.015,.164,.016)
  lodge.rod('wood',p.wood,V(side*.095,.134,.159),V(side*.061,.163,.159),.006)
  lodge.b('glass','#d1a268',side*.084,.102,.132,.016,.026,.010).userData.localLantern=true
 }
 const porch=lodge.at(0,0,.155);pitched(porch,p,.217,.082,.164,.075,true,.012);lodge.b('wood',p.shadow,0,.016,.158,.20,.027,.083)
 const rack=g.at(-.20,0,.13,-.08)
 for(const side of [-1,1]){rack.b('wood',p.wood,side*.085,.067,0,.012,.134,.012);rack.rod('wood',p.shadow,V(side*.085,.074,0),V(side*.085,.006,.044),.004)}
 rack.b('wood',p.wood,0,.127,0,.19,.010,.013)
 for(let i=0;i<3;i++){
  const x=-.054+i*.054,skin=new THREE.Shape();skin.moveTo(x-.022,.114);skin.lineTo(x-.029,.088);skin.lineTo(x-.014,.072);skin.lineTo(x-.028,.041);skin.lineTo(x-.012,.033);skin.lineTo(x,.048);skin.lineTo(x+.013,.033);skin.lineTo(x+.026,.044);skin.lineTo(x+.014,.071);skin.lineTo(x+.027,.088);skin.lineTo(x+.018,.114);skin.closePath()
  rack.mesh(new THREE.ShapeGeometry(skin),'cloth',['#94795c','#b4a38a','#817263'][i],0,0,.009)
  rack.mesh(new THREE.ShapeGeometry(skin),'cloth',['#94795c','#b4a38a','#817263'][i],0,0,-.009,Math.PI)
 }
 // Carved timber wolf/deer/bear shapes in a small communal clearing. Real
 // volumes, shaped ears, antlers and legs, not religious iconography.
 const ico=new THREE.IcosahedronGeometry(1,1)
 for(let i=0;i<3;i++){
  const a=g.at(-.047+i*.052,.003,.229,.18*(i-1)),wood=['#987653','#ac8c62','#81654b'][i]
  a.c('stone',p.shadow,0,.010,0,.024,.020);a.c('wood',p.wood,0,.036,0,.016,.044)
  const tall=i===1?.083:.076
  a.add(ico,'wood',wood,0,tall,0,i===2?.025:.019,i===2?.026:.018,.034,0,.04*i)
  a.add(ico,'wood',wood,0,tall+.019,.022,i===2?.017:.013,.016,.015)
  a.add(ico,'wood',wood,0,tall+.014,.035,.009,.009,.014)
  for(const side of [-1,1]){
   a.add(ico,'wood',wood,side*.011,tall+.032,.023,.005,i===2?.007:.012,.006)
   for(const zz of [-.016,.016])a.rod('wood',wood,V(side*.012,tall-.006,zz),V(side*.013,.054,zz),.005)
   if(i===1){a.rod('wood',wood,V(side*.010,tall+.028,.020),V(side*.020,tall+.056,.012),.003);a.rod('wood',wood,V(side*.018,tall+.048,.015),V(side*.028,tall+.053,.024),.002)}
  }
  if(i===0)a.rod('wood',wood,V(0,tall,-.025),V(0,tall+.016,-.052),.005)
 }
 for(let i=0;i<4;i++){const x=-.28+i*.027;g.rod('wood','#957a5c',V(x,.017,.25),V(x,.017,.31),.011)}
}
/** A dry southern Indram coastal city. The approved Samora painting
 * suggests pale warm masonry, terracotta/slate roofs, a compact walled
 * hillside and modest land-side stores. No new canon, coastal geometry,
 * water crossing, road or port extension is introduced. */
function samoraDryTown(g:Sculpt,p:Palette,k:number){
 p={...p,snow:false,wall:'#c3a883',trim:'#d8c5a3',shadow:'#8d765e',roof:'#9b6350',wood:'#79583c',plaster:'#cdbb9d',metal:'#a08a68',cloth:'#94735a',floor:'#b19b7e'}
 const base=(x:number,z:number,w:number,d:number,y:number,drop:number)=>{
   const a=g.at(x,y,z);a.b('stone',p.shadow,0,-drop*.5,0,w,drop,d,0,true)
   a.b('stone',p.wall,0,.002,0,w*1.015,.012,d*1.015,0,true);return a
 }
 // Broader dry fortified quarter on a retaining terrace; the native road
 // enters north-east and remains outside every surveyed town structure.
 const q=base(.35,.23,.50,.255,.050,.17)
 q.b('paving',p.floor,0,.010,0,.482,.014,.236)
 const lowWall=(x:number,z:number,len:number,ry=0)=>{
  const a=q.at(x,.014,z,ry)
  a.b('stone',p.wall,0,.033,0,len,.066,.024,0,true)
  a.b('stone',p.trim,0,.070,0,len,.012,.030)
  const n=Math.max(2,Math.floor(len/.045))
  for(let i=0;i<n;i++){const xx=(-.5+(i+.5)/n)*len;a.b('stone',p.wall,xx,.087,0,len/n*.52,.025,.023);a.b('stone',p.trim,xx,.102,0,len/n*.60,.007,.028)}
 }
 lowWall(-.18,.112,.11);lowWall(.107,.112,.253);lowWall(-.233,0,.223,Math.PI/2);lowWall(.233,0,.223,Math.PI/2)
 lowWall(-.144,-.112,.180);lowWall(.144,-.112,.180)
 for(const x of [-.052,.052]){
   q.b('stone',p.wall,x,.064,-.112,.026,.100,.028,0,true)
   q.b('stone',p.trim,x,.119,-.112,.032,.012,.034)
 }
 q.rod('stone',p.trim,V(-.052,.114,-.112),V(.052,.114,-.112),.008)
 for(const sx of [-1,1])for(const sz of [-1,1]){
  q.b('stone',p.shadow,sx*.231,.041,sz*.111,.033,.080,.034,0,true)
  q.b('stone',p.trim,sx*.231,.086,sz*.111,.040,.012,.040)
 }
 // Break the exposed retaining face into masonry buttresses rather than a
 // single broad empty block. The quay opening lies between them.
 for(const x of [-.177,.027,.178]){
  q.b('stone',p.wall,x,-.052,.126,.030,.117,.019,0,true)
  q.b('stone',p.trim,x,.009,.126,.034,.013,.023,0,true)
 }
 const tower=q.at(.146,.020,-.035),w=.106,d=.096,h=.238
 tower.b('stone',p.shadow,0,.011,0,w*1.08,.022,d*1.08)
 tower.b('stone',p.wall,0,.125,0,w,.224,d)
 for(const s of [-1,1]){
  windowArch(tower,p,s*.018,.145,d*.505,.016,.051,0,s>0)
  windowArch(tower,p,s*.018,.074,-d*.505,.016,.035,Math.PI,false)
  windowArch(tower,p,s*w*.507,.135,0,.020,.044,s*Math.PI/2,true)
 }
 tower.b('stone',p.trim,0,.231,0,w*1.10,.017,d*1.10)
 hip(tower,{...p,roof:'#9a6955'},w,d,h,.060)
 tower.b('wood',p.wood,0,.300,0,.010,.016,.010)
 house(q,p,-.135,-.033,.139,.092,.111,.064,0,false,1)
 house(q,{...p,roof:'#a67658'},-.127,.070,.111,.050,.084,.042,0,false,2)
 house(q,{...p,roof:'#686b69'},.009,-.037,.087,.081,.104,.052,0,false,3)
 house(q,{...p,roof:'#8f6250'},.132,.071,.093,.050,.086,.041,0,false,2)
 // Detached land-side buildings remain clear of the through-road.
 const upper=base(-.245,-.235,.151,.195,-.033,.079)
 house(upper,{...p,roof:'#ac7056'},0,0,.107,.149,.124,.071,0,false,1)
 const lower=base(-.10,.24,.125,.112,-.056,.075)
 house(lower,{...p,roof:'#777775'},0,0,.083,.073,.076,.047,0,false,2)
 const yard=base(-.105,.12,.141,.107,-.024,.083)
 yard.b('wood',p.wood,0,.011,0,.125,.016,.088)
 for(let j=0;j<3;j++){
   const x=-.038+j*.038;yard.b('wood','#a28360',x,.028,0,.029,.026,.041)
   yard.b('wood',p.shadow,x,.028,.022,.024,.021,.006)
 }
 // Land-to-water stairs and one small timber landing in the same coastal
 // vicinity as the former port docks. Dry steps have deep masonry support;
 // the landing deck alone crosses the existing shoreline, with intentionally
 // immersed piles extending beneath the full water-wave envelope. No new
 // shoreline, bathymetry, shipping route or bridge is asserted.
 for(const [i,z,top] of [[0,.365,.020],[1,.388,-.014],[2,.411,-.046]]){
   const bottom=-.123,d=.030
   g.b('stone',p.wall,.28,(top+bottom)/2,z,.109,top-bottom,d,0,true)
   g.b('stone',p.trim,.28,top+.003,z,.113,.006,d*1.02)
 }
 const dock=g.at(.28,0,.52)
 dock.b('wood',p.wood,0,-.062,0,.118,.022,.245,0,true)
 for(let i=0;i<10;i++)dock.b('wood',i%3===0?'#947453':p.wood,0,-.047,-.108+i*.024,.123,.009,.022)
 for(const x of [-.046,.046])for(const z of [-.105,-.035,.035,.105]){
   // The continuous timber pile extends below the lowest conservative sea
   // surface bound in world coordinates, and carries the deck above water.
   dock.c('wood',p.shadow,x,(-.35-.049)/2,z,.009,.301)
   dock.c('wood',p.wood,x,-.042,z,.012,.022)
 }
 dock.rod('wood',p.shadow,V(-.046,-.083,-.105),V(-.046,-.20,-.035),.005)
 dock.rod('wood',p.shadow,V(.046,-.083,.035),V(.046,-.20,.105),.005)
}

function indramPort(g:Sculpt,p:Palette,k:number){
 const upper=terrace(g,p,0,-.26,.76,.38,.075)
 house(upper,p,-.17,-.04,.29,.27,.24,.13,-.08,false,k)
 squareTower(upper,p,.20,-.07,.141,.32,true,k+1)
 for(const s of [-1,1]){
  house(g,p,s*.28,.08,.22,.25,.17,.10,s*.05,false,k+2+s)
  house(g,p,s*.33,.30,.16,.18,.13,.08,-s*.21,true,k+3)
 }
 stairway(g,p,0,.00,.22,.15,.085,5);road(g,p,0,.24,.40,.30)
 g.b('stone',p.shadow,0,.027,.42,.72,.055,.10)
 const docks=g.at();docks.root.name='indram-studio-docks'
 for(const x of (k%2?[-.22,.20]:[-.30,0,.30])){
  docks.b('wood',p.wood,x,.046,.53,.12,.026,.24)
  for(let j=0;j<3;j++)for(const s of [-1,1])docks.c('wood',p.wood,x+s*.054,.063,.44+j*.087,.008,.12)
 }
}

/** Cold-weather frontier shelter on Staden’s original map glyph. The
 * lettered map label is offshore, so the source glyph is the native model
 * anchor. These three compact roofs sit beside rather than across the road.
 * Base levels are surveyed against the native v13/v14 ground; no new route,
 * fortification boundary, symbolism or lore beyond the existing painting. */
function stadenRefuge(g:Sculpt,p:Palette,k:number){
 p={...p,snow:true,wall:'#89929a',trim:'#bcc3c6',shadow:'#58636d',roof:'#374b5d',wood:'#5d4b40',plaster:'#a9a79b',metal:'#9e8f76',cloth:'#80715d'}
 // Downturned masonry bases meet the surveyed sloping snow-covered earth.
 // Each cap is above its own maximum ground height, base below its minimum.
 const supported=(x:number,z:number,w:number,d:number,y:number,drop:number)=>{
   const a=g.at(x,y,z);a.b('stone',p.shadow,0,-drop*.5,0,w*1.04,drop,d*1.04,0,true)
   a.b('stone',p.trim,0,.001,0,w*1.045,.012,d*1.045,0,true);return a
 }
 // Warm, timber-and-masonry lodge and a modest low outbuilding on the
 // western bank. Their separate steep slate roofs carry a real snow mantle.
 const lodge=supported(-.22,-.02,.188,.254,-.008,.065)
 const main=house(lodge,p,0,0,.188,.254,.164,.129,0,true,k+1)
 // Deep lintel, warm window sill and lantern beneath the eaves. The trim
 // follows the illustration instead of introducing a new heraldic emblem.
 main.b('wood',p.wood,0,.136,.130,.064,.012,.012)
 main.b('wood',p.wood,0,.091,.134,.063,.008,.017)
 main.b('metal',p.metal,.047,.103,.139,.015,.006,.013)
 main.b('glass','#dba765',.047,.089,.139,.011,.020,.010).userData.localLantern=true
 const annex=supported(-.22,.245,.107,.112,-.027,.055)
 const store=house(annex,{...p,roof:'#46515a'},0,0,.107,.112,.102,.079,0,false,k+2)
 // Small dry logs under the store’s roof, wholly inside its surveyed eaves.
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)store.rod('wood',j?p.shadow:p.wood,V(-.034+i*.034,.023+j*.020,-.045),V(-.034+i*.034,.023+j*.020,-.005),.009)
 // The eastern watch shelter is separate from the road. A low square
 // masonry body and thick snow-loaded roof recall the guarded refuge.
 const tower=supported(.29,.03,.105,.115,-.024,.052),w=.105,d=.115,h=.199
 tower.b('stone',p.wall,0,.030+h*.5,0,w,h,d,0,true)
 tower.b('stone',p.trim,0,.030+h-.007,0,w*1.06,.021,d*1.06,0,true)
 for(const sx of [-1,1])for(const sz of [-1,1])tower.b('stone',p.shadow,sx*w*.44,.030+h*.46,sz*d*.44,.013,h*.92,.014,0,true)
 pitched(tower,p,w,d,.030+h,.091,true,.015)
 door(tower,p,0,.032,d*.506,.043,.082)
 for(const side of [-1,1])windowArch(tower,p,side*w*.507,.11,0,.025,.054,side*Math.PI/2,side<0)
 windowArch(tower,p,0,.132,-d*.506,.031,.049,Math.PI,true)
 tower.b('wood',p.wood,-.035,.108,d*.522,.018,.012,.014)
 tower.b('glass','#dca15c',-.035,.094,d*.522,.010,.019,.009).userData.localLantern=true
 // There is deliberately no gate spanning this route: its registered road
 // passes between the two banks, and its existing geometry stays untouched.
}

/** Shtirn’s established school of Carvers. The approved painted hall
 * suggests tall Gothic lancets, sheltered learning galleries and glazing
 * along the roof. This is a compact architectural interpretation, not a new
 * named institution or claim about its exact floor plan, rite or heraldry. */
function shtirnSchool(g:Sculpt,p:Palette,k:number){
 p={...p,snow:false,wall:'#a4a09a',trim:'#cec1a7',shadow:'#6d706f',roof:'#394b56',wood:'#69513b',plaster:'#b7b2a2',metal:'#9b8054',cloth:'#71604a',floor:'#a19c8e'}
 // Four compact, independently supported envelopes remain at the unchanged
 // dry map anchor. No terrain, source road, marker, or shoreline is moved.
 const platform=(x:number,z:number,w:number,d:number,y:number,drop:number)=>{
  const a=g.at(x,y,z);a.b('stone',p.shadow,0,-drop*.5,0,w,drop,d,0,true)
  a.b('stone',p.trim,0,.003,0,w*1.025,.012,d*1.025,0,true);return a
 }
 // Long study hall. A transverse stone base, tall window bays and actual
 // roof glazing distinguish the school from the former market/guild hut.
 const hall=platform(.025,-.115,.289,.398,.012,.080),w=.27,d=.375,h=.231,b=.025,eave=b+h,ww=w/2+.021,dd=d/2+.021,rise=.137
 hall.b('stone',p.wall,0,b+h/2,0,w,h,d,0,true)
 hall.b('stone',p.trim,0,eave-.005,0,w*1.05,.021,d*1.025,0,true)
 for(const sx of [-1,1]){
  for(let j=0;j<4;j++){
   const z=-.139+j*.093;windowArch(hall,p,sx*w*.507,.075,z,.054,.137,sx*Math.PI/2,j%2===0)
   if(j<3){const zz=z+.0465;hall.b('stone',p.shadow,sx*w*.514,.125,zz,.020,.178,.020,0,true);hall.b('stone',p.trim,sx*w*.516,.212,zz,.026,.017,.027,0,true)}
  }
  for(const z of [-d*.47,d*.47])hall.b('stone',p.trim,sx*w*.459,.138,z,.018,.225,.018,0,true)
 }
 door(hall,p,0,b,d*.506,.081,.134)
 for(const sx of [-1,1])windowArch(hall,p,sx*.086,.084,d*.506,.045,.111,0,true)
 for(const z of [-d/2,d/2]){
  hall.mesh(geom((z>0?[V(-w/2,eave,0),V(w/2,eave,0),V(0,eave+rise,0)]:[V(w/2,eave,0),V(-w/2,eave,0),V(0,eave+rise,0)]).flatMap(v=>v.toArray())),'stone',p.wall,0,0,z)
  windowArch(hall,p,0,eave+.012,z+(z>0?.001:-.001),.052,.082,z>0?0:Math.PI,true)
  for(const sx of [-1,1])hall.rod('stone',p.trim,V(sx*w*.49,eave,z),V(0,eave+rise,z),.006)
 }
 // True separate roof panels: muted blue-green skylights sit between
 // slate eaves and ridgeline, divided by slender metal framing.
 const zs=[-dd,-.150,-.075,0,.075,.150,dd],ts=[0,.24,.72,1]
 for(const side of [-1,1]){
  const point=(t:number,z:number)=>V(side*ww*t,eave+rise*(1-t),z)
  for(let i=0;i<ts.length-1;i++)for(let j=0;j<zs.length-1;j++){
   const a=point(ts[i+1],zs[j]),bb=point(ts[i+1],zs[j+1]),c=point(ts[i],zs[j+1]),f=point(ts[i],zs[j]);const lit=i===1&&j>0&&j<zs.length-2
   hall.mesh(quad(a,bb,c,f,side===1),lit?'glass':'slate',lit?'#617984':p.roof,0,0,0,0,[.34,.36])
  }
  for(const z of zs)hall.rod('metal',p.metal,point(0,z),point(1,z),.0038)
  for(const t of ts)hall.rod('slate',p.roof,point(t,-dd),point(t,dd),.004)
 }
 hall.rod('slate',p.roof,V(0,eave+rise,-dd),V(0,eave+rise,dd),.006)
 // A small study annex and a covered western colonnade, open in plan.
 const wing=platform(.30,.012,.149,.224,-.016,.053)
 wing.b('stone',p.wall,0,.09,0,.14,.16,.214,0,true)
 wing.b('stone',p.trim,0,.17,0,.153,.016,.224);pitched(wing,p,.14,.214,.178,.082,false,.017)
 door(wing,p,0,.014,.109,.055,.092);for(const side of [-1,1])for(const z of [-.057,.057])windowArch(wing,p,side*.072,.062,z,.032,.070,side*Math.PI/2,true)
 const cloister=platform(-.20,.036,.130,.248,.034,.065)
 for(let j=0;j<3;j++){
  const zz=-.084+j*.084,q=cloister.at(-.052,.012,zz,-Math.PI/2)
  q.add(stoneFrame,'stone',p.trim,0,0,0,.078,.103,.16)
  for(const side of [-1,1])q.b('stone',p.shadow,side*.034,.009,0,.016,.018,.018,0,true)
 }
 for(const z of [-.112,0,.112])cloister.b('stone',p.trim,.052,.080,z,.018,.136,.018,0,true)
 cloister.mesh(quad(V(-.073,.118,-.125),V(-.073,.118,.125),V(.073,.160,.125),V(.073,.160,-.125)),'slate',p.roof)
 cloister.rod('wood',p.wood,V(-.073,.118,-.125),V(-.073,.118,.125),.005)
 // An ordinary open paved court with timber benches, no invented cult
 // iconography. Its small step is internal to the school, not a new road.
 const court=platform(.04,.222,.267,.194,.042,.088)
 court.b('paving',p.floor,0,.009,0,.256,.014,.184)
 for(const sx of [-1,1])for(let j=0;j<2;j++){
  const z=-.040+j*.080,x=sx*.095;court.b('wood',p.wood,x,.043,z,.032,.014,.065)
  for(const end of [-1,1])court.b('stone',p.shadow,x,.022,z+end*.023,.016,.029,.013)
 }
 for(let i=0;i<3;i++)court.b('paving',p.trim,0,.015,-.060+i*.060,.052,.004,.041)
}


/** Ludvil's native city glyph is north of the printed road junction. The
 * approved painting shows stone homes and a tall pair of square towers,
 * not the old timber hall. Compact supported platforms follow the surveyed
 * ground and keep every roof/eave outside the registered source road. */
function ludvilRefugeTown(g:Sculpt,p:Palette,k:number){
 p={...p,snow:false,wall:'#a9a09a',trim:'#c5b49e',shadow:'#716e6f',roof:'#665660',wood:'#715645',plaster:'#b8a797',metal:'#8d7760',floor:'#a29c96',cloth:'#876a4f'}
 const base=(x:number,z:number,w:number,d:number,cap:number,bottom:number)=>{
  const a=g.at(x,cap,z);a.b('stone',p.shadow,0,(bottom-cap)/2,0,w,cap-bottom,d,0,true)
  a.b('stone',p.trim,0,-.003,0,w,.012,d,0,true);return a
 }
 // Main elevated stone complex, with two unequal towers visible from the
 // street. No new named order, heraldry, political claim or strategic wall.
 const q=base(.15,-.22,.452,.382,.012,-.059)
 q.b('stone',p.wall,0,.066,-.038,.348,.131,.248,0,true)
 q.b('stone',p.trim,0,.134,-.038,.362,.016,.260,0,true)
 q.b('slate',p.roof,0,.147,-.038,.337,.015,.238)
 const tower=(x:number,z:number,w:number,h:number)=>{
  const a=q.at(x,.130,z),d=w*.95
  a.b('stone',p.wall,0,h*.5,0,w,h,d,0,true)
  a.b('stone',p.shadow,0,.012,0,w*1.06,.024,d*1.06,0,true)
  for(const sx of [-1,1])for(const sz of [-1,1])a.b('stone',p.trim,sx*w*.46,h*.5,sz*d*.46,.012,h*.98,.012,0,true)
  for(let j=0;j<4;j++){
   const r=j*Math.PI/2,xx=Math.sin(r)*w*.506,zz=Math.cos(r)*d*.506
   windowArch(a,p,xx,h*.26,zz,.018,h*.19,r,j%2===0)
   windowArch(a,p,xx,h*.68,zz,.023,h*.20,r,j%2===1)
  }
  a.b('stone',p.trim,0,h-.004,0,w*1.10,.016,d*1.10,0,true)
  // Narrow courses and modest parapet merlons, not the full fortress-sized
  // generic battlements used for much larger square keeps.
  for(const sx of [-1,1])for(const sz of [-1,1]){
   a.b('stone',p.wall,sx*w*.437,h+.013,sz*d*.437,.024,.040,.024)
   a.b('stone',p.trim,sx*w*.437,h+.034,sz*d*.437,.026,.006,.026)
  }
  for(const s of [-1,1]){
   a.b('stone',p.wall,s*w*.44,h+.008,0,.018,.030,.021,0,true)
   a.b('stone',p.wall,0,h+.008,s*d*.44,.021,.030,.018,0,true)
  }
  a.b('paving',p.floor,0,h+.001,0,w*.85,.008,d*.85)
 }
 tower(-.120,-.079,.102,.278);tower(.112,-.074,.114,.370)
 for(const x of [-.095,0,.095])windowArch(q,p,x,.052,.087,.034,.063,0,true)
 for(const x of [-.172,.172]){
  q.b('stone',p.shadow,x,.055,.093,.035,.110,.033,0,true)
  q.b('stone',p.trim,x,.117,.093,.044,.017,.042)
 }
 // Open stone gallery on the front terrace; the arch-shaped masonry is
 // genuinely open, and its slate canopy sits on the same surveyed base.
 for(let j=0;j<3;j++){
  const x=-.12+j*.12;const a=q.at(x,.007,.153)
  a.add(stoneFrame,'stone',p.trim,0,0,0,.108,.085,.21)
  a.b('stone',p.shadow,-.049,.010,0,.020,.02,.026)
  a.b('stone',p.shadow,.049,.010,0,.020,.02,.026)
 }
 q.mesh(quad(V(-.177,.089,.185),V(-.177,.142,.102),V(.177,.142,.102),V(.177,.089,.185),true),'slate',p.roof)
 q.rod('wood',p.wood,V(-.176,.089,.182),V(.176,.089,.182),.006)
 // Modest houses within dry, road-clear envelopes to either side of the
 // near approach, with arched openings and individually varied slate.
 const a=base(-.265,-.36,.186,.200,.016,-.045)
 house(a,{...p,roof:'#766059'},0,0,.140,.148,.126,.073,0,false,1)
 const b=base(.12,.10,.188,.214,.026,-.045)
 house(b,{...p,roof:'#675765'},0,0,.146,.168,.141,.083,0,false,2)
 const c=base(.41,.055,.188,.224,.020,-.048)
 house(c,{...p,roof:'#886854'},0,0,.144,.171,.121,.075,0,false,3)
 const d=base(.40,.33,.188,.188,.034,-.030)
 house(d,{...p,roof:'#59616a'},0,0,.140,.139,.104,.072,0,false,4)
}

const landmarks:Record<string,string>={'psd-136':'harbor','psd-148':'amligelme-rope-temple','psd-149':'laiti-frontier-outpost','psd-150':'loda-border-outpost','psd-156':'indram-peak-tower','psd-166':'imp-colony','psd-167':'kollos-azur-gate','psd-169':'palace','psd-172':'shtirn-school','psd-174':'staden-refuge-lodge','psd-183':'ruin','author-export-36':'yanden-pass'}
const capitals:Record<string,string>={'psd-137':'arkheit-harbor-capital','psd-141':'seismit-trade-city','psd-145':'asaliy-council','psd-146':'fer-military-citadel','psd-147':'mirr-old-market','psd-162':'asgin-island-capital','psd-168':'vegeliad-court','psd-173':'karve-harbor','psd-181':'metronus-terraces'}
const cityArchetypes:Record<string,string>={'raven-grave-b':'raven-march-village','psd-131':'tall-gothic-city','psd-132':'walled-market','psd-133':'river-town','psd-134':'rifus-highland-ruins','psd-135':'verd-coastal-ruins','psd-138':'astravar-market','psd-139':'evr-river-hamlet','psd-140':'woodland-hall','psd-142':'hidden-ponds-village','psd-143':'nafaret-curio-town','psd-144':'emaritt-mining-town','psd-151':'mountain-town','psd-152':'arnill-ponds-village','psd-153':'gothic','psd-154':'rineilan-bassena-town','psd-155':'walled-market','psd-157':'samora-dry-town','psd-158':'indram-port','psd-159':'ludvil-refuge-town','psd-160':'rata-civic-town','psd-161':'indram-port','psd-163':'yanteym-island-harbor','psd-164':'revirrium-split-port','psd-165':'osgrove-coastal-hamlet','psd-170':'shtavern-forest-town','psd-171':'irbil-sailors-village','psd-176':'cold-hearth-village','psd-177':'helziver-mountain-courts','psd-178':'urnas-hunting-village','psd-179':'rizerial-academy-courts','psd-180':'hvella-terraced-courts','psd-182':'ulgenton-coastal-ward'}
const regionalArches=new Set(['asaliy-council','fer-military-citadel','mirr-old-market','vegeliad-court','arkheit-harbor-capital','asgin-island-capital','revirrium-port','woodland-hall','lakeside-town','mountain-town','honar-town','honar-academy','honar-port','indram-port'])
const templates=new Map<string,THREE.Group>()
export function hasSettlementModel(kind:string,id=''){return ['city','capital','settlement','fortress'].includes(kind)||!!landmarks[id]}
export function settlementModel(kind:string,id='',enhanced=false){
 if(id==='author-export-36')return yandenPassModel(enhanced)
 const authored=enhanced&&id==='psd-131'&&!!signatureCathedral,authoredGate=enhanced&&id==='psd-137'&&!!arkheitGate,authoredHall=enhanced&&id==='psd-141'&&!!seismitHall,authoredPalace=enhanced&&id==='psd-181'&&!!metronusPalace,authoredKeep=enhanced&&id==='psd-146'&&!!ferKeep,authoredCouncil=enhanced&&id==='psd-145'&&!!councilSignature.group,authoredWinter=enhanced&&id==='psd-173'&&!!winterSignature.group;
 const seed=hash(id||kind),arch=landmarks[id]??cityArchetypes[id]??(id.startsWith('supp-irvainen-')?(kind==='city'?'irvainen-city':'irvainen-village'):(kind==='capital'?(capitals[id]??['citadel','gothic','market-capital'][seed%3]):kind==='fortress'?'citadel':kind==='city'?'district':'hamlet')),p=palette(id,arch),k=seed%(regionalArches.has(arch)?9:4),key=arch+':'+((arch.startsWith('honar-')||arch.startsWith('irvainen-')||arch==='mountain-town')?id+':':'')+p.wall+':'+p.roof+':'+k+':'+(bannerRealms[id]??'')+(authored?':authored-cathedral':authoredGate?':authored-arkheit-gate':authoredHall?':authored-seismit-hall':authoredPalace?':authored-metronus-palace':authoredKeep?':authored-fer-keep':authoredCouncil?':authored-asaliy-hall':authoredWinter?':authored-karve-hall':'')
 if(!templates.has(key)){
  const g=new Sculpt()
  if(arch==='asaliy-council')civicCapital(g,p,k,authoredCouncil)
  else if(arch==='fer-military-citadel')warCapital(g,p,k,authoredKeep)
  else if(arch==='mirr-old-market')mirrMarket(g,p,k)
  else if(arch==='vegeliad-court')courtPalace(g,p,k)
  else if(arch==='revirrium-split-port'){}
  else if(arch==='arkheit-harbor-capital'||arch==='asgin-island-capital'||arch==='revirrium-port')tradePortCapital(g,p,k,arch!=='arkheit-harbor-capital',authoredGate)
  else if(arch==='astravar-market')astravarMarket(g,p,k)
  else if(arch==='ludvil-refuge-town')ludvilRefugeTown(g,p,k)
  else if(arch==='woodland-hall')woodlandHall(g,p,k)
  else if(arch==='osgrove-coastal-hamlet'||arch==='helziver-mountain-courts'){}
  else if(arch==='evr-river-hamlet')evrRiverHamlet(g,p,k)
  else if(arch==='lakeside-town')lakesideTown(g,p,k)
  else if(arch==='rineilan-bassena-town')rineilanBassenaTown(g,p,k)
  else if(arch==='rata-civic-town')rataCivicTown(g,p,k)
  else if(arch==='shtavern-forest-town')shtavernForestTown(g,p,k)
  else if(arch==='emaritt-mining-town'){}
  else if(arch==='mountain-town')mountainTown(g,p,k,id)
  else if(arch==='rizerial-academy-courts'){}
  else if(arch==='hvella-terraced-courts'){}
  else if(arch==='ulgenton-coastal-ward')ulgentonWard(g,p,k)
  else if(arch==='honar-town'||arch==='honar-port')honarTown(g,p,k,arch==='honar-port',id)
  else if(arch==='samora-dry-town')samoraDryTown(g,p,k)
  else if(arch==='indram-port')indramPort(g,p,k)
  else if(arch==='tall-gothic-city')tallGothicCity(g,p,k,authored)
  else if(arch==='seismit-trade-city')seismitTradeCity(g,p,k,authoredHall)
  else if(arch==='metronus-terraces')metronusTerraces(g,p,k,authoredPalace)
  else if(arch==='karve-harbor')karveHarbor(g,p,k,authoredWinter)
  else if(arch==='citadel')citadel(g,p,k)
  else if(arch==='northern')northern(g,p,k)
  else if(arch==='gothic')gothicTown(g,p,k)
  else if(arch==='gothic-fortress')gothicFortress(g,p,k)
  else if(arch==='walled-market')walledMarket(g,p,k)
  else if(arch==='market-capital'||arch==='district')district(g,p,k,arch==='market-capital')
  else if(arch==='hamlet')hamlet(g,p,k)
  else if(arch==='raven-march-village')ravenMarchVillage(g,p,k)
  else if(arch==='hidden-ponds-village')hiddenPondsVillage(g,p,k)
  else if(arch==='arnill-ponds-village')arnillPondsVillage(g,p,k)
  else if(arch==='cold-hearth-village')coldHearthVillage(g,p,k)
  else if(arch==='loda-border-outpost')lodaOutpost(g,p,k)
  else if(arch==='laiti-frontier-outpost')laitiFrontierOutpost(g,p,k)
  else if(arch==='kollos-azur-gate')kollosAzurGate(g,p,k)
  else if(arch==='nafaret-curio-town')nafaretCurioTown(g,p,k)
  else if(arch==='irbil-sailors-village')irbilSailorsVillage(g,p,k)
  else if(arch==='urnas-hunting-village')urnasHuntingVillage(g,p,k)
  else if(arch==='irvainen-city'||arch==='irvainen-village')irvainenVillage(g,p,k,id)
  else if(arch==='indram-peak-tower')indramPeakTower(g,p,k)
  else if(arch==='imp-colony')impColony(g,p,k)
  else if(arch==='river-town')riverTown(g,p,k)
  else if(arch==='yanteym-island-harbor')yanteymIslandHarbor(g,p,k)
  else if(arch==='harbor'||arch==='harbor-capital')harbor(g,p,k,arch==='harbor-capital')
  else if(arch==='temple')cathedral(g,p,0,0,k)
  else if(arch==='amligelme-rope-temple')amligelmeRopeTemple(g,p,k)
  else if(arch==='palace')palace(g,p,k)
  else if(arch==='outpost'||arch==='gate')outpost(g,p,k,arch==='gate')
  else if(arch==='shtirn-school')shtirnSchool(g,p,k)
  else if(arch==='guild'){house(g,p,0,-.065,.30,.43,.255,.16,0,true,k);squareTower(g,p,-.23,-.12,.13,.31,true,k);house(g,p,.22,.12,.13,.18,.14,.10,.11,true,k+1);market(g,p,0,.24,k)}
  else if(arch==='staden-refuge-lodge')stadenRefuge(g,p,k)
  else if(arch==='refuge'){house(g,p,0,-.08,.25,.31,.22,.13,0,true,k);roundTower(g,p,-.20,-.08,.072,.27,false,k);house(g,p,.21,.13,.14,.17,.14,.12,-.22,true,k);wall(g,p,[-.28,-.23],[.29,-.21],.12,.045)}
  else if(arch==='ruin'&&id==='psd-183')idisRuin(g,p,k)
  else if(arch==='ruin')ruin(g,p,k)
  else if(arch==='rifus-highland-ruins'){}else if(arch==='verd-coastal-ruins')verdRuins(g,p,k);else if(arch==='ruined-city')ruinedCity(g,p,k)
  else bridge(g,p)
  const pierGroups=arch==='karve-harbor'?g.root.children.filter(o=>o.name.startsWith('karve-pier-')):arch==='arkheit-harbor-capital'?g.root.children.filter(o=>o.name.startsWith('arkheit-pier-')||o.name==='arkheit-quayside'):arch==='indram-port'?g.root.children.filter(o=>o.name==='indram-studio-docks'):(arch==='asgin-island-capital'||arch==='revirrium-port')?g.root.children.filter(o=>o.name==='cream-studio-docks'):[];for(const pier of pierGroups)pier.removeFromParent();const baked=bake(g.root);if(arch==='arkheit-harbor-capital'){baked.userData.arkheitCoreLanterns=(baked.userData.lanternAnchors??[]).slice();baked.userData.arkheitCoreChimneys=(baked.userData.chimneyAnchors??[]).slice()}for(const pier of pierGroups){const dock=bake(pier as THREE.Group);dock.name=pier.name;baked.add(dock);if(arch==='arkheit-harbor-capital'){baked.userData.lanternAnchors.push(...(dock.userData.lanternAnchors??[]));baked.userData.chimneyAnchors.push(...(dock.userData.chimneyAnchors??[]))}}if(authored&&signatureCathedral){const c=signatureCathedral.clone(true);c.name='Vigerval · authored Gothic cathedral';c.position.set(0,.336,-.388);c.scale.set(1,.92,.90);baked.add(c);baked.userData.signatureCathedral=true}if(authoredGate&&arkheitGate){const c=arkheitGate.clone(true);c.name='Arkheit · authored fortified river gate';c.position.set(0,.12,-.325);baked.add(c);baked.userData.signatureArkheitGate=true}if(authoredHall&&seismitHall){const c=seismitHall.clone(true);c.name='Seismit · authored merchant hall';c.position.set(0,.096,-.355);baked.add(c);baked.userData.signatureSeismitHall=true;baked.userData.lanternAnchors=[...(baked.userData.lanternAnchors??[]),...[-.156,0,.156].map(x=>({position:[x,.096+.176,-.355+.075],priority:2}))]}if(authoredPalace&&metronusPalace){const c=metronusPalace.clone(true);c.name='Metronus · authored domed palace';c.position.set(0,.201,-.315);baked.add(c);baked.userData.signatureMetronusPalace=true}if(authoredKeep&&ferKeep){const c=ferKeep.clone(true);c.name='Fer · authored citadel keep';c.position.set(0,.111,-.25);c.scale.set(.93,.93,.93);baked.add(c);baked.userData.signatureFerKeep=true;baked.userData.lanternAnchors=[...(baked.userData.lanternAnchors??[]),...[-.074,.074].map(x=>({position:[x*.93,.111+.085*.93,-.25+.196*.93],priority:2}))]}if(authoredCouncil&&councilSignature.group){const c=councilSignature.group.clone(true);c.name='Asaliy · authored council hall';c.position.set(0,.086,-.25);baked.add(c);baked.userData.signatureAsaliyHall=true}if(authoredWinter&&winterSignature.group){const c=winterSignature.group.clone(true);c.name='Karve · authored winter hall';c.position.set(0,.091,-.31);baked.add(c);baked.userData.signatureKarveHall=true;baked.userData.lanternAnchors=[...(baked.userData.lanternAnchors??[]),...[-.095,.095].map(x=>({position:[x,.091+.075,-.31+.191],priority:2}))]}const bannerRealm=bannerRealms[id];if(bannerRealm){baked.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry.getAttribute('bannerBend'))o.material=realmBanner(bannerRealm,id==='psd-137'&&authoredGate?'#263947':p.cloth)});baked.userData.bannerRealm=bannerRealm}if(arch==='emaritt-mining-town'||arch==='revirrium-split-port'||arch==='hvella-terraced-courts'||arch==='rizerial-academy-courts'||arch==='osgrove-coastal-hamlet'||arch==='helziver-mountain-courts'){const city=arch==='emaritt-mining-town'?emarittMiningTown(p,k):arch==='revirrium-split-port'?revirriumSplitPort(p,k):arch==='hvella-terraced-courts'?hvellaTerracedCourts(p,k):arch==='rizerial-academy-courts'?rizerialAcademyCourts(p,k):arch==='helziver-mountain-courts'?helziverMountainCourts(p,k):osgroveCoastalHamlet(p,k);baked.add(city);for(const d of city.children){for(const a of d.userData.lanternAnchors??[])baked.userData.lanternAnchors.push({position:[a.position[0]+d.position.x,a.position[1]+d.position.y,a.position[2]+d.position.z],priority:a.priority});for(const a of d.userData.chimneyAnchors??[])baked.userData.chimneyAnchors.push([a[0]+d.position.x,a[1]+d.position.y,a[2]+d.position.z])}}if(arch==='river-town')baked.add(eskopBankMill(p,k));if(arch==='rifus-highland-ruins')baked.add(rifusHighlandRuins(p,k));baked.userData.modelArchetype=arch;if(id==='psd-183')baked.userData.idisOpenArcades=true;baked.userData.harborFacing=['harbor','harbor-capital','karve-harbor','arkheit-harbor-capital','asgin-island-capital','revirrium-port','lakeside-town','honar-port','indram-port','samora-dry-town','imp-colony','irbil-sailors-village','yanteym-island-harbor'].includes(arch);templates.set(key,baked)
 }
 const m=templates.get(key)!.clone(true),sc=kind==='capital'?.96:kind==='city'?.87:kind==='settlement'?.82:kind==='fortress'?.93:.87
 m.scale.setScalar(sc);const b=new THREE.Box3().setFromObject(m);m.userData.atlasLift=b.max.y+.085;m.userData.footprint=Math.max(b.max.x-b.min.x,b.max.z-b.min.z);m.userData.architectureV3=true;return m
}
