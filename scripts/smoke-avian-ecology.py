#!/usr/bin/env python3
"""Real map flight proportions and new regional avian habitats, with the original rig assets."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import json,os,statistics
ROOT=Path(__file__).resolve().parents[1];out=Path(os.getenv('WEND_QA_SCREENSHOTS','/tmp/wend-avian-ecology'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  browser=p.chromium.launch(headless=True,args=args,**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}));pages=[]
  for name,x,y,z,ids,species in [('west-forest-overview',.63,.52,9,[40,41,42,43],'raven'),('west-forest-close',.63,.52,19,[40,41,42,43],'raven'),('east-forest-close',.76,.74,19,[44,45,46,47],'raven'),('mountain-hawk',.82,.65,9,[32],'hawk')]:
   page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);err=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('response',lambda r:err.append(str(r.status)+' '+r.url) if r.status>=400 and 'favicon' not in r.url else None)
   page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},{z}&angle=.92,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');world=page.locator('.wend-world-render')
   page.wait_for_function("ids=>JSON.parse(document.querySelector('.wend-world-render')?.dataset.birdFlightSamples||'[]').some(b=>ids.includes(b.id))",arg=ids)
   h=json.loads(world.get_attribute('data-avian-habitats'));assert len(h)==10 and h[6]['region']=='mountain' and h[8]['region']==h[9]['region']=='forest';assert sum(e['count'] for e in h)==48
   samples=json.loads(world.get_attribute('data-bird-flight-samples'));hits=[b for b in samples if b['id'] in ids];assert hits and all(b['species']==species and b['clearance']>=.4599 and abs(b['pitch'])<=.1801 and abs(b['bank'])<=.4001 for b in hits)
   scale=hits[0]['scaleFactor'];assert (abs(scale-.54)<.001 if z>=19 else .8<scale<1),hits
   fps=[]
   for _ in range(3):page.wait_for_timeout(1000);fps.append(float(world.get_attribute('data-render-fps') or 0))
   medium=int(world.get_attribute("data-medium-proxy-broadleaf") or 0); assert 0<=medium<=320; assert (medium==0 if z<13.5 else True); assert (medium>0 if name=="east-forest-close" else True)
   print("Intermediate foliage instances:",medium,flush=True)
   print(name,'scale',scale,'FPS',statistics.median(fps),'actual bird ids',[b['id'] for b in hits],flush=True);assert not err,err;page.screenshot(path=str(out/(name+'.png')),timeout=180000);page.close()
  browser.close();print('PASS actual 48-bird species/territories, strategic-to-close scale, terrain-aware airborne rigs',flush=True)
finally:server.shutdown();server.server_close()
