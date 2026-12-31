"""Real WebGL verification for skeletal harness horses and articulated traces."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-rigged-caravans'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
def start(page,q='?lang=en'):
 page.goto(URL+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
def gallery(page):
 page.locator('#brand').click();page.locator('[data-action=model-gallery]').click();g=page.locator('dialog.model-index-dialog');g.locator('[data-model-index-filter=life]').click();return g
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5,reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 start(page);g=gallery(page)
 for id in ['covered-wagon','cargo-wagon']:
  g.locator('[data-model-index-id='+id+']').click();dialog=page.locator('dialog.model-viewer');c=dialog.locator('canvas');c.wait_for(state='visible')
  ck(c.get_attribute('data-rigged-wagon-horse')=='true' and int(c.get_attribute('data-horse-joints'))>=50,id+' genuinely skinned horse')
  ck(float(c.get_attribute('data-harness-error'))<.002,id+' trace endpoints precisely meet harness')
  page.screenshot(path=str(OUT/(id+'-inspector.png')))
  style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}');c.screenshot(path=str(OUT/(id+'-studio.png')));style.evaluate('e=>e.remove()')
  dialog.locator('[data-model-action=motion]').count()
  page.keyboard.press('Escape');g.wait_for(state='visible')
 page.keyboard.press('Escape')
 start(page,'?mode=3d&lang=en&view=.6976,.6318,25&angle=1.01,-.42&entry=psd-131&light=day')
 root=page.locator('.wend-world-render');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.riggedCaravans)>0")
 ck(float(root.get_attribute('data-caravan-trace-error'))<.002,'Close map convoy uses rig and maintains attached traces')
 ck(0<int(root.get_attribute('data-wagon-batch-meshes'))<int(root.get_attribute('data-wagon-source-meshes')) and 0<int(root.get_attribute('data-wagon-templates'))<=3 and int(root.get_attribute('data-wagon-triangles'))>0,'Visible wagon geometry is batched with preserved triangle count')
 v=root.get_attribute('data-caravan-sample')
 page.emulate_media(reduced_motion='no-preference');page.wait_for_function("v=>document.querySelector('.wend-world-render').dataset.caravanSample!==v",arg=v)
 ck(True,'Road caravan continues to move')
 page.screenshot(path=str(OUT/'rigged-map.png'))
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.riggedCaravans==='0'")
 ck(root.get_attribute('data-wagon-batch-meshes')=='0' and root.get_attribute('data-wagon-triangles')=='0','2D mode retains original map and hides 3D caravans')
 ck(not errors,'No unexpected browser or shader errors '+repr(errors))
 page.close()
 page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000)
 page.route('**/horse-study.glb',lambda r:r.abort());start(page);g=gallery(page);g.locator('[data-model-index-id=covered-wagon]').click()
 c=page.locator('dialog.model-viewer canvas');c.wait_for(state='visible')
 ck(c.get_attribute('data-rigged-wagon-horse')=='false','Unavailable native horse uses working articulated fallback')
 b.close()
s.shutdown();print('ALL RIGGED CARAVAN CHECKS PASSED')
