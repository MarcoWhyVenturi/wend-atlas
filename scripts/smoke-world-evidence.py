"""Verify real 2D/3D world evidence selectors, marker selection and spoiler guards."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from urllib.parse import parse_qs,urlparse
from playwright.sync_api import sync_playwright
import os,json,traceback
ROOT=Path(__file__).resolve().parents[1]; out=Path(os.environ.get('WEND_QA_SCREENSHOTS',ROOT/'art-proof'));out.mkdir(parents=True,exist_ok=True)
data=json.loads((ROOT/'src/world-evidence.json').read_text(encoding='utf8'))['records']; rec={x['id']:x for x in data}; errors=[]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/'
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
 # Software runners use a smaller still-3D viewport and balanced graphics for
 # this political/UI test; full high-quality WebGL is exercised separately.
 hardware=os.getenv('WEND_HARDWARE')=='1'
 page=b.new_page(viewport={'width':1440 if hardware else 1200,'height':900 if hardware else 800},reduced_motion='reduce');page.set_default_timeout(180000)
 page.add_init_script("localStorage.setItem('wend-atlas-graphics','"+('high' if hardware else 'balanced')+"');localStorage.setItem('wend-atlas-sound-enabled','false')")
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
 try:
  page.goto(url+'?mode=2d&lang=en&view=.6,.55,1.8',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000)
  panel=page.locator('#layersPanel');options=page.locator('#worldEvidenceOptions')
  def layers():
   if not panel.is_visible():page.locator('#openLayers').click()
   panel.wait_for(state='visible')
  def choose(lens):layers();page.locator(f'[data-lens={lens}]').click()
  def select(axis,value):
   options.locator(f'[data-evidence-{axis}={value}]').click()
   assert options.locator(f'[data-evidence-{axis}={value}]').get_attribute('aria-pressed')=='true'
  def ids():return options.locator('[data-evidence-open]').evaluate_all('es=>es.map(e=>e.dataset.evidenceOpen)')
  def expected(axis,val,spoilers=False):return [r['id'] for r in data if (val in r['epoch'] if axis=='epoch' else r['category']==val) and (spoilers or not r['spoiler'])]
  d=page.locator('dialog.world-evidence-dialog')
  choose('history')
  for era in ['before','during','after']:
   select('epoch',era);assert ids()==expected('epoch',era),(era,ids());print('PASS historical',era,ids(),flush=True)
  page.screenshot(path=str(out/'era-after-2d.png'))
  select('epoch','during')
  assert 'kerrot-crisis' not in ids()
  panel.locator('[data-layer=spoilers]').click();assert 'kerrot-crisis' in ids()
  options.locator('[data-evidence-open=kerrot-crisis]').click();d.wait_for(state='visible');assert d.locator('h2').inner_text()==rec['kerrot-crisis']['title']['en'];d.locator('img').evaluate('e=>e.decode()');page.screenshot(path=str(out/'era-kerrot-detail.png'));d.locator('[data-evidence-close]').click()
  panel.locator('[data-layer=spoilers]').click();assert 'kerrot-crisis' not in ids()
  choose('political')
  for cat in ['states','orders','clans','dynasties','pacts']:
   select('political',cat);assert ids()==expected('political',cat),(cat,ids());print('PASS political',cat,ids(),flush=True)
  select('political','orders');options.locator('[data-evidence-open=red-raven-order]').click();d.wait_for(state='visible');assert d.locator('h2').inner_text()==rec['red-raven-order']['title']['en'];d.locator('img').evaluate('e=>e.decode()');page.screenshot(path=str(out/'political-raven-detail.png'));d.locator('[data-evidence-close]').click()
  page.screenshot(path=str(out/'political-orders-2d.png'))
  # Direct link restores 3D mode and an existing political category without enabling spoilers.
  page.goto(url+'?mode=3d&lang=uk&view=.6,.55,2.2&lens=political&politics=dynasties',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000);page.wait_for_function("document.querySelector('#mapFrame').dataset.mode==='3d'",timeout=180000)
  layers(); assert options.locator('[data-evidence-political=dynasties]').get_attribute('aria-pressed')=='true';assert ids()==expected('political','dynasties');page.screenshot(path=str(out/'political-dynasties-3d.png'))
  options.locator('[data-evidence-open=riddon-houses]').click();d.wait_for(state='visible');assert d.locator('h2').inner_text()==rec['riddon-houses']['title']['uk']
  d.locator('img').evaluate('e=>e.decode()');page.screenshot(path=str(out/'riddon-detail-uk.png'));d.locator('[data-evidence-close]').click()
  page.locator('#closeLayers').click(); marker=page.locator('.wend-map-marker[data-id="evidence:riddon-houses"]')
  assert marker.count()==1
  if marker.is_visible():
   marker.click();d.wait_for(state='visible');assert d.locator('h2').inner_text()==rec['riddon-houses']['title']['uk'];d.locator('[data-evidence-close]').click()
  # On the phone, selectors and detail remain usable in source map mode.
  page.set_viewport_size({'width':430,'height':932});page.goto(url+'?mode=2d&lang=ru&view=.6,.55,2&lens=history&epoch=after',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000);layers();assert options.locator('[data-evidence-epoch=after]').get_attribute('aria-pressed')=='true';options.locator('[data-evidence-open=raven-pact]').click();d.wait_for(state='visible');assert d.locator('h2').inner_text()==rec['raven-pact']['title']['ru'];assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+2');page.screenshot(path=str(out/'era-mobile-ru.png'));d.locator('[data-evidence-close]').click()
  assert not errors,errors
  print('PASS 2D/3D actual world evidence, 3 languages, five political categories, three era states, spoiler and mobile; marker present',flush=True)
 except Exception:
  traceback.print_exc()
  try:page.screenshot(path=str(out/'error.png'),timeout=30000)
  except Exception:pass
  raise
