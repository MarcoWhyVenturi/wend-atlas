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
 # Chronicle and index cards must render actual paintings, never map excerpts.
 def check_painted_cards(selector,count):
  cards=page.locator(selector)
  assert cards.count()==count,(selector,cards.count(),count)
  images=cards.locator('img')
  assert images.count()==count
  got=images.evaluate_all("async imgs=>Promise.all(imgs.map(async im=>{im.loading='eager';await im.decode();return [im.getAttribute('src'),im.naturalWidth]}))")
  assert all('/map/illustrations/thumbs/' in src and width>0 for src,width in got),got
 page.locator('[data-tab=chronicles]').click()
 check_painted_cards('.history-list .list-card',16)
 page.screenshot(path=str(out/'chronicle-painted-cards.png'))
 page.locator('.history-switches [data-layer=spoilers]').click()
 check_painted_cards('.history-list .list-card',19)
 page.locator('.history-switches [data-layer=spoilers]').click()
 page.locator('[data-tab=index]').click()
 page.locator('[data-filter=all]').click()
 check_painted_cards('.index-list .list-card',103)
 page.locator('[data-filter=history]').click()
 check_painted_cards('.index-list .list-card',16)
 page.locator('[data-tab=world]').click()
 print('Verified painted cards for all 122 map and chronicle records',flush=True)
 page.locator('[data-action=illustrated]').click();page.locator('[data-action=art-index]').click()
 gallery=page.locator('dialog.art-index-dialog');gallery.wait_for(state='visible')
 assert gallery.locator('.gallery-full-card').count()==expected_gallery_count()
 for hidden in ['kerrot-smuta','vigerval-conflict','ahon-campaign']:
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
 for hidden in ['kerrot-smuta','vigerval-conflict','ahon-campaign']:
  assert gallery.locator(f'[data-gallery-open={hidden}]').count()==1,('unavailable authorized spoiler art',hidden)
 gallery.locator('[data-gallery-action=close]').click();page.locator('#openLayers').click()
 switch=page.locator('#layersPanel [data-layer=spoilers]');assert switch.get_attribute('aria-checked')=='true'
 switch.click();page.locator('#openLayers').click()
 page.locator('[data-action=art-index]').click();gallery.wait_for(state='visible')
 assert gallery.locator('[data-gallery-open=kerrot-smuta],[data-gallery-open=vigerval-conflict],[data-gallery-open=ahon-campaign]').count()==0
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
 # Actual choices must render distinct market/harbour speaker images, not a shared portrait.
 for story,choice,slug in [('Two seals, one letter','market-first','market-clerk'),('Before the last tide','read-sea','dockmaster')]:
  page.locator('#searchInput').fill(story)
  page.locator('.search-result').filter(has_text=story).first.click()
  nar=page.locator('#narrativeDialog');nar.wait_for(state='visible')
  nar.locator(f'[data-nar-action=choice][data-nar-target={choice}]').click()
  im=nar.locator('.nar-portrait-image');im.wait_for(state='visible');im.evaluate('e=>e.decode()')
  entry=next(x for x in data if x['category']=='narrative' and x['id']==slug)
  assert im.get_attribute('src').endswith(entry['path'])
  assert im.evaluate('''async e=>{const b=await (await fetch(e.src)).arrayBuffer();return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')}''')==entry['sha256']
  page.screenshot(path=str(out/f'actual-dialogue-{slug}.png'))
  page.keyboard.press('Escape');nar.wait_for(state='hidden')
 print('Distinct market clerk and harbour keeper portraits on actual dialogue branches passed.',flush=True)
 # Exact named book portraits in the archive, complete thumbnails and zoom.
 portraits=[x for x in data if x['category']=='history-portrait']
 if portraits:
  page.locator('#searchInput').fill('Vitol Aranai Riddon')
  page.locator('.search-result').filter(has_text='Vitol Aranai Riddon').first.click()
  archive=page.locator('dialog.chronology-dialog');archive.wait_for(state='visible')
  assert len(portraits)>=16 and archive.locator('.archive-person--portrait').count()==len(portraits)
  assert archive.locator('.archive-person').count()==len(portraits)
  assert archive.locator('.archive-person-spoiler').count()==0
  for lang in ['uk','ru','en']:
   archive.locator(f'[data-archive-lang={lang}]').click()
   for entry in portraits:
    card=archive.locator('#history-person-'+entry['id'])
    btn=card.locator('[data-archive-portrait]')
    assert btn.count()==1
    card.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
    im=btn.locator('img');im.evaluate('e=>e.decode()')
    assert im.get_attribute('src').endswith(entry['thumbnail']['path'])
    btn.click()
    viewer=page.locator('dialog.archive-portrait-dialog');viewer.wait_for(state='visible')
    im=viewer.locator('img');im.evaluate('e=>e.decode()')
    assert im.get_attribute('src').endswith(entry['path']) and im.get_attribute('alt')
    assert viewer.locator('#archivePortraitTitle').inner_text()
    if lang=='en' and entry['id']=='vitol-riddon':page.screenshot(path=str(out/'history-vitol-lightbox.png'))
    if lang=='en' and entry['id']=='tsiven-riddon':page.screenshot(path=str(out/'history-tsiven-lightbox.png'))
    if lang=='en' and entry['id']=='lirika-riddon':page.screenshot(path=str(out/'history-lirika-lightbox.png'))
    page.keyboard.press('Escape');viewer.wait_for(state='hidden')
  archive.locator('#history-person-vitol-riddon').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
  page.screenshot(path=str(out/'history-portraits-desktop.png'))
  page.keyboard.press('Escape');archive.wait_for(state='hidden')
  page.set_viewport_size({'width':430,'height':932})
  page.locator('#searchInput').fill('Vitol Aranai Riddon')
  page.locator('.search-result').filter(has_text='Vitol Aranai Riddon').first.click()
  archive.wait_for(state='visible');archive.locator('#history-person-vitol-riddon img').evaluate('e=>e.decode()')
  page.wait_for_timeout(300)
  archive.locator('#history-person-vitol-riddon').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
  page.wait_for_timeout(200)
  page.screenshot(path=str(out/'history-portraits-mobile.png'))
  assert archive.locator('#history-person-vitol-riddon').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  assert archive.locator('#history-person-vitol-riddon').evaluate("e=>e.getBoundingClientRect().top>=document.querySelector('.archive-head').getBoundingClientRect().bottom-2")
  page.keyboard.press('Escape')
  print('Historical book portraits, thumbnail and lightbox in three languages; spoiler guard and mobile layout passed.',flush=True)
 # Creator-confirmed alternate map settlement and direct-share spoiler guard.
 page.set_viewport_size({'width':1440,'height':1000})
 page.goto(url+'?mode=2d&lang=en&entry=raven-grave-b',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.locator('.detail-head h1').wait_for(state='visible')
 assert page.locator('.detail-head h1').inner_text()=="Raven's March"
 assert 'settlement' in page.locator('.record-kind').inner_text().lower()
 assert 'Vitol' in page.locator('.record-text').inner_text()
 assert page.locator('.record-figure img').first.get_attribute('src').endswith('map/illustrations/raven-march.webp')
 assert page.locator('.record-figure img').nth(1).get_attribute('src').endswith('map/places/raven-grave-b.webp')
 page.locator('.record-figure img').first.evaluate('e=>e.decode()')
 page.screenshot(path=str(out/'raven-march-settlement.png'))
 page.goto(url+'?mode=2d&lang=en&entry=ahon-campaign',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.locator('.detail-head h1').wait_for(state='visible')
 assert 'Akhon Castle' in page.locator('.detail-head h1').inner_text()
 assert page.locator('.spoiler-warning').count()==1
 assert 'Urnan' not in page.locator('.record-text').inner_text()
 assert page.locator('.record-figure img').first.get_attribute('src').endswith('map/poi/ahon-campaign.jpg')
 page.locator('.record-figure img').first.evaluate('e=>e.decode()')
 page.screenshot(path=str(out/'akhon-direct-spoiler-guard.png'))
 page.locator('[data-action=reveal]').click()
 paragraphs=page.locator('.record-text p');paragraphs.first.wait_for(state='visible')
 assert paragraphs.count()==2 and all(p.is_visible() for p in paragraphs.all())
 assert 'Urnan' in page.locator('.record-text').inner_text()
 assert page.locator('.record-figure img').first.get_attribute('src').endswith('map/illustrations/ahon-campaign.webp')
 page.locator('.record-figure img').first.evaluate('e=>e.decode()')
 page.screenshot(path=str(out/'akhon-revealed-illustration.png'))
 print('Raven March settlement and Akhon direct URL high-spoiler guard passed.',flush=True)
 assert not errors,errors
 print('Gallery in three languages, lightbox, pantheon in three languages, narrative portrait passed.',flush=True)
 browser.close()
server.shutdown()
