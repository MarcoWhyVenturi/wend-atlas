#!/usr/bin/env python3
"""Production WebGL verification of the optional textured broadleaf LOD and scenic depth."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'dist'
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-broadleaf'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
def launch(p):
 return p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
def check(x,msg):
 assert x,msg
 print('PASS:',msg,flush=True)
def get(page,query):
 page.goto(url+query,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
try:
 with sync_playwright() as p:
  b=launch(p);page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000)
  errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('request',lambda r:requests.append(r.url) if 'nature-broadleaf.glb' in r.url else None)
  get(page,'?mode=3d&lang=en')
  check(not requests,'World overview does not download the optional broadleaf mesh')
  close='?mode=3d&lang=en&view=.527939,.627085,36&angle=.95,-.42&entry=psd-141&light=day'
  root=get(page,close)
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.broadleafTrees)>5")
  count=int(root.get_attribute('data-broadleaf-trees'));check(5<count<=76,'Actual close broadleaf mesh uses bounded instance budget: '+str(count))
  check(len(requests)==1,'One optional textured GLB fetch')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.renderTriangles)>0")
  check(int(root.get_attribute('data-render-triangles'))<5_000_000,'Close scene remains under five million triangles')
  check(root.get_attribute('data-scenic-atmosphere')=='depth','Scenic depth uses world-space haze')
  page.screenshot(path=str(OUT/'seismit-day.png'))
  page.locator('[data-light=night]').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.light==='night'");page.wait_for_timeout(700);page.screenshot(path=str(OUT/'seismit-night.png'))
  check(root.get_attribute('data-settlement-lights')=='on','Existing warm settlement illumination remains in night mode')
  page.locator('#mode2d').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.broadleafTrees)===0&&document.querySelector('.wend-world-render').dataset.scenicAtmosphere==='off'")
  check(True,'Illustrated 2D stays independent of new geometry and depth haze')
  page.locator('#mode3d').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.broadleafTrees)>5")
  check(True,'Returning to 3D restores the broadleaf LOD')
  check(not errors,'No JavaScript or shader errors: '+repr(errors))
  page.close()
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000)
  page.route('**/nature-broadleaf.glb',lambda r:r.abort())
  root=get(page,close);page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.scannedRocks)>0&&Number(document.querySelector('.wend-world-render').dataset.nearTrees)>5")
  check(int(root.get_attribute('data-broadleaf-trees'))==0,'Missing optional broadleaf mesh preserves normal foliage and other natural models')
  page.close();b.close()
finally:server.shutdown()
print('ALL 10 BROADLEAF AND SCENIC CHECKS PASSED',flush=True)
