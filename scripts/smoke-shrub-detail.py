"""Real high-zoom leaf geometry, matching the existing shrub placement."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-shrub-detail'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=(['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--mute-audio'] if os.getenv('WEND_HARDWARE') else ['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 page.goto(url+'?mode=3d&lang=en&view=.82,.65,19&angle=1.01,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.mediumShrubs)>0")
 r=page.locator('.wend-world-render')
 ck(int(r.get_attribute('data-medium-shrubs'))>0 and r.get_attribute('data-detailed-shrubs')=='0','Middle zoom uses foliage meshes without high detail')
 page.wait_for_timeout(1500);page.screenshot(path=str(out/'shrub-medium.png'));print('MEDIUM SHRUBS',r.get_attribute('data-medium-shrubs'),flush=True)
 page.goto(url+'?mode=3d&lang=en&view=.6967857269995982,.661205455607179,36&angle=.95,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.detailedShrubs)>0")
 r=page.locator('.wend-world-render');ck(int(r.get_attribute('data-detailed-shrubs'))>0,'Close 3D scene uses actual individual-leaf shrubs')
 page.wait_for_timeout(1500);page.screenshot(path=str(out/'shrub-close.png'));print('SHRUBS',r.get_attribute('data-detailed-shrubs'),flush=True)
 page.locator('#openLayers').click();page.locator('button[data-graphics=low]').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.detailedShrubs==='0'&&document.querySelector('.wend-world-render').dataset.mediumShrubs==='0'")
 ck(True,'Economy reduces the fine foliage detail')
 page.locator('button[data-graphics=high]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.detailedShrubs)>0")
 ck(True,'High graphics restores leaf geometry')
 page.locator('#closeLayers').click();page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.detailedShrubs==='0'&&document.querySelector('.wend-world-render').dataset.mediumShrubs==='0'")
 ck(True,'Independent 2D hides sculpted shrubs')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL 6 SHRUB DETAIL CHECKS PASSED')
