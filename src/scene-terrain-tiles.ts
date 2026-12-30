import * as THREE from 'three'
type View={x:number;y:number;zoom:number}
type Tile={i0:number;i1:number;j0:number;j1:number;cx:number;cy:number;low:THREE.Mesh;high?:THREE.Mesh;lastWanted?:number;active:Uint8Array}

/** Terrain geometry with frustum-cullable shared-attribute overview tiles and
 * much denser close-up tiles. Both use the exact same 16-bit elevation source.
 * Boundary vertices interpolate the coarser edge to prevent LOD cracks. Road
 * and river vertices preserve the base triangle plane so overlays stay aligned. */
export function createTerrainTiles(options:{geometry:THREE.BufferGeometry;material:THREE.Material;width:number;height:number;elevation:(x:number,y:number)=>number;clearSurface:(x:number,y:number)=>boolean}){
 const {geometry,material,width,height,elevation,clearSurface}=options,position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),sx=800,sy=Math.round(sx*height/width),span=sx+1,tx=16,ty=9
 const group=new THREE.Group();group.name='Adaptive regional 3D terrain';const tileMap=new Map<number,number[]>(),active=new Uint8Array(sx*sy),indices=geometry.index!.array
 for(let n=0;n<indices.length;n+=6){const a=indices[n],i=a%span,j=Math.floor(a/span);if(i>=sx||j>=sy)continue;active[j*sx+i]=1;const x=Math.min(tx-1,Math.floor(i*tx/sx)),y=Math.min(ty-1,Math.floor(j*ty/sy));const key=y*tx+x,arr=tileMap.get(key)??[];for(let k=0;k<6;k++)arr.push(indices[n+k]);tileMap.set(key,arr)}
 const tiles:Tile[]=[]
 for(const [key,arr] of tileMap){const x=key%tx,y=Math.floor(key/tx),i0=Math.ceil(x*sx/tx),i1=Math.ceil((x+1)*sx/tx),j0=Math.ceil(y*sy/ty),j1=Math.ceil((y+1)*sy/ty),geo=new THREE.BufferGeometry();for(const name of ['position','normal','uv'])geo.setAttribute(name,geometry.getAttribute(name));geo.setIndex(arr)
   const box=new THREE.Box3(),v=new THREE.Vector3();for(const k of arr){v.fromBufferAttribute(position,k);box.expandByPoint(v)}geo.boundingBox=box;geo.boundingSphere=box.getBoundingSphere(new THREE.Sphere());const low=new THREE.Mesh(geo,material);low.name='Overview terrain tile';group.add(low)
   const local=new Uint8Array((i1-i0)*(j1-j0));for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)local[(j-j0)*(i1-i0)+i-i0]=active[j*sx+i];tiles.push({i0,i1,j0,j1,cx:(i0+i1)/sx*.5,cy:(j0+j1)/sy*.5,low,active:local})
 }
 function baseSurface(x:number,y:number){const gx=THREE.MathUtils.clamp(x,0,1)*sx,gz=THREE.MathUtils.clamp(y,0,1)*sy,i=Math.min(sx-1,Math.floor(gx)),j=Math.min(sy-1,Math.floor(gz)),u=gx-i,v=gz-j,a=position.getY(j*span+i),b=position.getY((j+1)*span+i),e=position.getY(j*span+i+1),c=position.getY((j+1)*span+i+1);return u+v<=1?a+(e-a)*u+(b-a)*v:c+(b-c)*(1-u)+(e-c)*(1-v)}
 function makeHigh(t:Tile){const factor=3,nx=(t.i1-t.i0)*factor,ny=(t.j1-t.j0)*factor,p:number[]=[],n:number[]=[],u:number[]=[],ix:number[]=[],eps=.00042,vec=new THREE.Vector3();
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const x=(t.i0+i/factor)/sx,y=(t.j0+j/factor)/sy,edge=i===0||i===nx||j===0||j===ny;const h=edge||clearSurface(x,y)?baseSurface(x,y):elevation(x,y);
    p.push((x-.5)*width,h,(y-.5)*height);u.push(x,1-y)
    const dx=(elevation(x+eps,y)-elevation(x-eps,y))/(2*eps*width),dy=(elevation(x,y+eps)-elevation(x,y-eps))/(2*eps*height);vec.set(-dx,1,-dy).normalize();n.push(vec.x,vec.y,vec.z)
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=Math.floor(j/factor)*(t.i1-t.i0)+Math.floor(i/factor);if(!t.active[k])continue;const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));geo.setIndex(ix);geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,material);mesh.name='Fine regional terrain tile · 3× subdivisions';group.add(mesh);return mesh
 }
 // Keep an ample recent working set; the wanted set never exceeds 20.
 const cacheLimit=32;let frame=0,cached=0,evicted=0
 function update(v:View,quality:'low'|'balanced'|'high'){frame++;let n=0,budget=quality==='high'?2:1;const close=v.zoom>=(quality==='high'?7:quality==='balanced'?11:30),dx=.62/v.zoom+.042,dy=.76/v.zoom+.065;
  for(const tile of tiles){const wanted=close&&Math.abs(tile.cx-v.x)<dx&&Math.abs(tile.cy-v.y)<dy;if(wanted)tile.lastWanted=frame;if(wanted&&!tile.high&&budget>0){budget--;tile.high=makeHigh(tile);cached++}tile.low.visible=!wanted||!tile.high;if(tile.high)tile.high.visible=wanted;if(wanted&&tile.high)n++}
  // Evict only after all current wanted tiles have been marked. The same
  // coarse fallback and generation budget are used for distant revisits.
  if(cached>cacheLimit){const stale=tiles.filter(t=>t.high&&t.lastWanted!==frame).sort((a,b)=>(a.lastWanted??0)-(b.lastWanted??0));for(const t of stale){if(cached<=cacheLimit)break;t.high!.removeFromParent();t.high!.geometry.dispose();t.high=undefined;cached--;evicted++}}
  return n
 }
 return {group,update,count:tiles.length,get cachedFineTiles(){return cached},get evictedFineTiles(){return evicted},cacheLimit,dispose:()=>{for(const t of tiles){t.low.geometry.dispose();t.high?.geometry.dispose()}group.removeFromParent()}}
}
