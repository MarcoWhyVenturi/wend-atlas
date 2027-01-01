import * as THREE from 'three'
/** Small arid study stage for the camel. No temperate trees, meadow flowers or
 * snow; the original atlas dry-earth surface and a measured dry glade. */
export async function createAridFaunaHabitat(radius:number){
 const r=Math.max(.15,radius),group=new THREE.Group();group.name='WEND arid steppe study';let seed=827391;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const texture=await new THREE.TextureLoader().loadAsync(new URL('map/3d/materials/dry-earth.webp',document.baseURI).href).catch(()=>null)
 if(texture){texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(11,11)}
 const geo=new THREE.PlaneGeometry(r*14,r*14,92,92);geo.rotateX(-Math.PI/2);const p=geo.attributes.position
 const yAt=(x:number,z:number)=>{const d=Math.hypot(x,z)/r,k=THREE.MathUtils.smoothstep(d,1.3,4.5);return -.008*r+k*r*(.07*Math.cos(x/r*1.2+z/r*1.6)+.06*Math.sin(z/r*2.1))}
 for(let i=0;i<p.count;i++)p.setY(i,yAt(p.getX(i),p.getZ(i)));geo.computeVertexNormals()
 const soil=new THREE.MeshStandardMaterial({map:texture,color:'#bca174',roughness:1}),ground=new THREE.Mesh(geo,soil);ground.receiveShadow=true;group.add(ground)
 const stoneGeo=new THREE.IcosahedronGeometry(1,1),stoneMat=new THREE.MeshStandardMaterial({color:'#a08a69',roughness:.98}),stones=new THREE.InstancedMesh(stoneGeo,stoneMat,46),dummy=new THREE.Object3D()
 const shrubGeo=new THREE.ConeGeometry(1,1,4),shrubMat=new THREE.MeshStandardMaterial({color:'#746e46',roughness:1}),shrubs=new THREE.InstancedMesh(shrubGeo,shrubMat,160)
 for(let i=0;i<stones.count;i++){const a=rng()*Math.PI*2,d=r*(1.4+rng()*5),x=Math.cos(a)*d,z=Math.sin(a)*d,s=r*(.04+rng()*.14);dummy.position.set(x,yAt(x,z)+s*.18,z);dummy.rotation.set(.2,rng()*6.28,.16);dummy.scale.set(s*1.3,s*.62,s);dummy.updateMatrix();stones.setMatrixAt(i,dummy.matrix)}
 for(let i=0;i<shrubs.count;i++){const a=Math.floor(i/5)*2.399,d=r*(1.6+Math.pow((Math.floor(i/5)%19)/19,1.4)*4.9),x=Math.cos(a)*d+(rng()-.5)*r*.09,z=Math.sin(a)*d+(rng()-.5)*r*.09,h=r*(.06+rng()*.10);dummy.position.set(x,yAt(x,z)+h*.32,z);dummy.rotation.set((rng()-.5)*.36,rng()*6.28,(rng()-.5)*.45);dummy.scale.set(h*.13,h,h*.13);dummy.updateMatrix();shrubs.setMatrixAt(i,dummy.matrix)}
 stones.instanceMatrix.needsUpdate=shrubs.instanceMatrix.needsUpdate=true;stones.computeBoundingSphere();shrubs.computeBoundingSphere();stones.receiveShadow=shrubs.receiveShadow=true;group.add(stones,shrubs)
 const background=new THREE.Color('#c6b89a'),fog=new THREE.Fog(background,r*5,r*12)
 return {group,background,fog,biome:'arid-steppe',props:46,trees:0,broadleaf:0,detailTrees:0,grass:160,atmosphere:0,understory:32,update(_t:number){},dispose(){group.removeFromParent();geo.dispose();soil.dispose();stoneGeo.dispose();stoneMat.dispose();shrubGeo.dispose();shrubMat.dispose();stones.dispose();shrubs.dispose();texture?.dispose()}}
}
