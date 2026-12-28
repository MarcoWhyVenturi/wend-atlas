import * as THREE from 'three'
type Region='sea'|'plains'|'forest'|'mountain'
type AtlasCoords={width:number;height:number;elevation:(x:number,y:number)=>number;region:(x:number,y:number)=>Region;climate?:(x:number,y:number)=>{dry:number;ash:number;cold:number};excluded:[number,number][]}
const mulberry=(seed:number)=>()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
const tau=2*Math.PI
// Compact natural silhouettes, not oversized game props. Alternate ragged
// needle tiers and vertex-muted leaf masses are shared by the instanced groves.
function pineGeometry(){
 const positions:number[]=[],colors:number[]=[],indices:number[]=[],segments=7
 const rings=[[.07,.042],[.19,.14],[.23,.095],[.33,.12],[.37,.073],[.48,.091],[.51,.048],[.66,.06],[.70,.028],[.87,.001]]
 for(let j=0;j<rings.length;j++)for(let k=0;k<segments;k++){
   const [h,r]=rings[j],a=k*tau/segments+j*.48,rr=r*(.88+.17*Math.sin(k*3+j*2))
   positions.push(Math.cos(a)*rr,h+Math.sin(k*2.87+j)*.018,Math.sin(a)*rr)
   const light=.72+j*.025+.09*Math.sin(k*2.6+j);colors.push(light*.95,light*1.04,light*.89)
 }
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<segments;k++){const a=j*segments+k,b=j*segments+(k+1)%segments,c=a+segments,d=b+segments;indices.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
 return g
}
function deciduousGeometry(){
 const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,colors:number[]=[]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.12*Math.sin(x*11+z*18+y*6)
   p.setXYZ(i,x*.225*n,.46+y*.31*n,z*.21*n)
   const c=.76+.12*y+.08*Math.sin(x*9+y*5+z*10);colors.push(c,c*1.03,c*.91)
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
}
function mistTexture(){
 const n=96,data=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i/(n-1)-.5)*2,y=(j/(n-1)-.5)*2,r=Math.hypot(x,y)
   const v=.53+Math.sin(7*x+3*y)*.17+Math.sin(11*y-2*x)*.14+Math.sin(16*x+15*y)*.10
   const k=(i+j*n)*4;data[k]=208;data[k+1]=220;data[k+2]=214;data[k+3]=Math.round(Math.max(0,1-r)**2*Math.max(0,v)*255)
 }
 const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.needsUpdate=true;t.colorSpace=THREE.SRGBColorSpace;return t
}

