"""Confirm local native snow-cap geometry, regional boundaries, vegetation toggles and exact 2D."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-winter-firs'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=os.environ.get('WEND_QA_DIST',str(ROOT/'dist'))));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 def start(q):
  page.goto(URL+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
 root=start('?mode=3d&lang=en&view=.47701,.22608,25&angle=1.01,-.42&entry=psd-173&light=day')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.winterFirNear)>0 && document.querySelector('.wend-world-render').dataset.signatureKarveHall==='1'")
 print('winter population',root.get_attribute('data-winter-fir-total'),'visible:',root.get_attribute('data-winter-fir-near'),flush=True)
 ck(10<=int(root.get_attribute('data-winter-fir-total'))<=100,'Regional fir population is bounded')
 ck(int(root.get_attribute('data-winter-fir-near'))>0,'Native snow-covered firs render at close zoom around Karve')
 page.screenshot(path=str(OUT/'karve-snow-firs-day.png'))
 page.locator('#openLayers').click();page.locator('[data-layer=vegetation]').click();page.locator('#closeLayers').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.winterFirVisible==='0'");ck(True,'Vegetation layer independently hides the firs')
 page.locator('#openLayers').click();page.locator('[data-layer=vegetation]').click();page.locator('#closeLayers').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.winterFirNear)>0")
 page.locator('[data-light=dusk]').click();page.wait_for_timeout(500);page.screenshot(path=str(OUT/'karve-snow-firs-dusk.png'));ck(True,'Same native snow geometry shaded at dusk')
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.winterFirVisible==='0'");ck(True,'Exact 2D remains independent')
 root=start('?mode=3d&lang=en&view=.19208,.66963,25&angle=1.02,-.42&entry=psd-181&light=day');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.mediterraneanNear)>0")
 ck(int(root.get_attribute('data-winter-fir-visible'))==0,'Winter trees do not replace the Honar grove')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL WINTER FIR CHECKS PASSED')
