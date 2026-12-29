import * as THREE from 'three'
import {type AtlasLight} from './scene-lighting'
export type WeatherKind='snow'|'rain'|'dust'|'pollen'
export function createWeather(){
 const count=1400,positions=new Float32Array(count*3),seeds=new Float32Array(count*3),phases=new Float32Array(count)
 let seed=0x16ac2c1;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<count;i++){seeds.set([rand(),rand(),rand()],i*3);phases[i]=rand()}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('seed',new THREE.BufferAttribute(seeds,3));geo.setAttribute('phase',new THREE.BufferAttribute(phases,1))
 const u={time:{value:0},center:{value:new THREE.Vector3()},range:{value:13},weather:{value:0},tint:{value:new THREE.Vector3(1,.98,.89)},density:{value:1},ash:{value:0},sandMode:{value:0},pixelRatio:{value:1}}
 const mat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   uniform float time,range,weather,density,pixelRatio,sandMode;uniform vec3 center;attribute vec3 seed;attribute float phase;varying float opacity,style,vPhase,vSand;
   void main(){
    float snow=1.-step(.5,weather),rain=step(.5,weather)*(1.-step(1.5,weather)),dust=step(1.5,weather)*(1.-step(2.5,weather));
    float speed=mix(mix(.055,.095,dust),.27,rain)+snow*.035;
    float drift=time*(.022+.013*seed.z);
    vec3 p=center+vec3((fract(seed.x+drift+sin(time*.31+phase*13.)*.018)-.5)*range*2.,(fract(seed.y-time*speed)-.12)*6.6,(fract(seed.z+drift*.36)-.5)*range*2.);
    // Honar's arid weather is a low drifting sheet of windblown sand,
    // not the same falling circles used for ash, snow or pollen. Lateral
    // motion follows the direction of the existing dune terrain.
    float sand=dust*sandMode;vSand=sand;
    float windClock=time*(.055+.025*phase),u=fract(seed.x+windClock),v=fract(seed.z+windClock*.33);
    float gust=.36+.64*smoothstep(.15,.88,sin(seed.z*19.+seed.x*13.+time*.38)*.5+.5);
    float lift=pow(seed.y,2.6)*(1.4+gust*.7)+.08+.12*sin(time*.6+phase*31.);
    vec3 driftSand=center+vec3((u-.5)*range*2.,lift,(v-.5)*range*2.);
    p=mix(p,driftSand,sand);
    vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;
    float radial=length((p.xz-center.xz)/range);float fallFade=smoothstep(0.,.13,fract(seed.y-time*speed))*(1.-smoothstep(.85,1.,fract(seed.y-time*speed)));opacity=(1.-smoothstep(.52,1.15,radial))*mix(fallFade,1.,sand);
    opacity*=density*(.36+phase*.64);opacity*=mix(1.,gust*(.42+.58*(1.-seed.y))*smoothstep(0.,.08,u)*(1.-smoothstep(.90,1.,u)),sand);style=weather;vPhase=phase;
    gl_PointSize=clamp((rain*8.5+snow*3.3+dust*mix(2.2,5.8,sand)+(1.-snow-rain-dust)*3.)*pixelRatio*(.78+phase*.48),1.,15.);
   }
  `,fragmentShader:`
   uniform vec3 tint;uniform float ash;varying float opacity,style,vPhase,vSand;
   void main(){
    vec2 p=gl_PointCoord-.5;float a;vec3 c;
    if(style<.5){a=pow(max(0.,1.-length(p)*2.),1.2);c=vec3(.84,.91,.94);}
    else if(style<1.5){p=mat2(.91,-.42,.42,.91)*p;a=(1.-smoothstep(.05,.18,abs(p.x)))*(1.-smoothstep(.18,.49,abs(p.y)));c=vec3(.69,.84,.92);}
    else if(style<2.5){vec2 wind=mat2(.96,-.28,.28,.96)*p;float streak=pow(max(0.,1.-length(wind*vec2(2.0,5.2))),1.2);a=mix(pow(max(0.,1.-length(p)*2.),1.7),streak,vSand);c=mix(vec3(.80,.61,.36),vec3(.63,.61,.60),ash);}
    else{a=pow(max(0.,1.-length(p)*2.),1.8);c=mix(vec3(.81,.72,.39),vec3(.67,.82,.48),vPhase);}
    gl_FragColor=vec4(c*tint,a*opacity*(style>1.5?.44:.66));
   }
  `})
 const points=new THREE.Points(geo,mat);points.frustumCulled=false;points.renderOrder=6;points.name='Local ambient weather particles';points.visible=false
 let kind:WeatherKind='pollen'
 return {points,update(o:{t:number;active:boolean;zoom:number;x:number;z:number;height:number;climate:{dry:number;ash:number;cold:number};region:string;quality:'low'|'balanced'|'high';light:AtlasLight|undefined;tint:THREE.Vector3;pixelRatio:number}){
   const active=o.active&&o.zoom>=2.3;points.visible=active;if(!active)return {kind:'none',count:0,profile:'none'}
   kind=o.climate.cold>(o.region==='sea'?.37:.28)?'snow':o.climate.dry>.54||o.climate.ash>.53?'dust':o.region==='sea'?'rain':'pollen'
   const n=o.quality==='high'?count:o.quality==='balanced'?840:350;geo.setDrawRange(0,n)
   const lowSand=kind==='dust'&&o.climate.dry>.54&&o.climate.ash<.53;u.sandMode.value=lowSand?1:0;u.time.value=o.t;u.center.value.set(o.x,Math.max(0,lowSand?o.height-.06:o.height*.44),o.z);u.range.value=Math.max(7,Math.min(16,64/o.zoom));u.weather.value=({snow:0,rain:1,dust:2,pollen:3})[kind];u.tint.value.copy(o.tint);u.ash.value=THREE.MathUtils.smoothstep(o.climate.ash,.25,.85);u.density.value=Math.min(1,(o.zoom-2.3)/1.3);u.pixelRatio.value=o.pixelRatio
   return {kind,count:n,profile:lowSand?'ground-wind':'ambient-fall'}
 },dispose(){geo.dispose();mat.dispose();points.removeFromParent()}}
}
