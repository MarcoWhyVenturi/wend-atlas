import * as THREE from 'three'

type GroundTerrain={width:number;height:number;land:(x:number,y:number)=>boolean;elevation:(x:number,y:number)=>number;clearSurface:(x:number,y:number)=>boolean}
type LotCluster={homes:THREE.Vector2[];paths:[THREE.Vector2,THREE.Vector2][]}
const smooth=(a:number,b:number,x:number)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const rnd=(x:number,z:number)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n)}
function noise(x:number,z:number){const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);return THREE.MathUtils.lerp(THREE.MathUtils.lerp(rnd(i,j),rnd(i+1,j),u),THREE.MathUtils.lerp(rnd(i,j+1),rnd(i+1,j+1),u),v)}
const distance=(p:THREE.Vector2,a:THREE.Vector2,b:THREE.Vector2)=>{const dx=b.x-a.x,dz=b.y-a.y,l=dx*dx+dz*dz;if(!l)return p.distanceTo(a);const t=THREE.MathUtils.clamp(((p.x-a.x)*dx+(p.y-a.y)*dz)/l,0,1);return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dz)}
let soilTexture:THREE.CanvasTexture|undefined
export function packedSoilTexture(){
 if(soilTexture)return soilTexture
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!,im=ctx.createImageData(128,128)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,v=223+Math.round(20*noise(x*.19,y*.19)+12*(rnd(x,y)-.5));im.data[i]=v;im.data[i+1]=v;im.data[i+2]=v;im.data[i+3]=255}
 ctx.putImageData(im,0,0)
 for(let k=0;k<260;k++){const x=rnd(k,4)*128,y=rnd(k,9)*128,r=.24+rnd(k,7)*1.25
  ctx.fillStyle='rgba(76,70,61,'+(.06+rnd(k,3)*.16)+')';ctx.beginPath();ctx.ellipse(x,y,r,r*.57,rnd(k,8)*Math.PI,0,2*Math.PI);ctx.fill()
 }
 soilTexture=new THREE.CanvasTexture(c);soilTexture.colorSpace=THREE.SRGBColorSpace;soilTexture.wrapS=soilTexture.wrapT=THREE.RepeatWrapping;soilTexture.anisotropy=4;return soilTexture
}
/** A feathered, continuous local soil surface around the *actual* built lots.
 * No atlas route, canonical geography or source-map image is modified. All
 * vertices use current relief; the land and source-road/river masks are hard
 * constraints. A single batched mesh per visible settlement. */
export function createSettlementGround(clusters:LotCluster[],terrain:GroundTerrain,climate:{cold:number;ash:number;dry:number},warm:boolean,civic:boolean){
 const xyz:number[]=[],rgba:number[]=[],uv:number[]=[],indices:number[]=[]
 const earth=new THREE.Color(warm?'#9f906d':civic?'#92836d':'#81725a')
 earth.lerp(new THREE.Color('#b9bcb5'),climate.cold*.67).lerp(new THREE.Color('#b79b73'),climate.dry*.52).lerp(new THREE.Color('#6d665f'),climate.ash*.68)
 let patches=0
 for(const cluster of clusters){
  if(cluster.homes.length<3)continue
  const points=[...cluster.homes,...cluster.paths.flat()]
  const minX=Math.min(...points.map(p=>p.x))-.28,maxX=Math.max(...points.map(p=>p.x))+.28,minZ=Math.min(...points.map(p=>p.y))-.28,maxZ=Math.max(...points.map(p=>p.y))+.28
  const nx=Math.ceil((maxX-minX)/.038),nz=Math.ceil((maxZ-minZ)/.038),start=xyz.length/3,alpha:number[]=[],valid:boolean[]=[]
  for(let z=0;z<=nz;z++)for(let x=0;x<=nx;x++){
   const wx=THREE.MathUtils.lerp(minX,maxX,x/nx),wz=THREE.MathUtils.lerp(minZ,maxZ,z/nz),gx=wx/terrain.width+.5,gz=wz/terrain.height+.5,p=new THREE.Vector2(wx,wz)
   const land=terrain.land(gx,gz)&&!terrain.clearSurface(gx,gz),nearest=Math.min(...cluster.homes.map(h=>h.distanceTo(p))),pathDistance=Math.min(Infinity,...cluster.paths.map(([a,b])=>distance(p,a,b))),rough=noise(wx*7.1,wz*7.1)
   // Packed forecourts are worn around houses; the paths themselves remain
   // narrower. Patch edges blend into grass with irregular organic contours.
   const radius=.225+(.5-rough)*.075,lot=(1-smooth(.060,radius,nearest))*.63,path=(1-smooth(.044,.118+rough*.035,pathDistance))*.76;const density=cluster.homes.reduce((a,h)=>a+(1-smooth(.11,.29,h.distanceTo(p))),0);const shared=Math.min(.49,density*.26)
   const influence=land?Math.max(lot,path,shared):0
   const shade=.91+.15*noise(wx*17.2,wz*17.2)+.06*(rnd(wx,wz)-.5)
   xyz.push(wx,terrain.elevation(gx,gz)+.018,wz);rgba.push(earth.r*shade,earth.g*shade,earth.b*shade,influence);uv.push(wx*7,wz*7);alpha.push(influence);valid.push(land)
  }
  let faces=0
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const a=z*(nx+1)+x,b=a+1,c=a+nx+1,d=c+1
   // Excluded surface may not be crossed by even one triangle.
   if(valid[a]&&valid[b]&&valid[c]&&Math.max(alpha[a],alpha[b],alpha[c])>.018){indices.push(start+a,start+c,start+b);faces++}
   if(valid[b]&&valid[c]&&valid[d]&&Math.max(alpha[b],alpha[c],alpha[d])>.018){indices.push(start+b,start+c,start+d);faces++}
  }
  if(faces)patches++
 }
 if(!indices.length)return null
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere()
 const material=new THREE.MeshStandardMaterial({color:0xffffff,map:packedSoilTexture(),vertexColors:true,transparent:true,depthWrite:false,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Terrain conforming worn settlement courtyards and lane aprons';mesh.renderOrder=1;mesh.receiveShadow=true
 return {mesh,patches,triangles:indices.length/3,dispose(){geometry.dispose();material.dispose()}}
}