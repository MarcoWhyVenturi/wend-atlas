"""Regression for the author-illustrated, physically open Idis ruins."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-idis'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):
 assert ok,msg
 print('PASS:',msg,flush=True)
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  page.goto(URL+'?mode=3d&lang=en&view=.17403958,.72080089,25&angle=1.02,-.42&entry=psd-183&light=day',wait_until='domcontentloaded')
  page.locator('#sceneLoading').wait_for(state='hidden');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.fineTerrainTiles)>0")
  root=page.locator('.wend-world-render')
  ck(page.locator('#mapFrame').get_attribute('data-mode')=='3d','Original geographical marker can be visited in 3D')
  page.wait_for_timeout(2500);page.screenshot(path=str(OUT/'idis-map.png'))
  print('Map FPS:',root.get_attribute('data-render-fps'),flush=True)
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible')
  canvas=dialog.locator('canvas');canvas.wait_for(state='visible');page.wait_for_timeout(750)
  ck(dialog.locator('#modelTitle').inner_text()=='Ruined Peak of Idis','Correct model and title')
  ck(canvas.get_attribute('data-archetype')=='ruin' and int(canvas.get_attribute('data-triangles'))>15000,'New detailed native ruins in inspector: '+canvas.get_attribute('data-triangles')+' triangles')
  page.screenshot(path=str(OUT/'idis-inspector.png'))
  ck(dialog.locator('.model-render-error').is_hidden(),'Inspector renders without fallback')
  page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  page.locator('#mode2d').click()
  ck(page.locator('#mapFrame').get_attribute('data-mode')=='2d','Original 2D map still accessible')
  ck(not errors,'No browser or shader errors: '+repr(errors))
  b.close()
finally:
 s.shutdown();s.server_close()
