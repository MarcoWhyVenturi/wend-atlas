import * as THREE from 'three'

/** Independent real water meshes with proximity LOD. Boundary samples in a
 * fine tile carry their coarse-edge endpoints, so displaced water is seamless
 * even when adjacent tiles use different vertex densities. */
export function createWaterTiles(width:number,height:number,material:THREE.ShaderMaterial,isLand?:(x:number,y:number)=>boolean){
 const nx=12,ny=8,w=width*1.28,h=height*1.4,tw=w/nx,th=h/ny,sx=18,sy=Math.max(7,Math.round(sx*th/tw))
 const root=new THREE.Group();root.name='Adaptive real wind-driven ocean geometry';root.position.y=-.09
 type Tile={i:number;j:number;x:number;y:number;wet:boolean;low:THREE.Mesh;high?:THREE.Mesh;lastWanted?:number};const tiles:Tile[]=[]
 // Single low-draw-call surface when seeing the entire continent.
 const overviewGeo=new THREE.PlaneGeometry(w,h,nx*sx,ny*sy);overviewGeo.rotateX(-Math.PI/2);
 const count=overviewGeo.getAttribute('position').count,ovMix=new Float32Array(count);ovMix.fill(-1)
 overviewGeo.setAttribute('waveEdge',new THREE.BufferAttribute(new Float32Array(count*4),4));overviewGeo.setAttribute('waveEdgeMix',new THREE.BufferAttribute(ovMix,1))
 const overview=new THREE.Mesh(overviewGeo,material);overview.name='Water surface · low draw-call world overview';root.add(overview)
 function make(i:number,j:number,factor:number){
  const gx=sx*factor,gy=sy*factor,cx=-w*.5+(i+.5)*tw,cy=-h*.5+(j+.5)*th
  const g=new THREE.PlaneGeometry(tw,th,gx,gy);g.rotateX(-Math.PI/2);g.translate(cx,0,cy)
  const p=g.getAttribute('position'),edges=new Float32Array(p.count*4),t=new Float32Array(p.count);t.fill(-1)
  if(factor>1)for(let row=0;row<=gy;row++)for(let col=0;col<=gx;col++){
    if(row!==0&&row!==gy&&col!==0&&col!==gx)continue
    const k=row*(gx+1)+col,x=p.getX(k),z=p.getZ(k)
    if(row===0||row===gy){const a=Math.floor(col/factor),b=Math.min(sx,a+1);edges.set([cx-tw*.5+tw*a/sx,z,cx-tw*.5+tw*b/sx,z],k*4);t[k]=col/factor-a}
    else{const a=Math.floor(row/factor),b=Math.min(sy,a+1);edges.set([x,cy-th*.5+th*a/sy,x,cy-th*.5+th*b/sy],k*4);t[k]=row/factor-a}
  }
  g.setAttribute('waveEdge',new THREE.BufferAttribute(edges,4));g.setAttribute('waveEdgeMix',new THREE.BufferAttribute(t,1))
  g.computeBoundingSphere();g.boundingSphere!.radius+=.3
  const mesh=new THREE.Mesh(g,material);mesh.name=factor>1?'Water surface · fine wave tessellation':'Water surface · overview';root.add(mesh);return mesh
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=(-w/2+(i+.5)*tw)/width+.5,y=(-h/2+(j+.5)*th)/height+.5;let wet=!isLand;for(let dy=-2;dy<=2&&!wet;dy++)for(let dx=-2;dx<=2&&!wet;dx++){const xx=x+dx*tw/width/4,yy=y+dy*th/height/4;wet=!isLand!(xx,yy)}const low=make(i,j,1);low.visible=false;tiles.push({i,j,x,y,wet,low})}
 // Keep recent detailed water; at most nine tiles are wanted at once.
 const cacheLimit=16;let frame=0,cached=0,evicted=0
 function update(v:{x:number;y:number;zoom:number},quality:'low'|'balanced'|'high'){
  frame++;let count=0,budget=quality==='high'?2:1;const close=v.zoom>=(quality==='high'?7:quality==='balanced'?12:99)
  overview.visible=!close;const rx=.55/v.zoom+tw/width*.49,ry=.70/v.zoom+th/height*.49
  for(const t of tiles){const wanted=close&&t.wet&&Math.abs(t.x-v.x)<rx&&Math.abs(t.y-v.y)<ry;if(wanted)t.lastWanted=frame;if(wanted&&!t.high&&budget>0){budget--;t.high=make(t.i,t.j,4);t.high.visible=false;cached++}t.low.visible=close&&(!wanted||!t.high);if(t.high)t.high.visible=wanted;if(wanted&&t.high)count++}
  // Never remove a wanted tile or its shared material. A later distant
  // revisit uses exactly the pre-existing wave-edge and coarse fallback rules.
  if(cached>cacheLimit){const stale=tiles.filter(t=>t.high&&t.lastWanted!==frame).sort((a,b)=>(a.lastWanted??0)-(b.lastWanted??0));for(const t of stale){if(cached<=cacheLimit)break;t.high!.removeFromParent();t.high!.geometry.dispose();t.high=undefined;cached--;evicted++}}
  return count
 }
 // PlaneGeometry's indexed triangle split is (a,b,d), (b,c,d).
 // Read Float32 vertex and stitched-edge attributes, not a second ideal mesh.
 function sampleWorld(x:number,z:number,displacement:(x:number,z:number)=>number){
  const i=Math.min(nx-1,Math.max(0,Math.floor((x+w*.5)/tw))),j=Math.min(ny-1,Math.max(0,Math.floor((z+h*.5)/th))),tile=tiles[j*nx+i]
  const mesh=overview.visible?overview:tile.high?.visible?tile.high:tile.low
  const gx=overview.visible?nx*sx:mesh===tile.high?sx*4:sx,gy=overview.visible?ny*sy:mesh===tile.high?sy*4:sy
  const px=overview.visible?(x+w*.5)/w*gx:(x+w*.5-i*tw)/tw*gx
  const pz=overview.visible?(z+h*.5)/h*gy:(z+h*.5-j*th)/th*gy
  const col=Math.min(gx-1,Math.max(0,Math.floor(px))),row=Math.min(gy-1,Math.max(0,Math.floor(pz))),u=THREE.MathUtils.clamp(px-col,0,1),v=THREE.MathUtils.clamp(pz-row,0,1)
  const points=mesh.geometry.getAttribute('position'),edges=mesh.geometry.getAttribute('waveEdge'),edgeMix=mesh.geometry.getAttribute('waveEdgeMix')
  function at(k:number){
   const mix=edgeMix.getX(k)
   return points.getY(k)+(mix<0?displacement(points.getX(k),points.getZ(k)):THREE.MathUtils.lerp(displacement(edges.getX(k),edges.getY(k)),displacement(edges.getZ(k),edges.getW(k)),mix))
  }
  const a=row*(gx+1)+col,b=a+gx+1,d=a+1,c=b+1
  return root.position.y+(u+v<=1?at(a)*(1-u-v)+at(b)*v+at(d)*u:at(c)*(u+v-1)+at(b)*(1-u)+at(d)*(1-v))
 }
 return {root,update,sampleWorld,count:tiles.length,get cachedFineTiles(){return cached},get evictedFineTiles(){return evicted},cacheLimit,dispose(){overviewGeo.dispose();for(const t of tiles){t.low.geometry.dispose();t.high?.geometry.dispose()}root.removeFromParent();root.clear()}}
}
