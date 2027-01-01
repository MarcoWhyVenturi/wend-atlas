import * as THREE from 'three'
import {createHonarVegetation,isHonarArid} from './scene-honar'
import {createCloudVolume} from './scene-clouds'
import {createGroundcover} from './scene-groundcover'
import {createAshwood} from './scene-ashwood'
import {createMediterraneanTrees} from './scene-mediterranean'
import {createWinterFir} from './scene-winter-firs'
import {createMountainStrata} from './scene-strata'
import {getNaturalAssets,preloadNaturalAssets,naturalAssetsFailed,type NaturalAssets,type NaturalMesh} from './scene-nature-assets'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {LightingState} from './scene-lighting'
type Region='sea'|'plains'|'forest'|'mountain'
type AtlasCoords={width:number;height:number;bark?:THREE.Texture;barkHeight?:THREE.Texture;granite?:THREE.Texture;riverBank?:(x:number,y:number)=>number;shoreBank?:(x:number,y:number)=>number;freshwaterBank?:(x:number,y:number)=>number;roadDistance?:(x:number,y:number)=>number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>Region;climate?:(x:number,y:number)=>{dry:number;ash:number;cold:number};clearSurface?:(x:number,y:number)=>boolean;urbanGround?:(x:number,y:number)=>boolean;excluded:[number,number][]}
const mulberry=(seed:number)=>()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
const tau=2*Math.PI
// Compact natural silhouettes, not oversized game props. Alternate ragged
// needle tiers and vertex-muted leaf masses are shared by the instanced groves.
function pineGeometry(alpine=false){
 const positions:number[]=[],colors:number[]=[],indices:number[]=[],segments=14,seed=alpine?2.418:.631
 // A tapering trunk silhouette and individually irregular needle whorls.
 // The lower branches sag; narrower upper tiers catch light at different angles.
 const rings=alpine?[[.07,.038],[.16,.105],[.22,.055],[.31,.100],[.36,.053],[.45,.082],[.50,.044],[.60,.064],[.65,.032],[.76,.041],[.81,.018],[.96,.001]]:[[.07,.040],[.16,.173],[.205,.072],[.28,.159],[.329,.067],[.41,.137],[.455,.057],[.55,.099],[.59,.049],[.67,.075],[.73,.026],[.83,.037],[.89,.012],[.96,.001]]
 for(let j=0;j<rings.length;j++)for(let k=0;k<segments;k++){
   const [h,r]=rings[j],a=k*tau/segments+j*.33,spokes=.78+.18*Math.sin(k*2.69+j*.92+seed)+.11*Math.sin(k*4.2+j*1.7),rr=r*spokes;
   const asym=.022*Math.sin(h*4.6+seed),lz=h-(j%2?.002:.035)*Math.max(0,Math.sin(k*2.69+j*.92+seed));
   positions.push(Math.cos(a)*rr+asym,lz+Math.sin(k*2.87+j)*.013,Math.sin(a)*rr+.012*Math.sin(h*5+seed));
   const light=.56+j*.027+.10*Math.sin(k*2.6+j+seed);colors.push(light*.94,light*1.05,light*.84)
 }
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<segments;k++){const a=j*segments+k,b=j*segments+(k+1)%segments,c=a+segments,d=b+segments;indices.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
 return g
}
function deciduousGeometry(willow=false){
 // Same 300 triangle budget as the preceding crown: twelve irregular
 // twenty-triangle foliage volumes (240), plus fifteen folded outline
 // packets (60). A less spherical silhouette without another material,
 // instance, shadow draw, texture or model placement.
 const lobes:Array<[number,number,number,number,number,number]>=[
  [0,.43,0,.153,.210,.152],[-.121,.392,.006,.135,.107,.114],[.119,.473,.029,.139,.123,.112],
  [.018,.436,-.142,.122,.113,.134],[-.028,.388,.124,.139,.094,.123],
  [-.078,.574,-.034,.127,.136,.110],[.082,.609,.058,.105,.114,.129],
  [-.169,.495,-.048,.099,.092,.086],[.174,.421,-.054,.085,.068,.101],
  [.052,.558,-.126,.098,.084,.077],[-.059,.489,.173,.088,.074,.083],[.022,.707,.012,.071,.083,.069]
 ]
 const shaped=lobes.map(([cx,cy,cz,sx,sy,sz])=>(willow?[cx*1.20,.12+cy*.82,cz*1.13,sx*.90,sy*1.10,sz*.93]:[cx,cy,cz,sx,sy,sz]) as [number,number,number,number,number,number])
 const parts:THREE.BufferGeometry[]=shaped.map(([cx,cy,cz,sx,sy,sz],j)=>{
   // Organic folded branch shoulders and asymmetrical leaf masses. Slightly
   // flattened lower lobes support a loose, layered canopy, not round balls.
   const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position,colors:number[]=[],normals:number[]=[]
   const twist=.21*Math.sin(j*2.17+.46),ca=Math.cos(twist),sa=Math.sin(twist)
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.15*Math.sin(x*11+z*18+y*6+j*2.33)+.08*Math.sin(x*23-z*13+j*.91);
     const u=(x*sx*n)+.021*y*j/11,v=z*sz*n;
     p.setXYZ(i,cx+u*ca-v*sa,cy+y*sy*n+.010*Math.sin(x*12+z*10+j),cz+u*sa+v*ca)
     // Retain soft foliage shading with a small normal perturbation to give
     // the internal pocket / exposed shoulder contrast visible at zoom.
     const vx=x/sx+.58*Math.sin(y*4+z*7+j),vy=y/sy+.72*Math.sin(x*8+z*5+j),vz=z/sz+.58*Math.sin(x*5-y*6+j)
     const nx=vx*ca-vz*sa,nz=vx*sa+vz*ca,nn=Math.hypot(nx,vy,nz)||1;normals.push(nx/nn,vy/nn,nz/nn)
     const pocket=j===0?.86:.92+.08*Math.sin(j*2.43),l=(.50+.24*(cy/.75)+.17*y+.10*Math.sin(x*9+y*5+z*10+j))*pocket
     colors.push(l*.97,l*1.045,l*.84)
   }
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));return g
 })
 // Folded leaf packets occupy the same branch envelope as the previous
 // rounded lobes. Each packet has an imperfect contour and a raised fold;
 // packets break silhouette with short leaf-edge shapes, not billboards.
 const r=mulberry(willow?10483:72921)
 for(let i=0;i<15;i++){
   const j=1+i%11,[cx,cy,cz,sx,sy,sz]=shaped[j],a=Math.atan2(cz,cx)+(r()-.5)*1.28
   const radial=new THREE.Vector3(Math.cos(a),.18+(r()-.5)*.65,Math.sin(a)).normalize()
   const centre=new THREE.Vector3(cx+radial.x*sx*.79,cy+radial.y*sy*.68,cz+radial.z*sz*.79)
   const sideways=new THREE.Vector3(-Math.sin(a),.06,Math.cos(a)).normalize(),vertical=new THREE.Vector3().crossVectors(sideways,radial).normalize()
   const ww=.028+r()*.023,hh=(willow?.043:.032)+r()*.025
   const corners=[
    centre.clone().addScaledVector(sideways,-ww).addScaledVector(vertical,-hh*.41),
    centre.clone().addScaledVector(sideways,-ww*.16).addScaledVector(vertical,hh),
    centre.clone().addScaledVector(sideways,ww*.86).addScaledVector(vertical,hh*.28),
    centre.clone().addScaledVector(sideways,ww*.23).addScaledVector(vertical,-hh*.78),
    centre.clone().addScaledVector(radial,.013)
   ]
   const vertices:number[]=[],color:number[]=[],uv:number[]=[],uvp=[[0,.24],[.39,1],[1,.57],[.61,0],[.5,.5]],light=.60+cy*.20+r()*.17
   for(const k of [0,1,4,1,2,4,2,3,4,3,0,4]){
     const v=corners[k];vertices.push(THREE.MathUtils.clamp(v.x,-.303,.303),THREE.MathUtils.clamp(v.y,.20,.815),THREE.MathUtils.clamp(v.z,-.303,.303))
     const c=light*(k===4?1.075:k===1?1.025:.91);color.push(c*.95,c*1.06,c*.81);uv.push(...uvp[k])
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();parts.push(g)
 }
 const combined=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return combined
}

// High-detail crowns are real individual branch/foliage volumes rather than
// another large cone. The instanced near LOD shares matrices with the far
// crown, so switching resolution never changes where trees grow.
function branchCrown(kind:number){
 const rnd=mulberry(31071+kind*917),parts:THREE.BufferGeometry[]=[]
 const conifer=kind===0||kind===2,alpine=kind===2,willow=kind===3
 const add=(cx:number,cy:number,cz:number,sx:number,sy:number,sz:number,angle:number,brightness:number,detail=0)=>{
   const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,colors:number[]=[]
   const c=Math.cos(angle),sn=Math.sin(angle)
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),j=1+.155*Math.sin(x*11+z*15+y*7+cx*43)
     const u=x*sx*j,v=z*sz*j;p.setXYZ(i,cx+u*c-v*sn,cy+y*sy*j,cz+u*sn+v*c)
     const l=brightness*(.77+.23*(y*.5+.5))*(.90+.13*Math.sin(x*19+z*11+y*9));colors.push(l*.94,l*1.05,l*.84)}
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();parts.push(g)
 }
 if(conifer){
   for(let h=0;h<7;h++){const y=.18+h*.106,r=(alpine?.115:.182)*Math.pow(1-h/7,.85);for(let j=0;j<5;j++){const a=j*tau/5+h*1.26+(rnd()-.5)*.28,rr=r*(.85+rnd()*.25)
       add(Math.cos(a)*rr*.49,y-rnd()*.025,Math.sin(a)*rr*.49,rr*.70,.054+(1-h/7)*.032,rr*.31,a,.54+h*.037,0)
       add(Math.cos(a)*rr*.98,y-.027,Math.sin(a)*rr*.98,rr*.34,.034,rr*.19,a,.61+h*.034,0)
   }}
   add(0,.89,0,.033,.09,.031,0,.86,0)
 }else{
   for(let layer=0;layer<4;layer++){const y=.34+layer*.10,r=(willow?.23:.19)*Math.sin((layer+1)/5*Math.PI);for(let j=0;j<6;j++){const angle=j*tau/6+layer*1.7,rr=r*(.55+rnd()*.4)
       add(Math.cos(angle)*rr,y+(rnd()-.5)*.065,Math.sin(angle)*rr,.080+rnd()*.039,willow?.12:.09,.077+rnd()*.032,angle,.56+layer*.075,1)
   }}
   add(.02,.70,0,.095,.10,.093,0,.85,1)
 }
 const result=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return result
}
/** Detailed broadleaf crowns use layered individual leaf surfaces woven
 * into irregular clusters. They share the far-tree footprint / LOD matrices;
 * no billboard or separate world positions are introduced. */
