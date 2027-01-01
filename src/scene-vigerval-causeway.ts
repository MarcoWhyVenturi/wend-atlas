import * as THREE from 'three'
import routes from './caravan-routes.json'
import {getArchitecturalSurface} from './scene-architecture'

type Point=[number,number]
/** Actual source-road retaining causeway on the steep southern Vigerval approach.
 * The native road, water mask and land elevations are untouched. The top profile
 * is the minimum fill-only Lipschitz envelope, measured along the existing caravan route. */
export function createVigervalCauseway(width:number,height:number,elevation:(x:number,y:number)=>number,land:(x:number,y:number)=>boolean,existingDeck?:(x:number,y:number)=>number|undefined){
 const group=new THREE.Group();group.name='Vigerval surveyed stone road causeway';const path=routes.routes.find(r=>r.id==='caravan-02')!.points as Point[],cum=[0]
 for(let i=1;i<path.length;i++)cum.push(cum[i-1]+Math.hypot((path[i][0]-path[i-1][0])*width,(path[i][1]-path[i-1][1])*height))
 const at=(d:number):Point=>{let i=1;while(i<cum.length-1&&cum[i]<d)i++;const a=path[i-1],b=path[i],t=THREE.MathUtils.clamp((d-cum[i-1])/(cum[i]-cum[i-1]),0,1);return [THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)]}
 const start=2.40,end=3.105,n=72,limit=.82,half=.082;const samples=Array.from({length:n+1},(_,i)=>{
  const d=THREE.MathUtils.lerp(start,end,i/n),p=at(d),a=at(d-.006),b=at(d+.006),dx=(b[0]-a[0])*width,dz=(b[1]-a[1])*height,l=Math.hypot(dx,dz),nx=dz/l,nz=-dx/l;
  const taper=.62+.38*Math.min(THREE.MathUtils.smoothstep(d,start,start+.12),1-THREE.MathUtils.smoothstep(d,end-.12,end));const w=half*taper*(.98+.018*Math.sin(i*.91)),left:Point=[p[0]+nx*w/width,p[1]+nz*w/height],right:Point=[p[0]-nx*w/width,p[1]-nz*w/height];const raw=elevation(...p),edge=Math.max(elevation(...left),elevation(...right));return {d,p,left,right,raw,base:Math.max(Math.max(raw,edge)+.012,(existingDeck?.(...p)??-10)-.019),top:0}
 });
 const enabled=samples.every(s=>land(...s.p));
 if(enabled)for(const s of samples)s.top=Math.max(...samples.map(t=>t.base-limit*Math.abs(t.d-s.d)))
 let gradeBefore=0,gradeAfter=0,fill=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],d=b.d-a.d;gradeBefore=Math.max(gradeBefore,Math.abs(b.raw-a.raw)/d);gradeAfter=Math.max(gradeAfter,Math.abs(b.top-a.top)/d);fill=Math.max(fill,b.top-b.base)}
 const ready=enabled&&gradeAfter<=limit+.001&&gradeBefore>1&&fill>.025&&fill<.28;
 const mats:THREE.Material[]=[];if(ready){
  const granite=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving');const surface=new THREE.MeshStandardMaterial({color:'#806b50',map:paving?.map??null,bumpMap:paving?.bumpMap??null,bumpScale:.003,roughness:.96,side:THREE.DoubleSide}),wall=new THREE.MeshStandardMaterial({color:'#6a6255',map:granite?.map??null,bumpMap:granite?.bumpMap??null,bumpScale:.004,roughness:.97,side:THREE.DoubleSide});mats.push(surface,wall)
  const geometry=new Map<THREE.Material,{p:number[];uv:number[]}>();type V=[number,number,number];const point=(a:Point,y:number):V=>[(a[0]-.5)*width,y,(a[1]-.5)*height];
  const tri=(m:THREE.Material,a:V,b:V,c:V)=>{const k=geometry.get(m)??{p:[],uv:[]};for(const v of [a,b,c]){k.p.push(...v);k.uv.push((v[0]+v[2])/.11,(m===surface?v[2]:v[1])/.11)}geometry.set(m,k)};
  const quad=(m:THREE.Material,a:V,b:V,c:V,d:V)=>{tri(m,a,b,c);tri(m,a,c,d)};
  for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];quad(surface,point(a.left,a.top),point(b.left,b.top),point(b.right,b.top),point(a.right,a.top));for(const k of ['left','right'] as const){const av=a[k],bv=b[k],ay=Math.min(a.top-.006,elevation(...av)-.012),by=Math.min(b.top-.006,elevation(...bv)-.012);quad(wall,point(av,ay),point(bv,by),point(bv,b.top),point(av,a.top))}}
  for(const [material,data] of geometry){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));g.computeVertexNormals();const o=new THREE.Mesh(g,material);o.castShadow=o.receiveShadow=true;group.add(o)}
 }
 function deckAt(x:number,y:number){if(!ready)return;let best=.10,y0:number|undefined;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],dx=(b.p[0]-a.p[0])*width,dz=(b.p[1]-a.p[1])*height,px=(x-a.p[0])*width,pz=(y-a.p[1])*height,l2=dx*dx+dz*dz,t=(px*dx+pz*dz)/l2,d=Math.hypot(px-t*dx,pz-t*dz);if(t>=-1e-6&&t<=1+1e-6&&d<best){best=d;y0=THREE.MathUtils.lerp(a.top,b.top,t)+.019}}return y0}
 function update(view:{x:number;y:number;zoom:number},visible:boolean){group.visible=ready&&visible&&view.zoom>=4&&Math.abs(view.x-.6916)<.8/view.zoom+.04&&Math.abs(view.y-.6321)<.8/view.zoom+.04}
 return {group,deckAt,update,ready,samples,gradeBefore,gradeAfter,fill,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});for(const mat of mats)mat.dispose()}}
}
