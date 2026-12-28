import * as THREE from 'three'
import routes from './caravan-routes.json'
import { animalModel } from './scene-life-v3'

/** Decorative merchant traffic. Paths are reconstructed over the existing
 * road mask, not historical statements about commerce or canonical merchants. */
export function createCaravans(width:number,height:number,surface:(x:number,y:number)=>number){
  const world=new THREE.Group();world.name='Twelve illustrative travelling merchant wagons'
  const geom:THREE.BufferGeometry[]=[]
  const mats:THREE.MeshStandardMaterial[]=[],textures:THREE.Texture[]=[]
  const material=(color:string,roughness=.9)=>{const m=new THREE.MeshStandardMaterial({color,roughness,flatShading:true});mats.push(m);return m}
  const wood=material('#4d3425'),oak=material('#6c492d'),rim=material('#353a38',.66),cloth=material('#a79a7b'),clothRed=material('#756058'),sack=material('#9b896a'),leather=material('#36281e'),iron=material('#4b4d49',.72)
  function grainTexture(woven=false){
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;let seed=woven?733:127
    const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    ctx.fillStyle='#c6bca7';ctx.fillRect(0,0,128,128)
    if(woven){
      for(let i=0;i<128;i+=2){ctx.fillStyle='rgba(59,47,35,'+(.04+.06*rnd())+')';ctx.fillRect(i,0,1,128);ctx.fillRect(0,i,128,1)}
      for(let k=0;k<180;k++){ctx.fillStyle='rgba(255,255,240,'+(.04+rnd()*.09)+')';ctx.fillRect(rnd()*128,rnd()*128,1+rnd()*4,1)}
    }else{
      for(let j=0;j<105;j++){const x=rnd()*128;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+4*rnd()-2,42,x-4+8*rnd(),85,x,128);ctx.strokeStyle='rgba(64,40,24,'+(.025+rnd()*.13)+')';ctx.lineWidth=.35+rnd()*.9;ctx.stroke()}
      for(let j=0;j<18;j++){ctx.strokeStyle='rgba(240,219,180,.19)';ctx.beginPath();ctx.ellipse(rnd()*128,rnd()*128,1+rnd()*3,7+rnd()*14,rnd()*.13,0,Math.PI*2);ctx.stroke()}
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;textures.push(t);return t
  }
  const timberMap=grainTexture(),fabricMap=grainTexture(true)
  wood.map=timberMap;oak.map=timberMap;cloth.map=fabricMap;clothRed.map=fabricMap;sack.map=fabricMap
  cloth.flatShading=false;clothRed.flatShading=false;sack.flatShading=false
  const box=new THREE.BoxGeometry(1,1,1),rimGeo=new THREE.TorusGeometry(.053,.006,8,24),hubGeo=new THREE.CylinderGeometry(.013,.013,.024,9),bagGeo=new THREE.SphereGeometry(1,8,6)
  geom.push(box,rimGeo,hubGeo,bagGeo)
  const piece=(root:THREE.Group,x:number,y:number,z:number,sx:number,sy:number,sz:number,m:THREE.Material,rz=0)=>{const o=new THREE.Mesh(box,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz;root.add(o);return o}
  function makeWagon(index:number){
    const g=new THREE.Group(),wheels:THREE.Group[]=[]
    piece(g,0,.072,0,.142,.028,.245,wood)
    for(let j=0;j<5;j++)piece(g,0,.091,-.098+j*.049,.146,.009,.045,oak)
    for(const side of [-1,1]){
      for(let j=0;j<3;j++)piece(g,side*.069,.100+j*.015,0,.012,.013,.24,wood)
      piece(g,side*.069,.145,0,.017,.010,.245,oak)
      for(const z of [-.094,.094]){piece(g,side*.077,.119,z,.009,.058,.014,oak);piece(g,side*.082,.119,z,.004,.041,.010,iron)}
      piece(g,side*.055,.066,.151,.008,.011,.126,oak)
    }
    piece(g,0,.107,-.123,.142,.046,.016,wood)
    for(const z of [-.077,.077])for(const side of [-1,1]){
      const wheel=new THREE.Group();wheel.position.set(side*.082,.057,z)
      const outer=new THREE.Mesh(rimGeo,rim);outer.rotation.y=Math.PI/2;wheel.add(outer)
      const inner=new THREE.Mesh(rimGeo,oak);inner.rotation.y=Math.PI/2;inner.scale.set(.85,.85,.85);wheel.add(inner)
      for(let j=0;j<8;j++){const a=j*Math.PI/4,spoke=piece(wheel,0,Math.cos(a)*.024,Math.sin(a)*.024,.008,.050,.006,oak);spoke.rotation.x=a}
      const hub=new THREE.Mesh(hubGeo,wood);hub.rotation.z=Math.PI/2;wheel.add(hub);g.add(wheel);wheels.push(wheel)
    }
    if(index%3!==1){
      // Curved canvas roof with shaped ribs, open back and a small flap.
      const p:number[]=[],uv:number[]=[],ix:number[]=[];const rows=18,cols=24
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const a=Math.PI*i/cols,z=-.114+j*.228/rows
        const sag=Math.sin(Math.PI*j/rows)*Math.sin(a)
        const fold=(.0015*Math.sin(j*.82+i*.49)+.0011*Math.cos(i*.78-j*1.3))*Math.sin(a)
        p.push(Math.cos(a)*(.075+fold),.137+Math.sin(a)*(.071-.003*sag)+fold,z);uv.push(i/cols,j/rows)
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i;ix.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}
      const roofGeo=new THREE.BufferGeometry();roofGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));roofGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));roofGeo.setIndex(ix);roofGeo.computeVertexNormals();geom.push(roofGeo)
      const fabric=(index%4===0?clothRed:cloth).clone();fabric.side=THREE.DoubleSide;mats.push(fabric);g.add(new THREE.Mesh(roofGeo,fabric))
      for(const z of [-.111,.111]){
        const pts=Array.from({length:21},(_,j)=>{const a=j*Math.PI/20;return new THREE.Vector3(Math.cos(a)*.075,.137+Math.sin(a)*.071,z)})
        const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.003,5,false);geom.push(tube);g.add(new THREE.Mesh(tube,oak))
      }
      for(const side of [-1,1])for(const z of [-.092,-.046,0,.046,.092])piece(g,side*.075,.137,z,.003,.016,.005,leather)
      const flap=piece(g,0,.161,-.114,.081,.047,.005,fabric);flap.rotation.x=.06
    }else{
      for(let j=0;j<4;j++){const z=-.075+j*.05,m=new THREE.Mesh(bagGeo,sack);m.scale.set(.050,.033,.026);m.position.set((j%2-.5)*.035,.129,z);m.rotation.y=j*.4;g.add(m);piece(g,m.position.x,.159,z,.005,.004,.045,leather)}
      for(const z of [-.09,.09])piece(g,0,.122,z,.150,.006,.006,rim)
    }
    return {root:g,wheels}
  }
  type Point={x:number;y:number}
  type Route={p:Point[];cum:number[];length:number}
  const traced:Route[]=routes.routes.map(route=>{
    const p=route.points.map(([x,y])=>({x,y})),cum=[0]
    for(let j=1;j<p.length;j++)cum.push(cum[j-1]+Math.hypot((p[j].x-p[j-1].x)*width,(p[j].y-p[j-1].y)*height))
    return {p,cum,length:cum[cum.length-1]}
  })
  function point(r:Route,d:number){
    const at=THREE.MathUtils.clamp(d,0,r.length);let i=1
    while(i<r.cum.length-1&&r.cum[i]<at)i++
    const u=(at-r.cum[i-1])/Math.max(.0001,r.cum[i]-r.cum[i-1]),a=r.p[i-1],b=r.p[i]
    return {x:THREE.MathUtils.lerp(a.x,b.x,u),y:THREE.MathUtils.lerp(a.y,b.y,u)}
  }
  const position=(p:Point)=>new THREE.Vector3((p.x-.5)*width,surface(p.x,p.y)+.009,(p.y-.5)*height)
  const convoys=traced.map((r,i)=>({r,i,model:null as null|{wagon:ReturnType<typeof makeWagon>;horse:ReturnType<typeof animalModel>;root:THREE.Group;harness:THREE.Mesh[]}}))
  function instantiate(i:number){
    const root=new THREE.Group(),horse=animalModel(false,(i+2)%4),wagon=makeWagon(i),harness=[new THREE.Mesh(box,leather),new THREE.Mesh(box,leather)]
    horse.root.scale.setScalar(.35)
    // A visible flat leather collar over the shoulders, not an inner
    // ring hidden inside the sculpted body. The two traces are attached to it.
    const collarPos:number[]=[],collarIx:number[]=[]
    for(let j=0;j<=32;j++){
      const a=j*2*Math.PI/32,x=Math.cos(a)*.112,y=.352+Math.sin(a)*.135,z=.10+.020*Math.sin(a)
      collarPos.push(x,y,z-.016,x,y,z+.016)
      if(j<32){const k=j*2;collarIx.push(k,k+1,k+2,k+1,k+3,k+2)}
    }
    const collarGeo=new THREE.BufferGeometry();collarGeo.setAttribute('position',new THREE.Float32BufferAttribute(collarPos,3));collarGeo.setIndex(collarIx);collarGeo.computeVertexNormals();geom.push(collarGeo)
    const collarMat=leather.clone();collarMat.side=THREE.DoubleSide;mats.push(collarMat);horse.root.add(new THREE.Mesh(collarGeo,collarMat))
    for(const side of [-1,1])piece(horse.root,side*.115,.353,.10,.012,.038,.039,iron)
    root.add(horse.root,wagon.root,...harness);world.add(root);return {wagon,horse,root,harness}
  }
  const steer=new THREE.Vector3(0,0,1);let sample=""
  function connectTraces(m:NonNullable<(typeof convoys)[number]['model']>){
    for(const [index,side] of [-1,1].entries()){
      const horseEnd=new THREE.Vector3(side*.040,.127,.035).applyAxisAngle(new THREE.Vector3(0,1,0),m.horse.root.rotation.y).add(m.horse.root.position)
      const wagonEnd=new THREE.Vector3(side*.055,.066,.205).applyAxisAngle(new THREE.Vector3(0,1,0),m.wagon.root.rotation.y).add(m.wagon.root.position)
      const axis=horseEnd.clone().sub(wagonEnd),len=axis.length(),trace=m.harness[index]
      trace.position.copy(horseEnd).lerp(wagonEnd,.5);trace.scale.set(.005,.006,Math.max(.009,len));trace.quaternion.setFromUnitVectors(steer,axis.normalize())
    }
  }
  function angle(r:Route,d:number,direction:number){
    const a=point(r,d-.08),b=point(r,d+.08)
    return Math.atan2((b.x-a.x)*width*direction,(b.y-a.y)*height*direction)
  }
  function update(time:number,view:{x:number;y:number;zoom:number},enabled:boolean){
    world.visible=enabled&&view.zoom>=2.45;sample=""
    if(!world.visible)return 0
    let visible=0
    for(const c of convoys){
      const r=c.r,margin=.27,travel=Math.max(.1,r.length-2*margin),speed=.047+(c.i%4)*.005
      const phase=(time*speed+(c.i*.618+.41)%1*travel*2)%(travel*2)
      const direction=phase<travel?1:-1,d=margin+(direction===1?phase:travel*2-phase)
      const center=point(r,d)
      const onScreen=Math.abs(center.x-view.x)<.76/view.zoom+.045&&Math.abs(center.y-view.y)<.83/view.zoom+.065
      if(c.model)c.model.root.visible=onScreen
      if(!onScreen)continue
      const m=c.model??(c.model=instantiate(c.i));m.root.visible=true;visible++
      const horseD=d+direction*.135,wagonD=d-direction*.110
      m.horse.root.position.copy(position(point(r,horseD)));m.horse.root.rotation.y=angle(r,horseD,direction)
      m.wagon.root.position.copy(position(point(r,wagonD)));m.wagon.root.rotation.y=angle(r,wagonD,direction)
      if(!sample)sample=[m.wagon.root.position.x,m.wagon.root.position.y,m.wagon.root.position.z].map(v=>v.toFixed(4)).join(",")
      m.horse.animate(time*.52,c.i*.69)
      m.wagon.wheels.forEach(w=>w.rotation.x=direction*d/.053)
      // The side traces follow both articulated anchors through curves
      // and changing bridge height, rather than floating behind the horse.
      connectTraces(m)
    }
    return visible
  }
  function study(index:number){
    const m=instantiate(index);m.root.removeFromParent()
    m.horse.root.position.set(0,0,.135);m.wagon.root.position.set(0,0,-.11)
    connectTraces(m)
    const animate=(t:number)=>{m.horse.animate(t*.52,0);m.wagon.wheels.forEach(w=>w.rotation.x=t*1.7)}
    animate(0);return {root:m.root,animate}
  }
  function dispose(){world.removeFromParent();geom.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());/* Animal geometry is cached and shared with wildlife. */}
  return {world,update,dispose,count:traced.length,getSample:()=>sample,study}
}

export function createCaravanStudy(index:number){
  const fleet=createCaravans(120,120*2411/4608,()=>0),study=fleet.study(index)
  return {...study,dispose:()=>{study.root.removeFromParent();fleet.dispose()}}
}
