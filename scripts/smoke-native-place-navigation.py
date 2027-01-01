"""Direct entry navigation targets registered physical glyphs only in 3D; raw views remain literal."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
import os,sys,json
ROOT=Path(__file__).resolve().parents[1];phase='after';OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-native-place-navigation'));OUT.mkdir(parents=True,exist_ok=True)
places={'psd-148':{'label':[.5273573923166472,.3567853170189099],'model':[.526489,.341344],'en':'Temple of Amligelme'},'psd-174':{'label':[.5544237485448196,.28587319243604004],'model':[.5548095,.2736815],'en':'Staden Refuge'}}
names=json.loads((ROOT/'src/places-names.json').read_text(encoding='utf8'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--mute-audio']
checks=[];errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000)
 page.add_init_script("localStorage.setItem('wend-atlas-graphics','high');localStorage.setItem('wend-atlas-sound-enabled','false')")
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
 def save(): (OUT/'metrics.json').write_text(json.dumps({'phase':phase,'checks':checks,'errors':errors},indent=2),encoding='utf8')
 def wait_zoom(z): page.wait_for_function("z=>document.querySelector('#zoomText')?.textContent===z+'%'",arg=z)
 def coords(xy):
  page.wait_for_function("xy=>{const t=document.querySelector('#coordsText')?.textContent??'';return t.includes('X '+(xy[0]*100).toFixed(1))&&t.includes('Y '+(xy[1]*100).toFixed(1))}",arg=xy)
 def mode(m):page.wait_for_function("m=>document.querySelector('#mapFrame')?.dataset.mode===m",arg=m)
 def mark(id): return page.locator('.wend-map-marker[data-id='+id+']')
 def assert_marker(id):
  m=mark(id);page.wait_for_function("id=>document.querySelector('.wend-map-marker[data-id='+id+']')?.dataset.modelSource==='native-glyph'",arg=id)
  d=m.evaluate('e=>({...e.dataset})');assert d['selected']=='true' and d['modelGrounded']=='true' and json.loads(d['modelAnchor'])==places[id]['model'] and json.loads(d['modelLabelAnchor'])==places[id]['label'];return d
 def native_target(id):return places[id]['model']
 def state(step,id,expected,z=None,link=None):
  coords(expected)
  if z is not None: wait_zoom(z)
  d=assert_marker(id);checks.append({'step':step,'id':id,'coords':page.locator('#coordsText').inner_text(),'zoom':page.locator('#zoomText').inner_text(),'marker':d,'link':link});save();print('PASS',step,checks[-1]['coords'],checks[-1]['zoom'],flush=True)
 def share(id,expected,m,z=None):
  page.locator('#openPhoto').click()
  # The full-width 2D studio may have a lower source-pixel cap. Its share
  # must represent the actual visible camera, then return to the old zoom.
  expected_photo=z
  if m=='2d' and z is not None:
   # ResizeObserver and WebGL composition can lag behind CSS on SwiftShader.
   # Derive the source-pixel limit from the actual photo viewport and raster,
   # then wait for both the camera and rendered cap to match it, not stale data.
   page.wait_for_function("""z=>{const w=document.querySelector('.wend-world-render');if(!w||w.clientWidth!==innerWidth)return false;const raster=Number(w.dataset.flatRasterResolution?.split('x')[0]);const fit=Math.min(w.clientWidth/(4608*1.025),w.clientHeight/(2411*1.065));const cap=Math.max(.1,Math.min(14,Math.floor(.97/Math.max(.00001,fit*devicePixelRatio*(4608/raster))*100)/100));return Math.abs(Number(w.dataset.maxZoom)-cap)<.006&&document.querySelector('#zoomText')?.textContent===Math.round(Math.min(z,cap)*100)+'%'&&Number(w.dataset.flatRasterStretch)<=.971}""",arg=z)
   limit=float(page.locator('.wend-world-render').get_attribute('data-max-zoom'))
   expected_photo=min(z,limit);wait_zoom(round(expected_photo*100))
   assert float(page.locator('.wend-world-render').get_attribute('data-flat-raster-stretch'))<=.971
  page.locator('#photoShare').click();link=page.locator('#photoLink').input_value();q=parse_qs(urlparse(link).query);v=list(map(float,q['view'][0].split(',')))
  assert q['mode']==[m] and q['entry']==[id] and abs(v[0]-expected[0])<=.000051 and abs(v[1]-expected[1])<=.000051,(q,expected)
  if expected_photo is not None:assert abs(v[2]-expected_photo)<.011,(v,expected_photo)
  page.keyboard.press('Escape');page.locator('#photoBar').wait_for(state='hidden');return link
 def travel(id,expected,z,step):page.locator('[data-action=focus]').click();state(step,id,expected,z)
 def maxzoom():
  for i in range(10):
   button=page.locator('#zoomIn');old=page.locator('#zoomText').inner_text()
   if button.is_disabled():break
   button.click();page.wait_for_function("old=>document.querySelector('#zoomText')?.textContent!==old",arg=old)
  wait_zoom(3600);page.wait_for_timeout(2500)
 def open_link(link):page.goto(link,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 id='psd-148';label=places[id]['label'];target=native_target(id)
 explicit=URL+f'?mode=3d&lang=en&view={label[0]},{label[1]},36&angle=.65,-.42&entry={id}&light=day'
 open_link(explicit);mode('3d');state('explicit label-centred shared view remains exactly as requested',id,label,3600)
 travel(id,target,720,'EN Travel here');link=share(id,target,'3d',7.2);state('generated share reflects actual EN navigation camera',id,target,720,link)
 maxzoom();state('actual repeated zoom button clicks after EN travel',id,target,3600);page.screenshot(path=str(OUT/'amligelme-after-travel-maxzoom.png'))
 mark(id).click();state('actual map marker selection',id,target,335)
 page.locator('button[data-lang=uk]').click();page.wait_for_function("t=>document.querySelector('.detail-head h1')?.textContent===t",arg=names[id]['uk'])
 page.locator('#mode2d').click();mode('2d');travel(id,label,350,'UK 2D Travel here preserves original label');link2=share(id,label,'2d',3.5);state('2D share preserves original label',id,label,350,link2)
 page.locator('#mode3d').click();mode('3d');travel(id,target,720,'UK 3D Travel after 2D roundtrip');link3=share(id,target,'3d',7.2);state('UK 3D share after mode roundtrip',id,target,720,link3)
 id='psd-174';label=places[id]['label'];target=native_target(id)
 page.locator('#searchInput').fill(names[id]['uk']);page.locator('.search-result').filter(has_text=names[id]['uk']).first.click();state('UK search selects Staden Refuge physical target',id,target,335)
 travel(id,target,720,'UK Staden Travel here');link4=share(id,target,'3d',7.2);state('UK Staden share link',id,target,720,link4)
 open_link(link4);mode('3d');state('reopen generated explicit share with selected Staden',id,target,720)
 # Entry-only explicit 3D link should invoke the normal selection target.
 open_link(URL+f'?mode=3d&lang=en&entry=psd-148');state('entry-only link follows normal 3D selection', 'psd-148',native_target('psd-148'),335)
 assert not errors,errors;save();print('ALL NAVIGATION CHECKS PASSED (before browser teardown)',flush=True);page.close();b.close()
s.shutdown();s.server_close()