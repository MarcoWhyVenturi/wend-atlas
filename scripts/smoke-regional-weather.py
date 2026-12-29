"""Real WebGL regional weather keeps desert wind distinct from falling particles."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-regional-weather'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='no-preference');page.set_default_timeout(120000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  for name,x,y,zoom,expect,profile in [('honar',.18859,.79115,23,'dust','ground-wind'),('karve',.47701,.22608,23,'snow','ambient-fall'),('okaime',.663,.715,17,'dust','ambient-fall'),('sea',.05,.50,6,'rain','ambient-fall')]:
   page.goto(f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view={x},{y},{zoom}&angle=1.01,-.42&light=day&weather=1',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');r=page.locator('.wend-world-render');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.weatherParticles)>0");page.wait_for_timeout(6000)
   ck(r.get_attribute('data-weather')==expect and r.get_attribute('data-weather-profile')==profile,name+' region: '+str(r.get_attribute('data-weather'))+' / '+str(r.get_attribute('data-weather-profile')))
   print(name,'GPU FPS',r.get_attribute('data-render-fps'),flush=True);page.screenshot(path=str(OUT/(name+'.png')))
  page.locator('#openLayers').click();page.locator('[data-layer=weather]').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.weatherProfile==='none'");ck(True,'Weather layer disabled independently');page.locator('#closeLayers').click()
  page.locator('#mode2d').click();ck(page.locator('#mapFrame').get_attribute('data-mode')=='2d' and r.get_attribute('data-weather-profile')=='none','Original 2D remains independent');ck(not errors,'No unexpected browser or shader errors: '+repr(errors));b.close()
finally:s.shutdown();s.server_close()