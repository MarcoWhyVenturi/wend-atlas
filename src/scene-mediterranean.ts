import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

/** Native model silhouettes derived from Metronus's existing illustrated
 * landscape: narrow cypress and low, spreading silver-green olives.
 * The vegetation interpretation is local, preserving the source forest mask. */
const TAU=Math.PI*2
const rng=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
function foliageLobe(x:number,y:number,z:number,sx:number,sy:number,sz:number,tint:number,seed:number,detail=0){
 const g=new THREE.IcosahedronGeometry(1,detail),p=g.getAttribute('position'),normals=g.getAttribute('normal'),colors:number[]=[]
 for(let i=0;i<p.count;i++){
  const a=p.getX(i),b=p.getY(i),c=p.getZ(i),rough=1+.11*Math.sin(a*9+b*13+c*14+seed)
  p.setXYZ(i,x+a*sx*rough,y+b*sy*rough,z+c*sz*rough);const n=V(a/sx,b/sy,c/sz).normalize();normals.setXYZ(i,n.x,n.y,n.z)
  const f=tint*(.78+.22*(b*.5+.5))*(.92+.15*Math.sin(a*14+b*17+c*9+seed))
  colors.push(f*.96,f*1.025,f*.90)
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.deleteAttribute('uv');return g
}
function leafPatch(clusters:{o:THREE.Vector3;s:THREE.Vector3}[],seed:number,olive:boolean){
 const r=rng(seed),p:number[]=[],col:number[]=[],idx:number[]=[]
 function leaf(o:THREE.Vector3,a:number,b:number,len:number,w:number,tint:number){
  const along=V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)),side=V(-Math.sin(a),0,Math.cos(a)),normal=along.clone().cross(side).normalize(),n=p.length/3
  const v=[o.clone().addScaledVector(along,-len*.5),o.clone().addScaledVector(side,w*.52),o.clone().addScaledVector(along,len*.5),o.clone().addScaledVector(side,-w*.52),o.clone().addScaledVector(normal,w*.20)]
  for(let i=0;i<v.length;i++){p.push(...v[i].toArray());const f=tint*(i===4?1.11:.93);col.push(f*(olive?.99:.90),f*1.035,f*(olive?.94:.78))}
  idx.push(n,n+1,n+4,n+1,n+2,n+4,n+2,n+3,n+4,n+3,n,n+4)
 }
 for(const clu of clusters)for(let k=0;k<(olive?43:22);k++){
  const a=r()*TAU,h=r()*2-1,d=Math.sqrt(1-h*h),radius=.66+r()*.45
  const o=clu.o.clone().add(V(Math.cos(a)*clu.s.x*d*radius,h*clu.s.y*radius,Math.sin(a)*clu.s.z*d*radius))
  const len=(olive?.036:.024)+r()*(olive?.024:.017)
  leaf(o,a+r(),(r()-.5)*1.6,len,len*(olive?.21:.16),.58+r()*.43)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();const unfolded=g.toNonIndexed();g.dispose();return unfolded
}
function trunk(olive:boolean,detail:boolean){
 const r=rng(olive?7317:1937),parts:THREE.BufferGeometry[]=[]
 const pipe=(points:THREE.Vector3[],radius:number,tip:number)=>{
  for(let k=0;k<points.length-1;k++){
   const a=points[k],b=points[k+1],t=k/(points.length-1),u=(k+1)/(points.length-1),d=b.clone().sub(a)
   const g=new THREE.CylinderGeometry(radius+(tip-radius)*u,radius+(tip-radius)*t,d.length(),detail?10:5,1,false)
   g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);parts.push(g.toNonIndexed());g.dispose()
  }
 }
 if(olive){
  // Branches split low from a visibly gnarled, twisted trunk.
  pipe([V(0,-.018,0),V(.038,.16,-.018),V(-.024,.285,.014),V(.014,.39,0)],.056,.021)
  for(let j=0;j<5;j++){
   const a=j*TAU/5+r()*.3,x=Math.cos(a),z=Math.sin(a)
   pipe([V(0,.20,0),V(x*.10,.32,z*.10),V(x*.20,.46,z*.20),V(x*.23,.53,z*.23)],.024,.0045)
   if(detail)for(const side of [-1,1])pipe([V(x*.10,.32,z*.10),V(Math.cos(a+side*.46)*.20,.45,Math.sin(a+side*.46)*.20)],.009,.003)
  }
  for(let i=0;i<5;i++){const a=i*TAU/5;pipe([V(Math.cos(a)*.079,0,Math.sin(a)*.079),V(.008,.13,-.009)],.014,.024)}
 }else{
  pipe([V(0,-.015,0),V(.009,.23,.003),V(-.004,.52,.01),V(.004,.96,0)],.023,.006)
  if(detail)for(let k=0;k<7;k++){const y=.29+k*.087,j=k*1.41;pipe([V(0,y,0),V(Math.cos(j)*.062,y+.07,Math.sin(j)*.062)],.007,.0015)}
 }
 const merged=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return merged
}
function crown(olive:boolean,near:boolean){
 const r=rng(olive?92973:23820),parts:THREE.BufferGeometry[]=[],clusters:{o:THREE.Vector3;s:THREE.Vector3}[]=[]
 const add=(x:number,y:number,z:number,sx:number,sy:number,sz:number,seed:number,tint:number,details=0)=>{
  parts.push(foliageLobe(x,y,z,sx,sy,sz,tint,seed,details));clusters.push({o:V(x,y,z),s:V(sx,sy,sz)})
 }
 if(olive){
  // Low multi-stem silver-green canopy with small irregular leaf clouds
  // and open gaps between the gnarled branches. Near trees are no longer
  // a handful of opaque spherical clumps.
  if(!near){
   add(0,.48,0,.105,.10,.115,1,.60,1)
   for(let j=0;j<6;j++){const a=j*TAU/6+.2,x=Math.cos(a)*(.155+r()*.045),z=Math.sin(a)*(.155+r()*.045);add(x,.49+r()*.075,z,.097+r()*.03,.068+r()*.03,.105+r()*.024,j,.63+r()*.11,1)}
   add(.026,.59,-.024,.095,.061,.10,12,.78,1)
  }else{
   add(.015,.48,-.012,.075,.072,.084,1,.60,1);
   for(let j=0;j<6;j++){
    const a=j*TAU/6+.2+(r()-.5)*.19,rad=.145+r()*.065,x=Math.cos(a)*rad,z=Math.sin(a)*rad,y=.471+r()*.105;
    add(x,y,z,.067+r()*.021,.050+r()*.021,.071+r()*.017,j,.62+r()*.11,1);
    for(let k=0;k<3;k++){
     const q=a+(k-1)*.94+(r()-.5)*.4,reach=.041+r()*.041;
     add(x+Math.cos(q)*reach,y+(r()-.44)*.093,z+Math.sin(q)*reach,.043+r()*.025,.034+r()*.022,.048+r()*.021,j*7+k,.68+r()*.13,0)
    }
   }
   add(.026,.591,-.024,.071,.041,.079,12,.78,1);
   add(-.04,.554,.044,.064,.038,.064,13,.70,1)
  }
 }else{
  for(let j=0;j<11;j++){
   const t=(j+.5)/11,y=.24+t*.76,rad=.095*Math.pow(Math.sin(Math.PI*(.1+t*.90)),.68)+.013
   add(.011*Math.sin(j*1.6),y,.008*Math.cos(j*1.33),rad,.10-t*.035,rad*.84,j,.48+t*.30,near?1:0)
   if(near)for(let k=0;k<3;k++){const a=k*TAU/3+j*1.43;add(Math.cos(a)*rad*.53,y+(r()-.5)*.035,Math.sin(a)*rad*.53,rad*.52,.053,rad*.47,j*5+k,.60+t*.20,0)}
  }
  add(.002,1.00,0,.021,.055,.019,27,.84)
 }
 if(near)parts.push(leafPatch(clusters,olive?18371:62423,olive))
 // All input geometries are non-indexed for a single instanced draw call.
 const unfolded=parts.map(g=>g.index?g.toNonIndexed():g);const merged=mergeGeometries(unfolded)!;if(!merged)throw Error('Mediterranean crown geometry could not be merged');unfolded.forEach((g,i)=>{if(g!==parts[i])g.dispose()});parts.forEach(g=>g.dispose());return merged
}
export function createMediterraneanTrees(){
 const cypress={far:crown(false,false),near:crown(false,true),stem:trunk(false,false),detailStem:trunk(false,true)}
 const olive={far:crown(true,false),near:crown(true,true),stem:trunk(true,false),detailStem:trunk(true,true)}
 return [cypress,olive]
}
