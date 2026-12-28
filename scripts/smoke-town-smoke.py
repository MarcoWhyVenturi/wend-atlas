#!/usr/bin/env python3
"""Real WebGL verification of near-city chimney smoke and layered terrain."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-town-smoke'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
def open_city(page,x,y,id,zoom=25,angle='1.01,-.42'):
 page.goto(url+f'?mode=3d&lang=en&view={x},{y},{zoom}&angle={angle}&entry={id}&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 return page.locator('.wend-world-render')
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900});page.set_default_timeout(180000);errs=[]
 page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 r=open_city(page,.6976,.6318,'psd-131');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.smokePuffs)>0")
 ck(0<int(r.get_attribute('data-chimney-count'))<=12,'Actual chimney anchor count limited to nearby visible cities')
 ck(int(r.get_attribute('data-smoke-puffs'))==8*int(r.get_attribute('data-chimney-count')),'Eight world-space smoke puffs per real chimney')
 start=r.get_attribute('data-smoke-drift')
 page.wait_for_function("(old)=>document.querySelector('.wend-world-render').dataset.smokeDrift!==old",arg=start)
 ck(True,'Smoke actually drifts with time')
 page.screenshot(path=str(out/'vigerval-smoke-day.png'))
 page.wait_for_timeout(950);page.screenshot(path=str(out/'vigerval-river-motion.png'))
 page.locator('[data-light=night]').click();page.wait_for_timeout(800);page.screenshot(path=str(out/'vigerval-smoke-night.png'))
 page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.smokePuffs==='0'");ck(True,'Independent 2D disables 3D smoke')
 page.locator('#mode3d').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.smokePuffs)>0");ck(True,'Return to close 3D restores smoke')
 page.locator('#openLayers').click();page.locator('[data-layer=mist]').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.smokePuffs==='0'");ck(True,'Mist layer disables town smoke')
 page.locator('[data-layer=mist]').click();page.locator('#closeLayers').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.smokePuffs)>0");ck(True,'Atmosphere layer restores town smoke')
 page.emulate_media(reduced_motion='reduce')
 # Slow CI GPU frames can take more than the old fixed 500 ms wait.
 # Observe the actual simulation's reduced-motion frame, then require several
 # newly rendered frames and verify the smoke still has the same positions.
 page.wait_for_function("""()=>{const d=document.querySelector('.wend-world-render').dataset;return d.smokeStatic==='true'&&Number(d.smokePuffs)>0&&Number(d.smokeRenderTick)>0}""")
 tick=int(r.get_attribute('data-smoke-render-tick'));stable=r.get_attribute('data-smoke-drift');count=r.get_attribute('data-smoke-puffs')
 page.wait_for_function("(tick)=>Number(document.querySelector('.wend-world-render').dataset.smokeRenderTick)>=tick+3",arg=tick)
 ck(r.get_attribute('data-smoke-static')=='true' and r.get_attribute('data-smoke-puffs')==count and r.get_attribute('data-smoke-drift')==stable,'Reduced-motion preference freezes smoke across three genuinely rendered frames')
 ck(not errs,'No browser or shader errors: '+repr(errs));b.close()
s.shutdown();print('ALL 9 LIVING CHIMNEY CHECKS PASSED')
