from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json,time
DIST=Path(os.environ.get('WEND_TEST_DIST',Path(__file__).resolve().parents[1]/'dist'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view=.71,.465,17&angle=.72,-.25'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('WEND_CHROMIUM') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='no-preference');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.riggedFauna)>0")
  prev={};verified=False;seen=set();start=time.monotonic();samplesSeen=0
  while time.monotonic()-start<40 and not (verified and len(seen)>=2):
   samples=json.loads(root.get_attribute('data-stationary-fauna-sample') or '[]');current={s['id']:s for s in samples};gaits=json.loads(root.get_attribute('data-map-gaits'))
   seen.update(k for k,v in gaits.items() if v)
   for id,s in current.items():
    if id in prev and s['position']==prev[id]['position'] and s['clip'] in ('idle','browse','sniff'):verified=True;break
   prev=current;samplesSeen+=len(current);page.wait_for_timeout(550)
  assert verified and samplesSeen>=2,'Expected actual stationary animal in consecutive advancing renders'
  assert 'rest' in seen and len(seen)>=2,seen
  print('PASS: grazing/rest positions stay identical across actual advancing WebGL frames',sorted(seen),flush=True)
  count=int(root.get_attribute('data-fauna-terrain-aligned'));tilt=float(root.get_attribute('data-fauna-terrain-tilt'))
  assert count==int(root.get_attribute('data-rigged-fauna')) and count>0
  assert 0.00001<tilt<=.24001,(count,tilt)
  print('PASS: skinned animals use terrain-normal body orientation',count,tilt,flush=True)
  assert float(root.get_attribute('data-max-fauna-ground-error'))<.08
  print('PASS: skinned sole-contact error remains bounded',flush=True)
  out=os.getenv('WEND_QA_SCREENSHOTS')
  if out:Path(out).mkdir(parents=True,exist_ok=True);page.screenshot(path=str(Path(out)/'terrain-aligned-herd.png'))
  assert not errors,errors
  b.close()
finally:server.shutdown()
print('ALL TERRAIN-ALIGNED FAUNA CHECKS PASSED',flush=True)
