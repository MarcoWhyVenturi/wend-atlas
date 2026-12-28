"""Verify exact registered source boundaries are painted onto close 3D relief."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-border-projection'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 def start(q):
  page.goto(URL+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
 r=start('?mode=3d&lang=en')
 ck(r.get_attribute('data-boundary-segments')=='872' and float(r.get_attribute('data-boundary-projection'))<.001,'Original 872 source edges retained at strategic overview')
 page.screenshot(path=str(OUT/'boundaries-overview.png'))
 r=start('?mode=3d&lang=en&view=.52794,.62709,25&angle=1.01,-.42&entry=psd-141&light=day')
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.boundaryProjection==='1.000' && document.querySelector('.wend-world-render').dataset.signatureSeismitHall==='1'")
 ck(r.get_attribute('data-boundary-segments')=='872','Close terrain uses exact projected political linework, no raised ribbons')
 # Wait three actual rendered frames, through the existing post-render tick.
 def frames():
  for _ in range(3):
   last=r.get_attribute('data-smoke-render-tick')
   page.wait_for_function("last=>document.querySelector('.wend-world-render').dataset.smokeRenderTick!==last",arg=last)
 frames();page.screenshot(path=str(OUT/'boundaries-close.png'))
 page.locator('#openLayers').click();page.locator('[data-layer=borders]').click();page.locator('#closeLayers').click()
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.boundaryProjection==='0.000' && document.querySelector('.wend-world-render').dataset.boundarySegments==='0'")
 frames();page.screenshot(path=str(OUT/'boundaries-hidden.png'));ck(True,'Independent borders toggle disables projected linework')
 page.locator('#openLayers').click();page.locator('[data-layer=borders]').click();page.locator('#closeLayers').click()
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.boundaryProjection==='1.000'")
 ck(True,'Borders restore in close terrain')
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.boundaryProjection==='0.000' && document.querySelector('.wend-world-render').dataset.boundarySegments==='0'")
 ck(True,'Original 2D has no 3D boundary projection')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL BORDER PROJECTION CHECKS PASSED')
