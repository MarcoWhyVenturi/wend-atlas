#!/usr/bin/env python3
"""Actual WebGL test for the optional native Metronus domed palace in the original port city base."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-metronus-palace'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
def get(page,q):page.goto(url+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
close='?mode=3d&lang=en&view=.19208,.66963,25&angle=1.01,-.42&entry=psd-181&light=day'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);req=[];errors=[]
  page.on('request',lambda r:req.append(r.url) if 'metronus-domed-palace.glb' in r.url else None);page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  get(page,'?mode=3d&lang=en');ck(not req,'Overview does not load optional domed palace geometry')
  root=get(page,close);page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureMetronusPalace==='1'")
  ck(len(req)==1,'Exactly one actual authored GLB is loaded at close Metronus')
  page.wait_for_timeout(700);page.screenshot(path=str(out/'metronus-city-day.png'))
  page.locator('[data-light=night]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.localLanterns)>0")
  page.wait_for_timeout(500);page.screenshot(path=str(out/'metronus-city-night.png'));ck(True,'Actual urban fixture lighting remains on the high-detail city')
  page.locator('[data-light=day]').click();page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');c=dialog.locator('canvas');c.wait_for(state='visible')
  ck(c.get_attribute('data-signature-metronus-palace')=='true' and int(c.get_attribute('data-triangles'))>26266,'Inspector renders real authored domed palace plus original city geometry')
  ck(c.get_attribute('data-fit-envelope') is not None,'Actual city studio retains fitted geometry')
  page.wait_for_timeout(700);page.screenshot(path=str(out/'metronus-inspector.png'));style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}');c.screenshot(path=str(out/'psd-181-studio.png'));style.evaluate('e=>e.remove()');focus=dialog.locator('[data-model-action=landmark]');focus.click();page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='landmark'");ck(focus.get_attribute('aria-pressed')=='true','Native palace can be isolated to inspect its own actual geometry');page.wait_for_timeout(700);page.screenshot(path=str(out/'metronus-detail.png'));focus.click();page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='city'");ck(True,'Return restores entire city without rebuilding canvas');page.keyboard.press('Escape')
  page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureMetronusPalace==='0'");ck(True,'2D original map never renders the authored domed palace')
  page.locator('#mode3d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureMetronusPalace==='1'");ck(True,'Returning to close 3D restores authored model')
  ck(not errors,'No script or shader errors: '+repr(errors));page.close()
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);page.route('**/metronus-domed-palace.glb',lambda r:r.abort())
  root=get(page,close);page.wait_for_timeout(1800);ck(root.get_attribute('data-signature-metronus-palace')=='0','Failed optional asset retains procedural original city')
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');c=dialog.locator('canvas');c.wait_for(state='visible');ck(c.get_attribute('data-signature-metronus-palace')=='false' and c.get_attribute('data-archetype')=='metronus-terraces','Inspector retains working fallback too')
  b.close()
finally:s.shutdown()
print('ALL METRONUS PALACE CHECKS PASSED',flush=True)
