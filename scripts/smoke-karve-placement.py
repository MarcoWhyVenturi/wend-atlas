"""Native Karve source capital, source-mask and actual browser travel regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,math,os,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1];m=root/'public/map'
label=next(a for a in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if a['id']=='psd-173')
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-173']
assert label['xy']==[.4770081490104773,.2260845383759733] and glyph==[.462646,.182921,.029297,.043397]
x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2;W,H=120,120*2411/4608
layer=next(l for l in json.loads((m/'layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (layer['x'],layer['y'],layer['width'],layer['height'])==(690,479,3349,1507)
land=Image.open(m/'3d/elevation-v4.png').convert('RGBA');geo=Image.open(m/'3d/geography-v4.png').convert('RGBA');roads=Image.open(m/'roads.png').convert('RGBA');rel=Image.open(m/'3d/eroded-relief-v17.png').convert('RGBA')
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def mask(lx,lz,margin=2):
 xx=x+lx/W;yy=y+lz/H;u,v=round(xx*4608-layer['x']),round(yy*2411-layer['y'])
 return (pix(land,xx,yy)[1]>190,pix(geo,xx,yy)[0]==0,max(roads.getpixel((u+i,v+j))[3] for i in range(-margin,margin+1) for j in range(-margin,margin+1)))
def elevation(lx,lz):
 xx=(x+lx/W)*(rel.width-1); yy=(y+lz/H)*(rel.height-1); ix,iy=math.floor(xx),math.floor(yy);u,v=xx-ix,yy-iy
 def z(a,b):
  r,g,*_=rel.getpixel((a,b));return (r*256+g)/65535*4.5
 return (1-v)*((1-u)*z(ix,iy)+u*z(ix+1,iy))+v*((1-u)*z(ix,iy+1)+u*z(ix+1,iy+1))

d=json.loads(subprocess.check_output(['node','scripts/check-karve-placement.mjs','--json'],cwd=root,encoding='utf8'))
outline=d['outline'];scale=d['scale'];dx,dz=d['shift']
def inside(x,z):return all((c-a)*(z-b)-(e-b)*(x-a)>=-1e-6 for (a,b),(c,e) in zip(outline,outline[1:]+outline[:1]))
points=set(tuple(round(k,6) for k in p) for p in d['after']['ps']);projected={(a,c) for a,b,c in points}
assert all(mask(a,c)==(True,True,0) and inside(a,c) for a,c in projected)
import struct,hashlib
f=m/'3d/landmarks/karve-winter-hall.glb';blob=f.read_bytes();jslen=struct.unpack_from('<I',blob,12)[0];g=json.loads(blob[20:20+jslen]);data=blob[28+jslen:]
assert all(not any(k in n for k in ['translation','rotation','scale','matrix']) for n in g['nodes'])
manifest=json.loads((m/'3d/landmarks/karve-winter-hall-manifest.json').read_text(encoding='utf8'));assert hashlib.sha256(blob).hexdigest()==manifest['sha256']
hall=set()
for mesh in g['meshes']:
 for pr in mesh['primitives']:
  a=g['accessors'][pr['attributes']['POSITION']];v=g['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3';start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12)
  for i in range(a['count']):
   xx,yy,zz=struct.unpack_from('<fff',data,start+i*stride);hall.add((xx*.96*1.48*scale+dx,(zz-.31)*.96*1.48*scale+dz))
assert all(mask(*p)==(True,True,0) and inside(*p) for p in hall)
foundation=[(i/200,j/200) for i in range(-31,210) for j in range(-166,56) if inside(i/200,j/200)]
assert all(mask(*p)==(True,True,0) for p in foundation)
a=d['approach'];walk=[(a['x']+(2*i/100-1)*a['half'],a['start']+(a['end']-a['start'])*j/100) for i in range(101) for j in range(101)]
assert all(mask(*p,0)[:2]==(True,True) and mask(*p,0)[2]<195 for p in walk)
assert max(mask(*p,0)[2] for p in walk)>30
for name,points in d['after']['piers'].items():
 p={(round(x,5),round(z,5)) for x,y,z in points};edges=[q for q in p if q[0]<-.30];landing=[q for q in p if q[0]>-.105]
 assert edges and all(not mask(*q,0)[0] for q in edges),(name,edges)
 assert landing and all(mask(*q,0)[:2]==(True,True) for q in landing)
 print(name,'wet pier tip',len(edges),'dry landing',len(landing),flush=True)
assert min(p[1] for p in d['surface']['ps'])<=-.179, 'Missing submerged piling foundations'
for z in d['pierCenters']:
 for i in range(21):
  for j in range(21):
   x0=d['pierX']+(.10*(i/20-.5))*d['pierScale'];z0=z+(.16*(j/20-.5))*d['pierScale'];assert mask(x0,z0,0)[:2]==(True,True),('landing off dry bank',x0,z0)
print('PASS:',len(projected),'fallback core projections,',len(hall),'authored hall projections,',len(foundation),'dry foundation probes',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-karve-placement'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=.65,-.42&entry=psd-173&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-173]');marker.wait_for(state='visible');world=page.locator('.wend-world-render')
  page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureKarveHall==='1'&&document.querySelector('.wend-map-marker[data-id=psd-173]').dataset.modelNativeFit==='karve-glyph'")
  assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
  assert abs(float(marker.get_attribute('data-model-scale'))-.96*1.48*scale)<.00002
  assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),[x,y])) and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
  assert 0<float(marker.get_attribute('data-model-terrace-max-exposed'))<.35
  assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-visual-anchor')),[x+dx/W,y+dz/H]))
  assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0'
  assert world.get_attribute('data-field-plots')=='50' and world.get_attribute('data-local-field-suppression-extra')=='15' and json.loads(world.get_attribute('data-local-field-suppression-core-ids'))==['psd-137','psd-151','psd-153','psd-155','psd-155','psd-158','psd-160','psd-161','psd-162','psd-162','psd-162','psd-168','psd-179','psd-180','psd-181']
  page.screenshot(path=str(out/'psd-173-native.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
  print('studio',canvas.evaluate('e=>({...e.dataset})'),flush=True)
  assert canvas.get_attribute('data-archetype')=='karve-harbor' and canvas.get_attribute('data-signature-karve-hall')=='true' and canvas.get_attribute('data-fit-envelope') is not None and int(canvas.get_attribute('data-triangles'))==46354
  page.screenshot(path=str(out/'psd-173-authored-studio.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
  page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label['xy'])
  page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y]);assert marker.get_attribute('data-model-native-fit')=='karve-glyph'
  page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureKarveHall==='0'")
  for i in range(3):page.locator('#zoomIn').click();page.wait_for_timeout(250)
  page.wait_for_function("document.querySelector('.wend-world-render').dataset.signatureKarveHall==='1'");assert marker.get_attribute('data-model-native-fit')=='karve-glyph' and abs(float(marker.get_attribute('data-model-scale'))-.96*1.48*scale)<.00002
  assert not errors,errors;print('PASS: actual native capital with authored winter hall, unchanged studio, roads, and exact 2D/3D travel',flush=True);page.close()
  # A missing optional GLB must use the very same map-only registered fit.
  page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);page.route('**/karve-winter-hall.glb',lambda r:r.abort())
  page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=.65,-.42&entry=psd-173&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');marker=page.locator('.wend-map-marker[data-id=psd-173]');marker.wait_for(state='visible')
  assert marker.get_attribute('data-model-native-fit')=='karve-glyph' and abs(float(marker.get_attribute('data-model-scale'))-.96*1.48*scale)<.00002
  assert page.locator('.wend-world-render').get_attribute('data-signature-karve-hall')=='0'
  page.screenshot(path=str(out/'psd-173-fallback.png'));page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
  assert canvas.get_attribute('data-signature-karve-hall')=='false' and int(canvas.get_attribute('data-triangles'))==d['after']['tris']
  print('PASS: optional authored asset failure preserves exact registered fallback transform and original studio geometry',flush=True);browser.close()
finally:
 server.shutdown();server.server_close()
