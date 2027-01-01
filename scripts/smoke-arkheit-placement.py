"""Exact source placement, supported piers and original Arkheit studio in real WebGL."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import math,json,subprocess,os,sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
root=Path(__file__).resolve().parents[1];m=root/'public/map'
g=json.loads((root/'src/settlement-glyphs.json').read_text())['psd-137']
assert g==[.397461,.629025,.029785,.041064]
x,y=g[0]+g[2]/2,g[1]+g[3]/2;W,H=120,120*2411/4608
label=next(e for e in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if e['id']=='psd-137')
assert label['xy']==[.41370779976717115,.6685205784204672]
land=Image.open(m/'3d/elevation-v4.png').convert('RGBA');geo=Image.open(m/'3d/geography-v4.png').convert('RGBA');roads=Image.open(m/'roads.png').convert('RGBA')
def mask(lx,lz,margin=0):
 xx=x+lx/W;yy=y+lz/H;u,v=round(xx*4608-690),round(yy*2411-479)
 dry=land.getpixel((round(xx*(land.width-1)),round(yy*(land.height-1))))[1]>190 and geo.getpixel((round(xx*(geo.width-1)),round(yy*(geo.height-1))))[0]==0
 return dry,max(roads.getpixel((u+i,v+j))[3] for i in range(-margin,margin+1) for j in range(-margin,margin+1))
data=json.loads(subprocess.check_output(['node','scripts/check-arkheit-placement.mjs','--json'],cwd=root,encoding='utf8'))
for d in data:
 for id in ['core','quay']:
  if d[id]:
   proj=set((round(a,6),round(c,6)) for a,b,c in d[id]['ps'])
   assert all(mask(*q,2)==(True,0) for q in proj),(id,d['authored'])
   print('PASS',d['authored'],id,len(proj),'dry projected vertices',flush=True)
for id in ['core','quay']:
 o=data[-1]['survey'][id]['outline']
 def inside(x,z):return all((c-a)*(z-b)-(e-b)*(x-a)>=-1e-6 for (a,b),(c,e) in zip(o,o[1:]+o[:1]))
 probes=[(i/200,j/200) for i in range(-440,0) for j in range(-180,181) if inside(i/200,j/200)]
 assert all(mask(*q,2)==(True,0) for q in probes),(id,'dry clear foundation')
 print('PASS',id,len(probes),'foundation probes',flush=True)
for p in data[-1]['piers']:
 proj=set((round(a,6),round(c,6)) for a,b,c in p['ps']);wet=sum(not mask(*q)[0] for q in proj)
 assert mask(*p['center'])==(True,0) and wet>len(proj)/2 and all(mask(*q)[1]<195 for q in proj)
 print('PASS',p['id'],'dry root, wet outer deck',wet,'of',len(proj),flush=True)
paths=[data[-1]['survey']['road'],data[-1]['survey']['quayLink'],*data[-1]['survey']['pierLinks']]
for k,path in enumerate(paths):
 pts=path['points'];half=path['half'];samples=[]
 for a,b in zip(pts,pts[1:]):
  dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy)
  for i in range(101):
   for j in range(-10,11):
    q=(a[0]+dx*i/100+j/10*dy/l*half,a[1]+dy*i/100-j/10*dx/l*half);samples.append(mask(*q))
 assert all(q[0] and q[1]<195 for q in samples),(k,'dry road shoulder',sum(not q[0] for q in samples))
 print('PASS path',k,len(samples),'dry probes',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-arkheit-native'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  url=f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x-.007},{y},36&angle=1.01,-.42&entry=psd-137&light=day'
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureArkheitGate==='1'")
  page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-137]')?.dataset.modelNativeFit==='arkheit-glyph'")
  marker=page.locator('.wend-map-marker[data-id=psd-137]');world=page.locator('.wend-world-render')
  assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
  assert json.loads(marker.get_attribute('data-model-anchor'))==[x,y] and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
  assert abs(float(marker.get_attribute('data-model-scale'))-.99456)<.00002
  assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0'
  assert world.get_attribute('data-field-plots')=='50' and world.get_attribute('data-local-field-suppression-extra')=='15' and json.loads(world.get_attribute('data-local-field-suppression-core-ids'))==['psd-137','psd-151','psd-153','psd-155','psd-155','psd-158','psd-160','psd-161','psd-162','psd-162','psd-162','psd-168','psd-179','psd-180','psd-181']
  page.wait_for_timeout(1500);print('FPS',world.get_attribute('data-render-fps'),flush=True);page.screenshot(path=str(out/'arkheit-native.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
  assert canvas.get_attribute('data-signature-arkheit-gate')=='true' and int(canvas.get_attribute('data-triangles'))==42118
  page.screenshot(path=str(out/'arkheit-studio.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
  page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label['xy'])
  page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y]);assert marker.get_attribute('data-model-native-fit')=='arkheit-glyph'
  assert not errors,errors;print('PASS actual staffed harbor, studio and native travel',flush=True);b.close()
finally:server.shutdown();server.server_close()
