#!/usr/bin/env python3
"""Actual WebGL integration for the original authored Blender district kit."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json,struct
ROOT=Path(os.environ.get('WEND_TEST_ROOT',Path(__file__).resolve().parents[1]))
DIST=ROOT/'dist'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-modules'));out.mkdir(parents=True,exist_ok=True)
asset=DIST/'map/3d/landmarks/wend-district-modules.glb';raw=asset.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);assert len(raw)<1_600_000 and len(g['meshes'])>=25 and g['asset']['extras']['geometry']=='Unchanged by this texture packer'
tris=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives']);assert 9500<tris<15000,tris
print('PASS: real original shared-material 3-model GLB with budgeted geometry and textures',len(raw),tris,flush=True)
try:
 with sync_playwright() as p:
  opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
  b=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],**opts)
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];requests=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('request',lambda r:requests.append(r.url) if 'wend-district-modules.glb' in r.url else None)
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');assert not requests
  print('PASS: overview does not fetch optional modular geometry',flush=True)
  region='?mode=3d&lang=en&view=.527939,.627085,36&angle=.95,-.42&entry=psd-141'
  page.goto(url+region,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtModuleBuildings)>5")
  count=int(root.get_attribute('data-district-module-buildings'));tri=int(root.get_attribute('data-district-module-triangles'));assert 5<count<=56 and 0<tri<=56*5010
  assert requests and len(requests)==1,requests
  assert page.locator('#zoomText').inner_text()=='3600%' and page.locator('#zoomIn').is_disabled()
  print('PASS: true 36× 3D close zoom and toolbar limits',flush=True)
  page.wait_for_timeout(600);page.screenshot(path=str(out/'seismit-modules.png'))
  print('PASS: real local authored building instances replace fallback at close zoom',count,tri,flush=True)
  page.locator('[data-light=night]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtLights)>0")
  page.wait_for_timeout(600);page.screenshot(path=str(out/'seismit-modules-night.png'))
  print('PASS: real emissive windows retained in night mode',flush=True)
  page.locator('#mode2d').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtModuleBuildings)===0")
  page.locator('#mode3d').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtModuleBuildings)>5")
  print('PASS: independent 2D map never draws authored 3D house modules',flush=True)
  assert not errors,errors;page.close()
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);page.route('**/wend-district-modules.glb',lambda r:r.abort())
  page.goto(url+region,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtBuildings)>5")
  assert int(root.get_attribute('data-district-module-buildings'))==0
  print('PASS: native fallback retains districts on optional GLB failure',flush=True)
  b.close()
finally:server.shutdown()
print('ALL 7 AUTHORED DISTRICT MODULE CHECKS PASSED',flush=True)
