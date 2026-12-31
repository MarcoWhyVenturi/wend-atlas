from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import json, os

ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.getenv('WEND_QA_SCREENSHOTS', str(ROOT/'art-proof')))
OUT.mkdir(parents=True,exist_ok=True)
raw=json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf8'))
expected={e['id'] for e in raw['labels'] if e['kind']=='country-heraldry'}
lore=json.loads((ROOT/'src/places-lore.json').read_text(encoding='utf8'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),args=args,headless=True)
 for lang,mode,size in [('en','2d',(1440,900)),('uk','3d',(1440,900)),('ru','2d',(430,932))]:
  page=b.new_page(viewport={'width':size[0],'height':size[1]},reduced_motion='reduce')
  page.set_default_timeout(150000)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
  page.goto(url+f'?mode={mode}&lang={lang}&lens=political&view=.6,.55,1.8',wait_until='domcontentloaded')
  page.locator('#sceneLoading').wait_for(state='hidden')
  page.wait_for_function(f"document.querySelector('#mapFrame').dataset.mode==='{mode}'")
  page.locator('#openLayers').click()
  launch=page.locator('[data-realm-catalogue]');launch.wait_for(state='visible')
  page.screenshot(path=str(OUT/f'political-launch-{lang}.png'))
  launch.click();d=page.locator('dialog.realm-catalogue-dialog');d.wait_for(state='visible')
  cards=d.locator('[data-realm-id]')
  ids=cards.evaluate_all('es=>es.map(e=>e.dataset.realmId)')
  assert set(ids)==expected and len(ids)==13
  for id in ids:
   card=d.locator(f'[data-realm-id="{id}"]')
   assert card.locator('.realm-catalogue-description').inner_text()==lore[id][lang]
   # Decode all art/crests including lazy offscreen cards.
   assert card.locator('img').evaluate_all("async es=>{await Promise.all(es.map(e=>{e.loading='eager';return e.decode()}));return es.every(e=>e.naturalWidth>0)}")
   assert card.locator('.realm-catalogue-crest').get_attribute('src').endswith('/'+id+'.png')
  assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  d.evaluate('e=>e.scrollTop=0')
  page.screenshot(path=str(OUT/f'realms-{lang}.png'))
  # Generic keyboard dismissal must restore the launching control.
  page.keyboard.press('Escape');d.wait_for(state='hidden')
  assert launch.evaluate('e=>document.activeElement===e')
  launch.click();d.wait_for(state='visible')
  target=d.locator('[data-realm-id="psd-76"]');target.click();d.wait_for(state='hidden')
  page.wait_for_function("document.querySelector('#announce').textContent.length>0")
  page.wait_for_function('text=>document.querySelector("#panelContent").innerText.includes(text)',arg=lore['psd-76'][lang])
  page.screenshot(path=str(OUT/f'land-travel-{lang}.png'))
  assert not errors,errors
  print(f'PASS {lang}/{mode}: all 13 exact images and localized descriptions; keyboard, layout, travel, no browser errors',flush=True)
  page.close()
 b.close()
s.shutdown()
