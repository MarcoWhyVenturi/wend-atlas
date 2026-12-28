#!/usr/bin/env python3
"""Actual night fixtures and medium tree LOD regression in the live renderer."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-lanterns'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,txt):assert ok,txt;print('PASS:',txt,flush=True)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  root=page.locator('.wend-world-render')
  page.goto(url+'?mode=3d&lang=en&view=.527939,.627085,36&angle=.95,-.42&entry=psd-141&light=night',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.localLanterns)===2&&document.querySelector('.wend-world-render').dataset.localLanternSource==='actual-fixtures'")
  ck(root.get_attribute('data-local-lantern-town')=='psd-141','Two genuine Seismit fixture positions produce local lighting')
  ck(root.get_attribute('data-settlement-lights')=='on','Distant strategic glow remains enabled at night')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.broadleafTrees)>0")
  ck(root.get_attribute('data-medium-pines')=='0' and root.get_attribute('data-medium-broadleaf')=='0','Maximum close zoom uses original detailed tree models')
  page.screenshot(path=str(out/'seismit-night.png'))
  page.locator('[data-light=day]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.localLanterns)===0")
  ck(True,'No local lantern lighting by day')
  page.locator('[data-light=night]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.localLanterns)===2")
  page.locator('#mode2d').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.localLanterns)===0")
  ck(True,'2D source remains independent of local 3D lights')
  page.goto(url+'?mode=3d&lang=en&view=.71,.465,25&angle=.70,-.25&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.mediumPines)>3&&Number(document.querySelector('.wend-world-render').dataset.mediumBroadleaf)>3")
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.renderTriangles)>0")
  ds=root.evaluate('e=>({...e.dataset})');ck(int(ds['mediumPines'])>3 and int(ds['mediumBroadleaf'])>3,'Medium geometry activates both source pine and broadleaf LODs')
  ck(int(ds['renderTriangles'])<3_700_000,'Actual woodland geometry reduced from 4.20M triangles to '+ds['renderTriangles'])
  page.screenshot(path=str(out/'woodland-medium.png'))
  ck(not errors,'No JS or shader errors: '+repr(errors))
  b.close()
finally:s.shutdown()
print('ALL 8 LANTERN AND MEDIUM LOD CHECKS PASSED',flush=True)
