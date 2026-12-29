"""Great Yanden Crossing: source corridor, native crags, inspected alias, 2D isolation."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.getenv('WEND_QA_SCREENSHOTS','/tmp/wend-yanden-crossing'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/'
labels=json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf-8'))['labels']
assert next(x for x in labels if x['id']=='author-export-36')['xy']==[.56494140625,.39122315592903834]
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL+'?mode=3d&lang=en&view=.573,.391,19&angle=1.01,-.42&entry=great-yanden-crossing',wait_until='domcontentloaded')
  page.locator('#sceneLoading').wait_for(state='hidden')
  page.wait_for_function("()=>Number(document.querySelector('.wend-world-render')?.dataset.yandenPassPieces)>0")
  world=page.locator('.wend-world-render');assert 1<=int(world.get_attribute('data-yanden-pass-pieces'))<=24
  assert 0<int(world.get_attribute('data-yanden-pass-triangles'))<=840
  assert int(world.get_attribute('data-roads'))>0 and int(world.get_attribute('data-rivers'))>0
  page.screenshot(path=str(OUT/'yanden-map.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible')
  canvas=dialog.locator('canvas').first
  assert canvas.get_attribute('data-archetype')=='yanden-pass'
  assert int(canvas.get_attribute('data-triangles'))>int(world.get_attribute('data-yanden-pass-triangles'))
  dialog.screenshot(path=str(OUT/'yanden-inspector.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  page.locator('#openLayers').click();page.locator('[data-graphics=low]').click();page.locator('#closeLayers').click()
  assert int(world.get_attribute('data-yanden-pass-pieces'))>0
  page.locator('#mode2d').click();page.wait_for_function("()=>document.querySelector('.wend-world-render')?.dataset.yandenPassPieces==='0'")
  assert not errors,errors
  print('PASS: native pass, source anchor, road/river presence, alias inspector, economy and 2D isolation',flush=True)
  b.close()
finally:
 server.shutdown();server.server_close()
