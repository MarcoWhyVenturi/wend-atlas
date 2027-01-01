import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {buildDistrictVariant,type RegionalVariant,type WarmVariant} from './scene-district-variety'
type ModuleKind=RegionalVariant|'Gothic townhouse'|'Merchant workshop'|'Northern stone lodge'|'Honar courtyard house'|'Honar terracotta lodge'|'Asaliy civic townhouse'|'Asaliy artisan arcade'
export type DistrictModulePlace={kind:ModuleKind;x:number;y:number;z:number;w:number;h:number;d:number;turn:number;tint:THREE.Color}
type Part={geometry:THREE.BufferGeometry;material:THREE.MeshStandardMaterial}
type Module={parts:Part[];size:THREE.Vector3}
const northernKinds:ModuleKind[]=['Gothic townhouse','Merchant workshop','Northern stone lodge'];const warmKinds:ModuleKind[]=['Honar courtyard house','Honar terracotta lodge'];const civicKinds:ModuleKind[]=['Asaliy civic townhouse','Asaliy artisan arcade'];const regionalVariants:RegionalVariant[]=['Stone croft','Hipped-roof hall','Northern snow croft','Northern timber hall'];const warmVariants:WarmVariant[]=['Honar terrace house','Honar arcaded hall'];const kinds=[...northernKinds,...regionalVariants,...warmKinds,...warmVariants,...civicKinds]
let pending:Promise<void>|null=null,assets:Map<ModuleKind,Module>|null=null,warmPending:Promise<void>|null=null,warmAssets:Map<ModuleKind,Module>|null=null,civicPending:Promise<void>|null=null,civicAssets:Map<ModuleKind,Module>|null=null
export const districtModulesReady=()=>!!assets
export const warmDistrictModulesReady=()=>!!warmAssets
export const civicDistrictModulesReady=()=>!!civicAssets
/** Load the original, optimized Blender architecture kit only at close zoom.
 * The canonical atlas remains usable when the optional module asset fails. */
function loadKit(fileName:string,required:ModuleKind[],accept:(models:Map<ModuleKind,Module>)=>void){
 return new GLTFLoader().loadAsync(new URL('map/3d/landmarks/'+fileName,document.baseURI).href).then(file=>{
  file.scene.updateMatrixWorld(true)
  const groups=new Map<ModuleKind,Part[]>()
  file.scene.traverse(o=>{
   if(!(o instanceof THREE.Mesh)||!(o.material instanceof THREE.MeshStandardMaterial)||!o.geometry.attributes.position)return
   const clean=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]/g,'');const kind=required.find(k=>clean(o.name).startsWith(clean(k)))
   if(!kind)return
   const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);geometry.computeBoundingBox()
   const material=o.material.clone();material.roughness=Math.max(.67,material.roughness);material.metalness=Math.min(.35,material.metalness)
   if(o.name.toLowerCase().includes('glass')){material.emissive.set('#f2ad58');material.emissiveIntensity=.12}
   const group=groups.get(kind)??[];group.push({geometry,material});groups.set(kind,group)
  })
  const loaded=new Map<ModuleKind,Module>()
  for(const kind of required){
   const parts=groups.get(kind);if(!parts||parts.length<6)throw Error('Incomplete authored district module '+kind)
   const box=new THREE.Box3();parts.forEach(p=>box.union(p.geometry.boundingBox!));const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3())
   if(size.x<.1||size.y<.1||size.z<.1)throw Error('Invalid district module scale '+kind)
   for(const p of parts){p.geometry.translate(-center.x,-box.min.y,-center.z);p.geometry.computeBoundingSphere()}
   loaded.set(kind,{parts,size})
  }
  accept(loaded)
 }).catch(error=>console.warn('Optional WEND architecture modules unavailable; using native district geometry.',error))
}
export function preloadDistrictModules(){if(!pending)pending=loadKit('wend-district-modules.glb',northernKinds,loaded=>{const surfaces=new Map<string,THREE.MeshStandardMaterial>();for(const model of loaded.values())for(const part of model.parts)surfaces.set(part.material.name,part.material);for(const kind of regionalVariants)loaded.set(kind,buildDistrictVariant(kind,surfaces));assets=loaded});return pending}
export function preloadWarmDistrictModules(){if(!warmPending)warmPending=loadKit('wend-honar-district-modules.glb',warmKinds,loaded=>{const surfaces=new Map<string,THREE.MeshStandardMaterial>();for(const model of loaded.values())for(const part of model.parts)surfaces.set(part.material.name,part.material);for(const kind of warmVariants)loaded.set(kind,buildDistrictVariant(kind,surfaces));warmAssets=loaded});return warmPending}
export function preloadCivicDistrictModules(){if(!civicPending)civicPending=loadKit('wend-asaliy-district-modules.glb',civicKinds,loaded=>{civicAssets=loaded});return civicPending}
export function createDistrictModuleBatches(places:DistrictModulePlace[]){
 if((!assets&&!warmAssets&&!civicAssets)||!places.length)return null
 const group=new THREE.Group();group.name='Authored modular architecture · Blender LOD'
 const meshes:THREE.InstancedMesh[]=[],glass:THREE.MeshStandardMaterial[]=[],dummy=new THREE.Object3D()
 let triangles=0,lightCount=0,built=0,variantBuildings=0
 for(const kind of kinds){
  const model=assets?.get(kind)??warmAssets?.get(kind)??civicAssets?.get(kind),list=places.filter(p=>p.kind===kind);if(!model||!list.length)continue;built+=list.length;if(regionalVariants.includes(kind as RegionalVariant)||warmVariants.includes(kind as WarmVariant))variantBuildings+=list.length
  for(const part of model.parts){
   const m=part.material.clone(),isLit=m.emissiveIntensity>0&&m.emissive.getHex()!==0
   if(isLit){glass.push(m);lightCount+=list.length}
   const mesh=new THREE.InstancedMesh(part.geometry,m,list.length)
   mesh.name=kind+' · genuine instanced modeled surface'
   list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w/model.size.x,p.h/model.size.y,p.d/model.size.z);dummy.rotation.set(0,p.turn,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,p.tint)})
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=true;meshes.push(mesh);group.add(mesh)
   triangles+=(part.geometry.index?.count??part.geometry.attributes.position.count)/3*list.length
  }
 }
 return {group,count:built,triangles,lightCount,variantBuildings,setLight(sky:number){for(const m of glass)m.emissiveIntensity=.12+Math.pow(THREE.MathUtils.clamp(sky/2,0,1),1.25)*1.25},dispose(){group.removeFromParent();meshes.forEach(m=>{m.dispose();(m.material as THREE.Material).dispose()})}}
}
