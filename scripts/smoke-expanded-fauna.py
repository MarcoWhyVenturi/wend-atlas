"""Actual new species on the native map and interactive rigged study."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json,os
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-expanded-fauna'));out.mkdir(parents=True,exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--mute-audio']
try:
 with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='no-preference');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'?mode=3d&lang=en',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  world=page.locator('.wend-world-render');page.wait_for_function("(()=>{const d=document.querySelector('.wend-world-render').dataset;return d.faunaHabitats&&d.faunaHabitatSamples})()")
  habitats,samples=world.evaluate("e=>[JSON.parse(e.dataset.faunaHabitats),JSON.parse(e.dataset.faunaHabitatSamples)]")
  assert set(habitats)=={'horse','stag','wolf','boar','bear','camel','snowcat'} and all(habitats.values()) and sum(habitats.values())>=40
  print('Actual map species',habitats,'groups',len(samples),flush=True)
  labels={'boar':'Wild boar','camel':'Desert camel','bear':'Woodland bear','snowcat':'Snow leopard'}
  for species,title in labels.items():
   group=next(s for s in samples if s['species']==species);x,y=group['x'],group['y']
   page.goto(url+f'?mode=3d&lang=en&view={x},{y},30&angle=.92,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
   page.wait_for_function("s=>Number(JSON.parse(document.querySelector('.wend-world-render').dataset.visibleFaunaSpecies||'{}')[s]||0)>0&&Number(document.querySelector('.wend-world-render').dataset.riggedFauna||0)>0",arg=species)
   page.wait_for_timeout(4000 if os.getenv('WEND_HARDWARE')=='1' else 1200)
   stats=world.evaluate("e=>Object.fromEntries(['visibleFaunaSpecies','riggedFauna','restingFauna','mapGaits','maxFaunaGroundError','faunaTerrainAligned','renderFps'].map(k=>[k,e.dataset[k]]))")
   assert float(stats['maxFaunaGroundError'])<.08 and int(stats['faunaTerrainAligned'])>0
   print(species,group,stats,flush=True)
   page.screenshot(path=str(out/(species+'-habitat.png')))
   page.emulate_media(reduced_motion='reduce')
   # One true in-map lookup proves the map hit target; the complete visible
   # gallery then exposes every new species with its own rendered preview.
   if species=='boar':
    # Freeze from a known initial camera/time rather than pausing an
    # arbitrary moving animal that may already be outside the pick area.
    page.goto(url+f'?mode=3d&lang=en&view={x},{y},30&angle=.92,-.42&light=day',wait_until='domcontentloaded')
    page.locator('#sceneLoading').wait_for(state='hidden')
    page.wait_for_function("s=>Boolean(JSON.parse(document.querySelector('.wend-world-render').dataset.faunaPickSamples||'{}')[s])",arg=species)
    pick=world.evaluate("(e,s)=>JSON.parse(e.dataset.faunaPickSamples)[s]",species);box=world.bounding_box()
    page.mouse.move(box['x']+pick['x'],box['y']+pick['y']);page.locator('.atlas-life-tooltip').wait_for(state='visible')
    page.mouse.click(box['x']+pick['x'],box['y']+pick['y'])
   else:
    page.locator('[data-action=collection]').click()
    page.locator('dialog.model-viewer [data-life-id='+species+']').click()
   dialog=page.locator('dialog.model-viewer[open]');dialog.wait_for(state='visible')
   canvas=dialog.locator('canvas[data-rigged-fauna='+species+']');canvas.wait_for(state='visible')
   assert dialog.locator('#modelTitle').inner_text()==title
   assert int(canvas.get_attribute('data-triangles'))==35000 and dialog.locator('[data-fauna-clip]').is_visible()
   preview=dialog.locator('[data-life-id='+species+'] img');preview.evaluate('e=>e.decode()')
   assert preview.evaluate('e=>e.naturalWidth===580&&e.naturalHeight===400')
   print('PASS actual rigged study and preview',species,canvas.get_attribute('data-triangles'),flush=True)
   page.screenshot(path=str(out/(species+'-study.png')))
   button=dialog.locator('[data-model-action=habitat]');button.click()
   page.wait_for_function("document.querySelector('dialog.model-viewer canvas')?.dataset.habitat==='natural-3d'")
   assert canvas.get_attribute('data-habitat-biome')=={'boar':'woodland','bear':'woodland','camel':'arid-steppe','snowcat':'boreal-winter'}[species]
   page.screenshot(path=str(out/(species+'-natural-stage.png')))
   dialog.locator('[data-fauna-clip]').select_option('walk');motion=dialog.locator('[data-model-action=motion]')
   if motion.get_attribute('aria-pressed')=='false':motion.click()
   page.wait_for_function("Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>.15")
   first=canvas.screenshot();old=float(canvas.get_attribute('data-rendered-motion-time'))
   page.wait_for_function("old=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>old+.16",arg=old)
   assert first!=canvas.screenshot();print('PASS actual animated gait',species,flush=True)
   page.keyboard.press('Escape');dialog.wait_for(state='hidden')
   page.emulate_media(reduced_motion='no-preference')
  assert not errors,errors
  b.close()
finally:server.shutdown();server.server_close()
