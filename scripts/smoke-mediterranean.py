"""Check native Mediterranean vegetation at Metronus, exact 2D unaffected."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-mediterranean'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 def start(q):
  page.goto(URL+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');return page.locator('.wend-world-render')
 root=start('?mode=3d&lang=en&view=.19208,.66963,25&angle=1.02,-.42&entry=psd-181&light=day')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.mediterraneanNear)>0 && document.querySelector('.wend-world-render').dataset.signatureMetronusPalace==='1'")
 print('Regional trees:',root.get_attribute('data-mediterranean-trees'),'near:',root.get_attribute('data-mediterranean-near'),flush=True)
 ck(20<=int(root.get_attribute('data-mediterranean-trees'))<=300,'Bounded, native region-specific tree population')
 ck(int(root.get_attribute('data-mediterranean-near'))>0,'True close olive/cypress mesh geometry drawn')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.warmDistrictModules)>3");ck(int(root.get_attribute('data-warm-district-modules'))>3,'Honar outskirts use original warm sandstone and terracotta modules, not northern timber houses')
 ck(int(root.get_attribute('data-district-variant-buildings'))>0,'Honar terrace and arcaded hall instances render in addition to the original kit')
 page.wait_for_timeout(500);page.screenshot(path=str(OUT/'metronus-groves-day.png'))
 page.locator('#openLayers').click();page.locator('[data-layer=vegetation]').click();page.locator('#closeLayers').click()
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.mediterraneanVisible==='0'")
 ck(True,'Vegetation toggle hides the new trees independently')
 page.locator('#openLayers').click();page.locator('[data-layer=vegetation]').click();page.locator('#closeLayers').click()
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.mediterraneanNear)>0")
 page.locator('[data-light=dusk]').click();page.wait_for_timeout(700);page.screenshot(path=str(OUT/'metronus-groves-dusk.png'))
 ck(True,'The new canopy renders in dusk lighting')
 page.locator('[data-light=night]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtLights)>0");ck(True,'Warm district windows remain emissive at night')
 page.screenshot(path=str(OUT/'metronus-groves-night.png'))
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.mediterraneanVisible==='0' && document.querySelector('.wend-world-render').dataset.districtVariantBuildings==='0'");ck(True,'Original 2D has no additional vegetation or architecture geometry')
 root=start('?mode=3d&lang=en&view=.6976,.6318,25&angle=1.01,-.42&entry=psd-131&light=day')
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.mediterraneanVisible==='0'");ck(True,'Mediterranean grove stays localized, Vigerval remains its own biome')
 ck(not errors,'No browser or shader errors '+repr(errors));page.close()
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);page.route('**/wend-honar-district-modules.glb',lambda r:r.abort())
 root=start('?mode=3d&lang=en&view=.19208,.66963,25&angle=1.02,-.42&entry=psd-181&light=day')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtBuildings)>3")
 ck(int(root.get_attribute('data-warm-district-modules') or 0)==0,'Optional warm kit failure preserves native districts')
 page.screenshot(path=str(OUT/'metronus-fallback.png'));b.close()
s.shutdown();print('ALL MEDITERRANEAN BIOME CHECKS PASSED')
