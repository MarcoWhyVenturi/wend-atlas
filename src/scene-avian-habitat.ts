import * as THREE from 'three'
import {createHabitatTrees} from './scene-habitat-trees'
const asset=(p:string)=>new URL(p,document.baseURI).href
const tau=Math.PI*2
const smooth=THREE.MathUtils.smoothstep
const rand=(x:number,z:number)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n)}
function noise(x:number,z:number){const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i,0,1),v=smooth(z-j,0,1);return THREE.MathUtils.lerp(THREE.MathUtils.lerp(rand(i,j),rand(i+1,j),u),THREE.MathUtils.lerp(rand(i,j+1),rand(i+1,j+1),u),v)}
/** A separate natural flying study, with real terrain below the model. The
 * skinned bird and its original export never become part of the scenery. */
export async function createAvianHabitat(radius:number,species:'hawk'|'raven'|'gull'){
 const r=Math.max(.15,radius),coast=species==='gull',wood=species==='raven',group=new THREE.Group();group.name='Native aerial habitat: '+species
 const geos:THREE.BufferGeometry[]=[],mats:THREE.Material[]=[],textures:THREE.Texture[]=[]
 const loader=new THREE.TextureLoader(),[rock,bark]=await Promise.all([loader.loadAsync(asset('map/3d/materials/'+(wood?'woodland-floor':'granite')+'.webp')).catch(()=>null),wood?loader.loadAsync(asset('map/3d/materials/bark.webp')).catch(()=>null):Promise.resolve(null)])
 for(const tex of [rock,bark])if(tex){tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;textures.push(tex)}
 const shore=(x:number,z:number)=>-.88*x/r+.30*z/r-1.3+.58*Math.sin(z/r*.69)+.31*Math.sin(z/r*1.51+1.4)+.18*Math.sin(z/r*3.2)
 const height=(x:number,z:number)=>{const a=x/r,b=z/r,n=noise(a*1.1,b*1.1),fine=noise(a*3.3,b*3.3),dist=Math.hypot(a,b)
  if(coast){const s=shore(x,z);return r*(-2.55+THREE.MathUtils.clamp(s*.18,-1.3,1.0)+smooth(s,-.4,1.0)*(.60+.68*n+.18*fine))}
  if(wood)return r*(-2.75+.28*n+.30*Math.sin(a*.6+b*.52)+.10*fine)
  const ridge=(1-Math.abs(2*noise(a*.65,b*.95)-1)),edge=smooth(dist,.8,5.4)
  return r*(-2.4+edge*(.85+.62*ridge+.52*n)+.18*fine+.20*Math.sin(a*.8-b*.63))
 }
 const terrain=new THREE.PlaneGeometry(r*28,r*28,144,144);terrain.rotateX(-Math.PI/2);const p=terrain.attributes.position,uv=terrain.attributes.uv,colors:number[]=[]
 const low=new THREE.Color(coast?'#8a8d81':wood?'#a8a17c':'#95a38a'),high=new THREE.Color(coast?'#c1b7a2':wood?'#758964':'#c8c7ba')
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=height(x,z);p.setY(i,h);uv.setXY(i,x/r*1.65,z/r*1.65);const amount=coast?smooth(h/r,-2.2,-.9):wood?noise(x/r*.7,z/r*.7):smooth(h/r,-1.3,-.35),c=low.clone().lerp(high,amount).multiplyScalar(.85+.30*noise(x/r*3,z/r*3));colors.push(c.r,c.g,c.b)}
 terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();geos.push(terrain)
 const earth=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:rock??null,roughness:.96});mats.push(earth);const land=new THREE.Mesh(terrain,earth);land.receiveShadow=true;group.add(land)
 let treeCount=0;let trees:ReturnType<typeof createHabitatTrees>|null=null;const batches:THREE.InstancedMesh[]=[]
 if(wood){trees=createHabitatTrees(false,bark);const dummy=new THREE.Object3D(),placements:{x:number;z:number;h:number;a:number}[][]=[[],[],[]]
  for(let i=0;i<112;i++){const a=i*2.399963,dist=r*(.8+Math.sqrt(i/112)*7),x=Math.cos(a)*dist,z=Math.sin(a)*dist,h=r*(.8+rand(i,4)*1.6);placements[i%3].push({x,z,h,a:rand(i,2)*tau})}
  for(let k=0;k<3;k++){const list=placements[k],v=trees.variants[k],trunk=new THREE.InstancedMesh(v.trunk,trees.woodMat,list.length),leaves=new THREE.InstancedMesh(v.leaves,trees.leafMat,list.length);list.forEach((p,i)=>{dummy.position.set(p.x,height(p.x,p.z),p.z);dummy.rotation.set(0,p.a,0);dummy.scale.set(p.h*1.07,p.h,p.h*1.07);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix);leaves.setMatrixAt(i,dummy.matrix)});trunk.computeBoundingSphere();leaves.computeBoundingSphere();group.add(trunk,leaves);batches.push(trunk,leaves);treeCount+=list.length}
 }
 const skyGeo=new THREE.SphereGeometry(r*31,64,40);geos.push(skyGeo)
 const time={value:0},skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{time,tint:{value:new THREE.Color(coast?'#59869c':wood?'#697c80':'#557da1')}},vertexShader:'varying vec3 direction;void main(){direction=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:
 'varying vec3 direction;uniform vec3 tint;uniform float time;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}void main(){vec3 d=normalize(direction);float h=d.y;vec2 p=vec2(atan(d.z,d.x)*2.2,asin(clamp(h,-1.,1.))*8.0)+vec2(time*.018,0.);float c=n(p)*.57+n(p*2.17+5.)*.29+n(p*4.9)*.14;vec3 sky=mix(vec3(.43,.55,.63),tint,smoothstep(-.14,.55,h));float cloud=smoothstep(.50,.72,c)*smoothstep(-.07,.09,h)*(1.-smoothstep(.65,.95,h));sky=mix(sky,vec3(.82,.79,.73),cloud*.72);sky+=vec3(.18,.105,.048)*pow(max(0.,dot(d,normalize(vec3(-.7,.22,.55)))),18.);gl_FragColor=vec4(sky,1.);\n#include <colorspace_fragment>\n}'})
 mats.push(skyMat);const sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-100;group.add(sky)
 let shoreProps=0
 if(coast){const g=new THREE.PlaneGeometry(r*46,r*46,120,120);g.rotateX(-Math.PI/2);g.translate(0,-2.25*r,0);geos.push(g)
  const m=new THREE.ShaderMaterial({uniforms:{time,radius:{value:r}},vertexShader:'uniform float time,radius;varying vec3 local;void main(){vec3 p=position;vec2 w=p.xz/radius;p.y+=radius*(.018*sin(w.x*6.+w.y*3.+time*2.1)+.012*cos(w.x*11.-w.y*5.+time*1.4));local=p/radius;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:
  'uniform float time,radius;varying vec3 local;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}void main(){vec2 p=local.xz;float s=-.88*p.x+.30*p.y-1.3+.58*sin(p.y*.69)+.31*sin(p.y*1.51+1.4)+.18*sin(p.y*3.2);float n0=n(p*4.3+vec2(time*.28,-time*.16));float waves=.5+.5*sin(p.x*9.+p.y*4.+n0*2.5-time*2.2);vec3 col=mix(vec3(.025,.10,.14),vec3(.14,.34,.34),smoothstep(-3.,.05,s)*.7+n0*.24);float foam=(1.-smoothstep(.02,.34,abs(s+.30+.10*sin(time*1.7+p.y*4.))))*smoothstep(.28,.8,n0)*waves;col=mix(col,vec3(.72,.78,.72),foam*.76);col+=vec3(.035,.06,.064)*smoothstep(.85,.98,waves)*n0;col=mix(col,vec3(.34,.46,.51),smoothstep(5.,22.,length(p)));gl_FragColor=vec4(col,1.);\n#include <colorspace_fragment>\n}'})
  mats.push(m);const water=new THREE.Mesh(g,m);water.name='Animated coastal wave surface and shoreline foam';group.add(water);shoreProps++
 }
 const background=new THREE.Color(coast?'#97b5be':wood?'#87938b':'#9cacb8'),fog=new THREE.Fog(background,r*5.5,r*12)
 return {group,background,fog,biome:coast?'coastal-flight':wood?'woodland-flight':'highland-flight',props:1+shoreProps,trees:treeCount,broadleaf:0,detailTrees:treeCount,grass:0,atmosphere:1,understory:0,update(t:number){time.value=t},dispose(){group.removeFromParent();batches.forEach(b=>b.dispose());trees?.dispose();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
}