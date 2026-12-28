import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {getNaturalAssets,preloadNaturalAssets,type NaturalMesh} from './scene-nature-assets'
import type {FaunaSpecies} from './scene-fauna'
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
 const meadow=species==='horse',r=Math.max(.15,radius),rng=randFor(meadow?6371:species==='wolf'?9165:4822)
 const group=new THREE.Group();group.name='WEND living close-up habitat'
 const ownedGeo:THREE.BufferGeometry[]=[],ownedMat:THREE.Material[]=[],textures:THREE.Texture[]=[]
 const loader=new THREE.TextureLoader(),[texture,natural,detail]=await Promise.all([loader.loadAsync(asset('map/3d/materials/'+(meadow?'meadow':'woodland-floor')+'.webp')).catch(()=>null),getNaturalAssets()??preloadNaturalAssets(),habitatDetails()])
 if(texture){texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;textures.push(texture)}
 const bump=texture?.clone();if(bump){bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true;textures.push(bump)}
 const height=(x:number,z:number)=>{const a=x/r,b=z/r,d=Math.hypot(a,b),edge=THREE.MathUtils.smoothstep(d,1.12,3.1),hills=THREE.MathUtils.smoothstep(d,2.6,5.3);return -.008*r+edge*r*(.075+.065*Math.sin(a*1.7+b*.8)+.055*Math.cos(b*2.3-a*.7)+.022*Math.sin(a*6+b*5))+hills*r*(.16+.14*Math.sin(a*.7-b*.85)+.105*Math.cos(b*.8+a*.9))}
 const groundGeo=new THREE.PlaneGeometry(r*11,r*11,70,70);groundGeo.rotateX(-Math.PI/2);const pos=groundGeo.attributes.position,uv=groundGeo.attributes.uv
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,height(x,z));uv.setXY(i,x/r*1.12,z/r*1.12)}
 groundGeo.computeVertexNormals();ownedGeo.push(groundGeo)
 const groundMat=new THREE.MeshStandardMaterial({color:meadow?'#9ba78d':'#a5a094',map:texture??null,bumpMap:bump??null,bumpScale:r*.014,roughness:.97,metalness:0});ownedMat.push(groundMat)
 const ground=new THREE.Mesh(groundGeo,groundMat);ground.receiveShadow=true;ground.name='Authored WEND soil with real irregular terrain';group.add(ground)
 // Closely spaced clumps rather than camera-facing sprites. The center below
 // the hooves is deliberately flat and free of tall vegetation.
 const blades:number[]=[],bladeTint:number[]=[],bladeIndex:number[]=[]
 for(let i=0;i<11;i++){
  const a=i*2.399,rad=.022*r*(.25+rng()),x=Math.cos(a)*rad,z=Math.sin(a)*rad,h=r*(.026+Math.pow(rng(),1.6)*.092),w=r*(.0017+rng()*.0024),bend=h*(.45+rng()*.45),dx=Math.cos(a),dz=Math.sin(a),sx=-dz*w,sz=dx*w,o=blades.length/3,v=.61+rng()*.27
  for(let j=0;j<=4;j++){const t=j/4,curve=bend*t*t,wide=Math.pow(1-t,.7);const y=h*t*(1-.14*t*t),xx=x+dx*curve,zz=z+dz*curve;blades.push(xx+sx*wide,y,zz+sz*wide,xx-sx*wide,y,zz-sz*wide)
   const light=.52+.48*t;for(let k=0;k<2;k++)bladeTint.push(v*light*(.86+.11*t),v*light*1.04,v*light*(.72+.05*t))
   if(j<4){const q=o+j*2;bladeIndex.push(q,q+1,q+2,q+1,q+3,q+2)}
  }
 }
 const grassGeo=new THREE.BufferGeometry();grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));grassGeo.setAttribute('color',new THREE.Float32BufferAttribute(bladeTint,3));grassGeo.setIndex(bladeIndex);grassGeo.computeVertexNormals();ownedGeo.push(grassGeo)
 const wind={value:0},grassMat=new THREE.MeshStandardMaterial({color:meadow?'#88975f':species==='wolf'?'#697c5a':'#839058',vertexColors:true,roughness:1,side:THREE.DoubleSide})
 grassMat.onBeforeCompile=shader=>{shader.uniforms.habitatWind=wind;shader.vertexShader='uniform float habitatWind;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
     float seed=instanceMatrix[3].x*4.8+instanceMatrix[3].z*3.2;
     transformed.x+=sin(habitatWind*1.9+seed)*position.y*.21;
     transformed.z+=cos(habitatWind*1.4+seed)*position.y*.12;
    #endif`)}
 ownedMat.push(grassMat)
 const count=meadow?2350:species==='wolf'?1150:1800,grass=new THREE.InstancedMesh(grassGeo,grassMat,count),dummy=new THREE.Object3D(),color=new THREE.Color()
 for(let i=0;i<count;i++){const a=rng()*tau,d=r*(.76+Math.pow(rng(),1.1)*3.5),x=Math.cos(a)*d,z=Math.sin(a)*d;dummy.position.set(x,height(x,z)+.001*r,z);dummy.rotation.set(0,rng()*tau,0);dummy.scale.setScalar((d<1.1*r?.42:.72)+rng()*.80);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);color.set(meadow?'#b4c08b':'#aabc98').lerp(new THREE.Color('#81735b'),rng()*.34);grass.setColorAt(i,color)}
 grass.instanceMatrix.needsUpdate=true;grass.computeBoundingSphere();grass.receiveShadow=true;group.add(grass)
 // PBR scanned assets are shared with the atlas, never disposed by a stage.
 let props=0,trees=0
 const place=(part:NaturalMesh,parent:THREE.Group)=>{const m=new THREE.Mesh(part.geometry,part.material);m.castShadow=false;m.receiveShadow=true;parent.add(m)}
 if(natural){
  for(let i=0;i<(meadow?17:25);i++){
   const a=rng()*tau,d=r*(1.25+Math.sqrt(rng())*3.0),x=Math.cos(a)*d,z=Math.sin(a)*d,part=natural.rocks[i%natural.rocks.length];part.geometry.computeBoundingBox();const box=part.geometry.boundingBox!,size=box.getSize(new THREE.Vector3()),scale=r*(.12+rng()*.16)/Math.max(size.x,size.y,size.z,.01),g=new THREE.Group();place(part,g);g.position.set(x,height(x,z)-box.min.y*scale,z);g.rotation.y=rng()*tau;g.scale.setScalar(scale);group.add(g);props++
  }
  const closeCount=meadow?8:12,farCount=0
  for(let i=0;i<closeCount+farCount;i++){
   const close=i<closeCount,a=(i%(close?closeCount:farCount))*tau/(close?closeCount:farCount)+rng()*.23,d=r*(4.0+rng()*1.0),x=Math.cos(a)*d,z=Math.sin(a)*d
   const g=detail.pine?detail.pine.clone(true):new THREE.Group()
   if(!g.children.length){const variant=natural.pines[i%3];for(const part of [variant.bark,variant.twig,variant.needles])place(part,g)}
   const bb=new THREE.Box3().setFromObject(g),size=bb.getSize(new THREE.Vector3()),scale=r*(1.68+rng()*1.67)/Math.max(size.y,.01)
   g.position.set(x,height(x,z)-bb.min.y*scale,z);g.rotation.y=rng()*tau;g.scale.setScalar(scale);group.add(g);trees++
  }
  if(detail.rock)for(let i=0;i<4;i++){const g=detail.rock.clone(true),a=i*tau/4+.45,d=r*(1.15+rng()*.58),x=Math.cos(a)*d,z=Math.sin(a)*d,bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3()),scale=r*(.14+rng()*.14)/Math.max(sz.x,sz.y,sz.z,.01);g.scale.setScalar(scale);g.rotation.y=rng()*tau;g.position.set(x,height(x,z)-bb.min.y*scale,z);group.add(g);props++}

 }
 // A real sky dome with layered distant cloud bands and a warm horizon.
 const skyGeo=new THREE.SphereGeometry(r*14,32,20);ownedGeo.push(skyGeo)
 const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{tint:{value:new THREE.Color(meadow?'#4e7888':'#4e6a7a')}},vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 vDir;uniform vec3 tint;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 float fbm(vec2 p){float f=0.,w=.5;for(int i=0;i<4;i++){f+=w*noise(p);p=p*2.03+7.2;w*=.5;}return f;}
 void main(){vec3 d=normalize(vDir);float h=max(0.,d.y);vec3 horizon=mix(vec3(.31,.39,.43),vec3(.64,.53,.32),.25+.30*d.x);vec3 col=mix(horizon,tint,smoothstep(.015,.32,h));vec2 uv=d.xz/max(.085,h+.095);float clouds=smoothstep(.47,.74,fbm(uv*1.4+vec2(3.3,1.4)))*(.33+.67*smoothstep(.0,.16,h))*(1.-smoothstep(.72,.98,h));col=mix(col,vec3(.72,.69,.59),clouds*.70);float glow=pow(max(0.,dot(d,normalize(vec3(-.68,.17,.50)))),12.);col+=vec3(.20,.12,.054)*glow;gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`})
 ownedMat.push(skyMat);const sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-100;group.add(sky)
 const background=new THREE.Color(meadow?'#a1aaaa':'#879691'),fog=new THREE.Fog(background,r*4.45,r*11.0)
 return {group,background,fog,props,trees,detailTrees:detail.pine?(meadow?8:12):0,grass:count,update(t:number){wind.value=t},dispose(){group.removeFromParent();grass.dispose();ownedGeo.forEach(g=>g.dispose());ownedMat.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
}
