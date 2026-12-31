import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
import {kerrotOutline,kerrotCutX,kerrotCutZ,kerrotApproach} from './kerrot-layout'
type P=[number,number];type V=[number,number,number]
const clip=(poly:P[],axis:0|1,level:number,lower:boolean):P[]=>{const out:P[]=[];const test=(p:P)=>lower?p[axis]<=level+1e-9:p[axis]>=level-1e-9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=test(a),v=test(b);if(u)out.push(a);if(u!==v){const t=(level-a[axis])/(b[axis]-a[axis]);out.push([THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)])}}return out}
export function createKerrotTerraces(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number){
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 const north=clip(kerrotOutline,1,kerrotCutZ,true),zones={market:clip(north,0,kerrotCutX,false),west:clip(north,0,kerrotCutX,true),south:clip(kerrotOutline,1,kerrotCutZ,false)}
 const group=new THREE.Group();group.name='Kerrot three dry riverbank wards';group.position.set((cx-.5)*width,0,(cy-.5)*height)
 const stone=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving')
 const wall=new THREE.MeshStandardMaterial({color:'#9b8b73',map:stone?.map??null,bumpMap:stone?.bumpMap??null,bumpScale:.003,roughness:.95,side:THREE.DoubleSide})
 const trim=wall.clone();trim.color.set('#b7ab91')
 const floor=new THREE.MeshStandardMaterial({color:'#a99b80',map:paving?.map??null,bumpMap:paving?.bumpMap??null,bumpScale:.003,roughness:.96,side:THREE.DoubleSide})
 const batches=new Map<THREE.Material,{p:number[];uv:number[]}>()
 const tri=(a:V,b:V,c:V,m:THREE.Material,h=false)=>{const out=batches.get(m)??{p:[],uv:[]};for(const[x,y,z]of[a,b,c]){out.p.push(x,y,z);out.uv.push(h?x/.24:(x+z)/.24,h?z/.24:y/.24)}batches.set(m,out)}
 const quad=(a:V,b:V,c:V,d:V,m:THREE.Material,h=false)=>{tri(a,b,c,m,h);tri(a,c,d,m,h)}
 let maxExposed=0
 const districtTops:Record<string,number>={}
 for(const[id,ps]of Object.entries(zones)){
   const center:P=[ps.reduce((a,p)=>a+p[0],0)/ps.length,ps.reduce((a,p)=>a+p[1],0)/ps.length]
   const inside=(x:number,z:number)=>ps.every(([a,b],i)=>{const[c,d]=ps[(i+1)%ps.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-8})
   let top=sample(...center);const left=Math.min(...ps.map(p=>p[0])),right=Math.max(...ps.map(p=>p[0])),north=Math.min(...ps.map(p=>p[1])),south=Math.max(...ps.map(p=>p[1]))
   for(let z=north;z<=south;z+=.012)for(let x=left;x<=right;x+=.012)if(inside(x,z))top=Math.max(top,sample(x,z))
   const edge:P[]=[];for(let i=0;i<ps.length;i++){const [a,b]=ps[i],[c,d]=ps[(i+1)%ps.length],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/.035));for(let j=0;j<n;j++){const x=THREE.MathUtils.lerp(a,c,j/n),z=THREE.MathUtils.lerp(b,d,j/n);edge.push([x,z]);top=Math.max(top,sample(x,z))}}
   top+=.012;districtTops[id]=top
   for(let i=0;i<edge.length;i++){const [x,z]=edge[i],[u,v]=edge[(i+1)%edge.length],a=Math.min(top-.011,sample(x,z)-.018),b=Math.min(top-.011,sample(u,v)-.018),rim=top-.012
     maxExposed=Math.max(maxExposed,top-a,top-b)
     tri([center[0],top,center[1]],[u,top,v],[x,top,z],floor,true);quad([x,a,z],[u,b,v],[u,rim,v],[x,rim,z],wall);quad([x,rim,z],[u,rim,v],[u,top,v],[x,top,z],trim)
   }
 }
 const link=(a:P,b:P,half:number,start:number,end:number,steps:boolean)=>{
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,n=Math.ceil(len/.019)
  const point=(t:number,side:number):P=>[a[0]+(b[0]-a[0])*t+dz*half*side,a[1]+(b[1]-a[1])*t-dx*half*side]
  const at=(p:P,t:number)=>Math.max(sample(...p)+.010,THREE.MathUtils.lerp(start,end,t))
  for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,l=point(t,-1),r=point(t,1),ll=point(u,-1),rr=point(u,1),y=Math.max(at(l,t),at(r,t)),next=Math.max(at(ll,u),at(rr,u)),h=steps?Math.max(y,next):y,k=steps?h:next;const A:V=[l[0],h,l[1]],B:V=[ll[0],k,ll[1]],C:V=[rr[0],k,rr[1]],D:V=[r[0],h,r[1]]
    quad(A,B,C,D,floor,true);if(steps)quad([ll[0],next,ll[1]],[rr[0],next,rr[1]],C,B,trim)
    quad([l[0],sample(...l)-.013,l[1]],[ll[0],sample(...ll)-.013,ll[1]],B,A,wall);quad([r[0],sample(...r)-.013,r[1]],D,C,[rr[0],sample(...rr)-.013,rr[1]],wall)
  }
 }
 const a=kerrotApproach;link([a.start,a.z],[a.end,a.z],a.half,districtTops.market+.005,Math.max(sample(a.end,a.z-a.half),sample(a.end,a.z+a.half))+.012,false)
 link([-.426,.29],[-.426,.405],.035,districtTops.market+.018,districtTops.south+.018,true)
 link([-.455,.030],[-.522,.030],.032,districtTops.market+.018,districtTops.west+.018,true)
 let triangles=0
 for(const[m,b]of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);triangles+=b.p.length/9}
 return {group,top:districtTops.market,triangles,maxExposed,districtTops,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});[wall,trim,floor].forEach(m=>m.dispose())}}
}
