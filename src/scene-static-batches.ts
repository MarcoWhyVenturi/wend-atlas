import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

/** Bake only static direct children. Child animation groups cannot be swallowed
 * by the merge (e.g. the four separate spinning wagon wheels). Materials,
 * local positions, transformed normals, UVs, winding and indices are preserved.
 * The caller owns the returned new geometries, never the original shared inputs.
 */
export function batchStaticChildren(root:THREE.Group):THREE.BufferGeometry[]{
  const result:THREE.BufferGeometry[]=[]
  const byMaterial=new Map<THREE.Material,Map<string,THREE.Mesh[]>>()
  for(const item of root.children){
    if(!(item instanceof THREE.Mesh)||Array.isArray(item.material)||!item.visible||item.material.transparent||item.children.length||item.geometry.morphAttributes.position||item.geometry.morphAttributes.normal)continue
    if(item.geometry.drawRange.start!==0||Number.isFinite(item.geometry.drawRange.count))continue
    const attrs=Object.keys(item.geometry.attributes).sort().map(k=>{const a=item.geometry.attributes[k];return k+':'+a.itemSize+':'+Number(a.normalized)+':'+a.array.constructor.name}).join(',')
    const key=[Number(!!item.geometry.index),attrs,Number(item.castShadow),Number(item.receiveShadow),item.renderOrder,item.layers.mask].join('|')
    const per=byMaterial.get(item.material)??new Map<string,THREE.Mesh[]>(),list=per.get(key)??[];list.push(item);per.set(key,list);byMaterial.set(item.material,per)
  }
  for(const [material,groups] of byMaterial)for(const meshes of groups.values()){
    if(meshes.length<2)continue
    const parts=meshes.map(item=>{item.updateMatrix();return item.geometry.clone().applyMatrix4(item.matrix)})
    const merged=mergeGeometries(parts,false);parts.forEach(p=>p.dispose())
    if(!merged)continue // Keep all originals on an unsupported format.
    merged.computeBoundingBox();merged.computeBoundingSphere()
    const first=meshes[0],batch=new THREE.Mesh(merged,material);batch.name='Static wagon part batch';batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.renderOrder=first.renderOrder;batch.layers.mask=first.layers.mask
    root.remove(...meshes);root.add(batch);result.push(merged)
  }
  return result
}
export function countMeshPrimitives(root:THREE.Object3D){
  let meshes=0,triangles=0
  root.traverse(o=>{if(o instanceof THREE.Mesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3}})
  return {meshes,triangles}
}
