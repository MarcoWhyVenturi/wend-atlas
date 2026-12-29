#!/usr/bin/env python3
"""Decode every illustration and thumbnail and exercise the live gallery, pantheon and dialogue."""
from pathlib import Path
from qa_art_coverage import expected_gallery_count
import os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('WEND_ART_PROOF',root/'art-proof'));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
data=json.loads((root/'dist/map/illustration-restyle-manifest.json').read_text())['artworks']
files=[e for x in data for e in [x]+([x['thumbnail']] if 'thumbnail' in x else [])]
with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if 'WEND_CHROMIUM' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-webgl'])
 page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce');page.set_default_timeout(60000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 and 'favicon' not in r.url else None)
 page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 # Decode all exact replacement images over HTTP (not filesystem).
 for i in range(0,len(files),8):
  batch=files[i:i+8]
  result=page.evaluate('''async batch=>Promise.all(batch.map(async e=>{const im=new Image(); im.src='map/'+e.path; await im.decode(); return [im.naturalWidth,im.naturalHeight]}))''',batch)
  assert result==[[x['width'],x['height']] for x in batch],(batch,result)
 print('Decoded all',len(files),'images, dimensions exact',flush=True)
 page.locator('[data-action=illustrated]').click();page.locator('[data-action=art-index]').click()
 gallery=page.locator('dialog.art-index-dialog');gallery.wait_for(state='visible')
 assert gallery.locator('.gallery-full-card').count()==expected_gallery_count()
 for hidden in ['kerrot-smuta','vigerval-conflict']:
  assert gallery.locator(f'[data-gallery-open={hidden}]').count()==0,('high spoiler leaked',hidden)
 page.evaluate("Promise.all([...document.querySelectorAll('.art-index-dialog img')].filter(e=>e.getBoundingClientRect().top<innerHeight).map(e=>e.decode()))")
 page.screenshot(path=str(out/'WEND-0.50-art-gallery.png'))
 for lang in ['uk','ru','en']:
  gallery.locator(f'[data-gallery-lang={lang}]').click()
  assert gallery.locator('.gallery-full-card').count()==expected_gallery_count()
  events=gallery.locator('[data-gallery-filter=events]')
  assert events.is_visible()
  events.click()
  assert events.get_attribute('aria-pressed')=='true'
  assert gallery.locator('.gallery-full-card').count() <= expected_gallery_count()
  gallery.locator('[data-gallery-filter=all]').click()
  assert gallery.locator('.gallery-full-card').count()==expected_gallery_count()
 gallery.locator('#artIndexSearch').fill('Vigerval');gallery.locator('[data-gallery-open=psd-131]').click()
 art=page.locator('dialog.art-lightbox');art.wait_for(state='visible');art.locator('img').first.evaluate('e=>e.decode()')
 assert 'vigerval.webp' in art.locator('img').first.get_attribute('src')
 page.screenshot(path=str(out/'WEND-0.50-vigerval-lightbox.png'))
 page.keyboard.press('Escape');gallery.locator('[data-gallery-action=close]').click()
 # Historical art is discoverable only after the existing explicit spoiler switch.
 page.locator('#openLayers').click()
 switch=page.locator('#layersPanel [data-layer=spoilers]');assert switch.get_attribute('aria-checked')=='false'
 switch.click();page.locator('#openLayers').click()
 page.locator('[data-action=art-index]').click();gallery.wait_for(state='visible')
 gallery.locator('[data-gallery-filter=events]').click()
 for hidden in ['kerrot-smuta','vigerval-conflict']:
  assert gallery.locator(f'[data-gallery-open={hidden}]').count()==1,('unavailable authorized spoiler art',hidden)
 gallery.locator('[data-gallery-action=close]').click();page.locator('#openLayers').click()
 switch=page.locator('#layersPanel [data-layer=spoilers]');assert switch.get_attribute('aria-checked')=='true'
 switch.click();page.locator('#openLayers').click()
 page.locator('[data-action=art-index]').click();gallery.wait_for(state='visible')
 assert gallery.locator('[data-gallery-open=kerrot-smuta],[data-gallery-open=vigerval-conflict]').count()==0
 gallery.locator('[data-gallery-action=close]').click()
 page.locator('#searchInput').fill('Haavil');page.locator('.search-result').filter(has_text='Pantheon of the High Ones').first.click()
 divine=page.locator('dialog.pantheon-dialog');divine.wait_for(state='visible')
 divine.locator('.divine-portrait img').evaluate('e=>e.decode()')
 for lang in ['uk','ru','en']:
  divine.locator(f'[data-divine-lang={lang}]').click();assert divine.locator('.divine-portrait img').is_visible()
 page.screenshot(path=str(out/'WEND-0.50-pantheon.png'))
 divine.locator('[data-divine-action=back]').click()
 for lang,phrase in [('uk','Втрачену частину вже не повернути'),('ru','Утраченная часть уже не вернется'),('en','can never be restored')]:
  divine.locator(f'[data-divine-lang={lang}]').click();assert phrase in divine.locator('.divine-sacrifice').inner_text()
 page.screenshot(path=str(out/'WEND-0.50-divine-sacrifice.png'));page.keyboard.press('Escape')
 page.locator('#searchInput').fill('What the stone cannot say');page.locator('.search-result').filter(has_text='What the stone cannot say').first.click()
 nar=page.locator('#narrativeDialog');nar.wait_for(state='visible')
 for s in ['.nar-location-art','.nar-portrait-image']:
  image=nar.locator(s)
  if image.count():image.evaluate('e=>e.decode()')
 page.screenshot(path=str(out/'WEND-0.50-narrative.png'))
 page.keyboard.press('Escape')
 assert not errors,errors
 print('Gallery in three languages, lightbox, pantheon in three languages, narrative portrait passed.',flush=True)
 browser.close()
server.shutdown()