function leafyBroadleaf(willow=false,packets=24){
 const r=mulberry(willow?69301:38521),p:number[]=[],c:number[]=[],idx:number[]=[],tau=Math.PI*2
 const addLeaf=(cx:number,cy:number,cz:number,a:number,b:number,l:number,w:number,tint:number)=>{
   const axis=new THREE.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)),side=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),normal=new THREE.Vector3().crossVectors(axis,side).normalize(),o=new THREE.Vector3(cx,cy,cz),n=p.length/3
   const points=[o.clone().addScaledVector(axis,-l*.5),o.clone().addScaledVector(side,w*.53),o.clone().addScaledVector(axis,l*.5),o.clone().addScaledVector(side,-w*.53),o.clone().addScaledVector(normal,w*.17)]
   points.forEach((v,j)=>{p.push(v.x,v.y,v.z);let f=tint*(j===4?1.06:.95);c.push(f*.96,f*1.04,f*.84)});idx.push(n,n+1,n+4,n+1,n+2,n+4,n+2,n+3,n+4,n+3,n,n+4)
 }
 // Outer branch clusters have leaf-distributed volume instead of octahedral
 // foliage lumps. Inner leaves are shaded and smaller, upper leaves catch sun.
 for(let level=0;level<5;level++){
  const h=.31+level*.103,rad=(willow?.22:.19)*Math.sin((level+.86)/5.9*Math.PI),branches=level===4?4:6
  for(let j=0;j<branches;j++){
   const a=j*tau/branches+level*1.8+r()*.25,d=rad*(.66+r()*.44),x=Math.cos(a)*d,z=Math.sin(a)*d,y=h+(r()-.5)*.08
   for(let k=0;k<packets;k++){
    let u=r()*tau,vertical=(r()-.5)*2,edge=Math.sqrt(1-vertical*vertical),rr=.026+r()*.049,xx=x+Math.cos(u)*edge*rr,zz=z+Math.sin(u)*edge*rr,yy=y+vertical*rr*(willow?1.7:1.0)
    const l=.029+r()*.048,w=l*(willow?.31:.61);addLeaf(xx,yy,zz,u+r()*.8,(r()-.5)*1.6,l,w,.53+level*.065+r()*.22)
   }
  }
 }
 // Crown heart: low-poly soft interior preserves opaque shade and avoids
 // a hollow wire-frame when silhouetted against the sea.
 const inner=deciduousGeometry(willow),ip=inner.attributes.position,ic=inner.attributes.color
 for(let i=0;i<ip.count;i++){ip.setXYZ(i,ip.getX(i)*.67,.09+ip.getY(i)*.84,ip.getZ(i)*.67);ic.setXYZ(i,ic.getX(i)*.82,ic.getY(i)*.85,ic.getZ(i)*.83)}inner.computeVertexNormals()
 const leaves=new THREE.BufferGeometry();leaves.setAttribute('position',new THREE.Float32BufferAttribute(p,3));leaves.setAttribute('color',new THREE.Float32BufferAttribute(c,3));leaves.setIndex(idx);leaves.computeVertexNormals()
 inner.deleteAttribute('uv');const expanded=leaves.toNonIndexed(),merged=mergeGeometries([inner,expanded])!;leaves.dispose();inner.dispose();expanded.dispose();return merged
}
function detailedStem(kind:number){
 const conifer=kind===0||kind===2,alpine=kind===2,willow=kind===3,r=mulberry(4286+kind*941),parts:THREE.BufferGeometry[]=[]
 const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
 const beam=(a:THREE.Vector3,b:THREE.Vector3,base:number,tip:number)=>{
  const d=b.clone().sub(a),g=new THREE.CylinderGeometry(tip,base,d.length(),5,1,true);
  const q=new THREE.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize());g.applyQuaternion(q);g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);parts.push(g)
 }
 const apex=conifer?.91:willow?.62:.70
 let last=v(0,-.018,0)
 for(let i=1;i<=6;i++){const t=i/6,point=v(.014*Math.sin(t*2.7+kind),t*apex,.012*Math.sin(t*4.1+kind));beam(last,point,.030*(1-(i-1)/6)*.86+.004,.030*(1-t)*.86+.004);last=point}
 for(let j=0;j<5;j++){const a=j*tau/5+r()*.46;beam(v(Math.cos(a)*.047,.002,Math.sin(a)*.047),v(0,.091,0),.007,.013)}
 if(conifer){
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
   const t=i/5,y=.17+i*.126,a=j*tau/4+i*.97+r()*.20,len=(alpine?.088:.145)*Math.pow(1-t,.95)
   const start=v(.014*Math.sin(y*3.1+kind),y,.012*Math.sin(y*4.5+kind)),joint=v(Math.cos(a)*len*.42,y+.008,Math.sin(a)*len*.42),end=v(Math.cos(a)*len,y-.025,Math.sin(a)*len)
   beam(start,joint,.009*(1-t*.6),.005*(1-t*.5));beam(joint,end,.005*(1-t*.5),.0020)
   const side=j%2===0?-1:1;beam(joint,v(Math.cos(a+side*.44)*len*.81,y+.028,Math.sin(a+side*.44)*len*.81),.004,.0016)
  }
 }else{
  for(let j=0;j<7;j++){const a=j*tau/7+r()*.45,y=.27+r()*.13,len=.12+r()*.08
   const start=v(0,y,0),joint=v(Math.cos(a)*len*.5,y+.12,Math.sin(a)*len*.5),end=v(Math.cos(a)*len,y+(willow?.09:.24),Math.sin(a)*len)
   beam(start,joint,.016,.009);beam(joint,end,.009,.0032)
   for(const side of [-1,1])beam(joint,v(Math.cos(a+side*.65)*len*.86,y+(willow?.12:.21),Math.sin(a+side*.65)*len*.86),.006,.002)
  }
 }
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());return g
}
function canopyShadow(){
 const n=48,data=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const r=Math.hypot((i/(n-1)-.5)*2,(j/(n-1)-.5)*2),k=(j*n+i)*4
   data[k]=12;data[k+1]=21;data[k+2]=17;data[k+3]=Math.round(Math.pow(Math.max(0,1-r),1.65)*210)
 }
 const tex=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);tex.needsUpdate=true;tex.colorSpace=THREE.SRGBColorSpace;return tex
}
function mistTexture(){
 const n=96,data=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i/(n-1)-.5)*2,y=(j/(n-1)-.5)*2,r=Math.hypot(x,y)
   const v=.53+Math.sin(7*x+3*y)*.17+Math.sin(11*y-2*x)*.14+Math.sin(16*x+15*y)*.10
   const k=(i+j*n)*4;data[k]=208;data[k+1]=220;data[k+2]=214;data[k+3]=Math.round(Math.max(0,1-r)**2*Math.max(0,v)*255)
 }
 const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.needsUpdate=true;t.colorSpace=THREE.SRGBColorSpace;return t
}

