import * as THREE from 'three'

// Original 2D atlas remains untouched. This is an interpretive relief derived
// from its registered coastal mask and painted mountain/woodland guide.
type Region='sea'|'plains'|'forest'|'mountain'
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const fract=(x:number)=>x-Math.floor(x)
const hash=(x:number,y:number)=>fract(Math.sin(x*127.1+y*311.7+73.9)*43758.5453123)
function noise(x:number,y:number){const ix=Math.floor(x),iy=Math.floor(y);let fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);return mix(mix(hash(ix,iy),hash(ix+1,iy),fx),mix(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy)}
function ridges(x:number,y:number){
 let amp=.56,sum=0,norm=0
 for(let i=0;i<5;i++){
   const n=1-Math.abs(noise(x,y)*2-1)
   sum+=amp*n*n;norm+=amp
   const a=x*1.83+y*.87,b=-x*.87+y*1.83;x=a+12.33;y=b+5.41;amp*=.50
 }
 return sum/norm
}
function distanceField(w:number,h:number,source:Uint8Array,landDistance:boolean){
 const d=new Float32Array(w*h)
 for(let i=0;i<d.length;i++)d[i]=Boolean(source[i])===landDistance?1e6:0
 const diag=Math.SQRT2
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x
   if(x>0)d[i]=Math.min(d[i],d[i-1]+1)
   if(y>0){d[i]=Math.min(d[i],d[i-w]+1);if(x>0)d[i]=Math.min(d[i],d[i-w-1]+diag);if(x<w-1)d[i]=Math.min(d[i],d[i-w+1]+diag)}
 }
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
   const i=y*w+x
   if(x<w-1)d[i]=Math.min(d[i],d[i+1]+1)
   if(y<h-1){d[i]=Math.min(d[i],d[i+w]+1);if(x>0)d[i]=Math.min(d[i],d[i+w-1]+diag);if(x<w-1)d[i]=Math.min(d[i],d[i+w+1]+diag)}
 }
 return d
}
const glslNoise=`
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise2(p)*.57+noise2(p*2.11+11.4)*.29+noise2(p*4.18-6.1)*.14;}
`
export function createStrategyTerrain(mask:ImageData,width:number,height:number,geography?:ImageData){
 const w=mask.width,h=mask.height,d=mask.data,count=w*h
 const land=new Uint8Array(count)
 for(let i=0;i<count;i++)land[i]=d[i*4+1]>190?1:0
 const inland=distanceField(w,h,land,true),offshore=distanceField(w,h,land,false)
 const relief=new Float32Array(count),surface=new Uint8Array(count*4)
 const geoW=geography?.width??1,geoH=geography?.height??1
 const geographyAt=(i:number,j:number,channel:number)=>geography?geography.data[(Math.round(j/(h-1)*(geoH-1))*geoW+Math.round(i/(w-1)*(geoW-1)))*4+channel]/255:0
 const geoData=geography?new Uint8Array(geography.data):new Uint8Array([0,0,0,255])
 const riverCells=new Uint8Array(count)
 if(geography)for(let j=0;j<h;j++)for(let i=0;i<w;i++)riverCells[j*w+i]=geographyAt(i,j,0)>.22?1:0
 const riverDistance=geography?distanceField(w,h,riverCells,false):null
 const geoTex=new THREE.DataTexture(geoData,geoW,geoH,THREE.RGBAFormat)
 geoTex.magFilter=THREE.LinearFilter;geoTex.minFilter=THREE.LinearFilter;geoTex.needsUpdate=true
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=j*w+i,x=i/(w-1)*width,y=j/(h-1)*height,guide=d[k*4]/255,forest=d[k*4+2]/255
   if(land[k]){
     const coast=smooth(0,7,inland[k])
     const u=x*.72+1.4*(noise(x*.11+9,y*.11)-.5),v=y*.72+1.4*(noise(x*.11,y*.11+15)-.5)
     const ridge=ridges(u+.25*noise(x*.24,y*.24),v+.25*noise(x*.24+5,y*.24))
     const mountain=smooth(.19,.42,guide)
     const broad=Math.pow(guide,1.34)*2.0+mountain*(noise(x*.18,y*.18)-.5)*.48
     const sharp=mountain*Math.pow(ridge,1.26)*(1.1+guide*4.0)
     const rolling=(noise(x*.48,y*.48)-.48)*.28+(noise(x*1.6+9,y*1.6)-.5)*.075
     let heightValue=.10+broad+sharp+rolling*(1-mountain*.55)
     // Make valleys around recorded watercourses rather than paint a blue stroke
     // up the side of a generated ridge. No extra channel or position is invented.
     if(riverDistance){const valley=1-smooth(0,16,riverDistance[k]);heightValue=mix(heightValue,Math.min(heightValue,.21+guide*.36),valley*.96)}
     relief[k]=.035+coast*Math.max(.06,heightValue-geographyAt(i,j,0)*.09)
   }else relief[k]=0
   surface[k*4]=land[k]?255:0
   surface[k*4+1]=Math.round(guide*255)
   surface[k*4+2]=Math.round(forest*255)
   surface[k*4+3]=Math.round(clamp((land[k]?inland[k]:offshore[k])/255)*255)
 }
 const idx=(x:number,y:number)=>Math.round(clamp(y)*(h-1))*w+Math.round(clamp(x)*(w-1))
 const elevation=(x:number,y:number)=>{
   const xx=clamp(x)*(w-1),yy=clamp(y)*(h-1),ix=Math.floor(xx),iy=Math.floor(yy)
   const nx=Math.min(w-1,ix+1),ny=Math.min(h-1,iy+1)
   return mix(mix(relief[iy*w+ix],relief[iy*w+nx],xx-ix),mix(relief[ny*w+ix],relief[ny*w+nx],xx-ix),yy-iy)
 }
 const region=(x:number,y:number):Region=>{const k=idx(x,y);return !land[k]?'sea':d[k*4]>=77?'mountain':d[k*4+2]>=105?'forest':'plains'}
 const tex=new THREE.DataTexture(surface,w,h,THREE.RGBAFormat)
 // DataTexture row zero corresponds to the image's north edge. Shader uses
 // (u,1-v) for world UV, so no mirrored geography.
 tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true
 const sx=800,sy=Math.round(sx*height/width)
 const geometry=new THREE.PlaneGeometry(width,height,sx,sy);geometry.rotateX(-Math.PI/2)
 const pos=geometry.attributes.position,uv=geometry.attributes.uv
 for(let i=0;i<pos.count;i++)pos.setY(i,elevation(uv.getX(i),1-uv.getY(i)))
 pos.needsUpdate=true;geometry.computeVertexNormals()
 // Skip open-ocean surface cells entirely; the separate water mesh fills them.
 // Keep a conservative two-native-pixel land margin so tiny canonical islands survive.
 const activeIndices:number[]=[]
 const spanX=sx+1
 for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){
   const k=idx((i+.5)/sx,(j+.5)/sy)
   if(!land[k]&&offshore[k]>3.5)continue
   const a=j*spanX+i,b=a+spanX,c=b+1,e=a+1
   activeIndices.push(a,b,e,b,c,e)
 }
 geometry.setIndex(activeIndices)

 const uniforms={guide:{value:tex},geoMap:{value:geoTex},worldSize:{value:new THREE.Vector2(width,height)},time:{value:0},waves:{value:1},cloudsOn:{value:1},cloudCount:{value:0},cloudBanks:{value:Array.from({length:8},()=>new THREE.Vector4())}}
 const material=new THREE.ShaderMaterial({
   uniforms,side:THREE.FrontSide,
   vertexShader:`
    varying vec2 mapUV; varying vec3 pWorld,nWorld;
    void main(){mapUV=vec2(uv.x,1.-uv.y);pWorld=position;nWorld=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    uniform sampler2D guide,geoMap; uniform vec2 worldSize; uniform float time,cloudsOn; uniform int cloudCount; uniform vec4 cloudBanks[8]; varying vec2 mapUV; varying vec3 pWorld,nWorld;
    ${glslNoise}
    void main(){
      vec4 sampleMap=texture2D(guide,mapUV);if(sampleMap.r<.5)discard;
      vec3 n=normalize(nWorld);vec2 p=pWorld.xz;vec2 features=texture2D(geoMap,mapUV).rg;
      float slope=1.-max(0.,n.y),alt=pWorld.y;
      float coarse=fbm(p*.45),grain=fbm(p*6.5),fine=noise2(p*26.);
      float wood=smoothstep(.19,.64,sampleMap.b);
      vec3 grassy=mix(vec3(.33,.39,.245),vec3(.49,.49,.29),coarse);
      vec3 deepWood=mix(vec3(.105,.23,.145),vec3(.25,.35,.19),coarse);
      vec3 base=mix(grassy,deepWood,wood*.86);
      float rock=smoothstep(.20,.67,slope)*.83+smoothstep(.65,2.5,alt)*.42;
      rock=clamp(rock+(grain-.5)*.19,0.,1.);
      vec3 stone=mix(vec3(.29,.32,.31),vec3(.46,.44,.38),grain);
      base=mix(base,stone,rock);
      float snowline=2.35+mapUV.y*1.15+(coarse-.5)*.8;
      float snow=smoothstep(snowline,snowline+.64,alt)*(1.-smoothstep(.45,.83,slope))*.96;
      snow=max(snow,smoothstep(snowline+.8,snowline+1.6,alt)*.65);
      snow=max(snow,features.g*(1.-smoothstep(.60,.90,slope)*.4));
      base=mix(base,vec3(.77,.80,.77),snow);
      float beach=1.-smoothstep(.006,.022,sampleMap.a);base=mix(base,vec3(.56,.50,.34),beach*.73);
      base*=.87+.23*grain+.10*fine;
      vec3 sun=normalize(vec3(-.64,.85,-.52));
      float lit=max(0.,dot(n,sun));float shade=.54+.60*lit;
      base*=shade;
      float cloudShadow=0.;
      for(int i=0;i<8;i++){
        if(i>=cloudCount)break;
        vec4 bank=cloudBanks[i];
        vec2 center=bank.xy+vec2(sin(time*.025+bank.w)*.013*worldSize.x,cos(time*.018+bank.w)*.009*worldSize.y)+vec2(2.4,1.95);
        vec2 q=(p-center)/vec2(bank.z*.56,bank.z*.34);
        cloudShadow=max(cloudShadow,1.-smoothstep(.20,1.05,dot(q,q)));
      }
      base*=1.-cloudShadow*cloudsOn*.13;
      base+=vec3(.045,.053,.049)*(1.-lit);
      float river=smoothstep(.26,.83,features.r);
      base=mix(base,mix(vec3(.10,.27,.28),vec3(.20,.36,.34),grain),river*.94);
      gl_FragColor=vec4(base,1.);
      // The palette above is authored in display-space for a muted, tactile atlas.
    }
   `
 })
 const waterMaterial=new THREE.ShaderMaterial({
  uniforms,side:THREE.FrontSide,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 mapUV; varying vec3 pWorld;uniform float time,waves;uniform vec2 worldSize;
   void main(){mapUV=position.xz/worldSize+.5;vec3 p=position; p.y+=waves*.032*(sin(p.x*.82+p.z*.71-time*.68)+.54*sin(p.z*1.55-p.x*.62-time*.54)+.22*sin(p.x*2.1+p.z*1.7-time*.8));pWorld=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
  `,
  fragmentShader:`
   uniform sampler2D guide;uniform vec2 worldSize;uniform float time,waves; varying vec2 mapUV; varying vec3 pWorld;
   ${glslNoise}
   void main(){
    vec4 s=texture2D(guide,clamp(mapUV,0.,1.));
    float outside=max(max(-mapUV.x,mapUV.x-1.),max(-mapUV.y,mapUV.y-1.));
    if(outside>0.){float extra=length((mapUV-clamp(mapUV,0.,1.))*worldSize);s=vec4(0.,0.,0.,min(1.,s.a+extra/25.5));}
    vec2 p=pWorld.xz;
    float d=(s.r>.5?0.:s.a)*255.,near=1.-smoothstep(1.,28.,d),shelf=1.-smoothstep(16.,84.,d);
    float clouds=fbm(p*.095),small=fbm(p*1.8);
    vec3 col=mix(vec3(.025,.10,.14),vec3(.065,.23,.24),shelf*.9);
    col=mix(col,vec3(.17,.36,.34),near*.82);
    col*=.86+.25*clouds;
    // Derivative normal of two moving long swells and cross ripples.
    vec2 warped=p+vec2(fbm(p*.19),fbm(p*.19+17.))*3.5;
    float a=warped.x*.82+warped.y*.71-time*.68*waves,b=warped.y*1.55-warped.x*.62-time*.54*waves;
    float c=warped.x*2.1+warped.y*1.7-time*.8*waves;
    float ripple=p.x*5.3-p.y*3.1+2.1*noise2(p*.42)-time*1.4*waves;
    vec2 gradient=.032*(vec2(.82,.71)*cos(a)+.54*vec2(-.62,1.55)*cos(b)+.22*vec2(2.1,1.7)*cos(c))+.008*vec2(5.3,-3.1)*cos(ripple);
    gradient*=.56+.55*fbm(p*.13+2.);
    vec3 normal=normalize(vec3(-gradient.x*waves,1.,-gradient.y*waves));
    vec3 eye=normalize(cameraPosition-pWorld),sun=normalize(vec3(-.64,.85,-.52));
    float fresnel=.026+.65*pow(1.-max(0.,dot(normal,eye)),4.);
    float glint=pow(max(0.,dot(normal,normalize(sun+eye))),58.);
    float softGlint=pow(max(0.,dot(normal,normalize(sun+eye))),9.);
    col=mix(col,vec3(.32,.43,.46),fresnel*.8);
    col+=glint*vec3(.65,.59,.45)*(.12+.23*fbm(p*.17))+softGlint*vec3(.13,.15,.13)*.14;
    float phase=p.x*2.25+p.y*3.4+7.4*noise2(p*.31)+2.1*noise2(p*.86)-time*.85*waves;
    float roll=pow(max(0.,sin(phase)),12.)*smoothstep(.51,.78,small)*smoothstep(.35,.7,clouds);
    float secondary=sin(p.x*3.5-p.y*4.4+time*.48*waves+4.3*noise2(p*.59));
    col+=vec3(.095,.17,.16)*roll*.10+secondary*vec3(.003,.007,.008)*waves;
    float foam=(1.-smoothstep(1.,5.,d))*smoothstep(.10,.65,noise2(p*6.+time*.19*waves));
    foam+=near*pow(max(0.,sin(phase*.83+noise2(p*1.1)*4.)),12.)*.09;
    col=mix(col,vec3(.58,.66,.58),foam*.52);
    float marginX=max(0.,abs(mapUV.x-.5)-.5)/.14,marginY=max(0.,abs(mapUV.y-.5)-.5)/.20;
    float edgeFade=1.-smoothstep(0.,1.,length(vec2(marginX,marginY)));
    // Seamless falloff beyond the canonical extent; no land or coastline changes.
    float inward=min(min(mapUV.x,1.-mapUV.x),min(mapUV.y,1.-mapUV.y));
    float depthFade=clamp(.22+.78*smoothstep(-.11,.11,inward)+near*.44,0.,1.);
    col=mix(vec3(.012,.030,.043),col,depthFade);
    gl_FragColor=vec4(col,s.r>.5?1.:edgeFade);
   }
  `
 })
 const waterGeometry=new THREE.PlaneGeometry(width*1.28,height*1.40,170,Math.round(170*height/width));waterGeometry.rotateX(-Math.PI/2)
 const water=new THREE.Mesh(waterGeometry,waterMaterial);water.position.y=-.09;water.name='Animated deep ocean and coastal shelves'
 const setCloudBanks=(banks:THREE.Vector4[])=>{uniforms.cloudCount.value=Math.min(8,banks.length);for(let i=0;i<uniforms.cloudCount.value;i++)uniforms.cloudBanks.value[i].copy(banks[i])}
 const update=(time:number,waves:boolean|number,clouds=true)=>{uniforms.time.value=time;uniforms.waves.value=waves?1:0;uniforms.cloudsOn.value=clouds?1:0}
 const dispose=()=>{geometry.dispose();material.dispose();waterGeometry.dispose();waterMaterial.dispose();tex.dispose();geoTex.dispose();water.removeFromParent()}
 return {geometry,material,water,elevation,region,update,setCloudBanks,dispose}
}
