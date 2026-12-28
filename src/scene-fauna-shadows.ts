import * as THREE from 'three'

/** Soft instanced near-view contact and flight shadows. This layer follows the
 * decoded relief rather than baking shadows into the canonical map pixels. */
export function createFaunaShadows(width:number,height:number,elevation:(x:number,y:number)=>number,land:(x:number,y:number)=>boolean){
 const N=48,data=new Uint8Array(N*N*4)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i/(N-1)-.5)*2,y=(j/(N-1)-.5)*2,r=Math.min(1,Math.hypot(x,y)),p=(j*N+i)*4;data[p]=12;data[p+1]=20;data[p+2]=20;data[p+3]=Math.round(225*Math.pow(1-r,1.8))}
 const texture=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter
 const geometry=new THREE.PlaneGeometry(2,2);geometry.rotateX(-Math.PI/2)
 const group=new THREE.Group();group.name='Moving fauna ground and flight shadows'
 const material=(opacity:number)=>new THREE.MeshBasicMaterial({map:texture,color:0xffffff,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide})
 const groundMat=material(.61),flightMat=material(.24),ground=new THREE.InstancedMesh(geometry,groundMat,64),flight=new THREE.InstancedMesh(geometry,flightMat,48)
 for(const m of [ground,flight]){m.count=0;m.frustumCulled=false;m.renderOrder=3;group.add(m)}
 const dummy=new THREE.Object3D(),surfaceNormal=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),turn=new THREE.Quaternion()
 let g=0,f=0
 function begin(active:boolean){group.visible=active;g=f=0}
 function put(mesh:THREE.InstancedMesh,i:number,x:number,y:number,heading:number,sx:number,sz:number){
  const sea=!land(x,y),step=.06,dx=step/width,dy=step/height,h=sea?-.035:elevation(x,y)+.028
  surfaceNormal.set(sea?0:-(elevation(x+dx,y)-elevation(x-dx,y))/(2*step),1,sea?0:-(elevation(x,y+dy)-elevation(x,y-dy))/(2*step)).normalize()
  dummy.position.set((x-.5)*width,h,(y-.5)*height);dummy.quaternion.setFromUnitVectors(up,surfaceNormal);turn.setFromAxisAngle(up,heading);dummy.quaternion.multiply(turn)
  dummy.scale.set(sx,1,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
 }
 function animal(x:number,y:number,heading:number,size:number){if(group.visible&&g<64&&land(x,y))put(ground,g++,x,y,heading,size*.16,size*.29)}
 function bird(x:number,y:number,heading:number,altitude:number,size:number,sun:THREE.Vector3){
  if(!group.visible||f>=48)return
  const shift=Math.min(2.7,altitude/Math.max(.36,sun.y))*.34
  const xx=x-sun.x*shift/width,yy=y-sun.z*shift/height;put(flight,f++,xx,yy,heading,size*.28+altitude*.075,size*.15+altitude*.075)
 }
 function end(){ground.count=g;flight.count=f;ground.instanceMatrix.needsUpdate=true;flight.instanceMatrix.needsUpdate=true;return g+f}
 return {group,begin,animal,bird,end,dispose(){ground.dispose();flight.dispose();groundMat.dispose();flightMat.dispose();geometry.dispose();texture.dispose();group.removeFromParent()}}
}
