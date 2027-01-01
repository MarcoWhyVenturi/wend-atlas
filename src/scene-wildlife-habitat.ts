import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {getNaturalAssets,preloadNaturalAssets,type NaturalMesh} from './scene-nature-assets'
import {createHabitatTrees} from './scene-habitat-trees'
import {createHabitatUnderstory} from './scene-habitat-understory'
import type {FaunaSpecies} from './scene-fauna'
import {createAridFaunaHabitat} from './scene-arid-fauna-habitat'
const asset=(path:string)=>new URL(path,document.baseURI).href
const randFor=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const tau=Math.PI*2
let detailPromise:Promise<{pine:THREE.Group|null;rock:THREE.Group|null}>|null=null
function habitatDetails(){
 if(!detailPromise){const loader=new GLTFLoader(),load=(name:string)=>loader.loadAsync(asset('map/3d/nature/'+name+'.glb')).then(x=>{x.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=true}});return x.scene}).catch(()=>null);detailPromise=Promise.all([load('habitat-pine-02'),load('habitat-moss-rock-01')]).then(([pine,rock])=>({pine,rock}))}
 return detailPromise
}
/** True, optional close-up habitat stage. Existing WEND surface textures and
 * CC0 nature are reused from the atlas; the animal and its exported GLB stay separate. */
