"""Verify fitted real model silhouettes in the active studio, including resize."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-model-fit'));OUT.mkdir(parents=True,exist_ok=True)
ALL=os.getenv('WEND_CAPTURE_ALL')=='1'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
 b=p.chromium.launch(**opts,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5 if ALL else 1,reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 page.goto(URL+'?lang=en',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.locator('#brand').click();page.locator('[data-action=model-gallery]').click()
 gallery=page.locator('dialog.model-index-dialog');gallery.locator('[data-model-index-filter=landmarks]').click()
 model=page.locator('dialog.model-viewer');canvas=model.locator('canvas')
 def read(label,narrow=None):
  page.wait_for_function("""narrow=>{const c=document.querySelector('dialog.model-viewer canvas');if(!c||!c.dataset.fitAspect||!c.clientHeight)return false;const actual=c.clientWidth/c.clientHeight,reported=Number(c.dataset.fitAspect);return Math.abs(actual-reported)<.015&&(narrow===null||(narrow?reported<1.3:reported>1.3))}""",arg=narrow)
  q=canvas.evaluate("e=>({coverage:Number(e.dataset.fitCoverage),edge:Number(e.dataset.fitEdge),distance:Number(e.dataset.fitDistance),aspect:Number(e.dataset.fitAspect),envelope:Number(e.dataset.fitEnvelope),triangles:Number(e.dataset.triangles),archetype:e.dataset.archetype})")
  ck(.30<q['coverage']<.94 and q['edge']<.94,label+' stable frame: '+json.dumps(q))
  return q
 def capture(id):
  if not ALL:return
  # Hide only UI chrome for a genuine model-preview image. Meshes, camera,
  # material, lighting and renderer remain the real studio study.
  style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}')
  page.evaluate("""async()=>await new Promise(resolve=>{let n=0;const f=()=>{if(++n>=3)resolve();else requestAnimationFrame(f)};requestAnimationFrame(f)})""")
  canvas.screenshot(path=str(OUT/(id+'-studio.png')))
  style.evaluate('e=>e.remove()')
 cities=['psd-131','psd-137','psd-141','psd-145','psd-146','psd-147','psd-162','psd-168','psd-173','psd-181'] if ALL else ['psd-131','psd-137','psd-141']
 for id in cities:
  gallery.locator('.model-index-card [data-model-index-id='+id+']').click();canvas.wait_for(state='visible')
  q=read(id+' desktop',False)
  ck(q['envelope']>8,id+' actual height-slice silhouette fits, rather than empty full-box corners')
  if id in ['psd-131','psd-137','psd-141']:page.screenshot(path=str(OUT/(id+'-desktop.png')))
  capture(id)
  if id=='psd-131':
   old=q['aspect'];page.set_viewport_size({'width':390,'height':844});n=read(id+' narrow',True)
   ck(abs(old-n['aspect'])>.2,'Actual responsive projection recomputed on resize')
   model.locator('[data-model-action=reset]').click();read(id+' reset narrow',True);page.screenshot(path=str(OUT/(id+'-mobile.png')))
   page.set_viewport_size({'width':1440,'height':900});read(id+' restored',False)
  page.keyboard.press('Escape');gallery.wait_for(state='visible')
 gallery.locator('[data-model-index-filter=life]').click()
 life=['longship','cog','carrack','ketch','horse','deer','wolf','hawk','raven','gull','covered-wagon','cargo-wagon'] if ALL else ['horse','deer','wolf','hawk','carrack','covered-wagon']
 for id in life:
  gallery.locator('.model-index-card [data-model-index-id='+id+']').click();canvas.wait_for(state='visible');read(id+' desktop',False)
  if id in ['horse','deer','wolf']:page.screenshot(path=str(OUT/(id+'-desktop.png')))
  capture(id);page.keyboard.press('Escape');gallery.wait_for(state='visible')
 gallery.locator('[data-model-index-filter=heraldry]').click()
 gallery.locator('.model-index-card [data-model-index-id=psd-72]').click();canvas.wait_for(state='visible');read('Vargen emblem desktop',False);page.screenshot(path=str(OUT/'crest-desktop.png'))
 ck(not errors,'No unexpected browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL MODEL COMPOSITION CHECKS PASSED')
