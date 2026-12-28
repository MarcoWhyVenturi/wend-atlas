import * as THREE from 'three'
/** A terrain-conforming soft contact occlusion patch for real miniature
 * settlements. The original map elevation and positions are never modified. */
export function createSettlementContacts(width:number,height:number,elevation:(x:number,y:number)=>number){
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
  uniforms:{direction:{value:new THREE.Vector3(-.64,.85,-.52)},strength:{value:.38}},
  vertexShader:`varying vec2 vPatch;void main(){vPatch=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 direction;uniform float strength;varying vec2 vPatch;
   void main(){vec2 d=direction.xz;float power=clamp(1.-direction.y,.10,.76);vec2 shifted=(vPatch+d*power*.30);
      float core=1.-smoothstep(.18,.99,length(shifted));float penumbra=1.-smoothstep(.30,1.,length(vPatch));
      float fade=clamp(max(core*.92,penumbra*.25)*strength,0.,.65);
      gl_FragColor=vec4(.035,.042,.027,fade);
   }`})
 const group=new THREE.Group();group.name='Terrain-conforming settlement contact shadows'
 function create(x:number,y:number,model:THREE.Group){
   model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model);const size=bounds.getSize(new THREE.Vector3()),rad=Math.max(size.x,size.z,.23)*.73,div=12,positions:number[]=[],uv:number[]=[],indices:number[]=[]
   for(let j=0;j<=div;j++)for(let i=0;i<=div;i++){const u=i/div,v=j/div,xx=x+(u*2-1)*rad/width,yy=y+(v*2-1)*rad/height;positions.push((xx-.5)*width,elevation(xx,yy)+.034,(yy-.5)*height);uv.push(u,v);if(i<div&&j<div){const a=j*(div+1)+i,b=a+1,c=a+div+1,d=c+1;indices.push(a,c,b,b,c,d)}}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeBoundingSphere()
   const m=new THREE.Mesh(geo,material);m.name='Settlement ground contact occlusion';m.renderOrder=2;group.add(m);return m
 }
 return {group,create,update(sun:THREE.Vector3,sky:number){material.uniforms.direction.value.copy(sun);material.uniforms.strength.value=THREE.MathUtils.lerp(.41,.24,Math.min(1,sky*.5))},remove(m:THREE.Mesh){m.removeFromParent();m.geometry.dispose()},dispose(){for(const m of [...group.children])if(m instanceof THREE.Mesh)m.geometry.dispose();group.clear();material.dispose();group.removeFromParent()}}
}
