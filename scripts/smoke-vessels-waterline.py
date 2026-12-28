"""Check native moving vessels remain proportional at close harbor zoom."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-vessels-waterline'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 def start(q):
  page.goto(URL+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
 r=start('?mode=3d&lang=en');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.shipScaleMax)>0")
 far=float(r.get_attribute('data-ship-scale-max'));ck(far>.65,'Strategic ship silhouettes remain visible at overview')
 r=start('?mode=3d&lang=en&view=.19208,.66963,25&angle=1.02,-.42&entry=psd-181&light=day')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.shipScaleMax)>0 && Number(document.querySelector('.wend-world-render').dataset.warmDistrictModules)>0")
 close=float(r.get_attribute('data-ship-scale-max'));ck(.23<close<.37 and close<far*.50,'Harbor ships use proportional close-view scale, not city-sized miniatures')
 sample=json.loads(r.get_attribute('data-ship-water-sample'));ck(len(sample)==5 and abs(sample[3]-sample[2])<.025,'Actual ship origin follows registered wave waterline and stable draft')
 page.screenshot(path=str(OUT/'metronus-proportional-vessels.png'))
 page.emulate_media(reduced_motion='no-preference')
 page.wait_for_function("sample=>{const q=JSON.parse(document.querySelector('.wend-world-render').dataset.shipWaterSample||'[]');return q.length===5 && Math.abs(q[2]-sample[2])>.001}",arg=sample)
 ck(float(r.get_attribute('data-ship-waterline-error'))<.001,'Wave displacement and actual ship draft remain synchronized in motion')
 page.locator('#openLayers').click();page.locator('[data-layer=water]').click();page.locator('#closeLayers').click()
 page.wait_for_function("()=>{const q=JSON.parse(document.querySelector('.wend-world-render').dataset.shipWaterSample||'[]');return q.length===5 && Math.abs(q[2]+.09)<.0002}")
 ck(True,'Disabling waves also returns ships to the actual still-water level')
 page.locator('#openLayers').click();page.locator('[data-layer=water]').click();page.locator('#closeLayers').click()
 page.wait_for_function("()=>{const q=JSON.parse(document.querySelector('.wend-world-render').dataset.shipWaterSample||'[]');return q.length===5 && Math.abs(q[2]+.09)>.001}")
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.shipScaleMax==='0.0000'");ck(True,'Original 2D map hides all 3D vessels independently')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL VESSEL WATERLINE CHECKS PASSED')
