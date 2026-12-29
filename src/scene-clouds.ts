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
 float phase=sin(seed*2.35),shape=cos(seed*1.71);
 // Vary the shoulders, height and tail between banks rather than repeating
 // a single seven-lobed outline in the entire strategic view.
 float a=puff(p,vec3(-.57,.04+shape*.09,.10+phase*.13),vec3(.35,.42,.30));
 float b=puff(p,vec3(-.28,.18+phase*.12,-.12),vec3(.44,.56,.42));
 float c=puff(p,vec3(.01,-.08,.11-shape*.12),vec3(.51,.49,.45));
 float d=puff(p,vec3(.32,.20-shape*.15,-.08),vec3(.40,.50,.39));
 float e=puff(p,vec3(.61,-.06+phase*.11,.18),vec3(.33,.34,.28));
 float f=puff(p,vec3(-.08,.36+phase*.10,.05+shape*.14),vec3(.27,.39,.30));
 float g=puff(p,vec3(.16,-.20,-.33+phase*.10),vec3(.60,.29,.29));
 float body=max(max(max(a,b),max(c,d)),max(max(e,f),g))+.12*(a+b+c+d+e+f+g);
 // Do not hash four octaves in empty box corners. Two noise scales and
 // the actual volume silhouette preserve billows at lower ray budgets.
 float boundary=1.-smoothstep(.69,1.,max(abs(p.x),max(abs(p.y),abs(p.z))));
 if(body<.035||boundary<.001)return 0.;
 vec3 q=p*4.8+drift+vec3(seed,seed*.73,seed*1.83);
 float n=noise3(q)*.68+noise3(q*2.16+2.1)*.32;
 float field=body+(n-.53)*.64;
 return smoothstep(.075,.53,field)*boundary;
}
`
export function createCloudVolume(size:number,phase:number,opacity:number){
 const geometry=new THREE.BoxGeometry(2,2,2)
 const halfSize=new THREE.Vector3(size*(.54+.09*Math.sin(phase)),size*(.106+.030*Math.cos(phase*1.4)),size*(.32+.085*Math.cos(phase)))
 const yaw=.50*Math.sin(phase*1.73)+.10*Math.sin(phase*3.29)
 const uniforms={
  steps:{value:14},time:{value:0},seed:{value:phase+2.7},opacity:{value:opacity},scale:{value:halfSize.clone()},localYaw:{value:new THREE.Vector2(Math.cos(yaw),Math.sin(yaw))},
  sunDir:{value:new THREE.Vector3(-.64,.85,-.52).normalize()},cloudTint:{value:new THREE.Vector3(.94,.95,.94)},shadeTint:{value:new THREE.Vector3(.58,.65,.69)}
 }
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.FrontSide,
  vertexShader:`
   varying vec3 localPoint;
   void main(){localPoint=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec3 localPoint;
   uniform float time,seed,opacity;uniform int steps;
   uniform vec3 scale,sunDir,cloudTint,shadeTint;uniform vec2 localYaw;
   ${noise3d}
   // Rotate world rays into this bank's true local box before dividing by
   // its nonuniform dimensions; a varied yaw must not break ray geometry.
   vec3 localDirection(vec3 d){return normalize(vec3(localYaw.x*d.x-localYaw.y*d.z,d.y,localYaw.y*d.x+localYaw.x*d.z)/scale);}
   void main(){
    vec3 worldRay=-normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z));
    vec3 ray=localDirection(worldRay);
    vec3 o=localPoint+ray*.002;
    vec3 farP=(vec3(1.)-o*sign(ray))/(abs(ray)+vec3(.00001));
    float dist=min(min(farP.x,farP.y),farP.z);
    if(dist<.001)discard;
    const int STEPS=16;float stepSize=dist/float(steps),transmittance=1.;
    vec3 sum=vec3(0.);
    vec3 lightRay=localDirection(sunDir);
    for(int j=0;j<STEPS;j++){
      if(j>=steps)break;
      vec3 p=o+ray*(float(j)+.5)*stepSize;
      float density=cloudDensity(p);
      if(density>0.005){
        float sunSample=cloudDensity(p+lightRay*.27);
        float light=clamp(.50+.94*(density-sunSample)+p.y*.29,.13,1.);
        vec3 color=mix(shadeTint,cloudTint,light);
        float a=1.-exp(-density*stepSize*2.65);
        sum+=color*a*transmittance;transmittance*=1.-a;
      }
      if(transmittance<.035)break;
    }
    float a=1.-transmittance;
    if(a<.012)discard;
    gl_FragColor=vec4(sum/max(a,.001),a*opacity);
   }`
 })
 const mesh=new THREE.Mesh(geometry,material);mesh.scale.copy(halfSize);mesh.rotation.y=yaw;mesh.name='Ray-marched atmospheric cloud';mesh.renderOrder=2
 const update=(t:number,op:number,l?:LightingState,steps=14)=>{
  uniforms.steps.value=Math.round(THREE.MathUtils.clamp(steps,6,16))
  uniforms.time.value=t;uniforms.opacity.value=op
  if(l){uniforms.sunDir.value.copy(l.sun);const dusk=Math.max(0,1-Math.abs(l.sky-1)),night=Math.max(0,l.sky-1);
   uniforms.cloudTint.value.set(.94+dusk*.04-night*.40,.95-dusk*.12-night*.30,.94-dusk*.24-night*.19);
   uniforms.shadeTint.value.set(.58+dusk*.07-night*.28,.65-dusk*.08-night*.27,.69-dusk*.13-night*.17)}
 }
 return {mesh,update,dispose(){geometry.dispose();material.dispose()}}
}
