"""Measure actual atlas renderer on the local Windows GPU, not software WebGL.
Usage: WEND_CHROMIUM=<installed chrome.exe> python scripts/qa-gpu-regions.py
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
import os,platform,json,statistics
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS',str(ROOT/'qa-gpu-regions')));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/';results=[]
scenes=[('metronus',.19208,.66963,'psd-181','signatureMetronusPalace'),('seismit',.52794,.62709,'psd-141','signatureSeismitHall'),('fer',.51717,.44772,'psd-146','signatureFerKeep'),('asaliy',.46333,.44049,'psd-145','signatureAsaliyHall'),('karve',.47701,.22608,'psd-173','signatureKarveHall')]
if os.environ.get('WEND_GPU_QUICK')=='1':scenes=[scenes[0],scenes[1],scenes[4]]
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--ignore-gpu-blocklist','--enable-webgl','--enable-webgl-developer-extensions','--disable-software-rasterizer']
  if platform.system()=='Windows':args+=['--use-angle=d3d11']
  else:args+=['--use-gl=angle']
  b=p.chromium.launch(headless=True,args=args,**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}))
  page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='no-preference')
  page.set_default_timeout(180000)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  for name,x,y,id,key in scenes:
   page.goto(URL+f'?mode=3d&lang=en&view={x},{y},25&angle=1.01,-.42&entry={id}&light=day',wait_until='domcontentloaded')
   page.locator('#sceneLoading').wait_for(state='hidden')
   page.wait_for_function("key=>document.querySelector('.wend-world-render')?.dataset[key]==='1'",arg=key)
   gpu=page.evaluate("""()=>{const c=document.createElement('canvas'),gl=c.getContext('webgl2');if(!gl)return 'no WebGL2';const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}""")
   if any(s in gpu.lower() for s in ['swiftshader','llvmpipe','software','no webgl']):raise RuntimeError('Not hardware accelerated: '+gpu)
   page.wait_for_function("()=>Number(document.querySelector('.wend-world-render').dataset.fineTerrainTiles)>0 && Number(document.querySelector('.wend-world-render').dataset.renderFps)>0")
   page.wait_for_timeout(2500);samples=[]
   for i in range(5):
    page.wait_for_timeout(1250)
    q=page.locator('.wend-world-render').evaluate("e=>({fps:Number(e.dataset.renderFps),triangles:Number(e.dataset.renderTriangles),calls:Number(e.dataset.renderCalls),renderTargetFps:Number(e.dataset.renderTargetFps),quality:e.dataset.graphics})")
    samples.append(q)
   result={'scene':name,'renderer':gpu,'viewport':[1440,900],'medianFps':statistics.median(q['fps'] for q in samples),'minFps':min(q['fps'] for q in samples),'medianTriangles':statistics.median(q['triangles'] for q in samples),'medianCalls':statistics.median(q['calls'] for q in samples),'samples':samples}
   print(json.dumps(result),flush=True);results.append(result)
   page.screenshot(path=str(OUT/(name+'-gpu.png')))
   (OUT/'gpu-regions.json').write_text(json.dumps({'results':results,'errors':errors},indent=2))
  b.close()
finally:server.shutdown()
assert not errors,errors
print('GPU REGIONS COMPLETE',flush=True)
