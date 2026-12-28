import * as THREE from 'three'
import type {LightingState} from './scene-lighting'

/** Local ray-marched cloud volumes. The geometry is an actual box in the
 * relief scene; density, internal lighting and parallax are evaluated in 3D.
 * The atlas camera is orthographic, so rays share the view direction. */
const noise3d=`
float hash3(vec3 p){p=fract(p*.3183099+vec3(.13,.71,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 x){
 vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float puff(vec3 p,vec3 center,vec3 radius){vec3 q=(p-center)/radius;return exp(-dot(q,q)*1.82);}
float cloudDensity(vec3 p){
 vec3 drift=vec3(.018,.006,-.013)*time;
 float phase=sin(seed*2.35);
 float a=puff(p,vec3(-.55,.04,.10),vec3(.35,.44,.32));
 float b=puff(p,vec3(-.26,.18,-.12),vec3(.45,.58,.42));
 float c=puff(p,vec3(.02,-.08,.11),vec3(.51,.50,.48));
 float d=puff(p,vec3(.32,.24,-.08),vec3(.40,.56,.40));
 float e=puff(p,vec3(.63,-.06,.18),vec3(.34,.36,.26));
 float f=puff(p,vec3(-.08,.38+phase*.08,.05),vec3(.27,.42,.30));
 float g=puff(p,vec3(.16,-.21,-.33+phase*.10),vec3(.62,.32,.29));
 float body=max(max(max(a,b),max(c,d)),max(max(e,f),g))+.12*(a+b+c+d+e+f+g);
 vec3 q=p*4.7+drift+vec3(seed,seed*.73,seed*1.83);
 float n=noise3(q)*.54+noise3(q*2.11+2.1)*.30+noise3(q*4.31-3.7)*.16;
 float wisps=noise3(p*vec3(4.2,6.0,11.5)+drift+seed);
 float boundary=1.-smoothstep(.76,1.,max(abs(p.x),max(abs(p.y),abs(p.z))));
 float field=body+(n-.55)*.57+(wisps-.5)*.10;
 return smoothstep(.09,.55,field)*boundary;
}
`
export function createCloudVolume(size:number,phase:number,opacity:number){
 const geometry=new THREE.BoxGeometry(2,2,2)
 const halfSize=new THREE.Vector3(size*(.54+.05*Math.sin(phase)),size*.13,size*(.34+.06*Math.cos(phase)))
 const uniforms={
  steps:{value:24},time:{value:0},seed:{value:phase+2.7},opacity:{value:opacity},scale:{value:halfSize.clone()},
  sunDir:{value:new THREE.Vector3(-.64,.85,-.52).normalize()},cloudTint:{value:new THREE.Vector3(.86,.90,.91)}
 }
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.FrontSide,
  vertexShader:`
   varying vec3 localPoint;
   void main(){localPoint=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec3 localPoint;
   uniform float time,seed,opacity;uniform int steps;
   uniform vec3 scale,sunDir,cloudTint;
   ${noise3d}
   void main(){
    vec3 worldRay=-normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z));
    vec3 ray=normalize(worldRay/scale);
    vec3 o=localPoint+ray*.002;
    vec3 farP=(vec3(1.)-o*sign(ray))/(abs(ray)+vec3(.00001));
    float dist=min(min(farP.x,farP.y),farP.z);
    if(dist<.001)discard;
    const int STEPS=24;float stepSize=dist/float(steps),transmittance=1.;
    vec3 sum=vec3(0.);
    vec3 lightRay=normalize(sunDir/scale);
    for(int j=0;j<STEPS;j++){
      if(j>=steps)break;
      vec3 p=o+ray*(float(j)+.5)*stepSize;
      float density=cloudDensity(p);
      if(density>0.005){
        float sunSample=cloudDensity(p+lightRay*.29);
        float light=clamp(.60+.82*(density-sunSample)+p.y*.24,.31,1.08);
        vec3 color=mix(cloudTint*.46,cloudTint,light);
        float a=1.-exp(-density*stepSize*2.1);
        sum+=color*a*transmittance;transmittance*=1.-a;
      }
      if(transmittance<.035)break;
    }
    float a=1.-transmittance;
    if(a<.012)discard;
    gl_FragColor=vec4(sum/max(a,.001),a*opacity);
   }`
 })
 const mesh=new THREE.Mesh(geometry,material);mesh.scale.copy(halfSize);mesh.name='Ray-marched atmospheric cloud';mesh.renderOrder=2
 const update=(t:number,op:number,l?:LightingState,steps=24)=>{
  uniforms.steps.value=steps
  uniforms.time.value=t;uniforms.opacity.value=op
  if(l){uniforms.sunDir.value.copy(l.sun);const dusk=Math.max(0,1-Math.abs(l.sky-1)),night=Math.max(0,l.sky-1);
   uniforms.cloudTint.value.set(.86+dusk*.12-night*.32,.90-dusk*.17-night*.33,.91-dusk*.28-night*.19)}
 }
 return {mesh,update,dispose(){geometry.dispose();material.dispose()}}
}
