"""Raven's March source-B anchor, grounded model and native inspection."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-raven-march'));out.mkdir(parents=True,exist_ok=True)
label=next(x for x in json.loads((root/'src/atlas-public.json').read_text(encoding='utf-8'))['labels'] if x['id']=='raven-grave-b')
assert label['xy']==[.68164144,.63678532] and label['kind']=='settlement'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view=.68164144,.63678532,36&angle=1.01,-.42&entry=raven-grave-b&light=day'
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=raven-grave-b]');marker.wait_for(state='visible')
  page.wait_for_function("()=>document.querySelector('.wend-map-marker[data-id=raven-grave-b]')?.dataset.modelGrounded==='true'")
  assert marker.get_attribute('data-model')=='true'
  page.screenshot(path=str(out/'raven-map.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible')
  canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')=='raven-march-village'
  assert 1000<int(canvas.get_attribute('data-triangles'))<15000
  dialog.screenshot(path=str(out/'raven-inspector.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  page.locator('#mode2d').click();assert page.locator('#mapFrame').get_attribute('data-mode')=='2d'
  assert not errors,errors;print('PASS: original approximate anchor, grounded modest native model, live inspector, independent 2D',flush=True)
  b.close()
finally:
 s.shutdown();s.server_close()