type Tree={x:number;y:number;scale:number;angle:number;kind:number;tint:THREE.Color}
export function createEcology(coords:AtlasCoords){
 const vegetation=new THREE.Group(),mist=new THREE.Group(),outcrops=new THREE.Group();outcrops.name='Small natural rock outcrops aligned to the relief';vegetation.name='Dense instanced natural woodland';mist.name='Fine drifting terrain haze'
 const strata=createMountainStrata(coords);outcrops.add(strata.group);const honar=createHonarVegetation(coords);vegetation.add(honar.group)
 const rng=mulberry(149213),wx=(x:number)=>(x-.5)*coords.width,wz=(y:number)=>(y-.5)*coords.height
 const gx=800,gz=Math.round(gx*coords.height/coords.width)
 const surface=(x:number,y:number)=>{
   const xx=THREE.MathUtils.clamp(x,0,1)*gx,zz=THREE.MathUtils.clamp(y,0,1)*gz,i=Math.min(gx-1,Math.floor(xx)),j=Math.min(gz-1,Math.floor(zz)),u=xx-i,v=zz-j
   const a=coords.elevation(i/gx,j/gz),b=coords.elevation(i/gx,(j+1)/gz),e=coords.elevation((i+1)/gx,j/gz),c=coords.elevation((i+1)/gx,(j+1)/gz)
   const coarse=u+v<=1?a+(e-a)*u+(b-a)*v:c+(b-c)*(1-u)+(e-c)*(1-v);return Math.min(coarse,coords.elevation(x,y))
 }
 const palettes=[['#456343','#4a6243','#39563c','#57734a','#416448'],['#61764a','#4e6c43','#6b8150','#465c3e','#818b58'],['#395448','#3c6554','#476459','#506d5e','#607971'],['#63794a','#7f905e','#566f45','#71835f','#526746'],['#465a37','#526440','#4a5c3a','#40563a','#68784a'],['#838954','#8b9159','#6d8056','#a1a468','#7e885b']]
 const gridsX=650,gridsY=Math.round(gridsX*coords.height/coords.width)
 const treeGroups=new Map<string,Tree[]>(),dummy=new THREE.Object3D(),tileCountX=12,tileCountY=7
 let treeCount=0,mediterraneanTotal=0,winterFirTotal=0,alpineFirTotal=0,alpineExcluded=0
 const metronus={x:.1920838183934808,y:.6696329254727474};const warmDistance=(x:number,y:number)=>Math.hypot((x-metronus.x)*coords.width,(y-metronus.y)*coords.height)
 const warmKind=(x:number,y:number)=>Math.sin(x*1639+y*977)>.33?4:5
 // Stratified fine-scale canopy, with correlated gaps and variation rather
 // than regular rows. The source forest mask, plus only sparse local lowland
 // copses, determines where trees can occur. Settlements remain clear.
 for(let j=1;j<gridsY-1;j++)for(let i=1;i<gridsX-1;i++){
   const x=(i+.08+rng()*.84)/gridsX,y=(j+.08+rng()*.84)/gridsY
   const region=coords.region(x,y);if(region==='sea')continue
   const clusters=(Math.sin(x*147+Math.cos(y*102)*2.1)+Math.sin(y*121+x*41)+Math.sin(x*317-y*217))*.17+.5
   const alt=coords.elevation(x,y),climate=coords.climate?.(x,y)??{dry:0,ash:0,cold:0}
   // Break hard source-mask boundaries into a natural patchwork of thinner edge canopy.
   let surround=0
   for(let k=0;k<6;k++){const a=k*tau/6,dx=.006*Math.cos(a),dy=.010*Math.sin(a);if(coords.region(x+dx,y+dy)==='forest')surround++}
   const edge=surround/6
   const density=region==='forest'?(.34+.59*edge)*(.73+.37*clusters):region==='plains'?.012+.055*Math.max(0,clusters-.40)+.16*edge*edge:alt<1.65?.045+.11*edge:.006
   if(isHonarArid(x,y,climate))continue
   const climaticDensity=density*(1-climate.ash*.91)*(1-climate.dry*.48)*(1-climate.cold*.64)
   if(rng()>climaticDensity||alt>2.35||coords.clearSurface?.(x,y)||coords.urbanGround?.(x,y))continue
   if(coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.48))continue
   const coldWood=y<.38||region==='mountain'||alt>1.05;const conifer=rng()<(coldWood?.90:.53);const baseKind=conifer?(coldWood||rng()<.42?2:0):(rng()<.28?3:1);let kind=warmDistance(x,y)<3.7&&alt<1.6&&climate.ash<.23&&climate.cold<.28?warmKind(x,y):baseKind
   let scale=(.20+rng()*.22)*(region==='forest'?1:.82)*(1-.39*climate.dry-.18*climate.cold);const angle=rng()*tau
   const tint=new THREE.Color(palettes[kind][Math.floor(rng()*palettes[kind].length)])
   tint.lerp(new THREE.Color('#83804b'),climate.dry*.48).lerp(new THREE.Color('#707464'),climate.ash*.72).lerp(new THREE.Color('#9cae9f'),climate.cold*.48)
   const slope=region==='mountain'?Math.hypot((coords.elevation(x+.00055,y)-coords.elevation(x-.00055,y))/(.0011*coords.width),(coords.elevation(x,y+.00055)-coords.elevation(x,y-.00055))/(.0011*coords.height)):0
   // Snow-covered forests use the native winter fir silhouette. Above the
   // local treeline, steep bare rock and snow replace random broadleaf trees.
   if(region==='mountain'&&(slope>.91||alt>1.72+.37*(1-climate.cold))){alpineExcluded++;continue}
   const alpine=climate.dry<.35&&climate.ash<.27&&(climate.cold>.47||region==='mountain'&&climate.cold>.20&&alt>1.15)
   if(alpine){kind=6;scale*=region==='mountain'?1-.23*THREE.MathUtils.smoothstep(alt,.80,1.75):1;tint.set('#ebf0eb').lerp(new THREE.Color('#bbc9c5'),.25+.15*THREE.MathUtils.smoothstep(alt,0,2));alpineFirTotal++}
   else if(region==='mountain'&&alt>1.12){kind=2;scale*=.78;tint.lerp(new THREE.Color('#7f8b76'),.36)}
   const tx=Math.floor(x*tileCountX),ty=Math.floor(y*tileCountY),key=tx+','+ty+','+kind+(alpine?',1':'')
   const batch=treeGroups.get(key)??[];batch.push({x,y,scale,angle,kind,tint});treeGroups.set(key,batch);treeCount++;if(kind===4||kind===5)mediterraneanTotal++
 }
 // Controlled, local lowland groves interpret the olive/cypress hills of
 // the source painting without adding forests to the rest of the continent.
 const groveRng=mulberry(271381),localOccupied=[...treeGroups.values()].flat().filter(t=>warmDistance(t.x,t.y)<4.4)
 for(let j=0;j<540&&mediterraneanTotal<205;j++){
  const a=groveRng()*tau,rad=1.55+groveRng()*2.45,x=metronus.x+Math.cos(a)*rad/coords.width,y=metronus.y+Math.sin(a)*rad/coords.height
  if(coords.region(x,y)==='sea'||coords.elevation(x,y)>1.6||coords.clearSurface?.(x,y)||coords.urbanGround?.(x,y))continue
  const climate=coords.climate?.(x,y)??{dry:0,ash:0,cold:0};if(climate.cold>.28||climate.ash>.23||isHonarArid(x,y,climate))continue
  if(coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.48)||localOccupied.some(t=>Math.hypot((x-t.x)*coords.width,(y-t.y)*coords.height)<.13))continue
  const patch=.5+.5*Math.sin(rad*5.2+Math.sin(a*3.1)*1.8);if(groveRng()>.50+patch*.38)continue
  const kind=warmKind(x,y),scale=(kind===4?.33:.25)+groveRng()*.13,angle=groveRng()*tau,tint=new THREE.Color(palettes[kind][Math.floor(groveRng()*palettes[kind].length)])
  const tree={x,y,scale,angle,kind,tint},key=Math.floor(x*tileCountX)+','+Math.floor(y*tileCountY)+','+kind,batch=treeGroups.get(key)??[];batch.push(tree);treeGroups.set(key,batch);localOccupied.push(tree);treeCount++;mediterraneanTotal++
 }
 // Small regional stands of snow-laden firs interpret the original Karve
 // painting. Only terrain that already belongs to the canonical land mask
 // can receive trees; urban clearances, roads and slopes remain excluded.
 const winterRng=mulberry(491725),karve={x:.47701,y:.22608},winterRadius=(x:number,y:number)=>Math.hypot((x-karve.x)*coords.width,(y-karve.y)*coords.height)
 const winterOccupied=[...treeGroups.values()].flat().filter(t=>winterRadius(t.x,t.y)<4.6)
 for(let j=0;j<900&&winterFirTotal<100;j++){
  const a=winterRng()*tau,rad=1.7+winterRng()*2.4,x=karve.x+Math.cos(a)*rad/coords.width,y=karve.y+Math.sin(a)*rad/coords.height
  if(coords.region(x,y)==='sea'||(coords.shoreBank?.(x,y)??1)<.055||coords.elevation(x,y)>1.95||coords.clearSurface?.(x,y)||coords.urbanGround?.(x,y)||coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.57))continue
  if(winterOccupied.some(t=>Math.hypot((x-t.x)*coords.width,(y-t.y)*coords.height)<.15))continue
  const patch=.5+.5*Math.sin(rad*5.5+Math.sin(a*4.3)*2.4);if(winterRng()>.40+patch*.40)continue
  const tree={x,y,scale:.30+winterRng()*.24,angle:winterRng()*tau,kind:6,tint:new THREE.Color('#ffffff').lerp(new THREE.Color('#d7e1dc'),winterRng()*.27)}
  const key=Math.floor(x*tileCountX)+','+Math.floor(y*tileCountY)+',6',batch=treeGroups.get(key)??[];batch.push(tree);treeGroups.set(key,batch);winterOccupied.push(tree);treeCount++;winterFirTotal++
 }
 // Helziver is explicitly described as lying among cold hills and forests.
 // Add small sheltered spruce stands only on suitable mapped land, never on
 // steep cliffs, city footprints, road or river corridors, or open coastline.
 const helziver={x:.589930151338766,y:.22080088987764182},helziverRng=mulberry(717361);
 const helzRadius=(x:number,y:number)=>Math.hypot((x-helziver.x)*coords.width,(y-helziver.y)*coords.height);
 const helzOccupied=[...treeGroups.values()].flat().filter(t=>helzRadius(t.x,t.y)<4.2);
 let helziverFirTotal=0,maxHelzSlope=0;
 for(let j=0;j<2200&&helziverFirTotal<112;j++){
  const a=helziverRng()*tau,rad=.94+Math.pow(helziverRng(),1.18)*2.43,x=helziver.x+Math.cos(a)*rad/coords.width,y=helziver.y+Math.sin(a)*rad/coords.height;
  const region=coords.region(x,y),alt=coords.elevation(x,y),climate=coords.climate?.(x,y)??{dry:0,ash:0,cold:0};
  if(region==='sea'||climate.cold<.26||climate.ash>.28||alt>1.82||(coords.shoreBank?.(x,y)??1)<.065||coords.clearSurface?.(x,y)||coords.urbanGround?.(x,y))continue;
  if(coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.75))continue;
  const step=.072,dx=step/coords.width,dz=step/coords.height;
  const slope=Math.hypot((coords.elevation(x+dx,y)-coords.elevation(x-dx,y))/(step*2),(coords.elevation(x,y+dz)-coords.elevation(x,y-dz))/(step*2));
  if(slope>.74)continue;
  if(helzOccupied.some(t=>Math.hypot((x-t.x)*coords.width,(y-t.y)*coords.height)<.15))continue;
  const clustered=.5+.5*Math.sin(rad*5.4+Math.sin(a*3.7)*2.1);
  if(helziverRng()>.36+clustered*.53)continue;
  const size=(.25+helziverRng()*.24)*(1-.24*THREE.MathUtils.smoothstep(alt,.95,1.75)),tree={x,y,scale:size,angle:helziverRng()*tau,kind:6,tint:new THREE.Color('#e7efea').lerp(new THREE.Color('#a9c0b7'),helziverRng()*.46)};
  const key=Math.floor(x*tileCountX)+','+Math.floor(y*tileCountY)+',6,2,'+((Math.floor(x*35771+y*21649))%3),batch=treeGroups.get(key)??[];batch.push(tree);treeGroups.set(key,batch);helzOccupied.push(tree);treeCount++;helziverFirTotal++;maxHelzSlope=Math.max(maxHelzSlope,slope)
 }
 const winterFir=createWinterFir()
 const mediterranean=createMediterraneanTrees()
 const leafGeos=[pineGeometry(),deciduousGeometry(),pineGeometry(true),deciduousGeometry(true),...mediterranean.map(t=>t.far),winterFir.far],nearLeafGeos=[branchCrown(0),leafyBroadleaf(false),branchCrown(2),leafyBroadleaf(true),...mediterranean.map(t=>t.near),winterFir.near],nearStemGeos=[...[0,1,2,3].map(detailedStem),...mediterranean.map(t=>t.detailStem),detailedStem(2)],stemGeo=new THREE.CylinderGeometry(.015,.024,.23,5);stemGeo.translate(0,.115,0)
 // Intermediate crowns retain layered leaf silhouettes outside the close-detail zone.
 const mediumLeafGeos=[leafyBroadleaf(false,10),leafyBroadleaf(true,10)]
 const farStems=[stemGeo,stemGeo,stemGeo,stemGeo,...mediterranean.map(t=>t.stem),winterFir.stem]
 const canopyTexture=canopyShadow(),canopyGeo=new THREE.PlaneGeometry(.75,.75);canopyGeo.rotateX(-Math.PI/2)
 const depthProxyMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.FrontSide});
 const canopyMat=new THREE.MeshBasicMaterial({map:canopyTexture,transparent:true,opacity:.52,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const leafMaterial=new THREE.MeshStandardMaterial({color:'#b9c7a0',roughness:1,metalness:0,vertexColors:true,side:THREE.DoubleSide})
 const trunkMaterial=new THREE.MeshStandardMaterial({color:coords.bark?'#b19e82':'#61553c',map:coords.bark??null,bumpMap:coords.barkHeight??coords.bark??null,bumpScale:coords.bark?.004:0,roughness:1,flatShading:false})
 const wind={value:0}
 leafMaterial.onBeforeCompile=shader=>{
   shader.uniforms.windTime=wind;shader.vertexShader='uniform float windTime; varying vec3 wendCanopyPosition;\n'+shader.vertexShader
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    wendCanopyPosition=position;
    #ifdef USE_INSTANCING
      float seed=instanceMatrix[3].x*.23+instanceMatrix[3].z*.39;
      transformed.x+=sin(windTime*.84+seed)*.025*pow(max(0.,position.y),1.7);
      transformed.z+=cos(windTime*.75+seed)*.015*pow(max(0.,position.y),1.7);
    #endif`)
   shader.fragmentShader=`varying vec3 wendCanopyPosition;
   float wendLeafHash(vec3 x){return fract(sin(dot(x,vec3(127.1,311.7,74.7)))*43758.5453);}
   float wendLeafNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(wendLeafHash(i),wendLeafHash(i+vec3(1,0,0)),f.x),mix(wendLeafHash(i+vec3(0,1,0)),wendLeafHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(wendLeafHash(i+vec3(0,0,1)),wendLeafHash(i+vec3(1,0,1)),f.x),mix(wendLeafHash(i+vec3(0,1,1)),wendLeafHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 p=wendCanopyPosition;
   float detailFactor=1.-smoothstep(.009,.029,length(fwidth(p)));
   float clusters=wendLeafNoise(p*37.)-.5;
   float needles=wendLeafNoise(p*114.)-.5;
   diffuseColor.rgb *= 1. + detailFactor*(clusters*.24+needles*.13);
   diffuseColor.rgb *= mix(vec3(.78,.83,.79),vec3(1.06,1.03,.94),smoothstep(.08,.92,p.y));
   `);
 }
 const winterMaterial=leafMaterial.clone();winterMaterial.color.set('#ffffff');winterMaterial.onBeforeCompile=leafMaterial.onBeforeCompile;
 const batches:{mesh:THREE.InstancedMesh;trunk:THREE.InstancedMesh;shadow:THREE.InstancedMesh;cx:number;cy:number;total:number;kind:number;alpine:boolean;helziver:boolean;variant:number;near:boolean;mediumProxy?:boolean;trunkDetail:boolean;scanned:boolean;scanTier?:number;colors:THREE.Color[];positions:THREE.Vector3[];original:Float32Array;originalShadows:Float32Array;indices:number[]|null;selectionStamp:string;matrixStamp:string;twig?:THREE.InstancedMesh;depthProxy?:THREE.InstancedMesh}[]=[]
 for(const [key,trees] of treeGroups){
   const [tx,ty,kind]=key.split(',').map(Number),isHelziver=key.split(',')[3]==='2',batchRand=isHelziver?helziverRng:rng
   // Deterministic instance order allows an even density reduction at far zoom.
   for(let i=trees.length-1;i>0;i--){const j=Math.floor(batchRand()*(i+1));[trees[i],trees[j]]=[trees[j],trees[i]]}
   const crown=new THREE.InstancedMesh(leafGeos[kind],kind===6?winterMaterial:leafMaterial,trees.length),trunk=new THREE.InstancedMesh(farStems[kind],trunkMaterial,trees.length),shadow=new THREE.InstancedMesh(canopyGeo,canopyMat,trees.length)
   trees.forEach((tree,k)=>{
     dummy.position.set(wx(tree.x),surface(tree.x,tree.y)+.005,wz(tree.y))
     dummy.rotation.set(0,tree.angle,0);dummy.scale.set(tree.scale*(.9+batchRand()*.2),tree.scale,tree.scale*(.9+batchRand()*.2));dummy.updateMatrix()
     crown.setMatrixAt(k,dummy.matrix);trunk.setMatrixAt(k,dummy.matrix);crown.setColorAt(k,tree.tint)
     const delta=.045,dx=delta/coords.width,dz=delta/coords.height
     const slopeX=(coords.elevation(tree.x+dx,tree.y)-coords.elevation(tree.x-dx,tree.y))/(delta*2),slopeZ=(coords.elevation(tree.x,tree.y+dz)-coords.elevation(tree.x,tree.y-dz))/(delta*2)
     dummy.position.y=surface(tree.x,tree.y)+.028
     dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-slopeX,1,-slopeZ).normalize());dummy.scale.set(tree.scale,tree.scale,tree.scale);dummy.updateMatrix();shadow.setMatrixAt(k,dummy.matrix)
   })
   crown.instanceMatrix.needsUpdate=true;trunk.instanceMatrix.needsUpdate=true;shadow.instanceMatrix.needsUpdate=true;crown.computeBoundingSphere();trunk.computeBoundingSphere();shadow.computeBoundingSphere();vegetation.add(shadow,crown,trunk)
   batches.push({mesh:crown,trunk,shadow,cx:(tx+.5)/tileCountX,cy:(ty+.5)/tileCountY,total:trees.length,kind,alpine:key.split(',')[3]==='1',helziver:isHelziver,variant:Number(key.split(',')[4]??((tx*23+ty*17+kind)%3)),near:false,trunkDetail:false,scanned:false,colors:trees.map(t=>t.tint),positions:trees.map(t=>new THREE.Vector3(wx(t.x),surface(t.x,t.y)+t.scale*.46,wz(t.y))),original:new Float32Array(crown.instanceMatrix.array),originalShadows:new Float32Array(shadow.instanceMatrix.array),indices:null,selectionStamp:'',matrixStamp:''})
 }
 // Use the real mesh's lowest surface and the local terrain normal. Earlier
 // scan LODs reused flat slab matrices despite having a different origin,
 // producing warm floating "nuggets" on the cold slopes. Fit each LOD on
 // its actual geometry, with a small embedded contact zone.
 const rockFootprints=new WeakMap<THREE.BufferGeometry,THREE.Vector3[]>(),rockUp=new THREE.Vector3(),rockY=new THREE.Vector3(0,1,0),rockTurn=new THREE.Quaternion(),contactV=new THREE.Vector3()
 let rockContactMaxGap=0,rockContactSamples=0
 function footprint(g:THREE.BufferGeometry){const old=rockFootprints.get(g);if(old)return old;g.computeBoundingBox();const b=g.boundingBox!,a=g.attributes.position,cut=b.min.y+(b.max.y-b.min.y)*.18,all:THREE.Vector3[]=[];for(let i=0;i<a.count;i++)if(a.getY(i)<=cut)all.push(new THREE.Vector3(a.getX(i),a.getY(i),a.getZ(i)));const list=all.length>40?Array.from({length:40},(_,i)=>all[Math.floor(i*all.length/40)]):all;if(!list.length)list.push(new THREE.Vector3(0,b.min.y,0));rockFootprints.set(g,list);return list}
 function fitRock(g:THREE.BufferGeometry,x:number,y:number,sx:number,sy:number,sz:number,angle:number){
   const step=Math.max(.055,Math.min(.15,Math.max(sx,sz)*.55)),dx=step/coords.width,dz=step/coords.height,slx=(coords.elevation(x+dx,y)-coords.elevation(x-dx,y))/(2*step),slz=(coords.elevation(x,y+dz)-coords.elevation(x,y-dz))/(2*step)
   rockUp.set(-slx,1,-slz).normalize();const tilt=Math.acos(THREE.MathUtils.clamp(rockUp.y,-1,1));if(tilt>.93){const h=Math.hypot(rockUp.x,rockUp.z)||1;rockUp.set(rockUp.x/h*Math.sin(.93),Math.cos(.93),rockUp.z/h*Math.sin(.93))}
   dummy.quaternion.setFromUnitVectors(rockY,rockUp).multiply(rockTurn.setFromAxisAngle(rockY,angle));dummy.scale.set(sx,sy,sz);const samples=footprint(g);dummy.position.set(wx(x),surface(x,y),wz(y));dummy.updateMatrix()
   const gaps=samples.map(v=>{contactV.copy(v).applyMatrix4(dummy.matrix);return contactV.y-surface(contactV.x/coords.width+.5,contactV.z/coords.height+.5)}).sort((a,b)=>a-b)
   // Embed the median lower surface, and guarantee at least one grounded
   // contact. This prevents detached rocks on steep, fine-tiled slopes.
   const correction=gaps[Math.floor(gaps.length*.64)]+Math.max(.002,sy*.075);dummy.position.y-=correction;dummy.updateMatrix()
   rockContactMaxGap=Math.max(rockContactMaxGap,gaps[0]-correction);rockContactSamples++
 }
 const climateRockMaterials=new Map<string,THREE.MeshStandardMaterial>()
 function rockMaterial(source:NaturalMesh,variant:number,mode:number){
   if(!mode)return source.material;const key=variant+':'+mode,existing=climateRockMaterials.get(key);if(existing)return existing
   const mat=source.material.clone();const snow=mode===1
   mat.onBeforeCompile=shader=>{shader.vertexShader='varying float rockSnowMask;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockSnowMask=smoothstep(.10,.58,normal.y)*smoothstep(.12,.40,position.y);');shader.fragmentShader='varying float rockSnowMask;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float rockLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(rockLuma*.93,rockLuma,rockLuma*1.06),.87);'+(snow?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.73,.77),rockSnowMask*.77);':'diffuseColor.rgb*=vec3(.74,.77,.80);'))};mat.customProgramCacheKey=()=>snow?'wend-scanned-rock-snow':'wend-scanned-rock-ash';climateRockMaterials.set(key,mat);return mat
 } // Deterministic sparse rock fragments in the lower mountain flanks.
 const rockRng=mulberry(631974),rocks:{x:number;y:number;s:number;tint:THREE.Color;mode:number}[]=[]
 for(let j=1;j<160;j++)for(let i=1;i<300;i++){
   if(rockRng()>.075)continue
   const x=(i+rockRng())/300,y=(j+rockRng())/160
   if(coords.region(x,y)!=='mountain'||coords.clearSurface?.(x,y)||coords.elevation(x,y)>3.45||coords.urbanGround?.(x,y)||coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.7))continue
   const c=coords.climate?.(x,y)??{dry:0,ash:0,cold:0}
   const tint=new THREE.Color('#777d76').lerp(new THREE.Color('#9a8768'),c.dry*.75).lerp(new THREE.Color('#554b47'),c.ash*.7)
   tint.multiplyScalar(.82+rockRng()*.34)
   if(Math.abs(coords.elevation(x+.001,y)-coords.elevation(x-.001,y))>.25)continue
   const mode=c.cold>.25||coords.elevation(x,y)>2.35?1:c.ash>.35?2:0;if(mode===1)tint.lerp(new THREE.Color('#b3bcc0'),.72);rocks.push({x,y,s:.040+rockRng()*.085,tint,mode})
 }
 const rockGeo=new THREE.IcosahedronGeometry(1,1),rockPos=rockGeo.attributes.position
 for(let i=0;i<rockPos.count;i++){
   const x=rockPos.getX(i),y=rockPos.getY(i),z=rockPos.getZ(i),n=.85+.14*Math.sin(x*7+y*11+z*13)
   rockPos.setXYZ(i,x*n,(y+.33)*.65*n,z*n)
 }
 rockGeo.computeVertexNormals()
 const rockMat=new THREE.MeshStandardMaterial({color:'#d1ccc1',roughness:1,flatShading:true})
 const rockMesh=new THREE.InstancedMesh(rockGeo,rockMat,rocks.length)
 rocks.forEach((r,i)=>{fitRock(rockGeo,r.x,r.y,r.s,r.s*.82,r.s*.83,rockRng()*tau);rockMesh.setMatrixAt(i,dummy.matrix);rockMesh.setColorAt(i,r.tint)})
 rockMesh.instanceMatrix.needsUpdate=true;rockMesh.computeBoundingSphere();outcrops.add(rockMesh)
 // Angular scree shelves and fractured slabs emerging from the existing
 // mountain slope at near scales. They are illustrative rock detail, never
 // extra hills, locations or waterways; positions come from source elevation.
 const cragGeo=new THREE.IcosahedronGeometry(1,1),cp=cragGeo.attributes.position,cc:number[]=[]
 for(let i=0;i<cp.count;i++){
   const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),j=1+.19*Math.sin(x*7.3+z*13.2+y*9.1)
   const bands=Math.sin(y*10+x*1.9+z*3.4),h=Math.max(-.55,y+.045*Math.sign(bands))
   cp.setXYZ(i,x*j,h*.74,z*j);const shade=.88+.11*y+.03*bands;cc.push(shade,shade*.99,shade*.98)
 }
 cragGeo.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));cragGeo.computeVertexNormals()
 const cragMat=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,flatShading:false,vertexColors:true})
 const cragGroups=new Map<string,{x:number;y:number;sz:number;angle:number;color:THREE.Color;mode:number}[]>(),rr=mulberry(113261)
 for(let j=1;j<235;j++)for(let i=1;i<440;i++){
  if(rr()>.09)continue;const x=(i+rr())/440,y=(j+rr())/235,alt=coords.elevation(x,y)
  if(alt<.75||alt>3.65||coords.region(x,y)!=='mountain'||coords.clearSurface?.(x,y)||coords.urbanGround?.(x,y)||coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.85))continue
  const dx=(coords.elevation(x+.001,y)-coords.elevation(x-.001,y))/(.002*coords.width),dy=(coords.elevation(x,y+.001)-coords.elevation(x,y-.001))/(.002*coords.height),slope=Math.hypot(dx,dy)
  if(slope<.24||slope>2.8)continue
  const climate=coords.climate?.(x,y)??{dry:0,ash:0,cold:0},color=new THREE.Color('#9c9f97').lerp(new THREE.Color('#b39a7c'),climate.dry*.64).lerp(new THREE.Color('#7d7c78'),climate.ash*.67).lerp(new THREE.Color('#c5c7c3'),THREE.MathUtils.smoothstep(alt,1.8,3.0)*.55)
  const mode=climate.cold>.25||alt>2.35?1:climate.ash>.35?2:0;const key=Math.floor(x*12)+','+Math.floor(y*7)+','+mode,group=cragGroups.get(key)??[];group.push({x,y,mode,sz:.035+rr()*.075+Math.min(.02,slope*.011),angle:Math.atan2(dx,dy)+.72+(rr()-.5)*.65,color:color.lerp(new THREE.Color(mode===1?'#c8cdd0':mode===2?'#706c68':'#9e9a8f'),mode?.46:.08).multiplyScalar(.91+rr()*.16)});cragGroups.set(key,group)
 }
 const cragBatches:{mesh:THREE.InstancedMesh;cx:number;cy:number;mode:number;placements:{x:number;y:number;sz:number;angle:number;color:THREE.Color;mode:number}[];native:Float32Array;scan?:Float32Array;scanned?:boolean}[]=[]
 for(const [key,group] of cragGroups){const [tx,ty,mode]=key.split(',').map(Number),mesh=new THREE.InstancedMesh(cragGeo,cragMat,group.length);group.forEach((c,i)=>{fitRock(cragGeo,c.x,c.y,c.sz*1.25,c.sz*.53,c.sz*.52,c.angle);mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,c.color)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.visible=false;outcrops.add(mesh);cragBatches.push({mesh,cx:(tx+.5)/12,cy:(ty+.5)/7,mode,placements:group,native:new Float32Array(mesh.instanceMatrix.array)})}
 // Tiny actual 3D reeds, riparian bushes and pebble beds follow the
 // registered waterways/coastal mask. The clumps use true angled blades
 // and sit on terrain, rather than being painted onto water or the map.
 const reedP:number[]=[],reedC:number[]=[],reedRng=mulberry(51719),reedN=10
 for(let blade=0;blade<reedN;blade++){const a=blade*tau/reedN+(reedRng()-.5)*.51,l=.08+reedRng()*.12,w=.006+reedRng()*.006,r=.025+reedRng()*.028
  const b0=new THREE.Vector3(Math.cos(a)*r*.28,0,Math.sin(a)*r*.28),mid=new THREE.Vector3(Math.cos(a)*r*.72,l*.53,Math.sin(a)*r*.72),tip=new THREE.Vector3(Math.cos(a)*r*1.8,l,Math.sin(a)*r*1.8),side=new THREE.Vector3(-Math.sin(a)*w,0,Math.cos(a)*w)
  const a1=b0.clone().add(side),a2=b0.clone().sub(side),b1=mid.clone().addScaledVector(side,.7),b2=mid.clone().addScaledVector(side,-.7)
  for(const [v,h]of [[a1,.54],[a2,.54],[b1,.76],[a2,.54],[b2,.74],[b1,.76],[b1,.76],[b2,.74],[tip,.97]] as [THREE.Vector3,number][]){reedP.push(v.x,v.y,v.z);reedC.push(h*.88,h,h*.68)}
 }
 const reedGeo=new THREE.BufferGeometry();reedGeo.setAttribute('position',new THREE.Float32BufferAttribute(reedP,3));reedGeo.setAttribute('color',new THREE.Float32BufferAttribute(reedC,3));reedGeo.computeVertexNormals()
 const reedMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,roughness:1})
 reedMaterial.onBeforeCompile=shader=>{shader.uniforms.windTime=wind;shader.vertexShader='uniform float windTime; varying vec3 wendCanopyPosition;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float phase=instanceMatrix[3].x*.79+instanceMatrix[3].z*.42;transformed.x+=sin(windTime*1.3+phase)*position.y*.13;transformed.z+=cos(windTime*1.0+phase)*position.y*.09;
 #endif`)}
 const bankGroups=new Map<string,{x:number;y:number;s:number;angle:number;tint:THREE.Color}[]>()
 for(let j=1;j<290;j++)for(let i=1;i<560;i++){if(reedRng()>.25)continue;const x=(i+reedRng())/560,y=(j+reedRng())/290,region=coords.region(x,y);if(region==='sea')continue
  const distRiver=coords.riverBank?.(x,y)??1e6,distShore=coords.shoreBank?.(x,y)??1e6,nearRiver=distRiver>.09&&distRiver<.25,nearShore=distShore>.075&&distShore<.21
  if(!nearRiver&&!nearShore||((coords.roadDistance?.(x,y)??1e6)<.17)||coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.41))continue
  const c=coords.climate?.(x,y)??{dry:0,ash:0,cold:0};if(c.ash>.45||c.cold>.60||reedRng()<c.dry*.70)continue
  const tint=new THREE.Color(nearRiver?'#6d8855':'#a09463').lerp(new THREE.Color('#aca16b'),c.dry).multiplyScalar(.87+reedRng()*.22),key=Math.floor(x*12)+','+Math.floor(y*7),list=bankGroups.get(key)??[]
  list.push({x,y,s:.42+reedRng()*.41,angle:reedRng()*tau,tint});bankGroups.set(key,list)
 }
 const bankBatches:{mesh:THREE.InstancedMesh;cx:number;cy:number}[]=[];let bankClumps=0
 for(const [key,list] of bankGroups){const [tx,ty]=key.split(',').map(Number),mesh=new THREE.InstancedMesh(reedGeo,reedMaterial,list.length);list.forEach((b,i)=>{dummy.position.set(wx(b.x),surface(b.x,b.y)+.009,wz(b.y));dummy.rotation.set(0,b.angle,0);dummy.scale.setScalar(b.s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,b.tint)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.visible=false;vegetation.add(mesh);bankBatches.push({mesh,cx:(tx+.5)/12,cy:(ty+.5)/7});bankClumps+=list.length}
 const mistMap=mistTexture(),clouds:{sprite:THREE.Sprite;x:number;y:number;alt:number;phase:number;size:number;opacity:number}[]=[],volumes:{volume:ReturnType<typeof createCloudVolume>;id:number;x:number;y:number;alt:number;phase:number;size:number;opacity:number;strategic:boolean;land:boolean;rank:number;townDistance:number}[]=[]
 // The live bank array is reused by terrain and reflected sky. Actual center
 // and cloud altitude are written each frame; the shader no longer guesses
 // an unrelated drift phase or constant shadow offset.
 const bankSlots=Array.from({length:12},()=>new THREE.Vector4()),shapeSlots=Array.from({length:12},()=>new THREE.Vector4()),cloudBanks:THREE.Vector4[]=[],cloudShapes:THREE.Vector4[]=[],cloudBounds=new THREE.Sphere()
 type VisibleBank={bank:typeof volumes[number];opacity:number;visible:boolean;shadow:boolean;distance:number}
 const visibleBanks:VisibleBank[]=[]

 for(let j=0;j<8;j++)for(let i=0;i<15;i++){
   const x=(i+.25+.5*rng())/15,y=(j+.25+.5*rng())/8,region=coords.region(x,y)
   if(region!=='mountain'&&!(region==='sea'&&rng()<.055))continue
   const alt=region==='mountain'?coords.elevation(x,y)+.36:1.25,size=2.6+rng()*2.9,opacity=region==='mountain'?.17:.12
   const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:mistMap,color:'#c2d2cb',transparent:true,opacity,depthWrite:false}))
   sprite.scale.set(size,size*.30,1);sprite.position.set(wx(x),alt,wz(y));mist.add(sprite);clouds.push({sprite,x,y,alt,size,opacity,phase:rng()*tau})
 }
 // Weather is visual interpretation only. Jitter a stronger strategic bank
 // across each coarse zone, with smaller regional wisps between them. Shallow
 // cloud bodies are not restricted to rare mountain/sea cells; dry and ash
 // climates remain clearer. A separate RNG leaves every ecology sample intact.
 const cloudRng=mulberry(0x2175ac63),cols=11,rows=7
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=(i+.18+.64*cloudRng())/cols,y=(j+.18+.64*cloudRng())/rows,region=coords.region(x,y),climate=coords.climate?.(x,y)??{dry:0,ash:0,cold:0}
   const strategic=(i+2*j)%3===0,clear=(1-climate.dry*.57)*(1-climate.ash*.35),chance=(strategic?.94:region==='forest'||region==='mountain'?.82:.66)*clear
   if(cloudRng()>chance)continue
   const size=strategic?5.5+cloudRng()*2.3:2.8+cloudRng()*2.2,phase=cloudRng()*tau,rank=cloudRng(),opacity=strategic?.58+cloudRng()*.13:.53+cloudRng()*.14
   let summit=coords.elevation(x,y),townDistance=Infinity
   // Keep true cloud bottoms above the sampled ground (including peaks).
   for(let k=0;k<8;k++){const a=k*tau/8;summit=Math.max(summit,coords.elevation(x+Math.cos(a)*size*.52/coords.width,y+Math.sin(a)*size*.36/coords.height))}
   for(const [cx,cy]of coords.excluded)townDistance=Math.min(townDistance,Math.hypot((x-cx)*coords.width,(y-cy)*coords.height))
   const alt=Math.max(summit+size*.15+1.08,region==='sea'?2.28+cloudRng()*.72:2.65+cloudRng()*.72),volume=createCloudVolume(size,phase,opacity)
   volume.mesh.position.set(wx(x),alt,wz(y));volume.mesh.visible=false;mist.add(volume.mesh);volumes.push({volume,id:j*cols+i,x,y,alt,size,opacity,phase,strategic,land:region!=='sea',rank,townDistance})
 }
 const groundcover=createGroundcover(coords),ashwood=createAshwood({...coords,elevation:surface});vegetation.add(groundcover.group,ashwood.group)
 // Scanned PBR detail is additive to the original chart's geographic mask.
 // It only replaces near miniature rocks/conifers; the low-cost fallback is retained.
 const naturalRocks=new THREE.Group(),naturalCliffs=new THREE.Group();naturalRocks.name='CC0 scanned near rocks';naturalCliffs.name='CC0 eroded shoreline strata';outcrops.add(naturalRocks,naturalCliffs)
 const rockDetailBatches:{mesh:THREE.InstancedMesh;cx:number;cy:number;mode:number}[]=[],cliffBatches:{mesh:THREE.InstancedMesh;cx:number;cy:number}[]=[]
 let naturalReady=false;let winterScans:NaturalAssets['pines']=[]
 // Original scanned conifers already licensed and packed for this project.
 // A local-space frost field follows the tops of real needle clusters and
 // branches, with dark pockets beneath the actual scattered geometry.
 function frozenCanopy(part:NaturalMesh,twig=false):NaturalMesh{
  const material=part.material.clone();material.roughness=.94;material.metalness=0;
  material.customProgramCacheKey=()=>twig?'wend-winter-scanned-twig':'wend-winter-scanned-needles';
  material.onBeforeCompile=shader=>{
   shader.uniforms.windTime=wind;
   shader.vertexShader='uniform float windTime; varying vec3 wendSnowLocal; varying float wendSnowUp;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     wendSnowLocal=position;wendSnowUp=normalize(normal).y;
     #ifdef USE_INSTANCING
     float seed=instanceMatrix[3].x*.23+instanceMatrix[3].z*.39;
     transformed.x+=sin(windTime*.84+seed)*.022*pow(max(0.,position.y),1.7);
     transformed.z+=cos(windTime*.75+seed)*.013*pow(max(0.,position.y),1.7);
     #endif`);
   shader.fragmentShader=`varying vec3 wendSnowLocal;varying float wendSnowUp;
    float frostHash(vec3 p){return fract(sin(dot(p,vec3(21.37,77.21,119.57)))*43758.5453);}
    float frostNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(frostHash(i),frostHash(i+vec3(1,0,0)),f.x),mix(frostHash(i+vec3(0,1,0)),frostHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(frostHash(i+vec3(0,0,1)),frostHash(i+vec3(1,0,1)),f.x),mix(frostHash(i+vec3(0,1,1)),frostHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=wendSnowLocal;
    float patches=frostNoise(p*vec3(8.4,14.0,8.4));
    float local=frostNoise(p*vec3(31.,43.,31.));
    float up=smoothstep(-.10,.80,wendSnowUp);
    float crest=smoothstep(.37,.70,patches*.58+up*.35+local*.07);
    float amount=crest*smoothstep(.07,.22,p.y)*${twig?'.38':'.84'};
    vec3 ice=mix(vec3(.45,.57,.62),vec3(.78,.82,.84),up*.68+local*.23);
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.69,.78,.79),ice,amount);
   `);
  };
  return {geometry:part.geometry,material}
 }
 function makeNaturalDetails(a:NaturalAssets){
   if(naturalReady)return;naturalReady=true
   for(const pine of [...a.pines,...(a.pinesMedium??[]),...(a.broadleaf?[a.broadleaf]:[]),...(a.broadleafMedium?[a.broadleafMedium]:[])])for(const part of [pine.twig,pine.needles]){part.material.onBeforeCompile=shader=>{shader.uniforms.windTime=wind;shader.vertexShader='uniform float windTime; varying vec3 wendCanopyPosition;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    float seed=instanceMatrix[3].x*.23+instanceMatrix[3].z*.39;
    transformed.x+=sin(windTime*.84+seed)*.029*pow(max(0.,position.y),1.7);
    transformed.z+=cos(windTime*.75+seed)*.017*pow(max(0.,position.y),1.7);
    #endif`)}}
   winterScans=(a.pinesMedium??a.pines).map(p=>({bark:p.bark,twig:frozenCanopy(p.twig,true),needles:frozenCanopy(p.needles)}));
   const groups=new Map<string,typeof rocks>()
   rocks.forEach((r,i)=>{const key=Math.floor(r.x*12)+','+Math.floor(r.y*7)+','+(r.mode===1?0:i%7)+','+r.mode,g=groups.get(key)??[];g.push(r);groups.set(key,g)})
   const white=new THREE.Color('#ffffff')
   for(const [key,list] of groups){const [tx,ty,variant,mode]=key.split(',').map(Number),source=a.rocks[variant],mesh=new THREE.InstancedMesh(source.geometry,rockMaterial(source,variant,mode),list.length)
    list.forEach((r,i)=>{fitRock(source.geometry,r.x,r.y,r.s*1.85,r.s*1.5,r.s*1.85,((r.x*719+r.y*317)%1)*tau);mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,r.tint.clone().lerp(white,mode===1?.92:.79))});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.visible=false;naturalRocks.add(mesh);rockDetailBatches.push({mesh,cx:(tx+.5)/12,cy:(ty+.5)/7,mode})
   }
   // Populate only documented coast pixels with land on both ends, never
   // new islands or an invented shoreline. The longest scan axis is tangent.
   const random=mulberry(9199),coast=new Map<string,{x:number;y:number;angle:number;relief:number;size:number}[]>()
      for(let j=1;j<200;j++)for(let i=1;i<375;i++){
    if(random()>.10)continue;const x=(i+random())/375,y=(j+random())/200,shore=coords.shoreBank?.(x,y)??1e6
    if(shore<.20||shore>.58||coords.region(x,y)==='sea'||coords.clearSurface?.(x,y)||coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.8))continue
    const h=surface(x,y);if(h<.08||h>.65)continue
    let angle=0,best=1e3
    for(let k=0;k<20;k++){const theta=k*tau/20;for(let d=.14;d<.81;d+=.07){if(coords.region(x+Math.sin(theta)*d/coords.width,y+Math.cos(theta)*d/coords.height)==='sea'&&d<best){best=d;angle=theta;break}}}
    if(best>1)continue;const size=.30+random()*.27,tangentX=Math.cos(angle)*size*.42/coords.width,tangentY=-Math.sin(angle)*size*.42/coords.height
    if(coords.region(x+tangentX,y+tangentY)==='sea'||coords.region(x-tangentX,y-tangentY)==='sea')continue
    const rise=coords.elevation(x-Math.sin(angle)*.24/coords.width,y-Math.cos(angle)*.24/coords.height)-h
    if(rise<.016)continue
    const key=Math.floor(x*12)+','+Math.floor(y*7),list=coast.get(key)??[];list.push({x,y,angle,relief:Math.min(.21,Math.max(.055,h*.32+rise*.35)),size});coast.set(key,list)
   }
   for(const [key,list] of coast){const [tx,ty]=key.split(',').map(Number),mesh=new THREE.InstancedMesh(a.cliff.geometry,a.cliff.material,list.length);list.forEach((v,i)=>{dummy.position.set(wx(v.x),surface(v.x,v.y)-v.relief*.84,wz(v.y));dummy.rotation.set(0,v.angle,0);dummy.scale.set(v.size,v.relief/.112,v.size*.9);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.visible=false;naturalCliffs.add(mesh);cliffBatches.push({mesh,cx:(tx+.5)/12,cy:(ty+.5)/7})}
 }
 // Compact only near-region instance buffers from immutable source matrices.
 // A conservative sphere around each crown/trunk prevents visible popping;
 // the ordinary world overview retains its low-cost original batch order.
 const cullSphere=new THREE.Sphere(new THREE.Vector3(),.63),white=new THREE.Color('#ffffff')
 function update(time:number,view:{x:number;y:number;zoom:number},enabled:boolean,treesOn:boolean,mistOn:boolean,lighting?:LightingState,quality=1,frustum?:THREE.Frustum,cameraStamp='',cloudFrustum?:THREE.Frustum){

   vegetation.visible=enabled&&treesOn;mist.visible=enabled&&mistOn;outcrops.visible=enabled&&view.zoom>=2.45;wind.value=time;let nearTrees=0,branchedTrees=0,scannedTrees=0,broadleafTrees=0,mediumPines=0,mediumBroadleaf=0,mediumProxyBroadleaf=0,mediumProxyBudget=320,scannedRocks=0,scannedCliffs=0,coldRocks=0,scanBudget=260,broadleafBudget=view.zoom>=30?76:60,culledTrees=0,shadowBudget=1200,shadowCasters=0,mediterraneanVisible=0,mediterraneanNear=0,winterFirVisible=0,alpineFirVisible=0,alpineFirNear=0,winterFirNear=0,helziverFirVisible=0,helziverFirNear=0,snowScannedTrees=0,snowScanBudget=180
   if(enabled&&view.zoom>=7.5&&quality>=.75&&!getNaturalAssets()&&!naturalAssetsFailed())void preloadNaturalAssets();const scanned=getNaturalAssets();if(scanned)makeNaturalDetails(scanned);const scannedOn=!!scanned&&enabled&&view.zoom>=9.2&&quality>=.75;rockMesh.visible=!scannedOn;naturalRocks.visible=naturalCliffs.visible=scannedOn
   if(scannedOn){for(const b of rockDetailBatches){b.mesh.visible=Math.abs(b.cx-view.x)<.55/view.zoom+.06&&Math.abs(b.cy-view.y)<.75/view.zoom+.08;if(b.mesh.visible){scannedRocks+=b.mesh.count;if(b.mode===1)coldRocks+=b.mesh.count}}for(const b of cliffBatches){b.mesh.visible=Math.abs(b.cx-view.x)<.55/view.zoom+.06&&Math.abs(b.cy-view.y)<.75/view.zoom+.08;if(b.mesh.visible)scannedCliffs+=b.mesh.count}}
   if(vegetation.visible)for(const b of (view.zoom>=12.4?batches.slice().sort((a,b)=>Math.hypot(a.cx-view.x,a.cy-view.y)-Math.hypot(b.cx-view.x,b.cy-view.y)):batches)){
     const broadVisible=Math.abs(b.cx-view.x)<1.2/view.zoom+.1&&Math.abs(b.cy-view.y)<1.5/view.zoom+.15
     const compact=!!frustum&&view.zoom>=7.1,stamp=compact?cameraStamp:'overview';
     if(broadVisible&&stamp!==b.selectionStamp){b.selectionStamp=stamp;if(compact&&frustum){const found:number[]=[];for(let i=0;i<b.positions.length;i++){cullSphere.center.copy(b.positions[i]);if(frustum.intersectsSphere(cullSphere))found.push(i)}b.indices=found}else b.indices=null}
     const selected=b.indices?b.indices.length:b.total,visible=broadVisible&&selected>0;
     const fraction=(view.zoom<1.6?.43:view.zoom<2.6?.66:view.zoom<3.5?.84:1)*quality
     const drawCount=visible?Math.max(1,Math.round(selected*fraction)):0;if(compact&&broadVisible)culledTrees+=b.total-selected
     const near=visible&&view.zoom>=9.2&&quality>=.75&&Math.abs(b.cx-view.x)<.075&&Math.abs(b.cy-view.y)<.095
     // Cap extra triangles across the entire visible footprint, without changing any tree matrix.
     const mediumProxy=visible&&!near&&(b.kind===1||b.kind===3)&&quality>=.99&&view.zoom>=13.5&&drawCount<=mediumProxyBudget;
     if(mediumProxy){mediumProxyBudget-=drawCount;mediumProxyBroadleaf+=drawCount}
     const conifer=b.kind===0||b.kind===2;const useBroadleaf=!!scanned?.broadleaf&&near&&(b.kind===1||b.kind===3)&&quality>=.99&&view.zoom>=18&&drawCount<=broadleafBudget;
     const useWinterScan=b.kind===6&&winterScans.length>0&&near&&quality>=.99&&view.zoom>=12.4&&drawCount<=snowScanBudget;
      const useScan=!!scanned&&near&&quality>=.99&&view.zoom>=12.4&&((conifer&&drawCount<=scanBudget)||useBroadleaf||useWinterScan)
     const mediumScan=useScan&&!useWinterScan&&view.zoom<30&&!!(useBroadleaf?scanned?.broadleafMedium:scanned?.pinesMedium),scanTier=useWinterScan?3:useScan?(mediumScan?1:2):0;
     const branched=near&&quality>=.99&&view.zoom>=13.5;if(useWinterScan)snowScanBudget-=drawCount;else if(useBroadleaf)broadleafBudget-=drawCount;else if(useScan)scanBudget-=drawCount
     if(near!==b.near||mediumProxy!==!!b.mediumProxy||branched!==b.trunkDetail||useScan!==b.scanned||scanTier!==b.scanTier){
       if(useScan&&scanned){const variant=useWinterScan?winterScans[b.variant%winterScans.length]:useBroadleaf?(mediumScan?scanned.broadleafMedium!:scanned.broadleaf!):(mediumScan?scanned.pinesMedium!:scanned.pines)[Math.floor(b.cx*23+b.cy*17+b.kind)%3];b.mesh.geometry=variant.needles.geometry;b.mesh.material=variant.needles.material;b.trunk.geometry=variant.bark.geometry;b.trunk.material=variant.bark.material;if(!b.twig){b.twig=new THREE.InstancedMesh(variant.twig.geometry,variant.twig.material,b.total);b.twig.instanceMatrix.array.set(b.mesh.instanceMatrix.array);b.twig.instanceMatrix.needsUpdate=true;b.twig.computeBoundingSphere();vegetation.add(b.twig)}else{b.twig.geometry=variant.twig.geometry;b.twig.material=variant.twig.material}}
       else{b.mesh.geometry=near?nearLeafGeos[b.kind]:mediumProxy?mediumLeafGeos[b.kind===3?1:0]:leafGeos[b.kind];b.mesh.material=b.kind===6?winterMaterial:leafMaterial;b.trunk.geometry=branched?nearStemGeos[b.kind]:farStems[b.kind];b.trunk.material=trunkMaterial}
       b.matrixStamp=''
       b.near=near;b.mediumProxy=mediumProxy;b.trunkDetail=branched;b.scanned=useScan;b.scanTier=scanTier
     }
     b.mesh.visible=visible;if(b.twig)b.twig.visible=useScan&&visible;b.trunk.visible=visible&&view.zoom>=3.4;b.shadow.visible=visible&&view.zoom>=2.5&&quality>=.7
     const useDepth=visible&&view.zoom>=9.0&&quality>=.99&&drawCount<=shadowBudget;
     if(useDepth&&!b.depthProxy){const m=new THREE.InstancedMesh(leafGeos[b.kind],depthProxyMaterial,b.total);m.name='Bounded woodland directional-shadow proxy';m.instanceMatrix.array.set(b.original);m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.castShadow=true;vegetation.add(m);b.depthProxy=m;b.matrixStamp=''}
     if(b.depthProxy){b.depthProxy.visible=useDepth;b.depthProxy.count=useDepth?drawCount:0}
     if(useDepth){shadowBudget-=drawCount;shadowCasters+=drawCount}
     const matrixStamp=stamp+':'+drawCount+':'+Number(useScan)
     if(visible&&matrixStamp!==b.matrixStamp){
       const meshArray=b.mesh.instanceMatrix.array,trunkArray=b.trunk.instanceMatrix.array,shadowArray=b.shadow.instanceMatrix.array,twigArray=b.twig?.instanceMatrix.array,depthArray=b.depthProxy?.instanceMatrix.array
       for(let i=0;i<drawCount;i++){const at=b.indices?b.indices[i]:i,k=at*16,d=i*16;const m=b.original.subarray(k,k+16);meshArray.set(m,d);trunkArray.set(m,d);shadowArray.set(b.originalShadows.subarray(k,k+16),d);if(twigArray)twigArray.set(m,d);if(depthArray)depthArray.set(m,d);b.mesh.setColorAt(i,useScan?b.colors[at].clone().lerp(white,useBroadleaf?.58:.73):b.colors[at])}
       b.mesh.instanceMatrix.needsUpdate=true;b.trunk.instanceMatrix.needsUpdate=true;b.shadow.instanceMatrix.needsUpdate=true;if(b.twig)b.twig.instanceMatrix.needsUpdate=true;if(b.depthProxy)b.depthProxy.instanceMatrix.needsUpdate=true;if(b.mesh.instanceColor)b.mesh.instanceColor.needsUpdate=true;b.matrixStamp=matrixStamp
     }
     b.mesh.count=drawCount;b.trunk.count=drawCount;b.shadow.count=drawCount;if(b.twig)b.twig.count=drawCount;if(b.kind===4||b.kind===5){mediterraneanVisible+=drawCount;if(near)mediterraneanNear+=drawCount}if(b.kind===6){if(b.helziver){helziverFirVisible+=drawCount;if(near)helziverFirNear+=drawCount}else if(b.alpine){alpineFirVisible+=drawCount;if(near)alpineFirNear+=drawCount}else{winterFirVisible+=drawCount;if(near)winterFirNear+=drawCount}}if(near)nearTrees+=drawCount;if(branched)branchedTrees+=drawCount;if(useScan)scannedTrees+=drawCount;if(useWinterScan)snowScannedTrees+=drawCount;if(useBroadleaf)broadleafTrees+=drawCount;if(mediumScan){if(useBroadleaf)mediumBroadleaf+=drawCount;else mediumPines+=drawCount;}
   }
   if(vegetation.visible)for(const c of bankBatches)c.mesh.visible=view.zoom>=7.5&&quality>=.75&&Math.abs(c.cx-view.x)<.54/view.zoom+.06&&Math.abs(c.cy-view.y)<.67/view.zoom+.08
   if(outcrops.visible)for(const c of cragBatches){c.mesh.visible=view.zoom>=5.5&&quality>=.75&&Math.abs(c.cx-view.x)<.52/view.zoom+.055&&Math.abs(c.cy-view.y)<.65/view.zoom+.08
     const use=!!scanned&&scannedOn&&c.mesh.visible;if(use!==!!c.scanned){if(use&&scanned){const source=scanned.rocks[0];c.mesh.geometry=source.geometry;c.mesh.material=rockMaterial(source,0,c.mode);if(!c.scan){c.placements.forEach((p,i)=>{fitRock(source.geometry,p.x,p.y,p.sz*1.66,p.sz*.87,p.sz*1.12,p.angle);c.mesh.setMatrixAt(i,dummy.matrix)});c.scan=new Float32Array(c.mesh.instanceMatrix.array)}else c.mesh.instanceMatrix.array.set(c.scan)}else{c.mesh.geometry=cragGeo;c.mesh.material=cragMat;c.mesh.instanceMatrix.array.set(c.native)}c.mesh.instanceMatrix.needsUpdate=true;c.mesh.computeBoundingSphere();c.scanned=use}if(use){scannedRocks+=c.mesh.count;if(c.mode===1)coldRocks+=c.mesh.count}
   }
   if(mist.visible)for(const c of clouds){
     const x=c.x+Math.sin(time*.025+c.phase)*.013,y=c.y+Math.cos(time*.018+c.phase)*.008
     c.sprite.visible=view.zoom>=1.35&&Math.abs(x-view.x)<.85/view.zoom+.14&&Math.abs(y-view.y)<.90/view.zoom+.15
     if(c.sprite.visible){c.sprite.position.set(wx(x),c.alt+.075*Math.sin(time*.21+c.phase),wz(y));c.sprite.material.opacity=c.opacity*(.88+.12*Math.sin(time*.23+c.phase))}
   }
   // Bound actual ray-marched draws by quality. A bank just outside the
   // viewport can still cast a soft sun-projected shadow on visible ground.
   cloudBanks.length=0;cloudShapes.length=0;visibleBanks.length=0;let cloudDraws=0,cloudMaxOpacity=0;const cloudSample:number[][]=[]
   const zoom=view.zoom,overview=1-THREE.MathUtils.smoothstep(zoom,1.4,3.0),close=THREE.MathUtils.smoothstep(zoom,8.0,19.0),budget=quality>=1?12:quality>=.7?9:6
   for(const c of volumes){
     const mesh=c.volume.mesh;mesh.visible=false;if(!mist.visible)continue
     const x=c.x+Math.sin(time*.025+c.phase)*.010,y=c.y+Math.cos(time*.018+c.phase)*.007,alt=c.alt+.09*Math.sin(time*.15+c.phase)
     mesh.position.set(wx(x),alt,wz(y));const distance=Math.hypot((x-view.x)*coords.width,(y-view.y)*coords.height)
     const regionalWeight=c.strategic?1:THREE.MathUtils.lerp(c.land?.70:0,1,THREE.MathUtils.smoothstep(zoom,1.30,2.8)),central=1-THREE.MathUtils.smoothstep(distance*zoom/coords.width,.055,.26),nearTown=1-THREE.MathUtils.smoothstep(c.townDistance,1.2,3.4)
     // Small off-city wisps survive at close coasts; broad banks fade before
     // their full box fills the screen. DOM names / labels remain unchanged.
     const zoomWeight=THREE.MathUtils.lerp(1,c.strategic?.10:.23,close),focusWeight=1-close*Math.max(central*.82,nearTown*.72)
     const op=c.opacity*c.volume.opacityFactor*regionalWeight*zoomWeight*focusWeight*(.93+.07*Math.sin(time*.17+c.phase))
     cloudBounds.center.copy(mesh.position);cloudBounds.radius=mesh.scale.length()
     const inView=cloudFrustum?cloudFrustum.intersectsSphere(cloudBounds):Math.abs(x-view.x)<.91/zoom+.10&&Math.abs(y-view.y)<.95/zoom+.12
     const sun=lighting?.sun,ground=coords.elevation(x,y),height=Math.max(.5,alt-ground),rise=Math.max(.24,sun?.y??.73)
     cloudBounds.center.set(mesh.position.x-(sun?.x??-.64)*height/rise,ground,mesh.position.z-(sun?.z??-.52)*height/rise);cloudBounds.radius=Math.max(c.size*.72,mesh.scale.length()*1.08)
     const shadow=cloudFrustum?cloudFrustum.intersectsSphere(cloudBounds):inView
     if(regionalWeight>.06&&(inView||shadow))visibleBanks.push({bank:c,opacity:op,visible:inView,shadow,distance})
   }
   // At overview retain the distributed coarse-zone banks (not only the ones
   // nearest the center). At useful local zoom retain banks near the scene.
   visibleBanks.sort((a,b)=>{const pa=overview*(a.bank.rank*14+(a.bank.strategic?0:22)-(a.bank.land?(a.bank.strategic?11:20):0))+(1-overview)*a.distance+(a.visible?0:3)+close*(a.bank.strategic?2:0),pb=overview*(b.bank.rank*14+(b.bank.strategic?0:22)-(b.bank.land?(b.bank.strategic?11:20):0))+(1-overview)*b.distance+(b.visible?0:3)+close*(b.bank.strategic?2:0);return pa-pb})
   for(const item of visibleBanks.slice(0,budget)){
     const c=item.bank,mesh=c.volume.mesh;cloudBanks.push(bankSlots[cloudBanks.length].set(mesh.position.x,mesh.position.z,Math.min(1,c.opacity*c.volume.opacityFactor*1.42),mesh.position.y));cloudShapes.push(shapeSlots[cloudShapes.length].set(1/mesh.scale.x,1/mesh.scale.z,Math.cos(mesh.rotation.y),Math.sin(mesh.rotation.y)))
     if(item.visible&&item.opacity>.026){mesh.visible=true;c.volume.update(time,item.opacity,lighting,quality>=1?(zoom<2?(c.volume.form===0?9:8):zoom<5?(c.volume.form===0?10:8):zoom<8?(c.volume.form===0?12:10):item.opacity<.15?9:14):quality>=.7?9:7);cloudDraws++;cloudMaxOpacity=Math.max(cloudMaxOpacity,item.opacity);cloudSample.push([c.id,+mesh.position.x.toFixed(4),+mesh.position.y.toFixed(4),+mesh.position.z.toFixed(4),+item.opacity.toFixed(3)])}
   }
   const desert=honar.update(time,view,vegetation.visible,quality);const groundPlants=groundcover.update(time,view,vegetation.visible,quality),deadTrees=ashwood.update(view,vegetation.visible,quality),shelves=strata.update(view,outcrops.visible,quality);return {desert,nearTrees,branchedTrees,groundPlants,detailedShrubs:groundcover.detailCount(),mediumShrubs:groundcover.mediumCount(),regionalMicroflora:groundcover.microCount(),scannedTrees,broadleafTrees,mediumPines,mediumBroadleaf,mediumProxyBroadleaf,scannedRocks,scannedCliffs,coldRocks,rockContactMaxGap,rockContactSamples,culledTrees,deadTrees,shadowCasters,mediterraneanVisible,mediterraneanNear,winterFirVisible,winterFirNear,alpineFirVisible,alpineFirNear,helziverFirVisible,helziverFirNear,snowScannedTrees,strataVisible:shelves.count,strataTriangles:shelves.triangles,cloudDraws,cloudMaxOpacity,cloudSample,cloudBanks,cloudShapes}
 }
 function dispose(){winterScans.forEach(p=>{p.twig.material.dispose();p.needles.material.dispose()});honar.dispose();strata.dispose();groundcover.dispose();ashwood.dispose();[...rockDetailBatches,...cliffBatches].forEach(b=>b.mesh.dispose());naturalRocks.removeFromParent();naturalCliffs.removeFromParent();leafGeos.forEach(g=>g.dispose());nearLeafGeos.forEach(g=>g.dispose());mediumLeafGeos.forEach(g=>g.dispose());nearStemGeos.forEach(g=>g.dispose());coords.bark?.dispose();coords.barkHeight?.dispose();stemGeo.dispose();mediterranean.forEach(t=>t.stem.dispose());leafMaterial.dispose();winterMaterial.dispose();winterFir.stem.dispose();trunkMaterial.dispose();depthProxyMaterial.dispose();batches.forEach(b=>{b.mesh.dispose();b.trunk.dispose();b.shadow.dispose();b.twig?.dispose();b.depthProxy?.dispose()});canopyGeo.dispose();canopyMat.dispose();canopyTexture.dispose();climateRockMaterials.forEach(m=>m.dispose());rockGeo.dispose();rockMat.dispose();rockMesh.dispose();cragGeo.dispose();cragMat.dispose();cragBatches.forEach(c=>c.mesh.dispose());bankBatches.forEach(c=>c.mesh.dispose());reedGeo.dispose();reedMaterial.dispose();outcrops.removeFromParent();mistMap.dispose();clouds.forEach(c=>c.sprite.material.dispose());volumes.forEach(c=>c.volume.dispose());vegetation.removeFromParent();mist.removeFromParent()}
 return {vegetation,mist,outcrops,rockCount:rocks.length,cragCount:[...cragGroups.values()].reduce((n,g)=>n+g.length,0),bankClumps,treeCount,mediterraneanTotal,winterFirTotal,alpineFirTotal,alpineExcluded,helziverFirTotal,maxHelzSlope,strataTotal:strata.total,deadTreeCount:ashwood.total,mistCount:clouds.length+volumes.length,volumetricCloudCount:volumes.length,cloudBanks,cloudShapes,update,dispose}
}
