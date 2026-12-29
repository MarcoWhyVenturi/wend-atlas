import * as THREE from 'three'

type Ground={width:number;height:number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>string;clearSurface?:(x:number,y:number)=>boolean;urbanGround?:(x:number,y:number)=>boolean;excluded:[number,number][];climate?:(x:number,y:number)=>{dry:number;ash:number;cold:number};granite?:THREE.Texture}
const rng=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
/** Native fracture shelves, sculpted from a small set of variable stone
 * volumes and placed along the existing real mountain contour. No relief,
 * water, road, place or border coordinates are changed. */
export function createMountainStrata(g:Ground){
 const group=new THREE.Group();group.name='Contour-aligned fractured mountain strata'
 const rand=rng(713895),dummy=new THREE.Object3D(),geoList:THREE.BufferGeometry[]=[],mats:THREE.MeshStandardMaterial[]=[]
 function sculpt(seed:number){
  const r=rng(seed),p:number[]=[],c:number[]=[],uv:number[]=[]
  const face=(a:number[],b:number[],d:number[],tone:number)=>{for(const [i,v] of [a,b,d].entries()){p.push(...v);const f=tone*(.94+i*.04);c.push(f,f*.99,f*.95);uv.push(v[0]*1.7+v[2]*.3,v[1]*2.9+v[2]*.5)}}
  function slab(cx:number,cy:number,cz:number,w:number,h:number,depth:number,tilt:number){
   const n=9,bottom:number[][]=[],top:number[][]=[]
   for(let i=0;i<n;i++){const a=i*Math.PI*2/n+(r()-.5)*.11,rr=.73+r()*.39,x=Math.cos(a)*w*.5*rr,z=Math.sin(a)*depth*.5*rr
    bottom.push([cx+x,cy+tilt*x,cz+z]);top.push([cx+x*(.75+r()*.22)+.035,cy+h+tilt*x+(r()-.5)*h*.23,cz+z*(.72+r()*.22)])
   }
   const mid=[cx+.035,cy+h*.96,cz]
   for(let i=0;i<n;i++){const j=(i+1)%n,tone=.70+r()*.18
    const shoulder=bottom[i].map((v,k)=>(v+top[i][k])*.5);shoulder[0]+=(r()-.5)*w*.12;shoulder[2]+=(r()-.5)*depth*.09;face(bottom[i],shoulder,bottom[j],tone*.87);face(bottom[j],shoulder,top[j],tone+.035);face(shoulder,top[i],top[j],tone+.07)
    face(top[i],mid,top[j],.94+r()*.09)
   }
  }
  // Larger bedrock base, three shifted sheets and a few broken talus chips.
  slab(0,-.15,0,1.0,.33,.79,-.09)
  slab(-.12,.12,.015,.91,.17,.65,-.13)
  slab(.025,.25,-.032,.73,.16,.59,-.16)
  slab(.10,.39,-.06,.47,.09,.44,-.13)
  for(let i=0;i<6;i++)slab((r()-.5)*.88,-.07,(r()-.5)*.86,.15+r()*.20,.11+r()*.09,.15+r()*.13,(r()-.5)*.20)
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();geoList.push(geo);return geo
 }
 const material=new THREE.MeshStandardMaterial({color:0xffffff,map:g.granite??null,roughness:.96,vertexColors:true,side:THREE.DoubleSide});mats.push(material)
 const shapes=[sculpt(62297),sculpt(63271),sculpt(65314),sculpt(67319),sculpt(69741)]
 const buckets=new Map<string,{x:number;y:number;z:number;size:number;dx:number;dz:number;tint:THREE.Color;v:number}[]>()
 const nx=315,ny=Math.round(nx*g.height/g.width)
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  if(rand()>.23)continue
  const x=(i+.15+rand()*.7)/nx,y=(j+.15+rand()*.7)/ny,z=g.elevation(x,y)
  if(z<.92||z>3.7||g.region(x,y)!=='mountain'||g.clearSurface?.(x,y)||g.urbanGround?.(x,y))continue
  if(g.excluded.some(([cx,cy])=>Math.hypot((x-cx)*g.width,(y-cy)*g.height)<.95))continue
  const eps=.09,dx=(g.elevation(x+eps/g.width,y)-g.elevation(x-eps/g.width,y))/(2*eps),dz=(g.elevation(x,y+eps/g.height)-g.elevation(x,y-eps/g.height))/(2*eps),slope=Math.hypot(dx,dz)
  if(slope<.70||slope>2.6)continue
  const size=.142+rand()*.118,normal=new THREE.Vector2(dx,dz).normalize(),tangent=new THREE.Vector2(-normal.y,normal.x)
  // Extend only onto the same existing mountain surface, never into
  // an adjacent source road, river, coastline or settlement clearance.
  const supports=[[-.5,0],[.5,0],[0,-.36],[0,.36]].every(([a,b])=>{const xx=x+(tangent.x*a+normal.x*b)*size/g.width,yy=y+(tangent.y*a+normal.y*b)*size/g.height;return g.region(xx,yy)==='mountain'&&!g.clearSurface?.(xx,yy)&&!g.urbanGround?.(xx,yy)})
  if(!supports)continue
  const climate=g.climate?.(x,y)??{dry:0,ash:0,cold:0},tint=new THREE.Color('#a1a5a3').lerp(new THREE.Color('#b7a18c'),climate.dry*.65).lerp(new THREE.Color('#6e6a66'),climate.ash*.77).lerp(new THREE.Color('#ccd0cb'),climate.cold*.55)
  tint.multiplyScalar(.90+rand()*.18);const v=Math.floor(rand()*shapes.length),key=Math.floor(x*16)+','+Math.floor(y*9)+','+v,list=buckets.get(key)??[]
  list.push({x,y,z,size,dx,dz,tint,v});buckets.set(key,list)
 }
 const batches:{mesh:THREE.InstancedMesh;x:number;y:number;count:number}[]=[]
 let total=0
 for(const [key,list] of buckets){
  const [tx,ty,v]=key.split(',').map(Number),mesh=new THREE.InstancedMesh(shapes[v],material,list.length)
  for(let i=0;i<list.length;i++){
   const r=list[i],up=new THREE.Vector3(-r.dx,1,-r.dz).normalize(),axis=new THREE.Vector3(-r.dz,0,r.dx).normalize(),forward=axis.clone().cross(up).normalize()
   dummy.position.set((r.x-.5)*g.width,r.z-r.size*.20,(r.y-.5)*g.height)
   dummy.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(axis,up,forward));dummy.scale.set(r.size*1.55,r.size*.72,r.size*.89);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,r.tint)
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.visible=false;group.add(mesh);batches.push({mesh,x:(tx+.5)/16,y:(ty+.5)/9,count:list.length});total+=list.length
 }
 function update(view:{x:number;y:number;zoom:number},enabled:boolean,quality:number){
  group.visible=enabled&&quality>=.75&&view.zoom>=9;let count=0,triangles=0
  for(const b of batches){
   b.mesh.visible=group.visible&&Math.abs(b.x-view.x)<.62/view.zoom+.05&&Math.abs(b.y-view.y)<.75/view.zoom+.08
   if(b.mesh.visible){count+=b.count;triangles+=b.count*b.mesh.geometry.getAttribute('position').count/3}
  }
  return {count,triangles}
 }
 return {group,total,update,dispose(){for(const b of batches)b.mesh.dispose();geoList.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());group.removeFromParent()}}
}
