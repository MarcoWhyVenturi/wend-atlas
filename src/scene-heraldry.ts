import * as THREE from 'three'

const uvContour=(u:number,v:number)=>new THREE.Vector2((u-.5)*2, (.64-v)*2)
// Outline follows the lower enamel field of the exact author-provided coat of arms;
// the parchment title is intentionally outside this relief, localized by the live UI.
function shieldOutline(){
 const shape=new THREE.Shape()
 const p=(u:number,v:number)=>uvContour(u,v)
 const move=(u:number,v:number)=>{const q=p(u,v);shape.moveTo(q.x,q.y)}
 const curve=(a:number,b:number,c:number,d:number,e:number,f:number)=>{const x=p(a,b),y=p(c,d),z=p(e,f);shape.bezierCurveTo(x.x,x.y,y.x,y.y,z.x,z.y)}
 move(.165,.325)
 curve(.24,.277,.39,.250,.50,.246)
 curve(.62,.25,.76,.277,.835,.325)
 curve(.821,.595,.733,.824,.50,.985)
 curve(.267,.824,.179,.595,.165,.325)
 return shape
}
const shape=shieldOutline()
const rimGeo=new THREE.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:true,bevelThickness:.030,bevelSize:.026,bevelSegments:3,curveSegments:20,steps:1})
rimGeo.translate(0,0,-.06)
const edgeMat=new THREE.MeshStandardMaterial({color:'#ae8650',metalness:.72,roughness:.37,envMapIntensity:.9})
const backMat=new THREE.MeshStandardMaterial({color:'#543c28',metalness:.25,roughness:.86})
function reliefAt(im:ImageData,u:number,v:number){
 const x=THREE.MathUtils.clamp(u,0,1)*(im.width-1),y=THREE.MathUtils.clamp(v,0,1)*(im.height-1),i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j
 const k=(xx:number,yy:number)=>im.data[(Math.min(im.height-1,yy)*im.width+Math.min(im.width-1,xx))*4]/255
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(k(i,j),k(i+1,j),fx),THREE.MathUtils.lerp(k(i,j+1),k(i+1,j+1),fx),fy)
}
function faceGeometry(relief?:ImageData){
 const contour=shape.getPoints(relief?34:20);if(contour[0].distanceTo(contour[contour.length-1])<.00001)contour.pop()
 const count=contour.length,segments=relief?38:8,vertices:number[]=[],uv:number[]=[],ix:number[]=[]
 const origin=new THREE.Vector2(0,.03)
 for(let r=0;r<=segments;r++){
  const t=r/segments
  for(let j=0;j<count;j++){
   const point=origin.clone().lerp(contour[j],t)
   const u=point.x*.5+.5,v=.64-point.y*.5,raised=relief?Math.pow(reliefAt(relief,u,v),1.18)*.067*THREE.MathUtils.smoothstep(1-t,0,.12):0
   const z=.128+.092*(1-t*t)+raised
   vertices.push(point.x,point.y,z)
   uv.push(point.x*.5+.5,1-(.64-point.y*.5))
  }
 }
 for(let r=0;r<segments;r++)for(let j=0;j<count;j++){
  const i=r*count+j,n=r*count+(j+1)%count,a=i+count,b=n+count
  ix.push(i,a,n,n,a,b)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
const faceGeo=faceGeometry(), reliefGeos=new Map<string,THREE.BufferGeometry>(),reliefBumps=new Map<string,THREE.Texture>(), textures=new Map<string,THREE.Texture>(),mats=new Map<string,THREE.MeshStandardMaterial>()
const loader=new THREE.TextureLoader()
let preloadPromise:Promise<void>|null=null
export function preloadHeraldicReliefs(ids:string[]){
 if(preloadPromise)return preloadPromise
 preloadPromise=Promise.all(ids.map(async id=>{
  await Promise.all([
    new Promise<void>(resolve=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(im,0,0);reliefGeos.set(id,faceGeometry(ctx.getImageData(0,0,c.width,c.height)));const bump=new THREE.CanvasTexture(c);bump.colorSpace=THREE.NoColorSpace;reliefBumps.set(id,bump);const current=mats.get(id);if(current){current.bumpMap=bump;current.needsUpdate=true}}catch(error){console.warn('Heraldic relief fallback',id,error)}resolve()};im.onerror=()=>{console.warn('Heraldic relief unavailable',id);resolve()};im.src=new URL('map/3d/crest-relief/'+id+'.png',document.baseURI).href}),
    loader.loadAsync(new URL('map/3d/crest-enamel/'+id+'.webp',document.baseURI).href).then(tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;textures.set(id,tex);const m=mats.get(id);if(m){m.map=tex;m.needsUpdate=true}}).catch(error=>console.warn('Heraldic enamel fallback',id,error))
  ])
 })).then(()=>undefined);return preloadPromise
}
export const countHeraldicReliefs=()=>reliefGeos.size
export const getHeraldicEnamel=(id:string)=>textures.get(id)
function material(id:string){
 let m=mats.get(id);if(m)return m
 const tex=textures.get(id)??loader.load(new URL('map/3d/crests/'+id+'.png',document.baseURI).href)
 tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;textures.set(id,tex)
 m=new THREE.MeshStandardMaterial({map:tex,bumpMap:reliefBumps.get(id)??tex,bumpScale:.0035,alphaTest:.09,side:THREE.DoubleSide,color:'#fff7e7',metalness:.18,roughness:.57})
 mats.set(id,m);return m
}
export function heraldicModel(id:string){
 const outer=new THREE.Group(),tilt=new THREE.Group()
 tilt.rotation.x=-Math.PI*.30
 const rim=new THREE.Mesh(rimGeo,[backMat,edgeMat]),face=new THREE.Mesh(reliefGeos.get(id)??faceGeo,material(id))
 // Raised enamel face and extruded beveled metal back, genuinely volumetric from the side.
 tilt.add(rim,face)
 tilt.position.y=.78
 outer.add(tilt);outer.scale.setScalar(2.05)
 outer.userData.isHeraldry=true
 outer.userData.atlasLift=2.3
 outer.userData.atlasId=id;outer.userData.heraldicRelief=reliefGeos.has(id)?'physical-motif':'curved-enamel'
 return outer
}
