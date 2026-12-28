import * as THREE from 'three'
const MAX_CHIMNEYS=12,PUFFS=8,MAX=MAX_CHIMNEYS*PUFFS
type RegionTown={model:THREE.Group;selected:boolean}
/** Soft smoke particles originate at the actual baked chimney openings.
 * World-space drift, density and size vary continuously; no flattened city
 * artwork, fixed screen overlay or new historical claims are introduced. */
export function createTownSmoke(scene:THREE.Scene){
  const p=new Float32Array(MAX*3),a=new Float32Array(MAX),s=new Float32Array(MAX),phase=new Float32Array(MAX)
  const g=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(p,3),aa=new THREE.BufferAttribute(a,1),sa=new THREE.BufferAttribute(s,1),ph=new THREE.BufferAttribute(phase,1);
  for(const x of [pa,aa,sa,ph])x.setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('position',pa);g.setAttribute('opacity',aa);g.setAttribute('radius',sa);g.setAttribute('phase',ph);g.setDrawRange(0,0)
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{height:{value:1},tint:{value:new THREE.Color('#b8b8b3')}},
   vertexShader:`attribute float opacity,radius,phase;uniform float height;varying float vAlpha,vPhase;
    void main(){vAlpha=opacity;vPhase=phase;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(radius*height*projectionMatrix[1][1]*.5,1.,58.);}`,
   fragmentShader:`uniform vec3 tint;varying float vAlpha,vPhase;
    float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 uv=gl_PointCoord*2.-1.;float r=length(uv),n=noise(uv*3.4+vPhase)+.45*noise(uv*6.9-vPhase*.6);
     float density=pow(max(0.,1.-r*r),1.75)*clamp(.28+.72*n,0.,1.);float alpha=density*vAlpha*(1.-smoothstep(.55,1.,r));
     if(alpha<.006)discard;gl_FragColor=vec4(tint*(.88+.15*n),alpha);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`})
  const points=new THREE.Points(g,m);points.name='World-space animated chimney smoke';points.frustumCulled=false;points.visible=false;points.renderOrder=12;scene.add(points)
  const anchor=new THREE.Vector3(),nightTint=new THREE.Color('#677a92')
  return {
   update(t:number,towns:RegionTown[],center:THREE.Vector3,zoom:number,height:number,sky:number,enabled:boolean,staticMotion:boolean){
    if(!enabled||zoom<12){points.visible=false;g.setDrawRange(0,0);return {chimneys:0,puffs:0,drift:0}}
    const nearest=towns.filter(e=>e.model.visible&&e.model.userData.chimneyAnchors?.length&&e.model.position.distanceToSquared(center)<5.0).sort((x,y)=>(x.model.position.distanceToSquared(center)*(x.selected?.15:1))-(y.model.position.distanceToSquared(center)*(y.selected?.15:1))).slice(0,2)
    m.uniforms.height.value=height;m.uniforms.tint.value.set('#b9b7af').lerp(nightTint,Math.min(1,sky/1.7))
    let n=0,chimneys=0,drift=0;
    for(const town of nearest){town.model.updateMatrixWorld(true);const anchors=town.model.userData.chimneyAnchors as number[][];
      for(const v of anchors.filter((_,i)=>i%2===0).slice(0,6)){if(chimneys>=MAX_CHIMNEYS)break;
        anchor.fromArray(v).applyMatrix4(town.model.matrixWorld);const seed=(chimneys+1)*.618,clock=staticMotion?2.4:t;
        for(let j=0;j<PUFFS;j++){const age=((clock*.22+j/PUFFS+seed)%1+1)%1,spread=age*.062,wind=age*age*.12,wiggle=Math.sin(age*7+seed*12)*spread;
          p[n*3]=anchor.x+wind+wiggle;p[n*3+1]=anchor.y+age*.25;p[n*3+2]=anchor.z-wind*.56+Math.cos(age*9+seed*9)*spread*.5;
          a[n]=Math.sin(age*Math.PI)*.42*(1-age*.44);s[n]=.026+age*.088;phase[n]=seed*7+age*1.8;drift+=p[n*3]-anchor.x;n++
        }chimneys++
      }
    }
    points.visible=n>0;g.setDrawRange(0,n);pa.needsUpdate=aa.needsUpdate=sa.needsUpdate=ph.needsUpdate=true;
    return {chimneys,puffs:n,drift}
   },dispose(){points.removeFromParent();g.dispose();m.dispose()}
  }
}
