"""Actual 2D cartography regression. Run against built dist.
Default is headless no-WebGL 2D fallback; WEND_HARDWARE=1 checks real WebGL
2D on the user's renderer (does not render any 3D views)."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
from PIL import Image
import json,os
from collections import deque
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS',ROOT/'art-proof'/'flat-quality'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=None
url=os.getenv('WEND_TEST_BASE')
if not url:
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{s.server_port}/'
url=url.rstrip('/')+'/'
hardware=os.getenv('WEND_HARDWARE')=='1'
args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio']
args+=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer'] if hardware else ['--disable-webgl','--disable-gpu']
exe={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
mask=Image.open(ROOT/'public/map/3d/elevation-v4.png').convert('RGBA')
# Verify the real connected lake, not just any blue pixel nearby.
lake_entry=next(e for e in json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf-8'))['labels'] if e['id']=='author-export-60')
lake_anchor=(round(lake_entry['xy'][0]*(mask.width-1)),round(lake_entry['xy'][1]*(mask.height-1)))
assert mask.getpixel(lake_anchor)[1]<=190
lake_pixels={lake_anchor};queue=deque([lake_anchor])
while queue:
 x,y=queue.popleft()
 for nx,ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
  if 0<=nx<mask.width and 0<=ny<mask.height and (nx,ny) not in lake_pixels and mask.getpixel((nx,ny))[1]<=190:
   lake_pixels.add((nx,ny));queue.append((nx,ny))
assert 100<len(lake_pixels)<10000
def overlaps(a,b):return a['l']<b['r'] and a['r']>b['l'] and a['t']<b['b'] and a['b']>b['t']
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=args,**exe)
 configs=[('uk',1920,1080,1),('en',1440,900,1),('ru',1440,900,2),('uk',390,844,3),('uk',3840,2160,1)]
 if hardware:configs=configs[:2]
 for lang,w,h,ratio in configs:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=ratio,reduced_motion='reduce');page.set_default_timeout(60000)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+f'?mode=2d&lang={lang}&view=.585,.56,14&entry=psd-143',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000);page.wait_for_function("document.querySelector('.wend-world-render')?.dataset.flatLabelRenderer==='collision-aware-screen'");page.wait_for_function("document.querySelector('#zoomIn')?.disabled===true",timeout=30000);page.wait_for_timeout(400)
  root=page.locator('.wend-world-render');stretch=float(root.get_attribute('data-flat-raster-stretch'))
  labels=json.loads(root.get_attribute('data-flat-label-boxes'));obstacles=json.loads(root.get_attribute('data-flat-label-obstacles'))
  assert all(not overlaps(a,c) for i,a in enumerate(labels) for c in labels[i+1:]),labels
  assert all(not overlaps(a,c) for a in labels for c in obstacles),labels
  assert stretch<=.971,(lang,w,h,ratio,stretch)
  actual={l['id']:l for l in labels};assert 'psd-143' in actual,(lang,w,h,ratio,actual)
  if w>=1440:
   assert 'author-export-60' in actual,(lang,w,h,ratio,actual)
   if lang=='ru' and ratio==2:assert 'psd-142' in actual,(lang,w,h,ratio,'Hidden Ponds displaced, not lost',actual)
   # On the real DOM renderer, verify the placed lake title's centre remains
   # on the original water by mapping the measured viewport box to source.
   if not hardware:
    rect=page.locator('img[src$="map/terrain.webp"]').bounding_box();base=root.bounding_box();lake=actual['author-export-60']
    if rect:
     nx=((lake['l']+lake['r'])/2+base['x']-rect['x'])/rect['width'];ny=((lake['t']+lake['b'])/2+base['y']-rect['y'])/rect['height']
     assert 0<=nx<=1 and 0<=ny<=1 and (round(nx*(mask.width-1)),round(ny*(mask.height-1))) in lake_pixels,(lang,nx,ny)
  assert page.locator('#zoomIn').is_disabled(),(lang,w,h,ratio)
  page.screenshot(path=str(OUT/f'{lang}-{w}-{ratio}-nafaret.png'))
  print('PASS',lang,w,h,'DPR',ratio,'max zoom',root.get_attribute('data-max-zoom'),'stretch',stretch,'labels',len(labels),'protected areas',len(obstacles),flush=True)
  assert not errors,errors;page.close()
 b.close()
if s:s.server_close()
