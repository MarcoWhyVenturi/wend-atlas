"""Native Kerrot source capital, source-mask and actual browser travel regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,math,os,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1];m=root/'public/map'
label=next(a for a in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if a['id']=='psd-132')
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-132']
assert label['xy']==[.7351571594877765,.6309788654060067] and glyph==[.727295,.605693,.016113,.026132]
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


d=json.loads(subprocess.check_output(['node','scripts/check-kerrot-placement.mjs','--json'],cwd=root,encoding='utf8'))
outline=d['outline'];dx,dz=d['shift']
def inside(x,z):return all((c-a)*(z-b)-(e-b)*(x-a)>=-1e-6 for (a,b),(c,e) in zip(outline,outline[1:]+outline[:1]))
points=set(tuple(round(k,6) for k in p) for p in d['city']['ps']);projected={(a,c) for a,b,c in points}
assert all(mask(a,c)==(True,True,0) and inside(a,c) for a,c in projected)
foundation=[(i/200,j/200) for i in range(-152,10) for j in range(-64,132) if inside(i/200,j/200)]
assert all(mask(*p)==(True,True,0) for p in foundation)
a=d['approach'];walk=[(a['start']+(a['end']-a['start'])*i/100,a['z']+(j/10-1)*a['half']) for i in range(101) for j in range(21)]
assert all(mask(*p,0)[:2]==(True,True) and mask(*p,0)[2]<195 for p in walk)
assert max(mask(*p,0)[2] for p in walk)>30
# Every foundation mesh vertex and triangle remains clear of the river
# and original road core; the dry polygon includes all city projections.
surface=d['surface']['ps'];bad=[]
for i in range(0,len(surface),3):
 p,q,r0=surface[i:i+3]
 n=max(1,min(12,math.ceil(max(math.hypot(p[0]-q[0],p[2]-q[2]),math.hypot(p[0]-r0[0],p[2]-r0[2]),math.hypot(q[0]-r0[0],q[2]-r0[2]))/.018)))
 for u in range(n+1):
  for v in range(n-u+1):
   t=u/n;w=v/n;xx=p[0]*(1-t-w)+q[0]*t+r0[0]*w;zz=p[2]*(1-t-w)+q[2]*t+r0[2]*w
   mm=mask(xx,zz,0)
   if mm[:2]!=(True,True) or mm[2]>=195:bad.append((xx,zz,mm))
assert not bad,('terrain foundation crosses route/water',bad[:10])
print('PASS:',len(projected),'city projections,',len(foundation),'dry foundation and',len(walk),'road shoulder probes',flush=True)

if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-kerrot-placement'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=1.01,-.42&entry=psd-132&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-132]');marker.wait_for(state='visible');world=page.locator('.wend-world-render')
  page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-132]').dataset.modelNativeFit==='kerrot-glyph'")
  assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
  assert marker.get_attribute('data-model-scale')=='1.00000' and marker.get_attribute('data-model-map-archetype')=='kerrot-river-market'
  assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),[x,y])) and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
  assert 0<float(marker.get_attribute('data-model-terrace-max-exposed'))<.4
  levels=json.loads(marker.get_attribute('data-model-district-levels'));assert set(levels)=={'market','west','south'} and len(set(levels.values()))==3 and levels['market']>levels['west'] and levels['market']>levels['south']
  assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-visual-anchor')),[x+dx/W,y+dz/H]))
  assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0'
  assert world.get_attribute('data-field-plots')=='50' and world.get_attribute('data-local-field-suppression-extra')=='15' and json.loads(world.get_attribute('data-local-field-suppression-core-ids'))==['psd-137','psd-151','psd-153','psd-155','psd-155','psd-158','psd-160','psd-161','psd-162','psd-162','psd-162','psd-168','psd-179','psd-180','psd-181']
  print('district levels',levels,flush=True)
  page.screenshot(path=str(out/'psd-132-native.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
  print('studio',canvas.evaluate('e=>({...e.dataset})'),flush=True)
  assert canvas.get_attribute('data-archetype')=='walled-market' and int(canvas.get_attribute('data-triangles'))==47979
  page.screenshot(path=str(out/'psd-132-studio.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
  page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label['xy'])
  page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y]);assert marker.get_attribute('data-model-native-fit')=='kerrot-glyph'
  assert not errors,errors;print('PASS: actual native Kerrot, original studio, exact road and 2D/3D travel',flush=True);browser.close()
finally:server.shutdown();server.server_close()
