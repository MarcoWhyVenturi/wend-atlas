"""Actual source-coast repair, exact raster delta, and real browser regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
from collections import deque
from hashlib import sha256
import json,sys,os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
ROOT=Path(__file__).resolve().parents[1];M=ROOT/'public/map/3d'
p=json.loads((M/'relief-v17-provenance.json').read_text(encoding='utf8'))
old=Image.open(M/'elevation-v3.png').convert('RGB');new=Image.open(M/'elevation-v4.png').convert('RGB')
r0=Image.open(M/'eroded-relief-v16.png').convert('RGB');r1=Image.open(M/'eroded-relief-v17.png').convert('RGB')
g0=Image.open(M/'geography-v3.png').convert('RGB');g1=Image.open(M/'geography-v4.png').convert('RGB');w,h=old.size;fw,fh=r0.size
terrain=Image.open(M.parent/'terrain.webp').convert('RGB').resize((w,h),Image.Resampling.BOX)
a,b,ratio=p['sourceColorThreshold'];D=((1,0),(-1,0),(0,1),(0,-1))
def verified(q):
 r,g,b0=terrain.getpixel(q);return r>=a and g>=b and b0>=r*ratio
candidates={(x,y) for x in range(544,598) for y in range(105,154) if old.getpixel((x,y))[1]<=190 and verified((x,y))}
seed=tuple(p['componentSeed']);assert seed in candidates
cells={seed};queue=deque([seed])
while queue:
 x,y=queue.popleft()
 for dx,dy in D:
  q=(x+dx,y+dy)
  if q in candidates and q not in cells:cells.add(q);queue.append(q)
assert len(cells)==443
cells.update(tuple(q) for q in p['isolatedRimCells'])
native={(i%w,i//w) for i,(x,y) in enumerate(zip(old.get_flattened_data(),new.get_flattened_data())) if x!=y}
assert native==cells and len(cells)==449 and all(verified(q) and new.getpixel(q)[1]==255 for q in cells)
# Author-painted bay, north sea channel, offshore water retain original values.
water=[(566,125),(567,126),(580,111),(586,113),(551,122)]
for q in water:assert new.getpixel(q)==old.getpixel(q) and new.getpixel(q)[1]<65 and not verified(q)
near=lambda x,y:(round(x*(w-1)/(fw-1)),round(y*(h-1)/(fh-1)))
fine={(i%fw,i//fw) for i,(x,y) in enumerate(zip(r0.get_flattened_data(),r1.get_flattened_data())) if x!=y}
assert len(fine)==1796 and all(near(*q) in cells and r1.getpixel(q)[2]==255 for q in fine)
height=lambda q:(r1.getpixel(q)[0]*256+r1.getpixel(q)[1])/65535*4.5
assert .024<=min(map(height,fine))<.03 and .10<max(map(height,fine))<.11
assert all(x[0]==y[0] and x[2]==y[2] and (x==y or near(i%fw,i//fw) in cells) for i,(x,y) in enumerate(zip(g0.get_flattened_data(),g1.get_flattened_data())))
for path,key in [(M.parent/'original.webp','sourceMapSha256'),(M.parent/'terrain.webp','terrainSha256'),(M.parent/'roads.png','roadSha256')]:assert sha256(path.read_bytes()).hexdigest()==p[key]
print('PASS: 449 source-verified dry cells, 1796 gentle-relief cells, exact old water bays, unchanged red/blue geography channels and source files',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-karve-mask'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args);page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda q:errors.append(f'{q.status}: {q.url}') if q.status>=400 and 'favicon' not in q.url else None)
  targets=[('snowfield',(568,116),'plains'),('peninsula',(576,125),'plains'),('west-bay',(566,125),'sea'),('north-channel',(580,111),'sea')]
  for name,(x,y),region in targets:
   page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x/(w-1)},{y/(h-1)},36&angle=1.01,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');world=page.locator('.wend-world-render')
   page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.fineTerrainTiles)>0")
   assert world.get_attribute('data-region')==region,(name,world.get_attribute('data-region'))
   assert road_projection_matches(world) and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-water-anchored-settlements')=='0'
   page.screenshot(path=str(out/(name+'.png')));print('PASS actual browser:',name,region,flush=True)
  assert not errors,errors;b.close()
finally:server.shutdown();server.server_close()
