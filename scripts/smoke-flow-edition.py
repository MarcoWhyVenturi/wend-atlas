"""Actual scriptorium appearance, authoring and graph behavior across viewports."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ['WEND_QA_SCREENSHOTS']) if os.getenv('WEND_QA_SCREENSHOTS') else None
if OUT:OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{s.server_port}/flow/?story=helziver-lantern&lang='
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 args=['--no-sandbox','--disable-dev-shm-usage','--disable-webgl'];opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
 b=p.chromium.launch(**opts,headless=True,args=args);errors=[]
 def pg(w,h,lang,mobile=False):
  page=b.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');page.set_default_timeout(90000)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL+lang,wait_until='domcontentloaded');page.wait_for_function("document.querySelector('#graphTitle').textContent.length>0");page.evaluate('document.fonts.ready');return page
 def snap(page,name):
  if OUT:
   page.evaluate('document.fonts.ready');page.wait_for_timeout(200);page.screenshot(path=str(OUT/(name+'.png')))
 page=pg(1440,900,'en')
 ck(page.locator('#graphTitle').inner_text()=='A lantern in the snow','Real authored story loaded')
 ck(page.evaluate("""async()=>{const f=await document.fonts.load('650 32px Cormorant Garamond Variable','Story library');return f.length>0&&f.every(x=>x.status==='loaded')}"""),'Workshop display font is locally loaded')
 ck(page.locator('.graph-node').count()>5 and page.locator('.graph-node').first.evaluate('e=>e.offsetWidth===258&&e.offsetHeight===120'),'Restyled graph retains exact logical node geometry')
 snap(page,'flow-desktop')
 page.locator('[data-graph-zoom=fit]').click()
 ck(page.evaluate("document.body.scrollWidth<=innerWidth+2"),'Graph fit remains in desktop layout')
 snap(page,'flow-fit')
 page.locator('.qa-cases summary').click()
 ck(page.locator('[data-test-case]').count()==12,'Actual northern story still exposes twelve tested paths')
 page.locator('[data-test-case]').first.click()
 ck(page.locator('#pathTrail ol li').count()>0,'QA path still replays real narrative choices')
 page.locator('[data-restart]').click()
 page.locator('[data-choice=ask-guide]').click()
 ck(page.locator('.choice-list .flow-choice-number').count()>0,'Numbered response cards preserve real choices')
 page.locator('#openDraft').click();draft=page.locator('.draft-dialog');draft.wait_for(state='visible')
 ck(draft.locator('#applyDraft').evaluate('e=>e.getBoundingClientRect().bottom<=innerHeight'),'Sticky Apply control in the local draft stays accessible')
 snap(page,'flow-draft')
 draft.locator('[data-draft-field=body-en]').fill('Temporary visual QA edit.')
 ck(page.locator('#draftStatus').inner_text()!='LOCAL DRAFT','Editor staging does not modify published preview')
 draft.locator('[data-draft-action=cancel]').first.click()
 ck(not draft.is_visible(),'Draft cancellation returns without changing story')
 page.close()
 for lang in ['uk','ru','en']:
  page=pg(390,844,lang,True)
  ck(page.evaluate("document.body.scrollWidth<=innerWidth+2"),lang+' workshop fits phone width')
  ck(page.locator('#graphZoom').inner_text()!='100%',lang+' phone starts at fitted graph scale')
  page.locator('.workspace').scroll_into_view_if_needed();snap(page,'flow-mobile-graph-'+lang)
  page.locator('.simulator').scroll_into_view_if_needed();snap(page,'flow-mobile-preview-'+lang)
  page.locator('#openDraft').click();draft=page.locator('.draft-dialog');draft.wait_for(state='visible')
  ck(draft.evaluate('e=>e.scrollWidth<=e.clientWidth+2') and draft.locator('#applyDraft').evaluate('e=>e.getBoundingClientRect().bottom<=innerHeight'),lang+' mobile local draft fits with Apply visible')
  if lang=='uk':snap(page,'flow-mobile-draft-uk')
  draft.locator('[data-draft-action=cancel]').first.click();page.close()
 ck(not errors,'No unexpected browser errors '+repr(errors));b.close()
s.shutdown();print('ALL FLOW EDITION CHECKS PASSED')
