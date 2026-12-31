import os,re,json
from pathlib import Path
from playwright.sync_api import sync_playwright
source=(Path(__file__).resolve().parents[1]/'src/scene-terrain.ts').read_text(encoding='utf8')
noise=source[source.index('float waveHash21'):source.index('   void main(){',source.index('float waveHash21'))]
noise=noise.replace('texture2D','texture')
cpu=source[source.index(' const waveMod='):source.index(' // Sample the triangles')]
helpers='\n'.join(source.splitlines()[i] for i in range(8,11))
cpu=re.sub(r':(?:number|boolean)\b','',helpers+'\n'+cpu)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--enable-gpu','--use-angle='+os.getenv('WEND_ANGLE','d3d11' if os.name=='nt' else 'swiftshader'),'--ignore-gpu-blocklist','--no-sandbox'])
 page=b.new_page()
 result=page.evaluate("""({noise,cpu})=>{
 const c=document.createElement('canvas'),gl=c.getContext('webgl2'),w=64,h=32,width=120,height=70;
 const surface=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 const k=(j*w+i)*4;surface[k]=i<8?Math.round(i*255/7):0;surface[k+1]=j>24?255:0;surface[k+3]=i<20?Math.round(i/2):24;
 }
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,surface);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const vs='#version 300 es\\nprecision highp float;uniform float time,waves;uniform vec2 worldSize;uniform sampler2D guide;in vec2 p;out float sampleHeight;\\n'+noise+'\\nvoid main(){sampleHeight=waterHeight(p);gl_Position=vec4(0.,0.,0.,1.);}',fs='#version 300 es\\nprecision highp float;out vec4 color;void main(){color=vec4(0.);}';
 function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const pr=gl.createProgram();gl.attachShader(pr,compile(gl.VERTEX_SHADER,vs));gl.attachShader(pr,compile(gl.FRAGMENT_SHADER,fs));gl.transformFeedbackVaryings(pr,['sampleHeight'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
 const points=new Float32Array(1024*2);for(let i=0;i<1024;i++){points[2*i]=Math.sin(i*7.13)*65;points[2*i+1]=Math.cos(i*3.51)*39;}
 const input=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,input);gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const fb=gl.createTransformFeedback(),out=gl.createBuffer();gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,fb);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,out);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,1024*4,gl.DYNAMIC_READ);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
 gl.uniform2f(gl.getUniformLocation(pr,'worldSize'),width,height);gl.uniform1i(gl.getUniformLocation(pr,'guide'),0);gl.enable(gl.RASTERIZER_DISCARD);
 const cpuFn=new Function('surface','w','h','width','height',cpu+';return waveDisplacement')(surface,w,h,width,height);
 const res=[];for(const t of [0,19.4,359.5])for(const enabled of [true,false]){
 gl.uniform1f(gl.getUniformLocation(pr,'time'),t);gl.uniform1f(gl.getUniformLocation(pr,'waves'),enabled?1:0);gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,1024);gl.endTransformFeedback();const data=new Float32Array(1024);gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,data);let max=0,rms=0;
 for(let i=0;i<1024;i++){const d=Math.abs(data[i]-cpuFn(points[2*i],points[2*i+1],t,enabled));max=Math.max(max,d);rms+=d*d;}
 res.push({t,enabled,max,rms:Math.sqrt(rms/1024)});
 }
 const dbg=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),results:res,error:gl.getError()};
 }""",{'noise':noise,'cpu':cpu})
 print(json.dumps(result,indent=2),flush=True);assert result['error']==0;assert max(r['max'] for r in result['results'])<.0015
 b.close()
