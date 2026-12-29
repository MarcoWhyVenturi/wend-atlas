import * as THREE from 'three'
import bridgeData from './bridge-anchors.json'
import caravanData from './caravan-routes.json'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {getBridgeSurface} from './scene-architecture'

/**
 * Bridge miniatures are artistic reconstructions of crossings where the
 * existing road linework overlaps the original freshwater mask. No new road,
 * settlement, name, or canonical historical architectural style is asserted.
 */
type BridgeGround={land:(x:number,y:number)=>boolean;roadDistance:(x:number,y:number)=>number;riverBank:(x:number,y:number)=>number}
export function createBridges(width:number,height:number,elevation:(x:number,y:number)=>number,ground?:BridgeGround){
  const world=new THREE.Group();world.name='Nine interpreted stone and timber crossings'
  // Match actual architecture surfaces rather than casting every crossing
  // in a flat orange or solid beige. The shared textures remain owned by the
  // architecture cache; this module only owns its independently tinted mats.
  const stone=getBridgeSurface('stone'),paving=getBridgeSurface('paving'),wood=getBridgeSurface('wood')
  const surface=(color:string,m:{map:THREE.Texture|null;bumpMap:THREE.Texture|null},bumpScale=.0032)=>new THREE.MeshStandardMaterial({color,map:m.map,bumpMap:m.bumpMap,bumpScale,roughness:.95,metalness:.015,vertexColors:true})
  const materials={
    wall:surface('#b0aa94',stone),
    light:surface('#d1c8af',stone),
    dark:surface('#8a8978',stone),
    coping:surface('#e0d5bc',stone),
    road:surface('#c2b69e',paving,.0024),
    timber:surface('#958671',wood,.002),
    metal:new THREE.MeshStandardMaterial({color:'#4d473f',metalness:.2,roughness:.7,vertexColors:true})
  }
  const unit=new THREE.BoxGeometry(1,1,1)
  const geometries:THREE.BufferGeometry[]=[unit]
  let approachProfile:Record<string,unknown>|null=null
  const bridges:{root:THREE.Group;x:number;y:number;axis:THREE.Vector2;half:number;width:number;deck:(v:number)=>number;approachEnd:number;approach?:(v:number,z:number)=>number}[]=[]
  const addBox=(root:THREE.Group,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,rz=0)=>{
    const m=new THREE.Mesh(unit,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rz;root.add(m);return m
  }
  const section=(shape:THREE.Shape,depth:number,mat:THREE.Material,root:THREE.Group,z:number)=>{
    const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:16});geometries.push(geo)
    const m=new THREE.Mesh(geo,mat);m.position.z=z;root.add(m);return m
  }
  for(const a of bridgeData.anchors){
    const [x,y]=a.xy,[ux,uy]=a.axis
    const axis=new THREE.Vector2(ux*width/bridgeData.maskWidth,uy*height/bridgeData.maskHeight).normalize()
    const span=Math.max(.15,a.spanPixels*width/bridgeData.maskWidth)
    const half=span*.5+.16,opening=span*.48,deckWidth=Math.min(.26,Math.max(.13,span*.37))
    const sample=(v:number)=>elevation(x+axis.x*v/width,y+axis.y*v/height)
    const lo=sample(-half),hi=sample(half),mid=sample(0)
    // Crossing 08 meets the steep western city shoulder. Survey the short
    // registered dry roadway outside the existing Vigerval footprint; no
    // source-map terrain or route is edited, and do not extend into masonry.
    const approachEnd=.49,grid=8,crossSteps=8,midCross=crossSteps/2,halfWidth=deckWidth*.485
    const acrossZ=(j:number)=>(j/midCross-1)*halfWidth
    const coord=(v:number,z:number)=>[x+(axis.x*v-axis.y*z)/width,y+(axis.y*v+axis.x*z)/height] as const
    const open=(v:number,z:number)=>{const uv=coord(v,z);return !!ground&&ground.land(...uv)&&ground.roadDistance(...uv)<.11&&ground.riverBank(...uv)>.09&&((uv[0]-.6976135040745053)*width)<-.755}
    const groundAt=(v:number,z:number)=>elevation(...coord(v,z))
    const adjusted=a.id==='crossing-08'&&!!ground&&Array.from({length:grid+1},(_,i)=>half+(approachEnd-half)*i/grid).every(v=>Array.from({length:crossSteps+1},(_,j)=>acrossZ(j)).every(z=>open(v,z)))
    const west=lo+.033,east=adjusted?Math.max(hi+.033,groundAt(approachEnd,0)+.036):hi+.033
    const oldHump=Math.max(.065,mid+.14-(lo+hi)/2)
    const oldCenter=(lo+hi)/2+.033+oldHump
    // Maintain the old center/arch clearance, not its steep downhill lip.
    const crown=adjusted?Math.max(.012,oldCenter-(west+east)/2):oldHump
    const slope=(east-west)/(2*half)
    const deck=(v:number)=>THREE.MathUtils.lerp(west,east,(v+half)/(2*half))+crown*Math.max(0,1-(v/half)**2)
    const approachRows:number[][]=[]
    if(adjusted)for(let i=0;i<=grid;i++){
      const t=i/grid,v=THREE.MathUtils.lerp(half,approachEnd,t),blend=THREE.MathUtils.smoothstep(t,0,1),native=groundAt(v,0)+.031,end=groundAt(approachEnd,0)+.031
      const center=Math.max(native,THREE.MathUtils.lerp(east,end,blend))
      approachRows.push(Array.from({length:crossSteps+1},(_,j)=>acrossZ(j)).map(z=>i===0?east:i===grid?groundAt(v,z)+.031:z===0?center:Math.max(groundAt(v,z)+.031,THREE.MathUtils.lerp(center,groundAt(v,z)+.031,blend*.86))))
    }
    // Exact interpolation on the apron triangles, also used by caravan wheels.
    const approach=(v:number,z:number)=>{
      const t=THREE.MathUtils.clamp((v-half)/(approachEnd-half)*grid,0,grid),i=Math.min(grid-1,Math.floor(t)),u=t-i
      const across=THREE.MathUtils.clamp((z/halfWidth+1)*midCross,0,crossSteps),j=Math.min(crossSteps-1,Math.floor(across)),w=across-j
      const a=approachRows[i][j],b=approachRows[i+1][j],c=approachRows[i+1][j+1],d=approachRows[i][j+1]
      return w<=u?a+(b-a)*u+(c-b)*w:a+(d-a)*w+(c-d)*u
    }
    const base=Math.min(lo,hi,mid)-.075
    const spring=Math.min(lo,hi,mid)-.011
    const rise=Math.max(.045,deck(0)-spring-.045)
    const archTop=(v:number)=>spring+rise*Math.sqrt(Math.max(0,1-(v/opening)**2))
    const root=new THREE.Group();root.name=a.id;root.position.set((x-.5)*width,0,(y-.5)*height);root.rotation.y=-Math.atan2(axis.y,axis.x)
    // Two short crossings get a wooden deck and trestles rather than a stone
    // vault where the original river is less than a few source pixels across.
    const wooden=span<.22
    if(!wooden){
      const sh=new THREE.Shape()
      sh.moveTo(-half,base);sh.lineTo(-opening,base);sh.lineTo(-opening,spring)
      for(let j=0;j<=24;j++){const v=-opening+opening*2*j/24;sh.lineTo(v,archTop(v))}
      sh.lineTo(opening,base);sh.lineTo(half,base);sh.lineTo(half,deck(half)-.025)
      for(let j=16;j>=0;j--){const v=-half+2*half*j/16;sh.lineTo(v,deck(v)-.025)}
      sh.closePath()
      section(sh,deckWidth*.90,materials.wall,root,-deckWidth*.45)
      // Individual wedges at the arch opening give the stone vault a genuine
      // silhouette, side depth and lighter weathered voussoirs.
      for(const side of [-1,1]){
        for(let j=0;j<11;j++){
          const p=Math.PI-(Math.PI*j/11),q=Math.PI-(Math.PI*(j+1)/11)
          const wedge=new THREE.Shape(),gap=.018
          const p1=p-gap,q1=q+gap,rr=.024
          wedge.moveTo(Math.cos(p1)*opening,spring+Math.sin(p1)*rise)
          wedge.lineTo(Math.cos(q1)*opening,spring+Math.sin(q1)*rise)
          wedge.lineTo(Math.cos(q1)*(opening+rr),spring+Math.sin(q1)*(rise+rr))
          wedge.lineTo(Math.cos(p1)*(opening+rr),spring+Math.sin(p1)*(rise+rr));wedge.closePath()
          section(wedge,.012,j===5?materials.coping:j%3===0?materials.dark:materials.light,root,side*deckWidth*.453-.006)
        }
      }
    }else{
      // Repeated trestles, rail posts and an actual wooden deck with gaps.
      for(const v of [-half*.74,half*.74])for(const side of [-1,1]){
        const top=deck(v)-.016,bottom=sample(v)-.075
        addBox(root,materials.timber,v,(top+bottom)/2,side*deckWidth*.33,.029,top-bottom,.028)
      }
      for(let j=0;j<9;j++){
        const v=-half+2*half*(j+.5)/9
        addBox(root,materials.timber,v,deck(v)-.015,0,2*half/9*.94,.027,deckWidth)
      }
    }
    if(!wooden)for(const side of [-1,1]){
      for(const v of [-half*.74,half*.74]){
        const low=sample(v)-.045,top=deck(v)-.016,h=Math.max(.045,top-low)
        addBox(root,materials.dark,v,(top+low)/2,side*deckWidth*.49,.043,h,.033)
        addBox(root,materials.light,v,top-.018,side*deckWidth*.51,.052,.022,.040)
      }
    }
    const steps=18
    for(let j=0;j<steps;j++){
      const a=-half+2*half*j/steps,b=-half+2*half*(j+1)/steps,center=(a+b)/2
      const ya=deck(a),yb=deck(b),dy=yb-ya,rot=Math.atan2(dy,b-a),len=Math.hypot(b-a,dy)
      if(!wooden)addBox(root,j%4===0?materials.light:materials.road,center,(ya+yb)/2-.012,0,len+.003,.031,deckWidth,rot)
      for(const side of [-1,1]){
        const z=side*deckWidth*.47
        if(!wooden){addBox(root,materials.dark,center,(ya+yb)/2+.015,z,len+.002,.045,.026,rot);addBox(root,materials.coping,center,(ya+yb)/2+.043,z,len+.002,.018,.035,rot)}
        else addBox(root,materials.timber,center,(ya+yb)/2+.060,z,len+.002,.016,.017,rot)
      }
    }
    for(const v of [-half,half])for(const side of [-1,1]){
      const z=side*deckWidth*.47,mat=wooden?materials.timber:materials.light
      addBox(root,mat,v,deck(v)+.042,z,.038,.09,.042)
      if(!wooden)addBox(root,materials.coping,v,deck(v)+.095,z,.049,.017,.053)
    }
    if(wooden)for(const v of [-half*.70,-half*.35,0,half*.35,half*.70])for(const side of [-1,1]){
      addBox(root,materials.timber,v,deck(v)+.027,side*deckWidth*.47,.017,.079,.018)
      addBox(root,materials.metal,v,deck(v)+.051,side*deckWidth*.48,.007,.008,.020)
    }
    // A threshold at each abutment ties the deck to the road on the relief.
    for(const v of [-half,half])addBox(root,wooden?materials.timber:materials.dark,v,deck(v)-.02,0,.061,.061,deckWidth*1.08,Math.atan(slope))
    // A small continuous supported apron on existing dry ground. Each cross
    // section approaches the real road terrain and every vertical skirt
    // reaches its exact underlying surface. No projecting cantilever.
    if(adjusted){
      const samples=approachRows.map((r,i)=>({at:THREE.MathUtils.lerp(half,approachEnd,i/grid),center:r[midCross],native:groundAt(THREE.MathUtils.lerp(half,approachEnd,i/grid),0)+.031}))
      let minRoad=Infinity,maxRoad=0,minRiver=Infinity,minCastle=Infinity,maxLookupError=0,maxGrade=0
      for(let i=0;i<=grid;i++){
        const v=samples[i].at
        for(let j=0;j<=crossSteps;j++){const z=acrossZ(j),uv=coord(v,z),r=ground!.roadDistance(...uv)
          minRoad=Math.min(minRoad,r);maxRoad=Math.max(maxRoad,r);minRiver=Math.min(minRiver,ground!.riverBank(...uv));minCastle=Math.min(minCastle,-.746-(uv[0]-.6976135040745053)*width);maxLookupError=Math.max(maxLookupError,Math.abs(approach(v,z)-approachRows[i][j]))
        }
        if(i)maxGrade=Math.max(maxGrade,Math.abs(samples[i].center-samples[i-1].center)/(samples[i].at-samples[i-1].at))
      }
      const route=caravanData.routes.find(r=>r.id==='caravan-02')?.points??[]
      let routeZ=0
      for(let i=1;i<route.length;i++){
        const project=(p:number[])=>{const dx=(p[0]-x)*width,dz=(p[1]-y)*height;return [dx*axis.x+dz*axis.y,-dx*axis.y+dz*axis.x]}
        const [v0,z0]=project(route[i-1]),[v1,z1]=project(route[i])
        if(v0!==v1&&Math.min(v0,v1)<=approachEnd&&Math.max(v0,v1)>=approachEnd){routeZ=THREE.MathUtils.lerp(z0,z1,(approachEnd-v0)/(v1-v0));break}
      }
      const routeSeamError=Math.abs(approach(approachEnd,routeZ)-(groundAt(approachEnd,routeZ)+.031))
      approachProfile={id:a.id,routeZ,routeSeamError,oldWest:lo+.033,west:deck(-half),oldCenter,center:deck(0),oldEast:hi+.033,east:deck(half),end:samples.at(-1)!.center,endNative:samples.at(-1)!.native,minRoad,maxRoad,minRiver,minCastle,maxLookupError,maxGrade,samples}
      const top:number[]=[],wall:number[]=[]
      const quad=(p:number[],aa:number[],bb:number[],cc:number[],dd:number[])=>p.push(...aa,...bb,...cc,...aa,...cc,...dd)
      for(let i=0;i<grid;i++){
        const v0=THREE.MathUtils.lerp(half,approachEnd,i/grid),v1=THREE.MathUtils.lerp(half,approachEnd,(i+1)/grid)
        for(let j=0;j<crossSteps;j++){
          const z0=acrossZ(j),z1=acrossZ(j+1)
          quad(top,[v0,approachRows[i][j],z0],[v0,approachRows[i][j+1],z1],[v1,approachRows[i+1][j+1],z1],[v1,approachRows[i+1][j],z0])
        }
        for(const z of [-halfWidth,halfWidth]){
          const j=z<0?0:crossSteps,y0=approachRows[i][j],y1=approachRows[i+1][j]
          const a=[v0,Math.min(y0-.006,groundAt(v0,z)-.012),z],b=[v1,Math.min(y1-.006,groundAt(v1,z)-.012),z],c=[v1,y1,z],d=[v0,y0,z]
          if(z>0)quad(wall,a,b,c,d);else quad(wall,a,d,c,b)
        }
      }
      for(const [coords,mat] of [[top,materials.road],[wall,materials.wall]] as const){
        const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));geo.computeVertexNormals();geometries.push(geo)
        const mesh=new THREE.Mesh(geo,mat);root.add(mesh)
      }
    }
    // Batch static stonework by material. A crossing is six or seven draw
    // calls, rather than a separate draw for every voussoir and paving stone.
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>()
    for(const item of [...root.children]){
      if(!(item instanceof THREE.Mesh)||Array.isArray(item.material))continue
      item.updateMatrix()
      const part=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone()
      part.applyMatrix4(item.matrix)
      // Every face receives a world-scale surface projection. This prevents
      // repeated whole-block UV squares and provides coherent masonry joints
      // and wood grain across the actual curved bridge deck.
      const pp=part.getAttribute('position'),nn=part.getAttribute('normal'),uv=new Float32Array(pp.count*2),cc=new Float32Array(pp.count*3),woodenMat=item.material===materials.timber
      const tile=woodenMat?.18:item.material===materials.road?.22:.25
      for(let i=0;i<pp.count;i++){
        const x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i),nx=Math.abs(nn.getX(i)),ny=Math.abs(nn.getY(i)),nz=Math.abs(nn.getZ(i))
        if(ny>.65){uv[i*2]=x/tile;uv[i*2+1]=z/tile}
        else if(nx>nz){uv[i*2]=z/tile;uv[i*2+1]=y/tile}
        else {uv[i*2]=x/tile;uv[i*2+1]=y/tile}
        const weather=.91+.09*Math.sin(x*11.34+z*19.7)+.03*Math.sin(y*48.1+x*24.2),wet=1-THREE.MathUtils.smoothstep(base+.035,base+.27,y);
        cc[i*3]=weather*(1-.14*wet);cc[i*3+1]=weather*(1-.06*wet);cc[i*3+2]=weather*(1-.13*wet)
      }
      part.setAttribute('uv',new THREE.BufferAttribute(uv,2));part.setAttribute('color',new THREE.BufferAttribute(cc,3))
      const list=batches.get(item.material)??[];list.push(part);batches.set(item.material,list);root.remove(item)
    }
    for(const [mat,parts]of batches){const merged=mergeGeometries(parts,false);if(merged){geometries.push(merged);const mesh=new THREE.Mesh(merged,mat);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)}parts.forEach(g=>g.dispose())}
    world.add(root);bridges.push({root,x,y,axis,half,width:deckWidth,deck,approachEnd:adjusted?approachEnd:half,approach:adjusted?approach:undefined})
  }
  const update=(view:{x:number;y:number;zoom:number},visible:boolean)=>{
    world.visible=visible&&view.zoom>=1.85
    if(world.visible)for(const b of bridges)b.root.visible=Math.abs(b.x-view.x)<1.0/view.zoom+.13&&Math.abs(b.y-view.y)<.9/view.zoom+.15
  }
  const deckAt=(x:number,y:number):number|undefined=>{
    for(const b of bridges){
      const dx=(x-b.x)*width,dz=(y-b.y)*height,along=dx*b.axis.x+dz*b.axis.y,across=dx*b.axis.y-dz*b.axis.x
      if(Math.abs(along)<=b.half&&Math.abs(across)<=b.width*.55)return b.deck(along)
      if(b.approach&&along>b.half&&along<=b.approachEnd&&Math.abs(across)<=b.width*.485)return b.approach(along,-across)
    }
  }
  const dispose=()=>{world.removeFromParent();geometries.forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose())}
  const surfaceCount=Object.values(materials).filter(m=>m.map&&m.bumpMap).length;let shadowMeshes=0;world.traverse(o=>{if(o instanceof THREE.Mesh&&o.castShadow&&o.receiveShadow)shadowMeshes++});return {world,update,deckAt,dispose,count:bridges.length,surfaceCount,shadowMeshes,approachCount:bridges.filter(b=>!!b.approach).length,approachProfile}
}
