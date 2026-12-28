"""Actual WebGL and independent fallback for Asaliy and Karve native landmarks."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-regional-signatures'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
specs=[('psd-145','asaliy-council-hall.glb','signatureAsaliyHall','data-signature-asaliy-hall',.46333,.44049,'asaliy-council',23208),('psd-173','karve-winter-hall.glb','signatureKarveHall','data-signature-karve-hall',.47701,.22608,'karve-harbor',20322)]
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for id,file,key,attr,x,y,arch,tris in specs:
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('request',lambda r:req.append(r.url) if file in r.url else None)
  def start(q):
   page.goto(URL+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
  root=start('?mode=3d&lang=en');ck(not req,id+' optional asset not fetched at overview')
  close=f'?mode=3d&lang=en&view={x},{y},25&angle=1.01,-.42&entry={id}&light=day'
  root=start(close)
  page.wait_for_function("key=>document.querySelector('.wend-world-render').dataset[key]==='1'",arg=key)
  ck(len(req)==1,id+' true authored model loaded only at close map zoom')
  page.screenshot(path=str(OUT/(id+'-city-day.png')))
  page.locator('[data-light=night]').click();page.wait_for_timeout(700);page.screenshot(path=str(OUT/(id+'-city-night.png')))
  page.locator('[data-action=model-focus]').click();d=page.locator('dialog.model-viewer');c=d.locator('canvas');c.wait_for(state='visible')
  ck(c.get_attribute(attr)=='true' and int(c.get_attribute('data-triangles'))>tris,id+' studio displays authored native model plus surrounding city')
  page.screenshot(path=str(OUT/(id+'-city-studio.png')))
  style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}');c.screenshot(path=str(OUT/(id+'-studio.png')));style.evaluate('e=>e.remove()')
  focus=d.locator('[data-model-action=landmark]');focus.click();page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='landmark'")
  ck(float(c.get_attribute('data-fit-edge'))<.95,id+' isolated native landmark fitted to real canvas')
  page.screenshot(path=str(OUT/(id+'-landmark.png')))
  focus.click();page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='city'");page.keyboard.press('Escape')
  page.locator('#mode2d').click();page.wait_for_function("key=>document.querySelector('.wend-world-render').dataset[key]==='0'",arg=key)
  ck(True,id+' original 2D independent')
  ck(not errors,id+' no unexpected shader or browser errors '+repr(errors));page.close()
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);page.route('**/'+file,lambda r:r.abort())
  root=start(close);page.wait_for_timeout(600)
  page.locator('[data-action=model-focus]').click();d=page.locator('dialog.model-viewer');c=d.locator('canvas');c.wait_for(state='visible')
  ck(c.get_attribute(attr)=='false' and c.get_attribute('data-archetype')==arch,id+' optional file failure retains procedural model')
  page.close()
 b.close()
s.shutdown();print('ALL REGIONAL SIGNATURE CHECKS PASSED')
