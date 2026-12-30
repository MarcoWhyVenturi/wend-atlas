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
 // Three morphology families instead of repeated compact cotton puffs:
 // deep cumulus, a low continuous stratocumulus bank, or torn wind wisps.
 // The coherent form uniform makes this branch the same across each draw.
 float body;
 if(form<.5){
  float a=puff(p,vec3(-.56,.02+shape*.12,.13+phase*.10),vec3(.33,.40,.30));
  float b=puff(p,vec3(-.29,.20+phase*.12,-.10),vec3(.43,.57,.41));
  float c=puff(p,vec3(.01,-.10,.10-shape*.14),vec3(.48,.47,.46));
  float d=puff(p,vec3(.32,.20-shape*.15,-.08),vec3(.37,.53,.39));
  float e=puff(p,vec3(.61,-.04+phase*.10,.18),vec3(.30,.32,.28));
  float f=puff(p,vec3(-.08,.36+phase*.12,.05+shape*.13),vec3(.26,.42,.29));
  float g=puff(p,vec3(.15,-.22,-.30+phase*.12),vec3(.58,.28,.28));
  body=max(max(max(a,b),max(c,d)),max(max(e,f),g))+.10*(a+b+c+d+e+f+g);
 }else if(form<1.5){
  float a=puff(p,vec3(-.62,-.04,-.14+phase*.16),vec3(.39,.30,.42));
  float b=puff(p,vec3(-.25,.11+shape*.12,.14),vec3(.55,.37,.53));
  float c=puff(p,vec3(.17,-.08,-.12),vec3(.67,.30,.49));
  float d=puff(p,vec3(.61,.01+phase*.09,.16),vec3(.38,.28,.39));
  float e=puff(p,vec3(-.09,.26,-.31+shape*.13),vec3(.46,.29,.25));
  body=max(max(a,b),max(max(c,d),e))+.11*(a+b+c+d+e);
 }else{
  float a=puff(p,vec3(-.57,-.06,-.12+phase*.10),vec3(.45,.28,.37));
  float b=puff(p,vec3(-.18,.10,.01+shape*.09),vec3(.48,.31,.38));
  float c=puff(p,vec3(.23,-.10,.09),vec3(.49,.26,.34));
  float d=puff(p,vec3(.59,.02,.23-phase*.09),vec3(.33,.25,.29));
  body=max(max(a,b),max(c,d))+.065*(a+b+c+d);
 }
 // Do not hash four octaves in empty box corners. Two noise scales and
 // the actual volume silhouette preserve billows at lower ray budgets.
 float boundary=1.-smoothstep(.69,1.,max(abs(p.x),max(abs(p.y),abs(p.z))));
 if(body<.035||boundary<.001)return 0.;
 vec3 q=p*mix(4.7,6.1,step(1.5,form))+drift+vec3(seed,seed*.73,seed*1.83);
 float n=noise3(q)*.68+noise3(q*2.16+2.1)*.32;
 float field=body+(n-.53)*(form<.5?.61:form<1.5?.78:.93);
 return smoothstep(form<1.5?.085:.105,form<1.5?.56:.60,field)*boundary;
}
`
export function createCloudVolume(size:number,phase:number,opacity:number){
 const geometry=new THREE.BoxGeometry(2,2,2)
 const form=Math.min(2,Math.floor(phase/(Math.PI*2/3))),opacityFactor=form===0?1:form===1?.88:.82
 const halfSize=new THREE.Vector3(size*(form===0?.52+.07*Math.sin(phase):form===1?.65+.045*Math.sin(phase):.64),size*(form===0?.136+.018*Math.cos(phase*1.4):form===1?.087:.085),size*(form===0?.34+.065*Math.cos(phase):form===1?.36+.055*Math.cos(phase):.30))
 const yaw=.50*Math.sin(phase*1.73)+.10*Math.sin(phase*3.29)
 const uniforms={
  steps:{value:14},time:{value:0},seed:{value:phase+2.7},form:{value:form},opacity:{value:opacity*opacityFactor},scale:{value:halfSize.clone()},localYaw:{value:new THREE.Vector2(Math.cos(yaw),Math.sin(yaw))},
  sunDir:{value:new THREE.Vector3(-.64,.85,-.52).normalize()},cloudTint:{value:new THREE.Vector3(.94,.95,.94)},shadeTint:{value:new THREE.Vector3(.58,.65,.69)}
 }
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.FrontSide,
  vertexShader:`
   varying vec3 localPoint;
   void main(){localPoint=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec3 localPoint;
   uniform float time,seed,opacity,form;uniform int steps;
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
        float light=clamp(.44+1.15*(density-sunSample)+p.y*.38,.12,1.);
        vec3 color=mix(shadeTint,cloudTint,light);
        float a=1.-exp(-density*stepSize*(form<.5?2.85:form<1.5?2.30:2.10));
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
 return {mesh,update,opacityFactor,form,dispose(){geometry.dispose();material.dispose()}}
}
