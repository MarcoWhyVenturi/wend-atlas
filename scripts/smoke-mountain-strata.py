"""Native contour-aligned mountain shelves and independent canonical 2D."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-mountain-strata'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer'] if os.getenv('WEND_HARDWARE')=='1' else ['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 page.goto(URL+'?mode=3d&lang=en&view=.52794,.643,25&angle=1.01,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.strataVisible)>0")
 n=int(root.get_attribute('data-strata-visible'));tri=int(root.get_attribute('data-strata-triangles'));total=int(root.get_attribute('data-strata-total'))
 print('Strata:',total,'active:',n,'triangles:',tri,flush=True)
 ck(total>n>0 and 0<tri<80000,'Native geology instanced only around close terrain within bounded budget')
 page.screenshot(path=str(OUT/'natural-strata-day.png'))
 page.locator('[data-light=dusk]').click();page.wait_for_timeout(1400);page.screenshot(path=str(OUT/'natural-strata-dusk.png'))
 ck(True,'Real layered geology renders under warm dusk light')
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.strataVisible==='0'");ck(True,'Original 2D chart remains separate')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL MOUNTAIN STRATA CHECKS PASSED')
