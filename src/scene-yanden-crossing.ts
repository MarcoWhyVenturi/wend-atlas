// Native terrain-draped dressing along the author-registered Great Yanden Crossing.
// No changes to shoreline, elevation, roads, gameplay physics or anchor.
// The points below are sampled from the existing registered road alpha raster.
import * as THREE from 'three'
type Ground={width:number;height:number;elevation:(x:number,y:number)=>number;land:(x:number,y:number)=>boolean;roadDistance:(x:number,y:number)=>number;riverBank:(x:number,y:number)=>number;granite?:THREE.Texture}
export const yandenAnchor=[.56494140625,.39122315592903834] as const
const line=[[0,0],[.25,-.13],[.6,-.15],[1,-.12],[1.5,-.15],[2,-.17],[2.5,-.17],[3,-.23],[3.4,-.35],[3.8,-.65],[4,-.88]]
const clamp=(a:number)=>Math.max(0,Math.min(1,a))
const rand=(a:number)=>{const n=Math.sin(a*127.1+12.8)*43758.5453;return n-Math.floor(n)}
function route(x:number){let i=1;while(i<line.length-1&&x>line[i][0])i++;const a=line[i-1],b=line[i],t=clamp((x-a[0])/(b[0]-a[0]));return a[1]+(b[1]-a[1])*t}
export function createYandenPass(c:Ground){
 const [ax,az]=yandenAnchor; const base=c.elevation(ax,az),group=new THREE.Group()
 group.name='Great Yanden Crossing - registered road rock shoulders'
 const pos:number[]=[],col:number[]=[],tex:number[]=[]
 const stone=new THREE.Color('#a39c8e'),shade=new THREE.Color('#696a60'),warm=new THREE.Color('#b3a896')
 const uv=(x:number,z:number)=>[ax+x/c.width,az+z/c.height] as const
 const ground=(x:number,z:number)=>c.elevation(...uv(x,z))-base
 const clear=(x:number,z:number)=>{const p=uv(x,z);return c.land(...p)&&c.roadDistance(...p)>.14&&c.riverBank(...p)>.17}
 const triangle=(a:number[],b:number[],d:number[],t:number)=>{const color=stone.clone().lerp(t>.55?warm:shade,Math.abs(t-.55)*.64);for(const v of [a,b,d]){pos.push(...v);col.push(color.r,color.g,color.b);tex.push(v[0]*2.7+v[2]*.8,v[1]*2.6+v[2]*1.3)}}
 // Short separated faces extend up into the existing eastern slopes; not a wall
 // stretching through the adjacent plain. Opposed irregular shoulders leave
 // the road open, with naturally broken crests and a slope into surrounding terrain.
 let pieces=0
 for(const side of [-1,1])for(let i=0;i<12;i++){
   if(side>0&&![1,4,7,9].includes(i))continue
   const x=.38+i*.305+(rand(i+side*19)-.5)*.15,z=route(x)+side*(.34+rand(i+side*79)*.17)
   const length=.27+rand(i+side*13)*.29,depth=.30+rand(i+side*24)*.32
   const taper=Math.sin(Math.PI*clamp((x-.02)/4.08));const height=(side<0?.51:.25)*Math.max(.24,taper)*(.55+rand(i+side*12)*.70)
   const corners=[[x-length*.54,z+side*.07],[x-length*.18,z],[x+length*.35,z+side*.04],[x+length*.56,z+side*depth*.31],[x+length*.30,z+side*depth],[x-length*.35,z+side*depth*.90],[x-length*.58,z+side*depth*.48]]
   if(![...corners,[x,z+side*depth*.5],[x,z]].every(([a,b])=>clear(a,b)))continue
   const low=corners.map(([a,b])=>[a,ground(a,b)-.075,b])
   // Irregular rings break each face into asymmetric planes, not rectangular
   // masonry. Top and back dissolve into the slope; sharp exposed faces face
   // the existing road without covering it.
   const middle=corners.map(([a,b],k)=>[a+(x-a)*.10,ground(a,b)+height*(k<3?.56:.36)*(1+rand(i*27+k)*.27),b+side*(k<3?.028:0)])
   const top=corners.map(([a,b],k)=>[a+(x-a)*(.24+rand(i*7+k)*.18),ground(a,b)+height*(k<3?.86:.42)*(1+rand(i*12+k)*.38),b+side*(k<3?.10:0)])
   const crown=[x+(rand(i+4)-.5)*length*.32,ground(x,z+side*depth*.55)+height*1.04,z+side*depth*.55]
   for(let k=0;k<corners.length;k++){const n=(k+1)%corners.length;triangle(low[k],low[n],middle[n],rand(i*45+k));triangle(low[k],middle[n],middle[k],rand(i*45+k+.5));triangle(middle[k],middle[n],top[n],rand(i*85+k));triangle(middle[k],top[n],top[k],rand(i*85+k+.3));triangle(top[k],top[n],crown,.65+rand(i*33+k)*.2)}
   pieces++
 }
 const geometry=new THREE.BufferGeometry()
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));geometry.computeVertexNormals()
 const material=new THREE.MeshStandardMaterial({vertexColors:true,map:c.granite??null,roughness:1,metalness:0,side:THREE.DoubleSide})
 const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
 group.userData.modelArchetype='yanden-pass';group.userData.passPieces=pieces;group.userData.passTriangles=pos.length/9;group.userData.passRegistered=true;group.userData.atlasLift=.09
 return {group,pieces,triangles:pos.length/9,dispose(){geometry.dispose();material.dispose();group.removeFromParent()}}
}


// The same sampled faces are used in map and inspector; inspector adds a local
// section of the real underlying terrain and a matching surveyed road ribbon.
let nativeGround:Ground|null=null
export function setYandenPassGround(c:Ground|null){nativeGround=c}
export function yandenPassModel(study=false){
 if(!nativeGround){const g=new THREE.Group();g.userData.modelArchetype='yanden-pass';return g}
 const c=nativeGround,pass=createYandenPass(c),g=pass.group
 if(study){
  const [ax,az]=yandenAnchor,base=c.elevation(ax,az),h=(x:number,z:number)=>c.elevation(ax+x/c.width,az+z/c.height)-base
  const bed=new THREE.PlaneGeometry(4.5,1.9,45,19);bed.rotateX(-Math.PI/2);bed.translate(1.9,0,-.25)
  const v=bed.attributes.position;for(let i=0;i<v.count;i++)v.setY(i,h(v.getX(i),v.getZ(i))-.006);v.needsUpdate=true;bed.computeVertexNormals()
  const bedMesh=new THREE.Mesh(bed,new THREE.MeshStandardMaterial({color:0x6c7057,roughness:1}));bedMesh.receiveShadow=true;g.add(bedMesh)
  const track:number[]=[],indices:number[]=[]
  for(let i=0;i<=40;i++){const x=i/10,z=route(x);for(const d of [-.095,.095])track.push(x,h(x,z+d)+.012,z+d);if(i<40){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3)}}
  const road=new THREE.BufferGeometry();road.setAttribute('position',new THREE.Float32BufferAttribute(track,3));road.setIndex(indices);road.computeVertexNormals()
  const roadMesh=new THREE.Mesh(road,new THREE.MeshStandardMaterial({color:0x795738,roughness:1,side:THREE.DoubleSide}));roadMesh.receiveShadow=true;g.add(roadMesh)
 }
 return g
}
