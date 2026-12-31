"""Native Emaritt geometry, source-mask and actual browser travel regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,math,os,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1];m=root/'public/map'
label=next(a for a in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if a['id']=='psd-144')
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-144']
assert label['xy']==[.6024447031431898,.37486095661846497] and glyph==[.594238,.34951,.016113,.025665]
x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2;W,H=120,120*2411/4608
layer=next(l for l in json.loads((m/'layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (layer['x'],layer['y'],layer['width'],layer['height'])==(690,479,3349,1507)
land=Image.open(m/'3d/elevation.png').convert('RGBA');geo=Image.open(m/'3d/geography.png').convert('RGBA');roads=Image.open(m/'roads.png').convert('RGBA');rel=Image.open(m/'3d/eroded-relief-v14.png').convert('RGBA')
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def mask(lx,lz,margin=2):
 xx=x+lx/W;yy=y+lz/H;u,v=round(xx*4608-layer['x']),round(yy*2411-layer['y'])
 return (pix(land,xx,yy)[1]>190,pix(geo,xx,yy)[0]==0,max(roads.getpixel((u+i,v+j))[3] for i in range(-margin,margin+1) for j in range(-margin,margin+1)))
def elevation(lx,lz):
 xx=(x+lx/W)*(rel.width-1); yy=(y+lz/H)*(rel.height-1); ix,iy=math.floor(xx),math.floor(yy);u,v=xx-ix,yy-iy
 def z(a,b):
  r,g,*_=rel.getpixel((a,b));return (r*256+g)/65535*4.5
 return (1-v)*((1-u)*z(ix,iy)+u*z(ix+1,iy))+v*((1-u)*z(ix,iy+1)+u*z(ix+1,iy+1))
d=json.loads(subprocess.check_output(['node','scripts/check-emaritt-geometry.mjs','--json'],cwd=root,encoding='utf8'));s=d['scale']
points=set(tuple(round(k,6) for k in p) for p in d['all']['points'])
assert all(mask(a,c)==(True,True,0) for a,b,c in points)
levels={};probes=0
for q in d['parts']:
 a=q['d'];heights=[]
 for i in range(101):
  for j in range(101):
   xx=(a['x']+a['w']*(i/100-.5))*s;zz=(a['z']+a['d']*(j/100-.5))*s
   heights.append(elevation(xx,zz));assert mask(xx,zz)==(True,True,0);probes+=1
 levels[a['id']]=max(heights)+.01
 assert max(heights)-min(heights)<.22
print('PASS:',len(points),'actual vertices; ',probes,'dry road-clear foundation probes',flush=True)
a=d['approach']
for i in range(101):
 for j in range(51):
  xx=a['x']+a['half']*(2*i/100-1);zz=a['start']+(a['end']-a['start'])*j/50;k=mask(xx,zz,0);assert k[0] and k[1] and k[2]<195
for q in d['parts'][:2]:
 a=q['d'];yard=d['parts'][2]['d'];x0=a['x']*s;x1=d['stairs']['lowerX'][a['id']]*s;z0=(a['z']+a['d']/2)*s;z1=(yard['z']-yard['d']/2)*s;dx=x1-x0;dz=z1-z0;length=math.hypot(dx,dz);slope=math.degrees(math.atan2(levels[a['id']]-levels['yard'],length));assert slope<50
 for i in range(101):
  for j in range(51):
   side=2*j/50-1;xx=x0+dx*i/100+side*dz/length*d['stairs']['half'];zz=z0+dz*i/100-side*dx/length*d['stairs']['half'];assert mask(xx,zz)==(True,True,0)
 print('PASS:',a['id'],'diagonal stair',round(slope,2),'degrees, 5151 dry probes',flush=True)
print('PASS: 5151 entrance approach probes do not block source road core',flush=True)
if '--static-only' in sys.argv:sys.exit(0)

from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-emaritt'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=.65,-.42&entry=psd-144&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-144]');marker.wait_for(state='visible');page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-144]')?.dataset.modelDistrictGround==='native-terraces'")
  actual=json.loads(marker.get_attribute('data-model-district-levels'));assert set(actual)==set(levels) and all(abs(actual[i]-levels[i])<.008 for i in actual),(actual,levels)
  assert 0<float(marker.get_attribute('data-model-terrace-max-exposed'))<.23
  assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
  assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),[x,y])) and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
  world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0' and world.get_attribute('data-field-plots')=='60'
  page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtModuleBuildings)>0")
  page.screenshot(path=str(out/'psd-144-native.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
  assert canvas.get_attribute('data-archetype')=='emaritt-mining-town' and int(canvas.get_attribute('data-triangles'))==d['all']['tris']
  style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}')
  canvas.screenshot(path=str(out/'psd-144-studio.png'));style.evaluate('e=>e.remove()');page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
  page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label['xy'])
  page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y]);assert json.loads(marker.get_attribute('data-model-district-levels'))==actual
  assert not errors,errors;print('PASS: actual three distinct levels',actual,'native placement, roads, immutable studio geometry, and 2D/3D travel',flush=True);browser.close()
finally:
 server.shutdown();server.server_close()
