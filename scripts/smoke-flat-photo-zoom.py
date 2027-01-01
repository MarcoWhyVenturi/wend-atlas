"""The source-pixel zoom cap still applies during photo mode and resize.
Opening/closing the studio must preserve the original camera if untouched,
whereas an intentional wheel zoom is retained. Real 2D WebGL or DOM fallback.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-flat-photo'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
hardware=os.getenv('WEND_HARDWARE')=='1'
args=['--no-sandbox','--mute-audio']+(['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer'] if hardware else ['--disable-webgl','--disable-gpu'])
try:
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=args,**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}))
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(120000)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(r.url) if r.status>=400 and 'favicon' not in r.url else None)
  page.add_init_script("localStorage.setItem('wend-atlas-sound-enabled','false')")
  page.goto(f'http://127.0.0.1:{s.server_port}/?mode=2d&lang=uk&view=.527357,.356785,3.5&entry=psd-148',wait_until='domcontentloaded')
  page.locator('#sceneLoading').wait_for(state='hidden');world=page.locator('.wend-world-render')
  def state():
   page.wait_for_timeout(500)
   row=world.evaluate("e=>({zoom:Number(document.querySelector('#zoomText').textContent.replace('%',''))/100,max:Number(e.dataset.maxZoom),stretch:Number(e.dataset.flatRasterStretch),coords:document.querySelector('#coordsText').textContent,width:e.clientWidth})")
   assert row['stretch']<=.971 and row['zoom']<=row['max']+.005,row
   return row
  def zoom(z):page.wait_for_function("z=>document.querySelector('#zoomText').textContent===Math.round(z*100)+'%'",arg=z)
  def shot(name):page.screenshot(path=str(OUT/(name+'.png')))
  zoom(3.5);original=state();assert original['max']>3.5;shot('ordinary')
  page.locator('#openPhoto').click();page.wait_for_function("document.querySelector('.wend-world-render').clientWidth===innerWidth")
  photo=state();assert photo['zoom']==photo['max'] and photo['zoom']<original['zoom'] and photo['coords']==original['coords']
  page.locator('#photoShare').click();link=page.locator('#photoLink').input_value()
  v=list(map(float,parse_qs(urlparse(link).query)['view'][0].split(',')))
  assert abs(v[2]-photo['zoom'])<.011 and abs(v[0]-.527357)<.00006 and abs(v[1]-.356785)<.00006
  shot('photo');page.keyboard.press('Escape');zoom(3.5);restored=state();assert restored==original,(original,restored);shot('restored')
  print('PASS: photo share reflects clamped source scale; unchanged map zoom and center restore',original,photo,restored,flush=True)
  page.set_viewport_size({'width':1920,'height':1080});page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.maxZoom)<3.5")
  resized=state();assert resized['zoom']==resized['max'] and resized['coords']==original['coords']
  page.set_viewport_size({'width':1440,'height':900});zoom(3.5);assert state()==original
  print('PASS: deliberate browser resize keeps source pixels sharp and returns to prior zoom',resized,flush=True)
  page.locator('#openPhoto').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.maxZoom)<3.5")
  photo=state();page.mouse.move(700,520);page.mouse.wheel(0,280)
  page.wait_for_function("old=>Number(document.querySelector('#zoomText').textContent.replace('%',''))<old*100-5",arg=photo['zoom'])
  page.wait_for_timeout(600);deliberate=state();page.keyboard.press('Escape')
  zoom(deliberate['zoom']);final=state()
  assert final['zoom']==deliberate['zoom'] and final['coords']==deliberate['coords']
  shot('intentional-zoom');assert not errors,errors
  print('PASS: intentional map zoom in the studio is not overwritten',deliberate,final,flush=True)
  (OUT/'metrics.json').write_text(json.dumps({'original':original,'photo':photo,'restored':restored,'resize':resized,'intentional':deliberate,'final':final},indent=2))
  print('ALL FLAT PHOTO ZOOM CHECKS PASSED',flush=True);page.close();b.close()
finally:s.shutdown();s.server_close()
