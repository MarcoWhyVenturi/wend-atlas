"""Native detailed landmark isolation, localization, restoration and exact export."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,hashlib
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-landmark-focus'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5,reduced_motion='reduce',accept_downloads=True);page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 page.goto(URL+'?lang=en',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');page.locator('#brand').click();page.locator('[data-action=model-gallery]').click();g=page.locator('dialog.model-index-dialog');g.locator('[data-model-index-filter=landmarks]').click()
 for id,file in [('psd-131','vigerval-cathedral.glb'),('psd-137','arkheit-river-gate.glb'),('psd-141','seismit-merchant-hall.glb'),('psd-181','metronus-domed-palace.glb')]:
  g.locator('.model-index-card [data-model-index-id='+id+']').click();d=page.locator('dialog.model-viewer');c=d.locator('canvas');c.wait_for(state='visible')
  before=float(c.get_attribute('data-fit-distance'));btn=d.locator('[data-model-action=landmark]');btn.click()
  page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='landmark'")
  ck(float(c.get_attribute('data-fit-distance'))<before and float(c.get_attribute('data-fit-edge'))<.95,id+' native detail genuinely reframed')
  page.screenshot(path=str(OUT/(id+'-landmark.png')))
  style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}')
  c.screenshot(path=str(OUT/(id+'-landmark-studio.png')));style.evaluate('e=>e.remove()')
  if id=='psd-141':
   # language switch does not replace WebGL canvas or reset focus
   c.evaluate("e=>e.dataset.testFocusIdentity='same'")
   for lang in ['uk','ru','en']:
    d.locator('[data-model-lang='+lang+']').click()
    ck(c.get_attribute('data-test-focus-identity')=='same' and c.get_attribute('data-detail-focus')=='landmark',lang+' localized detail preserves the actual canvas')
   page.set_viewport_size({'width':390,'height':844})
   page.wait_for_function("()=>{const c=document.querySelector('dialog.model-viewer canvas');return +c.dataset.fitAspect<1.3}")
   ck(float(c.get_attribute('data-fit-edge'))<.95,'Mobile detail still fully framed')
   page.screenshot(path=str(OUT/'psd-141-landmark-mobile.png'))
   page.set_viewport_size({'width':1440,'height':900})
   page.wait_for_function("()=>+document.querySelector('dialog.model-viewer canvas').dataset.fitAspect>1.3")
  if id=='psd-181':
   with page.expect_download() as dl:d.locator('[data-model-action=export]').click()
   out=OUT/'metronus-detail-export.glb';dl.value.save_as(out)
   ck(hashlib.sha256(out.read_bytes()).digest()==hashlib.sha256((ROOT/'public/map/3d/landmarks'/file).read_bytes()).digest(),'Exact native landmark GLB downloaded')
  btn.click();page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='city'")
  ck(abs(float(c.get_attribute('data-fit-distance'))-before)<.08,id+' city framing restored precisely')
  page.keyboard.press('Escape');g.wait_for(state='visible')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL LANDMARK FOCUS CHECKS PASSED')
