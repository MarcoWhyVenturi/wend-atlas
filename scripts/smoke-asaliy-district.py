"""Verify original civic sandstone architecture is local and optional."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-asaliy-district'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];req=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('request',lambda r:req.append(r.url) if 'wend-asaliy-district-modules.glb' in r.url else None)
 def start(q):
  page.goto(URL+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
 q='?mode=3d&lang=en&view=.46333,.44049,25&angle=1.01,-.42&entry=psd-145&light=day'
 root=start('?mode=3d&lang=en');ck(not req,'Civic kit not loaded at overview')
 root=start(q);page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.civicDistrictModules)>3 && document.querySelector('.wend-world-render').dataset.signatureAsaliyHall==='1'")
 ck(len(req)==1,'Asaliy civic kit loaded once at close zoom')
 ck(int(root.get_attribute('data-civic-district-modules'))>3,'Real native civic modules populate Asaliy outskirts')
 ck(int(root.get_attribute('data-warm-district-modules'))==0,'Not substituted with Honar architecture')
 page.screenshot(path=str(OUT/'asaliy-civic-day.png'))
 page.locator('[data-light=night]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtLights)>0");ck(True,'Civic windows emit light at night')
 page.screenshot(path=str(OUT/'asaliy-civic-night.png'))
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.civicDistrictModules==='0'");ck(True,'Original 2D remains independent')
 root=start('?mode=3d&lang=en&view=.19208,.66963,25&angle=1.02,-.42&entry=psd-181&light=day');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.warmDistrictModules)>3");ck(int(root.get_attribute('data-civic-district-modules'))==0,'Honar retains its own terracotta style')
 ck(not errors,'No browser or shader errors '+repr(errors));page.close()
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);page.route('**/wend-asaliy-district-modules.glb',lambda r:r.abort())
 root=start(q);page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtBuildings)>3");ck(int(root.get_attribute('data-civic-district-modules') or 0)==0,'Optional asset failure preserves regular district buildings')
 page.screenshot(path=str(OUT/'asaliy-civic-fallback.png'));b.close()
s.shutdown();print('ALL ASALIY CIVIC DISTRICT CHECKS PASSED')
