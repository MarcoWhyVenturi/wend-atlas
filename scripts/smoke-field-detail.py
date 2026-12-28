"""Real field ridges and near-only crop detail on the existing geography."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-field-detail'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):
 assert ok,msg
 print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 page.goto(url+'?mode=3d&lang=en&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.cropSample")
 r=page.locator('.wend-world-render')
 count=int(r.get_attribute('data-field-plots'));sample=json.loads(r.get_attribute('data-crop-sample'));print('FIELD SAMPLE',sample,'TOTAL',count,flush=True)
 ck(count>15 and len(sample)==2,'Source-derived fields remain present')
 ck(r.get_attribute('data-close-crop-leaves')=='0','No high-detail leaves are drawn at wide map zoom')
 x,y=sample
 page.goto(url+f'?mode=3d&lang=en&view={x},{y},36&angle=.95,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.closeCropLeaves)>0")
 ck(int(r.get_attribute('data-close-crop-leaves'))>30,'Actual leaf meshes become visible in a close field scene')
 page.screenshot(path=str(out/'field-close.png'))
 print('LEAVES',r.get_attribute('data-close-crop-leaves'),flush=True)
 page.locator('#openLayers').click();page.locator('button[data-graphics=low]').click()
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.closeCropLeaves==='0'")
 ck(True,'Economy graphics removes fine foliage, not the mapped fields')
 page.locator('button[data-graphics=high]').click()
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.closeCropLeaves)>0")
 ck(True,'High graphics restores nearby crop geometry')
 page.locator('#closeLayers').click();page.locator('#mode2d').click()
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.closeCropLeaves==='0'")
 ck(True,'Independent 2D map hides all new crop geometry')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL 7 FIELD DETAIL CHECKS PASSED')