function cloudTexture(){
 const n=144,data=new Uint8Array(n*n*4),rng=mulberry(80931)
 const lobes=Array.from({length:17},()=>({x:(rng()-.5)*1.5,y:(rng()-.5)*.60,rx:.19+rng()*.29,ry:.11+rng()*.20,weight:.45+rng()*.55}))
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i/(n-1)-.5)*2.0,y=(j/(n-1)-.5)*2.0
   let density=0
   for(const l of lobes){const d=((x-l.x)/l.rx)**2+((y-l.y)/l.ry)**2;density+=Math.exp(-d*1.65)*l.weight}
   const edge=Math.max(0,1-Math.hypot(x,y*.72))
   const detail=.86+.09*Math.sin(x*27+y*39)+.05*Math.sin(x*57-y*31)
   const a=Math.min(1,density*.58)*edge**.55*detail
   const k=(i+j*n)*4,light=.88+.10*Math.max(0,-y)
   data[k]=Math.round(218*light);data[k+1]=Math.round(226*light);data[k+2]=Math.round(226*light);data[k+3]=Math.round(a*255)
 }
 const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.needsUpdate=true;t.colorSpace=THREE.SRGBColorSpace;return t
}
type Tree={x:number;y:number;scale:number;angle:number;kind:number;tint:THREE.Color}
export function createEcology(coords:AtlasCoords){
 const vegetation=new THREE.Group(),mist=new THREE.Group();vegetation.name='Dense instanced natural woodland';mist.name='Fine drifting terrain haze'
 const rng=mulberry(149213),wx=(x:number)=>(x-.5)*coords.width,wz=(y:number)=>(y-.5)*coords.height
 const palettes=[['#3b5036','#4c5c37','#344d39','#566544','#425d45'],['#61734b','#556b3c','#6c7950','#4f6240','#626b40']]
 const gridsX=640,gridsY=Math.round(gridsX*coords.height/coords.width)
 const treeGroups=new Map<string,Tree[]>(),dummy=new THREE.Object3D(),tileCountX=12,tileCountY=7
 let treeCount=0
 // Stratified fine-scale canopy, with correlated gaps and variation rather
 // than regular rows. The source forest mask, plus only sparse local lowland
 // copses, determines where trees can occur. Settlements remain clear.
 for(let j=1;j<gridsY-1;j++)for(let i=1;i<gridsX-1;i++){
   const x=(i+.08+rng()*.84)/gridsX,y=(j+.08+rng()*.84)/gridsY
   const region=coords.region(x,y);if(region==='sea')continue
   const clusters=(Math.sin(x*147+Math.cos(y*102)*2.1)+Math.sin(y*121+x*41)+Math.sin(x*317-y*217))*.17+.5
   const alt=coords.elevation(x,y),climate=coords.climate?.(x,y)??{dry:0,ash:0,cold:0}
   // Break hard source-mask boundaries into a natural patchwork of thinner edge canopy.
   let surround=0
   for(let k=0;k<6;k++){const a=k*tau/6,dx=.006*Math.cos(a),dy=.010*Math.sin(a);if(coords.region(x+dx,y+dy)==='forest')surround++}
   const edge=surround/6
   const density=region==='forest'?(.26+.62*edge)*(.73+.37*clusters):region==='plains'?.012+.055*Math.max(0,clusters-.40)+.16*edge*edge:alt<1.65?.045+.11*edge:.006
   const climaticDensity=density*(1-climate.ash*.91)*(1-climate.dry*.48)*(1-climate.cold*.64)
   if(rng()>climaticDensity||alt>2.35)continue
   if(coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<.48))continue
   const kind=(y<.38||region==='mountain'||alt>1.05)?(rng()<.92?0:1):(rng()<.58?0:1)
   const scale=(.20+rng()*.22)*(region==='forest'?1:.82)*(1-.39*climate.dry-.18*climate.cold),angle=rng()*tau
   const tint=new THREE.Color(palettes[kind][Math.floor(rng()*palettes[kind].length)])
   tint.lerp(new THREE.Color('#83804b'),climate.dry*.48).lerp(new THREE.Color('#707464'),climate.ash*.72).lerp(new THREE.Color('#9cae9f'),climate.cold*.48)
   const tx=Math.floor(x*tileCountX),ty=Math.floor(y*tileCountY),key=tx+','+ty+','+kind
   const batch=treeGroups.get(key)??[];batch.push({x,y,scale,angle,kind,tint});treeGroups.set(key,batch);treeCount++
 }
 const leafGeos=[pineGeometry(),deciduousGeometry()],stemGeo=new THREE.CylinderGeometry(.015,.024,.23,5);stemGeo.translate(0,.115,0)
 const leafMaterial=new THREE.MeshStandardMaterial({color:'#b9c7a0',roughness:1,metalness:0,vertexColors:true})
 const trunkMaterial=new THREE.MeshStandardMaterial({color:'#61553c',roughness:1,flatShading:true})
 const wind={value:0}
 leafMaterial.onBeforeCompile=shader=>{
   shader.uniforms.windTime=wind;shader.vertexShader='uniform float windTime;\n'+shader.vertexShader
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
      float seed=instanceMatrix[3].x*.23+instanceMatrix[3].z*.39;
      transformed.x+=sin(windTime*.84+seed)*.025*pow(max(0.,position.y),1.7);
      transformed.z+=cos(windTime*.75+seed)*.015*pow(max(0.,position.y),1.7);
    #endif`)
 }
 const batches:{mesh:THREE.InstancedMesh;trunk:THREE.InstancedMesh;cx:number;cy:number;total:number}[]=[]
 for(const [key,trees] of treeGroups){
   const [tx,ty,kind]=key.split(',').map(Number)
   // Deterministic instance order allows an even density reduction at far zoom.
   for(let i=trees.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[trees[i],trees[j]]=[trees[j],trees[i]]}
   const crown=new THREE.InstancedMesh(leafGeos[kind],leafMaterial,trees.length),trunk=new THREE.InstancedMesh(stemGeo,trunkMaterial,trees.length)
   trees.forEach((tree,k)=>{
     dummy.position.set(wx(tree.x),coords.elevation(tree.x,tree.y)+.005,wz(tree.y))
     dummy.rotation.set(0,tree.angle,0);dummy.scale.set(tree.scale*(.9+rng()*.2),tree.scale,tree.scale*(.9+rng()*.2));dummy.updateMatrix()
     crown.setMatrixAt(k,dummy.matrix);trunk.setMatrixAt(k,dummy.matrix);crown.setColorAt(k,tree.tint)
   })
   crown.instanceMatrix.needsUpdate=true;trunk.instanceMatrix.needsUpdate=true;crown.computeBoundingSphere();trunk.computeBoundingSphere();vegetation.add(crown,trunk)
   batches.push({mesh:crown,trunk,cx:(tx+.5)/tileCountX,cy:(ty+.5)/tileCountY,total:trees.length})
 }
 const mistMap=mistTexture(),bankMap=cloudTexture(),clouds:{sprite:THREE.Sprite;x:number;y:number;alt:number;phase:number;size:number;opacity:number;bank?:boolean}[]=[]
 for(let j=0;j<8;j++)for(let i=0;i<15;i++){
   const x=(i+.25+.5*rng())/15,y=(j+.25+.5*rng())/8,region=coords.region(x,y)
   if(region!=='mountain'&&!(region==='sea'&&rng()<.055))continue
   const alt=region==='mountain'?coords.elevation(x,y)+.36:1.25,size=2.6+rng()*2.9,opacity=region==='mountain'?.17:.12
   const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:mistMap,color:'#c2d2cb',transparent:true,opacity,depthWrite:false}))
   sprite.scale.set(size,size*.30,1);sprite.position.set(wx(x),alt,wz(y));mist.add(sprite);clouds.push({sprite,x,y,alt,size,opacity,phase:rng()*tau})
 }
 // A few slow high cloud banks, kept preferentially over sea / highlands and
 // away from settlements. Actual layer remains optional via the existing Mist toggle.
 for(let j=0;j<4;j++)for(let i=0;i<7;i++){
   const x=(i+.25+.5*rng())/7,y=(j+.25+.5*rng())/4,region=coords.region(x,y)
   if(!(region==='sea'||region==='mountain')||rng()>.37||clouds.filter(c=>c.bank).length>=8)continue
   if(coords.excluded.some(([cx,cy])=>Math.hypot((x-cx)*coords.width,(y-cy)*coords.height)<3.4))continue
   const size=8+rng()*5,alt=region==='mountain'?coords.elevation(x,y)+2.8:3.7+rng()*1.5,opacity=.30+rng()*.12
   const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:bankMap,color:'#dbe5e5',transparent:true,opacity,depthWrite:false,rotation:(rng()-.5)*.24}))
   sprite.scale.set(size,size*.49,1);sprite.position.set(wx(x),alt,wz(y));mist.add(sprite);clouds.push({sprite,x,y,alt,size,opacity,phase:rng()*tau,bank:true})
 }
 function update(time:number,view:{x:number;y:number;zoom:number},enabled:boolean,treesOn:boolean,mistOn:boolean){
   vegetation.visible=enabled&&treesOn;mist.visible=enabled&&mistOn;wind.value=time
   if(vegetation.visible)for(const b of batches){
     const visible=Math.abs(b.cx-view.x)<1.2/view.zoom+.1&&Math.abs(b.cy-view.y)<1.5/view.zoom+.15
     b.mesh.visible=visible;b.trunk.visible=visible&&view.zoom>=3.4
     const fraction=view.zoom<1.6?.43:view.zoom<2.6?.66:view.zoom<3.5?.84:1
     b.mesh.count=Math.max(1,Math.round(b.total*fraction));b.trunk.count=b.mesh.count
   }
   if(mist.visible)for(const c of clouds){
     const x=c.x+Math.sin(time*.025+c.phase)*.013,y=c.y+Math.cos(time*.018+c.phase)*.008
     c.sprite.visible=(c.bank||view.zoom>=1.35)&&Math.abs(x-view.x)<.85/view.zoom+.14&&Math.abs(y-view.y)<.90/view.zoom+.15
     if(c.sprite.visible){c.sprite.position.set(wx(x),c.alt+.075*Math.sin(time*.21+c.phase),wz(y));c.sprite.material.opacity=c.opacity*(.88+.12*Math.sin(time*.23+c.phase));if(c.bank)c.sprite.scale.set(c.size*(1+.04*Math.sin(time*.17+c.phase)),c.size*.49,1)}
   }
 }
 function dispose(){leafGeos.forEach(g=>g.dispose());stemGeo.dispose();leafMaterial.dispose();trunkMaterial.dispose();batches.forEach(b=>{b.mesh.dispose();b.trunk.dispose()});mistMap.dispose();bankMap.dispose();clouds.forEach(c=>c.sprite.material.dispose());vegetation.removeFromParent();mist.removeFromParent()}
 const cloudBanks=clouds.filter(c=>c.bank).map(c=>new THREE.Vector4(wx(c.x),wz(c.y),c.size,c.phase))
 return {vegetation,mist,treeCount,mistCount:clouds.length,cloudBanks,update,dispose}
}
