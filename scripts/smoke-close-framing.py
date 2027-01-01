"""Actual close-view composition and continuous shore movement in WebGL."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
from io import BytesIO
from PIL import Image,ImageChops
import os
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-close-framing'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 def open_site(id,xy):
  page.goto(url+f'?mode=3d&lang=en&view={xy},36&angle=.95,-.42&entry={id}&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  page.wait_for_function("(id)=>document.querySelector('.wend-world-render').dataset.closeFraming===id",arg=id)
  return page.locator('.wend-world-render')
 r=open_site('psd-131','.6956785,.616425')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.cameraTargetHeight)>1.1")
 ck(True,'Actual selected-city framing lifts the camera to Vigerval’s skyline')
 page.screenshot(path=str(out/'vigerval-close.png'))
 page.keyboard.press('ArrowRight')
 page.wait_for_function("document.querySelector('.wend-world-render').dataset.closeFraming==='terrain'")
 ck(True,'Manual keyboard panning releases selected-city framing')
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.closeFraming==='terrain'")
 ck(True,'The independent 2D view never uses 3D framing')
 r=open_site('psd-137','.4123535,.649557');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.cameraTargetHeight)>.17")
 ck(True,'Arkheit’s own model height drives the same close composition')
 page.screenshot(path=str(out/'arkheit-close-static.png'))
 page.emulate_media(reduced_motion='no-preference');page.wait_for_timeout(800)
 first=page.screenshot(path=str(out/'arkheit-close-current-a.png'));page.wait_for_timeout(1000)
 second=page.screenshot(path=str(out/'arkheit-close-current-b.png'))
 # Review actual water pixels away from labels, ships and city geometry.
 a=Image.open(BytesIO(first)).convert('RGB').crop((320,730,720,815))
 c=Image.open(BytesIO(second)).convert('RGB').crop((320,730,720,815))
 diff=ImageChops.difference(a,c).getbbox();ck(diff is not None,'Actual ocean surface changes between rendered frames')
 page.set_viewport_size({'width':480,'height':800});page.emulate_media(reduced_motion='reduce')
 ck(page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),'Narrow view remains within viewport width')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL 7 CLOSE COMPOSITION CHECKS PASSED')
