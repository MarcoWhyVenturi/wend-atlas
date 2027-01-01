"""Check every expanded High One dossier in three languages, including real portraits."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ['WEND_QA_SCREENSHOTS']) if os.getenv('WEND_QA_SCREENSHOTS') else None
if OUT: OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-webgl'],**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}))
  page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
  page.set_default_timeout(60000)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_port}/?mode=2d&lang=en',wait_until='domcontentloaded')
  page.locator('#sceneLoading').wait_for(state='hidden')
  page.locator('#brand').click()
  page.locator('[data-action=pantheon]').first.click()
  d=page.locator('dialog.pantheon-dialog')
  assert d.locator('.pantheon-footer').count()==0
  seen=set()
  for group in ['dark','light','neutral']:
   d.locator('[data-divine-group='+group+']').click()
   ids=d.locator('.divine-card').evaluate_all('els=>els.map(e=>e.dataset.divineId)')
   assert len(ids)==6
   for id in ids:
    d.locator('.divine-card[data-divine-id='+id+']').click()
    versions=[]
    for lang in ['en','uk','ru']:
     d.locator('[data-divine-lang='+lang+']').click()
     assert page.locator('html').get_attribute('lang')==lang
     text=d.locator('.divine-description')
     assert text.count()==2,(id,lang,text.count())
     assert sum(len(t.split()) for t in text.all_inner_texts())>=50
     versions.append(' '.join(text.all_inner_texts()))
     assert d.locator('.divine-portrait img').evaluate('async e=>{await e.decode();return e.naturalWidth>0}')
     assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
     if id=='haavil' and lang=='en':
      assert 'Second Turmoil' not in ' '.join(d.locator('.divine-text p').all_inner_texts())
     if OUT and id in ['hel-naren','harmaront','neil'] and lang=='uk':
      d.evaluate('e=>e.scrollTop=0');page.screenshot(path=str(OUT/(id+'-uk.png')))
    assert len(set(versions))==3
    seen.add(id)
    print('PASS',id,'three distinct localized dossiers and real portrait',flush=True)
    d.locator('[data-divine-action=back]').click()
  assert len(seen)==18
  d.locator('[data-divine-action=web]').click()
  assert d.locator('.divine-node').count()==18 and d.locator('.divine-edge').count()==10
  d.locator('[data-divine-group=light]').click()
  d.locator('.divine-card[data-divine-id=harmaront]').click()
  assert d.locator('[data-divine-place]').count()==3
  page.set_viewport_size({'width':390,'height':844})
  d.locator('[data-divine-lang=uk]').click()
  assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  d.locator('.divine-description').last.scroll_into_view_if_needed()
  assert d.locator('.divine-description').last.is_visible()
  if OUT:page.screenshot(path=str(OUT/'harmaront-mobile-uk.png'))
  d.locator('[data-divine-action=close]').click()
  page.set_viewport_size({'width':1440,'height':1000})
  page.locator('#brand').click()
  page.locator('[data-action=chronology]').first.click()
  archive=page.locator('dialog.chronology-dialog')
  assert archive.locator('.archive-person').count()==16
  assert archive.locator('.archive-person-summary').count()==32
  if OUT:
   archive.locator('.archive-person').first.scroll_into_view_if_needed()
   assert archive.locator('.archive-person').first.locator('img').evaluate('async e=>{await e.decode();return e.naturalWidth>0}')
   page.wait_for_timeout(300)
   page.screenshot(path=str(OUT/'historical-archive.png'))
  assert not errors,errors
  print('PASS: 54 dossiers, 108 paragraphs, 18 portraits, 10 links, 3 cities, mobile reading, spoiler protection',flush=True)
  page.close()
  browser.close()
finally:
 server.shutdown();server.server_close()

