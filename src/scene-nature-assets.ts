import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
/** Scanned CC0 nature, reduced in Blender and packed for browser delivery.
 * Source credits and transformations are recorded in docs/NATURAL-MODELS.md.
 * Never required to render the atlas: native geometry remains the fallback. */
export type NaturalMesh={geometry:THREE.BufferGeometry;material:THREE.MeshStandardMaterial}
export type NaturalAssets={rocks:NaturalMesh[];cliff:NaturalMesh;pines:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh}[];broadleaf?:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh};broadleafMedium?:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh};pinesMedium?:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh}[]}
let pending:Promise<NaturalAssets|null>|null=null,assets:NaturalAssets|null=null,failed=false
export function getNaturalAssets(){return assets}
export function preloadNaturalAssets(){
 if(pending)return pending
 const source=(name:string)=>new URL('map/3d/nature/nature-'+name+'.glb',document.baseURI).href
 const loader=new GLTFLoader()
 const load=async(name:string)=>{const entry=await loader.loadAsync(source(name));const map=new Map<string,NaturalMesh>();entry.scene.updateMatrixWorld(true);entry.scene.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial){const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.computeBoundingSphere();const m=o.material.clone();m.roughness=Math.max(.65,m.roughness);m.metalness=0;m.depthWrite=true;if((name.startsWith('pines')&&o.name.endsWith('twig'))||(name.startsWith('broadleaf')&&o.name.endsWith('foliage'))){m.alphaTest=.42;m.transparent=false;m.side=THREE.DoubleSide}map.set(o.name,{geometry:g,material:m})}});return map}
 pending=Promise.all([load('boulder'),load('moss'),load('cliff'),load('pines'),load('needles'),load('broadleaf').catch(()=>null),load('broadleaf-medium').catch(()=>null),load('pines-medium').catch(()=>null)]).then(([boulder,moss,cliff,pines,needles,broadleaf,broadleafMedium,pinesMedium])=>{
  const r=boulder.get('boulder'),c=cliff.get('cliff'),p=[1,2,3].map(i=>({bark:pines.get('pine-0'+i+'-bark'),twig:pines.get('pine-0'+i+'-twig'),needles:needles.get('pine-0'+i+'-needles')}))
  if(!r||!c||moss.size!==6||p.some(v=>!v.bark||!v.twig||!v.needles))throw Error('Nature LOD missing source mesh')
  const broadModel=(m:Map<string,NaturalMesh>|null)=>m?{bark:m.get('broadleaf-trunk'),twig:m.get('broadleaf-branches'),needles:m.get('broadleaf-foliage')}:undefined;
  const broad=broadModel(broadleaf),mediumBroad=broadModel(broadleafMedium),mediumPine=pinesMedium?[1,2,3].map(i=>({bark:pinesMedium.get('pine-0'+i+'-bark'),twig:pinesMedium.get('pine-0'+i+'-twig'),needles:pinesMedium.get('pine-0'+i+'-needles')})):undefined;
  assets={rocks:[r,...moss.values()],cliff:c,pines:p as NaturalAssets['pines'],broadleaf:broad?.bark&&broad.twig&&broad.needles?broad as NonNullable<NaturalAssets['broadleaf']>:undefined,broadleafMedium:mediumBroad?.bark&&mediumBroad.twig&&mediumBroad.needles?mediumBroad as NonNullable<NaturalAssets['broadleafMedium']>:undefined,pinesMedium:mediumPine?.every(v=>v.bark&&v.twig&&v.needles)?mediumPine as NonNullable<NaturalAssets['pinesMedium']>:undefined};return assets
 }).catch(error=>{failed=true;console.warn('Natural model fallback',error);return null})
 return pending
}
export const naturalAssetsFailed=()=>failed
