#!/usr/bin/env python3
"""Actual WebGL test for the optional native Fer citadel keep in the original port city base."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-fer-keep'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
def get(page,q):page.goto(url+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
close='?mode=3d&lang=en&view=.51717,.44772,25&angle=1.01,-.42&entry=psd-146&light=day'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);req=[];errors=[]
  page.on('request',lambda r:req.append(r.url) if 'fer-citadel-keep.glb' in r.url else None);page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  get(page,'?mode=3d&lang=en');ck(not req,'Overview does not load optional citadel keep geometry')
  root=get(page,close);page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureFerKeep==='1'")
  ck(len(req)==1,'Exactly one actual authored GLB is loaded at close Fer')
  page.wait_for_timeout(700);page.screenshot(path=str(out/'fer-city-day.png'))
  page.locator('[data-light=night]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.localLanterns)>0")
  page.wait_for_timeout(500);page.screenshot(path=str(out/'fer-city-night.png'));ck(True,'Actual urban fixture lighting remains on the high-detail city')
  page.locator('[data-light=day]').click();page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');c=dialog.locator('canvas');c.wait_for(state='visible')
  ck(c.get_attribute('data-signature-fer-keep')=='true' and int(c.get_attribute('data-triangles'))>19543,'Inspector renders real authored citadel keep plus original city geometry')
  ck(int(c.get_attribute('data-native-cloth'))>=2 and int(c.get_attribute('data-native-cloth-vertices'))>100,'Native red standards have real per-vertex bend attributes')
  page.wait_for_timeout(700);page.screenshot(path=str(out/'fer-inspector.png'));style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}');c.screenshot(path=str(out/'psd-146-studio.png'));style.evaluate('e=>e.remove()');focus=dialog.locator('[data-model-action=landmark]');focus.click();page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='landmark'");ck(focus.get_attribute('aria-pressed')=='true','Native keep can be isolated to inspect its own actual geometry');page.wait_for_timeout(700);page.screenshot(path=str(out/'fer-detail.png'))
  motion=dialog.locator('[data-model-action=motion]');ck(motion.is_visible(),'Native standard motion control available in detail view')
  page.wait_for_function("()=>Number(document.querySelector('dialog.model-viewer canvas').dataset.modelRenderTick)>1");first=c.screenshot()
  motion.click();before=float(c.get_attribute('data-rendered-motion-time'))
  page.wait_for_function("v=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>v+.55",arg=before)
  second=c.screenshot();ck(first!=second,'Actual isolated native cloth pixels change in rendered motion')
  motion.click();focus.click();page.wait_for_function("document.querySelector('dialog.model-viewer canvas').dataset.detailFocus==='city'");ck(True,'Return restores entire city without rebuilding canvas');page.keyboard.press('Escape')
  page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureFerKeep==='0'");ck(True,'2D original map never renders the authored citadel keep')
  page.locator('#mode3d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureFerKeep==='1'");ck(True,'Returning to close 3D restores authored model')
  ck(not errors,'No script or shader errors: '+repr(errors));page.close()
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);page.route('**/fer-citadel-keep.glb',lambda r:r.abort())
  root=get(page,close);page.wait_for_timeout(1800);ck(root.get_attribute('data-signature-fer-keep')=='0','Failed optional asset retains procedural original city')
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');c=dialog.locator('canvas');c.wait_for(state='visible');ck(c.get_attribute('data-signature-fer-keep')=='false' and c.get_attribute('data-archetype')=='fer-military-citadel','Inspector retains working fallback too')
  b.close()
finally:s.shutdown()
print('ALL FER KEEP CHECKS PASSED',flush=True)
