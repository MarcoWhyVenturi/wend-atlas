"""Verify live v19 relief, actual mountain road, and unchanged Cold Hearth placement."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from hashlib import sha256
import statistics,json,os
root=Path(__file__).resolve().parents[1]
out=Path(os.getenv('WEND_QA_SCREENSHOTS',root/'art-proof'/'v240-staver-road'))
out.mkdir(parents=True,exist_ok=True)
expected=sha256((root/'public/map/3d/eroded-relief-v19.png').read_bytes()).hexdigest()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--mute-audio'])
  results=[]
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for id,x,y,z in [('staver-road',.55398,.20159,19),('staver-close',.555,.202,30),('cold-hearth',.5332035,.1980865,36)]:
   with page.expect_response(lambda r:r.url.endswith('/map/3d/eroded-relief-v19.png') and r.status==200,timeout=180000) as response:
    page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},{z}&angle=1.01,-.42&light=day',wait_until='domcontentloaded')
   assert sha256(response.value.body()).hexdigest()==expected
   page.locator('#sceneLoading').wait_for(state='hidden')
   page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.strataTotal)>0")
   page.wait_for_timeout(7000)
   if id=='cold-hearth':
    m=page.locator('.wend-map-marker[data-id=psd-176]')
    page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-176]')?.dataset.modelTerrace==='native-terrain'")
    assert json.loads(m.get_attribute('data-model-label-anchor'))==[.5366705471478463,.20773081201334817]
    assert all(abs(a-b)<1e-9 for a,b in zip(json.loads(m.get_attribute('data-model-anchor')),[.5332035,.1980865]))
    assert m.get_attribute('data-model-grounded')=='true'
   dat=[]
   for _ in range(5):
    page.wait_for_timeout(1000);dat.append(page.locator('.wend-world-render').evaluate("e=>Object.fromEntries(Object.entries(e.dataset).filter(([k,v])=>k.startsWith('strata')||k.startsWith('render')||k==='graphics'||k==='bridges'||k==='roads'))"))
   result={'id':id,'activeReliefSha256':expected,'medianFps':statistics.median(float(s['renderFps']) for s in dat),'sample':dat[-1]}
   results.append(result);print(json.dumps(result),flush=True)
   page.screenshot(path=str(out/f'final-{id}.png'));(out/'final.json').write_text(json.dumps(results,indent=2))
   assert not errors,errors
  b.close()
finally:
 server.shutdown();server.server_close()

