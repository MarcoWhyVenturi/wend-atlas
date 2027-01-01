"""Real desktop WebGL and narrow no-WebGL UI, with actual fonts and art."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ['WEND_QA_SCREENSHOTS']) if os.getenv('WEND_QA_SCREENSHOTS') else None
if OUT: OUT.mkdir(parents=True, exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/'
def check(ok,message):
 assert ok,message
 print('PASS:',message,flush=True)
def launch(p,software):
 opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
 args=['--no-sandbox','--disable-dev-shm-usage']
 args+=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if software else ['--disable-webgl']
 return p.chromium.launch(**opts,headless=True,args=args)
def ready(page,lang):
 page.set_default_timeout(120000)
 page.goto(URL+'?lang='+lang,wait_until='domcontentloaded')
 page.locator('#sceneLoading').wait_for(state='hidden')
 page.evaluate('document.fonts.ready')
def check_heading(page,sample):
 return page.evaluate("""async sample=>{const fonts=await document.fonts.load('650 34px Cormorant Garamond Variable',sample);
 const art=document.querySelector('.welcome-hero img');await art.decode();
 return fonts.length>0&&fonts.every(f=>f.status==='loaded')&&art.naturalWidth>1000&&
 document.querySelector('.welcome-hero h1').getBoundingClientRect().height>0}""",sample)
def shot(page,name):
 if OUT: page.screenshot(path=str(OUT/(name+'.png')))
with sync_playwright() as p:
 errors=[]
 def watch(page):
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text and not ('WebGL' in e.text or 'webgl' in e.text) else None)
 browser=launch(p,True)
 page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 watch(page);ready(page,'en')
 check(check_heading(page,'World'),'Desktop actual illustrated hero and self-hosted Latin heading load')
 # Compare the welcome count to the actual rendered, unfiltered gallery.
 # New exhibits update this assertion automatically; a stale counter,
 # duplicate card or missing record still fails the test.
 gallery_card=page.locator('.atlas-destination[data-action=model-gallery]')
 advertised=int(gallery_card.locator('small').inner_text().split()[0])
 gallery_card.click()
 gallery=page.locator('dialog.model-index-dialog[open]')
 gallery.wait_for(state='visible')
 actual=gallery.locator('.model-index-card').count()
 gallery_ids=gallery.locator('.model-index-card [data-model-index-id]').evaluate_all("(buttons)=>buttons.map(b=>b.dataset.modelIndexId)")
 check(advertised==actual==len(set(gallery_ids)) and actual>0,'Model gallery count reflects all unique actual exhibits')
 gallery.locator('.model-index-close').click()
 check(page.locator('.workspace').evaluate('e=>e.scrollWidth<=e.clientWidth+2'),'Map and reading panel fit desktop')
 shot(page,'edition-desktop')
 page.locator('#openLayers').click()
 check(page.locator('#layersPanel').is_visible() and page.locator('.layer-row .art-toggle').first.evaluate("e=>getComputedStyle(e,'::before').content!=='none'"),'Scalable switch geometry is rendered in actual controls')
 road=page.locator('[data-layer=roads]');old=road.get_attribute('aria-checked');road.click()
 check(road.get_attribute('aria-checked')!=old,'Restyled layer switch still updates actual state')
 road.click();shot(page,'edition-layers');page.locator('#closeLayers').click()
 page.locator('#openPhoto').click()
 check(page.locator('#photoSave').is_visible() and page.locator('#photoClose').is_visible(),'Photo controls remain accessible')
 page.locator('#photoClose').click();browser.close()
 browser=launch(p,False)
 page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
 watch(page);ready(page,'uk')
 check(page.locator('#mode3d').is_disabled(),'Independent 2D fallback works on narrow screen')
 page.locator('#mobileOpen').click()
 for lang,sample in [('uk','Світ Венда'),('ru','Мир Вэнда'),('en','World of WEND')]:
  page.locator('[data-lang='+lang+']').click()
  check(check_heading(page,sample),lang+' actual artwork and heading font decode')
  check(page.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth+2&&
   document.querySelector('.inspector-nav').scrollWidth<=document.querySelector('.inspector-nav').clientWidth+2&&
   document.querySelector('.search-box').getBoundingClientRect().width>innerWidth*.8"""),lang+' mobile full-width search and section navigation fit')
  shot(page,'edition-mobile-'+lang)
  page.locator('[data-tab=chronicles]').click()
  page.locator('[data-tab=journeys]').click()
  check(page.locator('.inspector-content').evaluate('e=>e.scrollWidth<=e.clientWidth+2'),lang+' reading and journey panels fit')
  page.locator('[data-tab=world]').click()
 browser.close()
 check(not errors,'No unexpected browser errors '+repr(errors))
server.shutdown()
print('ALL UI EDITION CHECKS PASSED')
