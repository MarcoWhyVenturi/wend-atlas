"""Exact source-local winter mask repair and actual browser biome regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
from collections import deque
import json, os, sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
ROOT=Path(__file__).resolve().parents[1];M=ROOT/'public/map/3d'
old=Image.open(M/'elevation-v2.png').convert('RGB');new=Image.open(M/'elevation-v3.png').convert('RGB');r0=Image.open(M/'eroded-relief-v15.png').convert('RGB');r1=Image.open(M/'eroded-relief-v16.png').convert('RGB');g0=Image.open(M/'geography-v2.png').convert('RGB');g1=Image.open(M/'geography-v3.png').convert('RGB');w,h=old.size;fw,fh=r0.size
prov=json.loads((M/'relief-v16-provenance.json').read_text(encoding='utf8'))
D=((1,0),(-1,0),(0,1),(0,-1))
def component(seed):
 p=tuple(seed);assert old.getpixel(p)[1]<=190
 q=deque([p]);seen={p}
 while q:
  x,y=q.popleft()
  for dx,dy in D:
   p=x+dx,y+dy
   if 0<=p[0]<w and 0<=p[1]<h and p not in seen and old.getpixel(p)[1]<=190:seen.add(p);q.append(p)
 return seen
cells=set();targets=[]
for c in prov['patches']:
 patch=component(c['seed']);assert len(patch)==c['nativeCells'] and not patch&cells;cells.update(patch);forest=c['forestGuideRestored']
 assert all(new.getpixel(p)[1]>190 and (new.getpixel(p)[2]>=105)==forest for p in patch)
 x,y=min(patch,key=lambda p:abs(p[0]-sum(z[0] for z in patch)/len(patch))+abs(p[1]-sum(z[1] for z in patch)/len(patch)))
 targets.append((c['id'],x/(w-1),y/(h-1),'forest' if forest else 'plains'))
assert len(cells)==371
native={(i%w,i//w) for i,(a,b) in enumerate(zip(old.get_flattened_data(),new.get_flattened_data())) if a!=b};assert native==cells
near=lambda i:(round((i%fw)*(w-1)/(fw-1)),round((i//fw)*(h-1)/(fh-1)))
fine=[i for i,(a,b) in enumerate(zip(r0.get_flattened_data(),r1.get_flattened_data())) if a!=b];assert len(fine)==1484 and all(near(i) in cells for i in fine)
geo=[(i,a,b) for i,(a,b) in enumerate(zip(g0.get_flattened_data(),g1.get_flattened_data())) if a!=b];assert all(near(i) in cells and a[0]==b[0] and a[2]==b[2] for i,a,b in geo)
# Explicit original true-lake components remain untouched (not just total counts).
for seed,count in [((712, 339), 1914), ((994, 440), 1095), ((968, 285), 690), ((529, 350), 430), ((194, 454), 370)]:
 lake=component(seed);assert len(lake)==count and all(old.getpixel(p)==new.getpixel(p) for p in lake)
print('PASS: 371 exact native cells, 1484 detailed cells; 331 forest cells, unchanged water/river outside the five source-proved patches and five genuine lakes.',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start()
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-staver-mask'));out.mkdir(parents=True,exist_ok=True)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args);page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and not r.url.endswith('favicon.ico') else None)
  for id,x,y,region in targets+[('real-lake',.56,.57,'sea')]:
   page.goto(f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=1.01,-.42&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');world=page.locator('.wend-world-render');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.fineTerrainTiles)>0")
   assert world.get_attribute('data-region')==region,(id,region,world.get_attribute('data-region'))
   assert road_projection_matches(world) and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-water-anchored-settlements')=='0'
   if region=='forest':assert int(world.get_attribute('data-near-trees'))>0
   page.screenshot(path=str(out/(id+'.png')));print('PASS:',id,region,flush=True)
  assert not errors,errors;print('PASS: all five actual browser biomes and genuine lake retained',flush=True);b.close()
finally:s.shutdown();s.server_close()
