import * as THREE from 'three'

type Region = 'sea'|'plains'|'forest'|'mountain'
type AtlasCoords = {
  width: number; height: number; elevation: (x:number,y:number)=>number;
  region: (x:number,y:number)=>Region; excluded: [number,number][];
}
const mulberry = (seed:number)=>()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
const rng=mulberry(149213)
const tau=Math.PI*2
const color = (v:string)=>new THREE.Color(v)
function foliageGeometry(){
  // Overlapping whorls, each with a ragged branch skirt, give a more natural
  // conifer silhouette and softer light response than primitive stacked cones.
  const segments=14, positions:number[]=[],indices:number[]=[],colors:number[]=[]
  const layers=6
  for(let tier=0;tier<layers;tier++){
    const base=.12+tier*.101,spread=.185*(1-.135*tier),height=.25-tier*.018,offset=positions.length/3
    const rings=[{h:base+.015,r:spread*.64},{h:base,r:spread},{h:base+.055,r:spread*.80},{h:base+height*.66,r:spread*.35},{h:base+height,r:.005}]
    for(let j=0;j<rings.length;j++)for(let k=0;k<segments;k++){
      const angle=k*tau/segments+tier*.38
      const r=rings[j].r*(.82+.18*Math.sin(k*2.55+tier*.8)+(k%2===0?.12:-.06))
      const h=rings[j].h+Math.cos(k*3.8+tier*1.4)*(j===1?.028:.009)
      positions.push(Math.cos(angle)*r,h,Math.sin(angle)*r)
      const tone=.82+j*.044+.055*Math.sin(k*2.9+tier)
      colors.push(tone,tone*1.03,tone*.88)
    }
    for(let j=0;j<rings.length-1;j++)for(let k=0;k<segments;k++){
      const a=offset+j*segments+k,b=offset+j*segments+(k+1)%segments,c=a+segments,d=b+segments
      indices.push(a,c,b,b,c,d)
    }
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}
function mistTexture(){
  const n=128,data=new Uint8Array(n*n*4)
  // Layered deterministic trigonometric noise with radially vanishing opacity.
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i/(n-1)-.5)*2,y=(j/(n-1)-.5)*2,r=Math.sqrt(x*x+y*y)
    const v=.53+Math.sin(7*x+3*y)*.17+Math.sin(11*y-2*x)*.14+Math.sin(16*x+15*y)*.10
    const alpha=Math.max(0,1-r)**1.7 * Math.max(0,v)
    const k=(i+j*n)*4;data[k]=225;data[k+1]=232;data[k+2]=223;data[k+3]=Math.min(255,Math.round(alpha*255))
  }
  const texture=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);texture.needsUpdate=true;texture.colorSpace=THREE.SRGBColorSpace
  return texture
}
export function createEcology(coords:AtlasCoords){
  const vegetation=new THREE.Group(), mist=new THREE.Group()
  vegetation.name='Painted woodland relief';mist.name='Drifting mountain and sea haze'
  const wx=(x:number)=>(x-.5)*coords.width,wz=(y:number)=>(y-.5)*coords.height
  const trees:{x:number;y:number;scale:number;angle:number;tint:THREE.Color}[]=[]
  const palette=['#66734c','#50674c','#6a7857','#8a8952','#527463','#647952']
  // Stratified rows, deterministic jitter, only within the source painted forest mask.
  for(let j=2;j<75;j++)for(let i=2;i<140;i++){
    const x=(i+.85*rng())/140,y=(j+.85*rng())/75
    if(coords.region(x,y)!=='forest'||rng()<.19)continue
    if(coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.82))continue
    const scale=.54+rng()*.44,angle=rng()*tau
    trees.push({x,y,scale,angle,tint:color(palette[Math.floor(rng()*palette.length)])})
  }
  const crownGeo=foliageGeometry(),stemGeo=new THREE.CylinderGeometry(.021,.035,.29,6)
  stemGeo.translate(0,.145,0)
  const leafMaterial=new THREE.MeshStandardMaterial({color:'#e6e8c8',roughness:1,metalness:0,vertexColors:true})
  const trunkMaterial=new THREE.MeshStandardMaterial({color:'#5a4b37',roughness:1,flatShading:true})
  const wind={value:0}
  leafMaterial.onBeforeCompile=shader=>{
    shader.uniforms.windTime=wind
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      float seed=instanceMatrix[3].x*.23+instanceMatrix[3].z*.39;
      float sway=sin(windTime*.92+seed)+.45*sin(windTime*1.87+seed*2.);
      transformed.x+=sway*.032*pow(max(0.,position.y),1.6);
      transformed.z+=cos(windTime*.75+seed)*.024*pow(max(0.,position.y),1.7);
      #endif`)
  }
  const crown=new THREE.InstancedMesh(crownGeo,leafMaterial,trees.length),trunk=new THREE.InstancedMesh(stemGeo,trunkMaterial,trees.length)
  const dummy=new THREE.Object3D()
  trees.forEach((tree,k)=>{dummy.position.set(wx(tree.x),coords.elevation(tree.x,tree.y)+.018,wz(tree.y));dummy.rotation.set(0,tree.angle,0);dummy.scale.setScalar(tree.scale);dummy.updateMatrix();crown.setMatrixAt(k,dummy.matrix);trunk.setMatrixAt(k,dummy.matrix);crown.setColorAt(k,tree.tint)})
  crown.instanceMatrix.needsUpdate=true;trunk.instanceMatrix.needsUpdate=true
  crown.computeBoundingSphere();trunk.computeBoundingSphere();vegetation.add(trunk,crown)
  const mistMap=mistTexture(), clouds:{sprite:THREE.Sprite;x:number;y:number;alt:number;phase:number;speed:number;size:number;opacity:number}[]=[]
  for(let j=0;j<9;j++)for(let i=0;i<17;i++){
    const x=(i+.28+.5*rng())/17,y=(j+.28+.5*rng())/9
    const region=coords.region(x,y);if(region!=='mountain'&&!(region==='sea'&&rng()<.085))continue
    const alt=region==='mountain'?coords.elevation(x,y)+.6:1.8,phase=rng()*tau,speed=.022+rng()*.035,size=3.8+rng()*3.2,opacity=region==='mountain'?.29:.18
    const material=new THREE.SpriteMaterial({map:mistMap,color:region==='mountain'?'#c3cec6':'#8ab5b5',transparent:true,opacity,depthWrite:false})
    const sprite=new THREE.Sprite(material);sprite.scale.set(size,size*.44,1);sprite.position.set(wx(x),alt,wz(y));mist.add(sprite)
    clouds.push({sprite,x,y,alt,phase,speed,size,opacity})
  }
  function update(time:number,view:{x:number;y:number;zoom:number},enabled:boolean,treesOn:boolean,mistOn:boolean){
    vegetation.visible=enabled&&treesOn&&view.zoom>=2.2
    mist.visible=enabled&&mistOn&&view.zoom>=1.35
    wind.value=time
    if(!mist.visible)return
    for(const c of clouds){
      const x=c.x+Math.sin(time*c.speed+c.phase)*.014,y=c.y+Math.cos(time*c.speed*.8+c.phase)*.009
      c.sprite.visible=Math.abs(x-view.x)<.85/view.zoom+.11&&Math.abs(y-view.y)<.90/view.zoom+.11
      if(!c.sprite.visible)continue
      c.sprite.position.set(wx(x),c.alt+.12*Math.sin(time*.21+c.phase),wz(y))
      c.sprite.material.opacity=c.opacity*(.84+.16*Math.sin(time*.33+c.phase))
      c.sprite.scale.set(c.size*(1+.055*Math.sin(time*.2+c.phase)),c.size*.44,1)
    }
  }
  function dispose(){crownGeo.dispose();stemGeo.dispose();leafMaterial.dispose();trunkMaterial.dispose();crown.dispose();trunk.dispose();mistMap.dispose();clouds.forEach(c=>c.sprite.material.dispose());vegetation.removeFromParent();mist.removeFromParent()}
  return {vegetation,mist,treeCount:trees.length,mistCount:clouds.length,update,dispose}
}
