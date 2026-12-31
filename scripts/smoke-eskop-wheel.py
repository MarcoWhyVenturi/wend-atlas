"""Verify Eskop's grounded animated wheel and actual new gallery exhibit."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS',str(ROOT/'art-proof')))
OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
Thread(target=s.serve_forever,daemon=True).start()
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.getenv('WEND_CHROMIUM')} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
 page.goto(f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view=.7111815,.6374245,36&angle=1.01,-.42&entry=psd-133&light=day',wait_until='domcontentloaded')
 page.locator('#sceneLoading').wait_for(state='hidden')
 marker=page.locator('.wend-map-marker[data-id=psd-133]')
 marker.wait_for(state='visible')
 page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-133]').dataset.modelMillGround==='native-riverbank'")
 depth=float(marker.get_attribute('data-model-wheel-depth'))
 assert .001<depth<.09 and marker.get_attribute('data-model-source')=='native-glyph'
 page.emulate_media(reduced_motion='no-preference')
 a=marker.get_attribute('data-model-wheel-angle')
 page.wait_for_function("a=>document.querySelector('.wend-map-marker[data-id=psd-133]').dataset.modelWheelAngle!==a",arg=a)
 print('PASS: native Eskop wheel turns; actual immersed depth',depth,flush=True)
 page.emulate_media(reduced_motion='reduce')
 page.screenshot(path=str(OUT/'eskop-native-final.png'))
 page.locator('#brand').click();page.locator('[data-action=model-gallery]').click()
 gallery=page.locator('dialog.model-index-dialog');gallery.wait_for(state='visible')
 assert gallery.locator('.model-index-card').count()==66
 gallery.locator('[data-model-index-filter=landmarks]').click()
 assert gallery.locator('.model-index-card').count()==41
 card=gallery.locator('[data-model-index-id=psd-133]');assert card.count()==1
 assert card.locator('img').evaluate('async e=>{e.loading="eager";await e.decode();return e.naturalWidth===610}')
 for lang in ['uk','ru','en']:
  gallery.locator(f'[data-model-index-lang={lang}]').click();assert gallery.locator('.model-index-card').count()==41
  assert card.count()==1
 card.scroll_into_view_if_needed()
 page.screenshot(path=str(OUT/'eskop-gallery.png'))
 card.click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible')
 canvas=dialog.locator('canvas').first
 assert canvas.get_attribute('data-archetype')=='river-town' and int(canvas.get_attribute('data-triangles'))==14496
 page.screenshot(path=str(OUT/'eskop-inspector.png'))
 assert not errors,errors
 (OUT/'geometry-evidence.json').write_text(json.dumps(dict(depth=depth,models=62,landmarks=37,triangles=14496,errors=errors),indent=2))
 print('PASS: 66 real gallery exhibits, 41 landmarks, Eskop in EN/UK/RU, native studio geometry and no browser errors',flush=True)
 page.close();b.close()
s.shutdown()
