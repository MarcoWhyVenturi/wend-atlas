"""Actual Living Encyclopedia navigation, localisation, source and spoiler smoke."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os,traceback
ROOT=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_GRAPH_PROOF',ROOT/'art-proof'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/'
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-webgl'])
 page=b.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce');page.set_default_timeout(20000);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
 try:
  page.goto(url+'?mode=2d&lang=en&view=.6,.55,1.8',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000)
  archive=page.locator('dialog.chronology-dialog');graph=page.locator('dialog.encyclopedia-dialog')
  def search_person(name):
   page.locator('#searchInput').fill(name);page.locator('#searchResults [data-search-index]').filter(has_text=name).first.click();archive.wait_for(state='visible')
  def open_node(id):
   node=archive.locator(f'#history-person-{id}')
   node.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");node.locator('[data-encyclopedia-open]').click();graph.wait_for(state='visible')
  def focus(name):assert graph.locator('#encyFocusHeading').inner_text()==name
  def neighbor(id):graph.locator(f'.ency-stage [data-ency-focus="{id}"]').click()
  def close():graph.locator('[data-ency-action=close]').click();graph.wait_for(state='hidden')
  def screenshots(name):
   graph.locator('img').evaluate_all("es=>Promise.all(es.map(e=>{e.loading='eager';return e.decode()}))")
   page.screenshot(path=str(out/name))
  search_person('Tsiven Riddon')
  cards=archive.locator('.archive-person');assert cards.count()==16;assert archive.locator('.archive-person-summary').count()==32
  assert all(len(c.locator('.archive-person-summary').all_inner_texts())==2 for c in cards.all())
  open_node('tsiven-riddon');focus('Tsiven Riddon');assert graph.locator('.ency-summary p').count()==2
  assert graph.locator('.ency-stage [data-ency-focus="lirika-riddon"]').count()==1
  assert graph.locator('.ency-stage [data-ency-focus="house-riddon"]').count()==1
  assert graph.locator('.ency-stage [data-ency-focus="morning-star"]').count()==0
  assert graph.locator('.ency-stage [data-ency-focus="vitol-riddon"]').count()==1
  screenshots('tsiven-network-desktop.png')
  art=page.locator('dialog.ency-art-lightbox')
  def open_art(id):
   button=graph.locator('[data-ency-action=art]');assert button.count()==1;assert '/thumbs/'+id+'.webp' in button.locator('img').get_attribute('src');button.click();art.wait_for(state='visible');assert art.locator('img').evaluate('async e=>{await e.decode();return [e.naturalWidth,e.naturalHeight]}')==[1122,1402];assert '/illustrations/'+id+'.webp' in art.locator('img').get_attribute('src')
  neighbor('blood-parish');focus('Blood Parish');screenshots('faction-painted-panel.png');open_art('blood-parish');page.screenshot(path=str(out/'faction-art-lightbox.png'));page.keyboard.press('Escape');art.wait_for(state='hidden');assert graph.is_visible();assert graph.locator('[data-ency-action=art]').evaluate('e=>e===document.activeElement');graph.locator('[data-ency-action=back]').click();focus('Tsiven Riddon')
  neighbor('lirika-riddon');focus('Lirika Riddon');graph.locator('[data-ency-action=back]').click();focus('Tsiven Riddon')
  graph.locator('#encySearch').fill('Morning Star');assert graph.locator('#encyResults [data-ency-focus]').count()==0
  graph.locator('[data-ency-action=spoilers]').click();graph.locator('#encySearch').fill('Morning Star')
  assert graph.locator('#encyResults [data-ency-focus="morning-star"]').count()==1
  graph.locator('#encyResults [data-ency-focus="morning-star"]').click();focus('Haavil’s Star · Morning Star');screenshots('relic-detail-spoilers.png');open_art('morning-star');page.screenshot(path=str(out/'relic-original-style-lightbox.png'));art.locator('button').click();art.wait_for(state='hidden')
  graph.locator('[data-ency-action=spoilers]').click();assert 'Morning Star' not in graph.locator('#encyFocusHeading').inner_text();assert graph.locator('.ency-stage [data-ency-focus="morning-star"]').count()==0
  print('PASS documented network, navigation, search, spoiler off/on revalidation',flush=True)
  graph.locator('[data-ency-action=home]').click();focus('Tsiven Riddon')
  graph.locator('[data-ency-lang=uk]').click();assert graph.locator('#encyFocusHeading').inner_text()!='Tsiven Riddon'
  screenshots('tsiven-network-uk.png')
  graph.locator('[data-ency-lang=ru]').click();assert graph.locator('#encyFocusHeading').inner_text()!='Tsiven Riddon'
  graph.locator('[data-ency-lang=en]').click();focus('Tsiven Riddon');neighbor('lirika-riddon');graph.locator('[data-ency-action=record]').click();graph.wait_for(state='hidden');assert archive.is_visible();assert archive.locator('#history-person-lirika-riddon').is_visible()
  open_node('lirika-riddon');focus('Lirika Riddon');graph.locator('[data-ency-action=home]').click();neighbor('psd-76');focus('The Union');graph.locator('[data-ency-action=record]').click();graph.wait_for(state='hidden');archive.wait_for(state='hidden');assert page.locator('#panelContent').get_by_text('The Union',exact=True).first.is_visible()
  print('PASS all three languages and direct biography/map navigation',flush=True)
  search_person('Jibraitas Payne');open_node('jibraitas-payne');focus('Jibraitas Payne')
  assert graph.locator('.ency-stage [data-ency-focus="house-payne"]').count()==1
  assert graph.locator('.ency-stage [data-ency-focus="cathedral-high-moon"]').count()==1
  screenshots('jibraitas-network.png');close()
  card=archive.locator('#history-person-jibraitas-payne')
  card.locator('[data-archive-journey]').click()
  page.wait_for_function("document.querySelector('#panelContent .historical-episode')?.textContent.includes('Paynes were nobles')")
  page.locator('#panelContent [data-tour-action=next]').click()
  page.wait_for_function("document.querySelector('#panelContent .historical-episode')?.textContent.includes('Jibraitas took the path')")
  page.locator('#journeyHud [data-tour-action=exit]').click()
  print('PASS expanded archive, sourced Payne relations and historical journey',flush=True)

  page.set_viewport_size({'width':430,'height':932});page.goto(url+'?mode=2d&lang=en&view=.5,.5,2',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000);search_person('Tsiven Riddon');open_node('tsiven-riddon');focus('Tsiven Riddon')
  assert graph.evaluate('e=>e.scrollWidth<=e.clientWidth+2');screenshots('tsiven-network-mobile.png')
  neighbor('blood-parish');focus('Blood Parish');assert graph.evaluate('e=>e.scrollWidth<=e.clientWidth+2');screenshots('faction-painted-mobile.png');open_art('blood-parish');assert art.evaluate('e=>e.scrollWidth<=e.clientWidth+2');page.screenshot(path=str(out/'faction-art-mobile.png'));art.locator('button').click();art.wait_for(state='hidden');graph.locator('[data-ency-action=back]').click();focus('Tsiven Riddon')
  neighbor('lirika-riddon');focus('Lirika Riddon');assert graph.evaluate('e=>e.scrollWidth<=e.clientWidth+2');close();assert archive.is_visible()
  assert not errors,errors
  print('PASS mobile encyclopedia, graphic/list navigation, no HTTP/JS errors',flush=True)
 except Exception:
  traceback.print_exc();page.screenshot(path=str(out/'error.png'));raise