export async function createWildlifeHabitat(radius:number,species:FaunaSpecies){
 if(species==='camel')return createAridFaunaHabitat(radius)
 const meadow=species==='horse',snow=species==='wolf'||species==='snowcat',r=Math.max(.15,radius),rng=randFor(meadow?6371:species==='wolf'?9165:4822)
 const group=new THREE.Group();group.name='WEND living close-up habitat'
 const ownedGeo:THREE.BufferGeometry[]=[],ownedMat:THREE.Material[]=[],textures:THREE.Texture[]=[]
 const loader=new THREE.TextureLoader(),[texture,natural,detail,bark]=await Promise.all([loader.loadAsync(asset('map/3d/materials/'+(meadow?'meadow':snow?'snow-crust':'woodland-floor')+'.webp')).catch(()=>null),getNaturalAssets()??preloadNaturalAssets(),habitatDetails(),loader.loadAsync(asset('map/3d/materials/bark.webp')).catch(()=>null)])
 if(bark){bark.colorSpace=THREE.SRGBColorSpace;bark.wrapS=bark.wrapT=THREE.RepeatWrapping;textures.push(bark)}
 if(texture){texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;textures.push(texture)}
 const bump=texture?.clone();if(bump){bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true;textures.push(bump)}
 const height=(x:number,z:number)=>{const a=x/r,b=z/r,d=Math.hypot(a,b),edge=THREE.MathUtils.smoothstep(d,1.12,3.1),hills=THREE.MathUtils.smoothstep(d,2.6,5.3);return -.008*r+edge*r*(.075+.065*Math.sin(a*1.7+b*.8)+.055*Math.cos(b*2.3-a*.7)+.022*Math.sin(a*6+b*5))+hills*r*(.16+.14*Math.sin(a*.7-b*.85)+.105*Math.cos(b*.8+a*.9))}
 const groundGeo=new THREE.PlaneGeometry(r*16,r*16,112,112);groundGeo.rotateX(-Math.PI/2);const pos=groundGeo.attributes.position,uv=groundGeo.attributes.uv
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,height(x,z));uv.setXY(i,x/r*1.45,z/r*1.45)}
 const groundTint:number[]=[];for(let i=0;i<pos.count;i++){const x=pos.getX(i)/r,z=pos.getZ(i)/r,f=.82+.11*Math.sin(x*2.8+Math.cos(z*2.3))+ .08*Math.cos(z*4.6-x*3.3);groundTint.push(f, f*(snow?1.02:1.01),f*(snow?1.05:.94))};groundGeo.setAttribute('color',new THREE.Float32BufferAttribute(groundTint,3));groundGeo.computeVertexNormals();ownedGeo.push(groundGeo)
 const groundMat=new THREE.MeshStandardMaterial({color:meadow?'#b9c68f':snow?'#d4e1ea':'#b5ad96',vertexColors:true,map:texture??null,bumpMap:bump??null,bumpScale:r*(snow?.008:.018),roughness:.97,metalness:0});ownedMat.push(groundMat)
 const ground=new THREE.Mesh(groundGeo,groundMat);ground.receiveShadow=true;ground.name='Authored WEND soil with real irregular terrain';group.add(ground)
 // Closely spaced clumps rather than camera-facing sprites. The center below
 // the hooves is deliberately flat and free of tall vegetation.
 const blades:number[]=[],bladeTint:number[]=[],bladeIndex:number[]=[]
 for(let i=0;i<11;i++){
  const a=i*2.399,rad=.022*r*(.25+rng()),x=Math.cos(a)*rad,z=Math.sin(a)*rad,h=r*(.026+Math.pow(rng(),1.6)*(snow?.05:.112)),w=r*(.0017+rng()*.0024),bend=h*(.45+rng()*.45),dx=Math.cos(a),dz=Math.sin(a),sx=-dz*w,sz=dx*w,o=blades.length/3,v=.61+rng()*.27
  for(let j=0;j<=4;j++){const t=j/4,curve=bend*t*t,wide=Math.pow(1-t,.7);const y=h*t*(1-.14*t*t),xx=x+dx*curve,zz=z+dz*curve;blades.push(xx+sx*wide,y,zz+sz*wide,xx-sx*wide,y,zz-sz*wide)
   const light=.52+.48*t;for(let k=0;k<2;k++)bladeTint.push(v*light*(.86+.11*t),v*light*1.04,v*light*(.72+.05*t))
   if(j<4){const q=o+j*2;bladeIndex.push(q,q+1,q+2,q+1,q+3,q+2)}
  }
 }
 const grassGeo=new THREE.BufferGeometry();grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));grassGeo.setAttribute('color',new THREE.Float32BufferAttribute(bladeTint,3));grassGeo.setIndex(bladeIndex);grassGeo.computeVertexNormals();ownedGeo.push(grassGeo)
 const wind={value:0},grassMat=new THREE.MeshStandardMaterial({color:meadow?'#9eaa63':snow?'#a49976':'#789369',vertexColors:true,roughness:1,side:THREE.DoubleSide})
 grassMat.onBeforeCompile=shader=>{shader.uniforms.habitatWind=wind;shader.vertexShader='uniform float habitatWind;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
     float seed=instanceMatrix[3].x*4.8+instanceMatrix[3].z*3.2;
     transformed.x+=sin(habitatWind*1.9+seed)*position.y*.21;
     transformed.z+=cos(habitatWind*1.4+seed)*position.y*.12;
    #endif`)}
 ownedMat.push(grassMat)
 const count=meadow?3400:snow?650:2300,grass=new THREE.InstancedMesh(grassGeo,grassMat,count),dummy=new THREE.Object3D(),color=new THREE.Color()
 for(let i=0;i<count;i++){const a=rng()*tau,d=r*(.67+Math.pow(rng(),1.05)*4.7),x=Math.cos(a)*d,z=Math.sin(a)*d;dummy.position.set(x,height(x,z)+.001*r,z);dummy.rotation.set(0,rng()*tau,0);dummy.scale.setScalar((d<1.1*r?.42:.72)+rng()*.80);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);color.set(meadow?'#b4c08b':snow?'#b9ad8e':'#aabc98').lerp(new THREE.Color('#81735b'),rng()*.34);grass.setColorAt(i,color)}
 grass.instanceMatrix.needsUpdate=true;grass.computeBoundingSphere();grass.receiveShadow=true;group.add(grass)
 // PBR scanned assets are shared with the atlas, never disposed by a stage.
 let props=0,trees=0,broadleaf=0;const deciduousInstances:THREE.InstancedMesh[]=[]
 const place=(part:NaturalMesh,parent:THREE.Group)=>{const m=new THREE.Mesh(part.geometry,part.material);m.castShadow=false;m.receiveShadow=true;parent.add(m)}
 if(natural){
  for(let i=0;i<(meadow?17:25);i++){
   const a=rng()*tau,d=r*(1.25+Math.sqrt(rng())*3.0),x=Math.cos(a)*d,z=Math.sin(a)*d,part=natural.rocks[i%natural.rocks.length];part.geometry.computeBoundingBox();const box=part.geometry.boundingBox!,size=box.getSize(new THREE.Vector3()),scale=r*(.12+rng()*.16)/Math.max(size.x,size.y,size.z,.01),g=new THREE.Group();place(part,g);g.position.set(x,height(x,z)-box.min.y*scale,z);g.rotation.y=rng()*tau;g.scale.setScalar(scale);group.add(g);props++
  }
  const closeCount=meadow?6:8,farCount=0
  for(let i=0;i<closeCount+farCount;i++){
   const close=i<closeCount,a=(i%(close?closeCount:farCount))*tau/(close?closeCount:farCount)+rng()*.23,d=r*(3.9+rng()*1.6),x=Math.cos(a)*d,z=Math.sin(a)*d
   const g=detail.pine?detail.pine.clone(true):new THREE.Group()
   if(!g.children.length){const variant=natural.pines[i%3];for(const part of [variant.bark,variant.twig,variant.needles])place(part,g)}
   const bb=new THREE.Box3().setFromObject(g),size=bb.getSize(new THREE.Vector3()),scale=r*(2.0+rng()*2.4)/Math.max(size.y,.01)
   g.position.set(x,height(x,z)-bb.min.y*scale,z);g.rotation.y=rng()*tau;g.scale.setScalar(scale);group.add(g);trees++
  }
  // Meadow and woodland need different silhouettes. Reuse the already
  // licensed, optimized actual broadleaf asset, including real trunk and
  // branches; keep conifers as accents and leave the central glade clear.
  const oak=natural.broadleafMedium??natural.broadleaf;
  if(oak&&!snow){
   const parts=[oak.bark,oak.twig,oak.needles],box=new THREE.Box3()
   for(const part of parts){part.geometry.computeBoundingBox();box.union(part.geometry.boundingBox!)}
   const size=box.getSize(new THREE.Vector3()),n=meadow?7:19;
   const loc:{x:number;z:number;scale:number;angle:number;tint:THREE.Color}[]=[]
   for(let i=0;i<n;i++){
    let a=i*2.399963+(rng()-.5)*.24;const d=r*(meadow?4.6+rng()*2.65:3.38+rng()*3.55);const rear=3.57,offset=Math.atan2(Math.sin(a-rear),Math.cos(a-rear));if(Math.abs(offset)<.34)a+=Math.sign(offset||1)*(.34-Math.abs(offset));
    loc.push({x:Math.cos(a)*d,z:Math.sin(a)*d,scale:r*(meadow?2.4+rng()*1.7:3.10+rng()*1.95)/Math.max(size.y,.01),angle:rng()*tau,tint:new THREE.Color(meadow?'#e6e2bf':'#d2dac2').lerp(new THREE.Color(meadow?'#adb283':'#8fa575'),rng()*.30)})
   }
   for(const part of parts){
    const m=new THREE.InstancedMesh(part.geometry,part.material,n);m.name='Habitat broadleaf canopy and branches';m.castShadow=true;m.receiveShadow=true;
    loc.forEach((v,i)=>{
     dummy.position.set(v.x,height(v.x,v.z)-box.min.y*v.scale,v.z);dummy.rotation.set(0,v.angle,0);dummy.scale.setScalar(v.scale);dummy.updateMatrix();
     m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,part===oak.needles?v.tint:new THREE.Color('#ffffff'))
    });
    m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();deciduousInstances.push(m);group.add(m)
   }
   broadleaf=n;trees+=n
  }
  if(detail.rock)for(let i=0;i<6;i++){const g=detail.rock.clone(true),a=i*tau/4+.45,d=r*(1.15+rng()*.58),x=Math.cos(a)*d,z=Math.sin(a)*d,bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3()),scale=r*(.14+rng()*.14)/Math.max(sz.x,sz.y,sz.z,.01);g.scale.setScalar(scale);g.rotation.y=rng()*tau;g.position.set(x,height(x,z)-bb.min.y*scale,z);group.add(g);props++}

 }
 // An asymmetric, layered treeline using authored 3D spruce branches.
 const spruce=createHabitatTrees(snow,bark),spruceInstances:THREE.InstancedMesh[]=[],batchDummy=new THREE.Object3D(),placements:{x:number;z:number;h:number;a:number}[][]=[[],[],[]]
 const treesN=meadow?22:snow?34:42
 for(let i=0;i<treesN;i++){const a=i*2.399963+rng()*.25,d=r*(4.2+Math.pow(rng(),.7)*3.7),x=Math.cos(a)*d,z=Math.sin(a)*d
  // Keep the central animal in a natural glade, not behind a tree.
  if(meadow&&Math.sin(a*3.0)>0.6)continue
  placements[i%3].push({x,z,h:r*(1.25+rng()*2.6)*(snow?.77:1),a:rng()*tau})
 }
 for(let v=0;v<3;v++){const loc=placements[v],trunk=new THREE.InstancedMesh(spruce.variants[v].trunk,spruce.woodMat,loc.length),leaf=new THREE.InstancedMesh(spruce.variants[v].leaves,spruce.leafMat,loc.length)
  loc.forEach((p,i)=>{batchDummy.position.set(p.x,height(p.x,p.z),p.z);batchDummy.rotation.set(0,p.a,0);batchDummy.scale.set(p.h*(.82+rng()*.23),p.h,p.h*(.82+rng()*.23));batchDummy.updateMatrix();trunk.setMatrixAt(i,batchDummy.matrix);leaf.setMatrixAt(i,batchDummy.matrix)})
  trunk.instanceMatrix.needsUpdate=true;leaf.instanceMatrix.needsUpdate=true;trunk.receiveShadow=true;leaf.receiveShadow=true;trunk.computeBoundingSphere();leaf.computeBoundingSphere();group.add(trunk,leaf);spruceInstances.push(trunk,leaf);trees+=loc.length
 }
 // Low moss and stone debris around the clearing, all actual volumes.
 const debrisGeo=new THREE.IcosahedronGeometry(1,1),dp=debrisGeo.attributes.position
 for(let i=0;i<dp.count;i++){let x=dp.getX(i),y=dp.getY(i),z=dp.getZ(i),j=.88+.12*Math.sin(x*11+y*19+z*17);dp.setXYZ(i,x*j,y*.57*j,z*j)}debrisGeo.computeVertexNormals();ownedGeo.push(debrisGeo)
 const debrisMat=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1});ownedMat.push(debrisMat)
 const debris=new THREE.InstancedMesh(debrisGeo,debrisMat,meadow?150:260)
 for(let i=0;i<debris.count;i++){const a=rng()*tau,d=r*(.84+Math.pow(rng(),.72)*5.6),x=Math.cos(a)*d,z=Math.sin(a)*d,s=r*(.012+rng()*.035);batchDummy.position.set(x,height(x,z)+s*.17,z);batchDummy.rotation.set(.15,rng()*tau,.07);batchDummy.scale.set(s*(1+rng()),s,s);batchDummy.updateMatrix();debris.setMatrixAt(i,batchDummy.matrix);color.set(snow?'#9ea5ac':meadow?'#8d9369':'#7d8570').lerp(new THREE.Color('#635c50'),rng()*.55);debris.setColorAt(i,color)}
 debris.instanceMatrix.needsUpdate=true;debris.computeBoundingSphere();debris.receiveShadow=true;group.add(debris)
 // A real sky dome with layered distant cloud bands and a warm horizon.
 const skyGeo=new THREE.SphereGeometry(r*19,48,30);ownedGeo.push(skyGeo)
 const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{tint:{value:new THREE.Color(meadow?'#467c9d':snow?'#7894a7':'#4d6a7a')}},vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 vDir;uniform vec3 tint;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 float fbm(vec2 p){float f=0.,w=.5;for(int i=0;i<4;i++){f+=w*noise(p);p=p*2.03+7.2;w*=.5;}return f;}
 void main(){vec3 d=normalize(vDir);float h=max(0.,d.y);vec3 horizon=mix(vec3(.31,.39,.43),vec3(.64,.53,.32),.25+.30*d.x);vec3 col=mix(horizon,tint,smoothstep(.015,.32,h));vec2 uv=d.xz/max(.085,h+.095);float clouds=smoothstep(.47,.74,fbm(uv*1.4+vec2(3.3,1.4)))*(.33+.67*smoothstep(.0,.16,h))*(1.-smoothstep(.72,.98,h));col=mix(col,vec3(.72,.69,.59),clouds*.70);float glow=pow(max(0.,dot(d,normalize(vec3(-.68,.17,.50)))),12.);col+=vec3(.20,.12,.054)*glow;gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`})
 ownedMat.push(skyMat);const sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-100;group.add(sky)
 // Small world-space atmospheric particles, not an overlay: the depth
 // buffer hides them behind the animal and terrain. They share the study
 // playback clock, so reduced motion/pause also freezes the weather.
 const atmosphereN=snow?540:meadow?120:92,pPos:number[]=[],pSeed:number[]=[],airTime={value:0}
 for(let i=0;i<atmosphereN;i++){pPos.push((rng()-.5)*r*11,rng()*r*4.6,(rng()-.5)*r*11);pSeed.push(rng(),rng(),rng())}
 const airGeo=new THREE.BufferGeometry();airGeo.setAttribute('position',new THREE.Float32BufferAttribute(pPos,3));airGeo.setAttribute('seed',new THREE.Float32BufferAttribute(pSeed,3));airGeo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,r*2.3,0),r*9);ownedGeo.push(airGeo)
 const airMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{time:airTime,radius:{value:r},winter:{value:snow?1:0},forest:{value:!meadow&&!snow?1:0}},vertexShader:`
  attribute vec3 seed;uniform float time,radius,winter,forest;varying float opacity;varying vec3 particle;varying float rotation;
  void main(){
   vec3 p=position;
   float fall=mix(.10,.34,winter)+seed.x*.22;
   p.y=mod(p.y-time*radius*fall,radius*4.6);
   p.x=mod(p.x+radius*5.5+time*radius*(.12+seed.y*.09)+sin(time*.9+seed.x*6.28)*radius*.17,radius*11.)-radius*5.5;
   p.z+=cos(time*.64+seed.y*6.28)*radius*.13;
   vec4 mv=modelViewMatrix*vec4(p,1.);float depth=max(.12*radius,-mv.z);
   float ground=smoothstep(.02,.23,p.y/radius);
   float fade=smoothstep(.40,1.1,depth/radius)*(1.-smoothstep(4.6,9.4,depth/radius));
   opacity=ground*fade*mix(.26,.58,winter)*(.48+.52*seed.z);
   particle=mix(vec3(.79,.65,.38),vec3(.89,.94,1.),winter);
   rotation=seed.x*6.28+time*(.6+seed.y);
   gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.80+seed.z*1.35)*radius/depth*4.*mix(.8,1.25,winter),.65,4.6);
  }`,fragmentShader:`
   varying float opacity;varying vec3 particle;varying float rotation;uniform float forest;void main(){vec2 p=gl_PointCoord-.5;float c=cos(rotation),s=sin(rotation);p=mat2(c,-s,s,c)*p;float d=length(vec2(p.x*(1.+forest*.9),p.y));float m=1.-smoothstep(.16,.49,d);if(m<.015)discard;gl_FragColor=vec4(particle,opacity*m);}
  `})
 ownedMat.push(airMat);const air=new THREE.Points(airGeo,airMat);air.name='Habitat · windborne local atmosphere';group.add(air)
 const understory=createHabitatUnderstory(r,meadow?'meadow':snow?'boreal-winter':'woodland',height);group.add(understory.group)
 const background=new THREE.Color(meadow?'#9cb2b9':snow?'#9aaab0':'#82968b'),fog=new THREE.Fog(background,r*(meadow?6.0:snow?4.8:5.1),r*(meadow?14.8:snow?12.4:13.1))
 return {group,background,fog,biome:meadow?'meadow':snow?'boreal-winter':'woodland',props,trees,broadleaf,detailTrees:detail.pine?(meadow?6:8):0,grass:count,atmosphere:atmosphereN,understory:understory.count,update(t:number){wind.value=t;airTime.value=t;understory.update(t)},dispose(){group.removeFromParent();understory.dispose();grass.dispose();debris.dispose();spruceInstances.forEach(m=>m.dispose());deciduousInstances.forEach(m=>m.dispose());spruce.dispose();ownedGeo.forEach(g=>g.dispose());ownedMat.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
}
