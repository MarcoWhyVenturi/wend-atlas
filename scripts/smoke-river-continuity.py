"""3D-only continuity at tiny gaps in existing source river linework."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-river-continuity'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
def ck(ok,msg):
 assert ok,msg
 print('PASS:',msg,flush=True)
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='no-preference');page.set_default_timeout(120000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  for name,x,y in [('crossing-01',.7266602,.560175),('crossing-02',.7385224,.5995091),('vigerval',.6976,.6318)]:
   page.goto(f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view={x},{y},32&angle=1.01,-.42&light=day',wait_until='domcontentloaded')
   page.locator('#sceneLoading').wait_for(state='hidden');page.wait_for_timeout(2500);r=page.locator('.wend-world-render')
   repair=int(r.get_attribute('data-river-gap-repairs'));ck(0<repair<2000,f'{name}: bounded opposed-neighbor raster repairs in 3D only ({repair})')
   ck(int(r.get_attribute('data-bridges'))==9,'All nine source-registered crossings remain')
   print(name,'GPU FPS',r.get_attribute('data-render-fps'),flush=True)
   page.screenshot(path=str(OUT/(name+'.png')))
  page.locator('#mode2d').click();ck(page.locator('#mapFrame').get_attribute('data-mode')=='2d','Original 2D map remains independent')
  ck(not errors,'No unexpected browser or shader errors: '+repr(errors));b.close()
finally:s.shutdown();s.server_close()
