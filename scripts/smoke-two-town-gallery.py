"""Actual gallery data, thumbnails and model inspector for Rata and Shtavern."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS',str(ROOT/'art-proof')));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.getenv('WEND_CHROMIUM')} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
 page.goto(f'http://127.0.0.1:{s.server_port}/?mode=2d&lang=en',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.locator('#brand').click();page.locator('[data-action=model-gallery]').click()
 gallery=page.locator('dialog.model-index-dialog');gallery.wait_for(state='visible');assert gallery.locator('.model-index-card').count()==66
 gallery.locator('[data-model-index-filter=landmarks]').click();assert gallery.locator('.model-index-card').count()==41
 for lang in ['uk','ru','en']:
  gallery.locator(f'[data-model-index-lang={lang}]').click()
  assert gallery.locator('.model-index-card').count()==41
  for id in ['psd-160','psd-170','psd-154','psd-144','psd-182','psd-139','psd-164','psd-180','psd-179','psd-165']:assert gallery.locator(f'[data-model-index-id="{id}"]').count()==1
 assert gallery.locator('.model-index-card img').evaluate_all("async es=>{await Promise.all(es.map(e=>{e.loading='eager';return e.decode()}));return es.every(e=>e.naturalWidth>0)}")
 gallery.locator('[data-model-index-id=psd-160]').scroll_into_view_if_needed()
 page.screenshot(path=str(OUT/'rata-shtavern-gallery.png'))
 for id,arch,tris in [('psd-160','rata-civic-town',11634),('psd-170','shtavern-forest-town',13612),('psd-154','rineilan-bassena-town',11710),('psd-144','emaritt-mining-town',22593),('psd-182','ulgenton-coastal-ward',19286),('psd-139','evr-river-hamlet',8394),('psd-164','revirrium-split-port',20231),('psd-180','hvella-terraced-courts',12947),('psd-179','rizerial-academy-courts',29756),('psd-165','osgrove-coastal-hamlet',6269)]:
  card=gallery.locator(f'[data-model-index-id="{id}"]');assert card.locator('img').evaluate("async e=>{await e.decode();return e.naturalWidth===610}")
  card.click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');c=dialog.locator('canvas').first
  assert c.get_attribute('data-archetype')==arch and int(c.get_attribute('data-triangles'))==tris
  page.screenshot(path=str(OUT/(id+'-inspector.png')));page.keyboard.press('Escape');gallery.wait_for(state='visible')
 assert not errors,errors
 print('PASS: 66 real exhibits; 41 landmark thumbnails decoded; ten settlements in three languages and exact studio geometry',flush=True)
 page.close();b.close()
s.shutdown()
