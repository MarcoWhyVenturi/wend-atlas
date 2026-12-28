import * as THREE from 'three'

/** A moving, feathered Kelvin-style wake. Three-dimensional strips follow the
 * ocean surface horizontally rather than rocking with the ship's hull.
 * Alpha is calculated per fragment, so distant foam really disappears. */
export function createWake(length:number){
 const positions:number[]=[],uv:number[]=[],kind:number[]=[],indices:number[]=[],segments=30,rows=8
 function strip(sign:number,central:boolean){
   const offset=positions.length/3
   for(let i=0;i<=segments;i++){
     const t=i/segments,center=central?0:sign*(.10+t*.50+Math.sin(t*7.0)*.018),width=central?.11+t*.09:.035+t*.075,z=-length*.52-t*(central?1.25:1.65)
     for(let j=0;j<=rows;j++){
       const v=j/rows*2-1
       positions.push(center+v*width,0,z);uv.push(t,j/rows);kind.push(central?0:1)
       if(i<segments&&j<rows){const a=offset+i*(rows+1)+j,b=a+1,c=a+rows+1,d=c+1;indices.push(a,c,b,b,c,d)}
     }
   }
 }
 strip(0,true);strip(-1,false);strip(1,false)
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('kind',new THREE.Float32BufferAttribute(kind,1));geo.setIndex(indices)
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
  uniforms:{time:{value:0},phase:{value:0},tint:{value:new THREE.Vector3(1,1,1)}},
  vertexShader:`
   attribute float kind;varying float vKind;varying vec2 vWake;
   void main(){vKind=kind;vWake=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying float vKind;varying vec2 vWake;uniform float time,phase;uniform vec3 tint;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
   void main(){
     float t=vWake.x,u=vWake.y*2.-1.;
     float edge=pow(max(0.,1.-abs(u)),1.35);
     float endFade=pow(max(0.,1.-t),1.48)*smoothstep(0.,.035,t);
     vec2 flow=vec2(t*18.-time*.63+phase,u*3.5);
     float cells=n(flow),small=n(flow*3.8+vec2(4.7,time*.21));
     float streak=smoothstep(.44,.75,cells*.7+small*.3);
     float crest=smoothstep(.62,.92,sin(t*43.-time*3.1+phase+u*1.7+n(flow*.5)*2.)*.5+.5);
     float foam=(.12+.62*streak+.24*crest)*edge*endFade;
     if(vKind<.5)foam*=.68+.24*smoothstep(.36,.78,small);
     vec3 rgb=mix(vec3(.42,.64,.64),vec3(.85,.91,.87),streak*.72+crest*.23);
     gl_FragColor=vec4(rgb*tint,foam*(vKind<.5?.66:.72));
   }
  `})
 const mesh=new THREE.Mesh(geo,mat);mesh.name='Animated dissipating foam wake';mesh.renderOrder=4
 return mesh
}
export type WakeMesh=ReturnType<typeof createWake>
export function updateWake(mesh:WakeMesh,t:number,phase:number,tint:THREE.Vector3,root:THREE.Group,waterY=-.09){
 mesh.material.uniforms.time.value=t;mesh.material.uniforms.phase.value=phase;mesh.material.uniforms.tint.value.copy(tint)
 const inv=root.quaternion.clone().invert(),yaw=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),root.rotation.y)
 mesh.quaternion.copy(inv).multiply(yaw)
 mesh.position.set(0,waterY+.009-root.position.y,0).applyQuaternion(inv).divide(root.scale)
 mesh.scale.set(1,1,.94+.06*Math.sin(t*.8+phase))
}
