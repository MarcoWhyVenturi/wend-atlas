"""Real strategic label regression: country names should not vanish behind
invisible regional anchors, or overlap each other or the map's controls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import os,json
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.getenv('WEND_QA_SCREENSHOTS',ROOT/'art-proof'/'strategic-labels'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=server.serve_forever,daemon=True).start()
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--mute-audio']
exe={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
def overlaps(a,b):return a[0]<b[0]+b[2] and a[0]+a[2]>b[0] and a[1]<b[1]+b[3] and a[1]+a[3]>b[1]
data=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=args,**exe);page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  for lang,angle,zoom,w,h,minimum in [('en','1.04,-.42',1.15,1440,900,13),('uk','1.04,-.42',1.15,1440,900,13),('ru','1.04,-.42',1.15,1440,900,13),('en','.8,-.1',1.25,1440,900,12),('uk','1.04,-.42',1.8,1440,900,10),('uk','1.04,-.42',1.15,390,844,2)]:
   page.set_viewport_size({'width':w,'height':h})
   page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang={lang}&view=.54,.50,{zoom}&angle={angle}&light=day',wait_until='domcontentloaded')
   page.locator('#sceneLoading').wait_for(state='hidden');page.wait_for_timeout(1500)
   row=page.evaluate("""()=>{const root=document.querySelector('.wend-world-render'),r=root.getBoundingClientRect(),box=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};const labels=[...root.querySelectorAll('.wend-map-marker:not([hidden])')].map(e=>({id:e.dataset.id,k:e.dataset.kind,label:box(e.querySelector('.wend-map-marker-name')),anchor:box(e)})).filter(e=>e.label[2]>0&&e.label[3]>0);return {labels,frame:[r.x,r.y,r.width,r.height],crests:Number(root.dataset.crests)}}""")
   countries=[e for e in row['labels'] if e['k']=='country-heraldry'];assert row['crests']==13 and len(countries)>=minimum,(lang,w,zoom,len(countries))
   assert not [(a['id'],c['id']) for i,a in enumerate(row['labels']) for c in row['labels'][i+1:] if overlaps(a['label'],c['label']) and (a['k']=='country-heraldry' or c['k']=='country-heraldry')],row
   name=f'{lang}-{w}-{zoom}-{angle.replace(",","_")}';page.screenshot(path=str(OUT/f'{name}.png'));data.append({'name':name,'countries':len(countries),**row});print('PASS',name,len(countries),'country names',flush=True)
   (OUT/'strategic-labels.json').write_text(json.dumps(data,indent=2))
  page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.flatLabelRenderer==='collision-aware-screen'")
  assert not errors,errors
  print('ALL STRATEGIC LABEL CHECKS PASSED',flush=True);b.close()
finally:server.shutdown();server.server_close()
