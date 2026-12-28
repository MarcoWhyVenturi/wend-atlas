import * as THREE from 'three'
import bridgeData from './bridge-anchors.json'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * Bridge miniatures are artistic reconstructions of crossings where the
 * existing road linework overlaps the original freshwater mask. No new road,
 * settlement, name, or canonical historical architectural style is asserted.
 */
export function createBridges(width:number,height:number,elevation:(x:number,y:number)=>number){
  const world=new THREE.Group();world.name='Nine interpreted stone and timber crossings'
  const materials={
    wall:new THREE.MeshStandardMaterial({color:'#827567',roughness:.96,flatShading:true}),
    light:new THREE.MeshStandardMaterial({color:'#a6957b',roughness:.94,flatShading:true}),
    dark:new THREE.MeshStandardMaterial({color:'#655c50',roughness:.96,flatShading:true}),
    coping:new THREE.MeshStandardMaterial({color:'#b3a083',roughness:.88,flatShading:true}),
    road:new THREE.MeshStandardMaterial({color:'#977d5e',roughness:1,flatShading:true}),
    timber:new THREE.MeshStandardMaterial({color:'#79523b',roughness:.92,flatShading:true}),
    metal:new THREE.MeshStandardMaterial({color:'#4d473f',metalness:.2,roughness:.7,flatShading:true})
  }
  const unit=new THREE.BoxGeometry(1,1,1)
  const geometries:THREE.BufferGeometry[]=[unit]
  const bridges:{root:THREE.Group;x:number;y:number;axis:THREE.Vector2;half:number;width:number;deck:(v:number)=>number}[]=[]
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
    const slope=(hi-lo)/(2*half)
    const deck=(v:number)=>THREE.MathUtils.lerp(lo,hi,(v+half)/(2*half))+.033+Math.max(.065,mid+.14-(lo+hi)/2)*Math.max(0,1-(v/half)**2)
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
    const steps=14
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
    if(wooden)for(const v of [-half*.45,half*.45])for(const side of [-1,1])addBox(root,materials.timber,v,deck(v)+.027,side*deckWidth*.47,.018,.079,.018)
    // A threshold at each abutment ties the deck to the road on the relief.
    for(const v of [-half,half])addBox(root,wooden?materials.timber:materials.dark,v,deck(v)-.02,0,.061,.061,deckWidth*1.08,Math.atan(slope))
    // Batch static stonework by material. A crossing is six or seven draw
    // calls, rather than a separate draw for every voussoir and paving stone.
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>()
    for(const item of [...root.children]){
      if(!(item instanceof THREE.Mesh)||Array.isArray(item.material))continue
      item.updateMatrix()
      const part=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone()
      part.applyMatrix4(item.matrix)
      const list=batches.get(item.material)??[];list.push(part);batches.set(item.material,list);root.remove(item)
    }
    for(const [mat,parts]of batches){const merged=mergeGeometries(parts,false);if(merged){geometries.push(merged);root.add(new THREE.Mesh(merged,mat))}parts.forEach(g=>g.dispose())}
    world.add(root);bridges.push({root,x,y,axis,half,width:deckWidth,deck})
  }
  const update=(view:{x:number;y:number;zoom:number},visible:boolean)=>{
    world.visible=visible&&view.zoom>=1.85
    if(world.visible)for(const b of bridges)b.root.visible=Math.abs(b.x-view.x)<1.0/view.zoom+.13&&Math.abs(b.y-view.y)<.9/view.zoom+.15
  }
  const deckAt=(x:number,y:number):number|undefined=>{
    for(const b of bridges){
      const dx=(x-b.x)*width,dz=(y-b.y)*height,along=dx*b.axis.x+dz*b.axis.y,across=dx*b.axis.y-dz*b.axis.x
      if(Math.abs(along)<=b.half&&Math.abs(across)<=b.width*.55)return b.deck(along)
    }
  }
  const dispose=()=>{world.removeFromParent();geometries.forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose())}
  return {world,update,deckAt,dispose,count:bridges.length}
}
