import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
/** Scanned CC0 nature, reduced in Blender and packed for browser delivery.
 * Source credits and transformations are recorded in docs/NATURAL-MODELS.md.
 * Never required to render the atlas: native geometry remains the fallback. */
export type NaturalMesh={geometry:THREE.BufferGeometry;material:THREE.MeshStandardMaterial}
export type NaturalAssets={rocks:NaturalMesh[];cliff:NaturalMesh;pines:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh}[];broadleaf?:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh};broadleafMedium?:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh};pinesMedium?:{bark:NaturalMesh;twig:NaturalMesh;needles:NaturalMesh}[]}
let pending:Promise<NaturalAssets|null>|null=null,assets:NaturalAssets|null=null,failed=false
// The scanned source packs individual needle islands together with round
// 20-triangle fill bundles. Preserve the real needles and regenerate just
// the fill as folded, irregular, fixed spatial sprays inside the measured
// source envelopes. This avoids a cluster of smooth green balls at close zoom.
// The medium tier derives from the same transformed high source, with an
// explicit triangle cap matching the shipped medium asset.
export function refinePineNeedles(source:THREE.BufferGeometry,mediumBudget?:number){
 const index=source.index,pos=source.attributes.position,col=source.attributes.color
 if(!index||!col)return null
 const parent=Array.from({length:pos.count},(_,i)=>i),find=(i:number):number=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 for(let i=0;i<index.count;i+=3){const root=find(index.getX(i));parent[find(index.getX(i+1))]=root;parent[find(index.getX(i+2))]=root}
 const components=new Map<number,number[]>()
 for(let i=0;i<index.count;i+=3){const k=find(index.getX(i)),a=components.get(k)??[];a.push(index.getX(i),index.getX(i+1),index.getX(i+2));components.set(k,a)}
 const bundles=[...components.values()].filter(a=>a.length===60&&new Set(a).size===12)
 const needles=[...components.values()].filter(a=>a.length===6&&new Set(a).size===4)
 if(!bundles.length||bundles.length+needles.length!==components.size)return null
 const out:number[]=[],colors:number[]=[],indices:number[]=[],v=(i:number)=>new THREE.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i))
 const put=(p:THREE.Vector3,r:number,g:number,b:number)=>{out.push(p.x,p.y,p.z);colors.push(r,g,b)}
 const packets=mediumBudget===undefined?5:3
 const count=mediumBudget===undefined?needles.length:Math.max(0,Math.min(needles.length,Math.floor((mediumBudget-bundles.length*packets*4)/2)))
 // Uniformly select individual source needles across the source mesh.
 for(let k=0;k<count;k++){const a=needles[Math.floor((k+.5)*needles.length/count)],base=out.length/3,ids=[...new Set(a)];ids.forEach(i=>put(v(i),col.getX(i),col.getY(i),col.getZ(i)));indices.push(...a.map(i=>base+ids.indexOf(i)))}
 const box=new THREE.Box3(),centre=new THREE.Vector3(),extent=new THREE.Vector3()
 for(let k=0;k<bundles.length;k++){
  const ids=[...new Set(bundles[k])],points=ids.map(v)
  box.setFromPoints(points);box.getCenter(centre);box.getSize(extent).multiplyScalar(.5)
  const tint=ids.reduce((a,i)=>a.add(new THREE.Vector3(col.getX(i),col.getY(i),col.getZ(i))),new THREE.Vector3()).multiplyScalar(1/ids.length)
  const az=Math.atan2(centre.z,centre.x),seed=(k+1)*2.399963
  // Three/five intersecting serrated fan faces follow the radial branch
  // direction while varying their tilt, fold and silhouette. Not billboards.
  for(let j=0;j<packets;j++){
   const a=az+seed+j*2.399963,tilt=.18+.7*Math.sin(seed+j*1.82),axis=new THREE.Vector3(Math.cos(a)*Math.cos(tilt),Math.sin(tilt),Math.sin(a)*Math.cos(tilt)),side=new THREE.Vector3(-Math.sin(a),.18,Math.cos(a)).normalize(),normal=new THREE.Vector3().crossVectors(side,axis).normalize(),base=out.length/3
   const stretch=(p:THREE.Vector3)=>new THREE.Vector3(centre.x+p.x*extent.x,centre.y+p.y*extent.y,centre.z+p.z*extent.z)
   const mid=axis.clone().multiplyScalar(.15*Math.sin(j+seed)).addScaledVector(normal,.18*Math.cos(seed+j))
   const verts=[mid.clone().addScaledVector(axis,-.87),mid.clone().addScaledVector(axis,-.10).addScaledVector(side,.74),mid.clone().addScaledVector(axis,.91),mid.clone().addScaledVector(axis,.07).addScaledVector(side,-.62),mid.clone().addScaledVector(normal,.30)]
   verts.forEach((q,i)=>{q.clampScalar(-1,1);const f=(i===4?1.09:i===2?1.06:.91)*(.91+.12*Math.sin(seed+j*1.67));put(stretch(q),tint.x*f,tint.y*f,tint.z*f)})
   indices.push(base,base+1,base+4,base+1,base+2,base+4,base+2,base+3,base+4,base+3,base,base+4)
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(out,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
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
  for(let i=0;i<p.length;i++){
   const original=p[i].needles!.geometry,high=refinePineNeedles(original),medium=mediumPine?.[i]?.needles
   if(high){const reduced=medium&&refinePineNeedles(original,Math.floor((medium.geometry.index?.count??medium.geometry.attributes.position.count)/3))
    p[i].needles!.geometry=high;p[i].needles!.material.side=THREE.DoubleSide
    if(reduced&&medium){medium.geometry.dispose();medium.geometry=reduced;medium.material.side=THREE.DoubleSide}
    original.dispose()
   }
  }
  assets={rocks:[r,...moss.values()],cliff:c,pines:p as NaturalAssets['pines'],broadleaf:broad?.bark&&broad.twig&&broad.needles?broad as NonNullable<NaturalAssets['broadleaf']>:undefined,broadleafMedium:mediumBroad?.bark&&mediumBroad.twig&&mediumBroad.needles?mediumBroad as NonNullable<NaturalAssets['broadleafMedium']>:undefined,pinesMedium:mediumPine?.every(v=>v.bark&&v.twig&&v.needles)?mediumPine as NonNullable<NaturalAssets['pinesMedium']>:undefined};return assets
 }).catch(error=>{failed=true;console.warn('Natural model fallback',error);return null})
 return pending
}
export const naturalAssetsFailed=()=>failed
