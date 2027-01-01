#!/usr/bin/env python3
"""Real land-animal habitat rendering, independent motion and GLB isolation."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json,struct,time
ROOT=Path(__file__).resolve().parents[1];DIST=Path(os.environ.get('WEND_TEST_DIST',ROOT/'dist'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)))
Thread(target=server.serve_forever,daemon=True).start()
errors=[];snapshots=os.environ.get('WEND_QA_SCREENSHOTS')
if snapshots:out=Path(snapshots);out.mkdir(exist_ok=True)
try:
 with sync_playwright() as p:
  opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
  b=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],**opts)
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',accept_downloads=True);page.set_default_timeout(180000)
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  base=f'http://127.0.0.1:{server.server_port}/'
  page.goto(base,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  page.locator('[data-action=collection]').click();dia=page.locator('dialog.model-viewer')
  for name,species in [('horse','horse'),('deer','stag'),('wolf','wolf')]:
   dia.locator('[data-life-id='+name+']').click()
   canvas=dia.locator('canvas[data-rigged-fauna='+species+']');canvas.wait_for(state='visible')
   assert canvas.get_attribute('data-habitat')=='studio'
   button=dia.locator('[data-model-action=habitat]');assert button.is_visible();button.click()
   page.wait_for_function("document.querySelector('dialog.model-viewer canvas')?.dataset.habitat==='natural-3d'")
   assert int(canvas.get_attribute('data-habitat-grass'))>=300 and int(canvas.get_attribute('data-habitat-trees'))>=8 and int(canvas.get_attribute('data-habitat-props'))>=12 and int(canvas.get_attribute('data-habitat-detail-trees'))>=5
   assert canvas.get_attribute('data-habitat-biome')=={'horse':'meadow','stag':'woodland','wolf':'boreal-winter'}[species]
   assert int(canvas.get_attribute('data-habitat-trees'))>=20
   assert int(canvas.get_attribute('data-habitat-broadleaf'))=={'horse':7,'stag':19,'wolf':0}[species]
   assert int(canvas.get_attribute('data-habitat-atmosphere'))=={'horse':120,'stag':92,'wolf':540}[species]
   assert int(canvas.get_attribute('data-habitat-understory'))=={'horse':235,'stag':132,'wolf':72}[species]
   assert button.get_attribute('aria-pressed')=='true'
   assert page.locator('.model-viewer-head').bounding_box()['y']>=0 and page.locator('.model-viewer-tools').bounding_box()['y']<900
   page.wait_for_timeout(700)
   if snapshots:page.screenshot(path=str(out/(name+'-habitat.png')))
   print('PASS:',name,'actual terrain, instanced grass and scanned plants',flush=True)
   dia.locator('[data-fauna-clip]').select_option('run')
   page.wait_for_function("Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>.14")
   first=canvas.screenshot();old=float(canvas.get_attribute('data-rendered-motion-time'));page.wait_for_function("old=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>old+.16",arg=old);second=canvas.screenshot();assert len(first)>10000 and len(second)>10000 and first!=second
   if snapshots:page.screenshot(path=str(out/(name+'-motion.png')))
   assert float(canvas.get_attribute('data-motion-time'))>0
   dia.locator('[data-model-action=motion]').click();page.wait_for_function("document.querySelector('[data-model-action=motion]').getAttribute('aria-pressed')==='false'")
   tick=int(canvas.get_attribute('data-model-render-tick'));frozen=canvas.get_attribute('data-rendered-motion-time');page.wait_for_function("tick=>Number(document.querySelector('dialog.model-viewer canvas').dataset.modelRenderTick)>tick+2",arg=tick);assert canvas.get_attribute('data-rendered-motion-time')==frozen
   print('PASS:',name,'local weather shares paused animation clock',flush=True)
   if name=='horse':
    with page.expect_download(timeout=120000) as exported:dia.locator('[data-model-action=export]').click()
    data=exported.value.path().read_bytes();n=struct.unpack_from('<I',data,12)[0];g=json.loads(data[20:20+n]);assert len(g['skins'])==1 and len(g['animations'])==7
    assert not any('habitat' in str(x.get('name','')).lower() for x in g['nodes'])
    print('PASS: habitat motion and original skinned GLB kept independent',flush=True)
   button.click();assert canvas.get_attribute('data-habitat')=='studio' and canvas.get_attribute('data-habitat-atmosphere')=='0' and canvas.get_attribute('data-habitat-understory')=='0'
  dia.locator('[data-life-id=hawk]').click();dia.locator('canvas[data-rigged-fauna=hawk]').wait_for()
  bird_button=dia.locator('[data-model-action=habitat]');assert bird_button.is_visible();bird_button.click()
  page.wait_for_function("document.querySelector('dialog.model-viewer canvas')?.dataset.habitat==='natural-3d'")
  assert dia.locator('canvas').get_attribute('data-habitat-biome')=='highland-flight'
  bird_button.click();assert dia.locator('canvas').get_attribute('data-habitat')=='studio'
  print('PASS: return to studio and distinct flight habitat for birds',flush=True)
  page.keyboard.press('Escape');page.close()
  page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='no-preference')
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  page.goto(base+'?mode=3d&lang=en&view=.71,.465,17&angle=.72,-.25',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.riggedFauna)>0&&Number(document.querySelector('.wend-world-render').dataset.gaitMax)>=.10",timeout=120000)
  seen=set();samples=[];start=time.monotonic()
  while time.monotonic()-start<35 and len(seen)<2:
   gait=json.loads(root.get_attribute('data-map-gaits'));lo=float(root.get_attribute('data-gait-min'));hi=float(root.get_attribute('data-gait-max'))
   # A true stop now decelerates toward the deliberate 0.035 playback
   # floor, rather than sliding at the old 0.52 minimum. Keep the actual
   # bounded rate and require multiple observed gaits below; the dedicated
   # stationary check additionally compares positions across rendered frames.
   assert .034<=lo<=hi<=1.671,(gait,lo,hi)
   seen.update(k for k,v in gait.items() if v);samples.append((gait,lo,hi))
   page.wait_for_timeout(1100)
  assert len(seen)>=2,samples
  print('PASS: actual map herd uses multiple pace-matched gaits',sorted(seen),flush=True)
  assert float(root.get_attribute('data-max-fauna-ground-error'))<.08
  page.close();page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce')
  page.goto(base+'?mode=3d&lang=en&view=.71,.465,17&angle=.72,-.25',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.riggedFauna)>0",timeout=120000)
  gait=json.loads(root.get_attribute('data-map-gaits'));assert not any(gait[k] for k in ['run','canter','trot','walk']) and gait['rest']>0,gait
  print('PASS: reduced-motion map wildlife stays in rest poses',flush=True)
  assert not errors,errors;print('PASS: no unexpected browser errors',flush=True);b.close()
finally:server.shutdown()
print('ALL HABITAT, ATMOSPHERE AND GAIT CHECKS PASSED',flush=True)
