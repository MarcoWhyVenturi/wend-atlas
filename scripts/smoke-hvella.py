"""Hvella: source-road-clear shaded courts, northern quays, and actual 2D/3D travel."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,math,os,re,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1];m=root/'public/map'
label=next(a for a in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if a['id']=='psd-180')
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-180']
assert label['xy']==[.2179860302677532,.6977196885428254] and glyph==[.209961,.672888,.016113,.025198]
x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2;W,H=120,120*2411/4608
layer=next(l for l in json.loads((m/'layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (layer['x'],layer['y'],layer['width'],layer['height'])==(690,479,3349,1507)
landmap=Image.open(m/'3d/elevation.png').convert('RGBA');geo=Image.open(m/'3d/geography.png').convert('RGBA');roads=Image.open(m/'roads.png').convert('RGBA');rel=Image.open(m/'3d/eroded-relief-v14.png').convert('RGBA')
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def land(xx,yy):return 0<=xx<=1 and 0<=yy<=1 and pix(landmap,xx,yy)[1]>190
def dry(lx,lz):return land(x+lx/W,y+lz/H)
def mask(lx,lz,margin=2):
 xx=x+lx/W;yy=y+lz/H;u,v=round(xx*4608-layer['x']),round(yy*2411-layer['y'])
 return (land(xx,yy),pix(geo,xx,yy)[0]==0,max(roads.getpixel((u+i,v+j))[3] for i in range(-margin,margin+1) for j in range(-margin,margin+1)))
def elevation(lx,lz):
 xx=(x+lx/W)*(rel.width-1); yy=(y+lz/H)*(rel.height-1); ix,iy=math.floor(xx),math.floor(yy);u,v=xx-ix,yy-iy
 def z(a,b):
  r,g,*_=rel.getpixel((a,b));return (r*256+g)/65535*4.5
 return (1-v)*((1-u)*z(ix,iy)+u*z(ix+1,iy))+v*((1-u)*z(ix,iy+1)+u*z(ix+1,iy+1))
d=json.loads(subprocess.check_output(['node','scripts/check-hvella-geometry.mjs','--json'],cwd=root,encoding='utf8'));s=d['scale']
points=set(tuple(round(k,6) for k in p) for q in d['parts'] for p in q['points'])
assert all(mask(a,c)==(True,True,0) for a,b,c in points)
levels={};probes=0
for q in d['parts']:
 a=q['d'];heights=[]
 for i in range(101):
  for j in range(101):
   xx=(a['x']+a['w']*(i/100-.5))*s;zz=(a['z']+a['d']*(j/100-.5))*s
   heights.append(elevation(xx,zz));assert mask(xx,zz)==(True,True,0);probes+=1
 levels[a['id']]=max(heights)+.01;assert max(heights)-min(heights)<.19
print('PASS:',len(points),'actual vertices and',probes,'dry terrace probes, central road clear',flush=True)
a=d['approach']
for i in range(101):
 for j in range(51):
  xx=a['x']+a['half']*(2*i/100-1);zz=a['start']+(a['end']-a['start'])*j/50;m0=mask(xx,zz,0);assert m0[0] and m0[1] and m0[2]<195
print('PASS: 5151 source-road shoulder probes',flush=True)
count=0
for k in ('wardWalk','quayWalk'):
 walk=d[k];pts=walk['points']
 for (a,b),(c,e) in zip(pts,pts[1:]):
  dx,dz=c-a,e-b;length=math.hypot(dx,dz)
  for i in range(101):
   for j in range(51):
    w=(2*j/50-1)*walk['half'];xx=a+dx*i/100+w*dz/length;zz=b+dz*i/100-w*dx/length;assert mask(xx,zz)==(True,True,0);count+=1
 for a,b in pts[1:-1]:
  for j in range(120):
   xx=a+math.cos(j*math.tau/120)*walk['half']*1.12;zz=b+math.sin(j*math.tau/120)*walk['half']*1.12;assert mask(xx,zz)==(True,True,0);count+=1
print('PASS:',count,'dry inter-ward and quay stair probes',flush=True)
assert d['bearing']==185 and d['quayLength']==.27
angle=math.radians(d['bearing']);dx,dz=math.sin(angle),math.cos(angle);tx,tz=math.cos(angle),-math.sin(angle)
def world(a,b):return a*tx+b*dx,a*tz+b*dz
launches=[];rect=[]
for slot in [-.19,.19]:
 r=.06;last=0
 while dry(*world(slot,r)) and r<3.2:last=r;r+=.055
 lo,hi=last,r
 for j in range(7):
  q=(lo+hi)/2
  if dry(*world(slot,q)):lo=q
  else:hi=q
 r=(lo+hi)/2
 for off in [-.075,0,.075]:assert dry(*world(slot+off,r-.11)) and not dry(*world(slot+off,r+d['quayLength']-.04))
 launches.append((slot,r-.135));rect.append((slot-.12,slot+.12,r-.15,r+d['quayLength']))
for (a,b),(c,e) in zip(launches,launches[1:]):
 sx,sz=c-a,e-b;length=math.hypot(sx,sz)
 for i in range(101):
  for j in range(21):
   w=(2*j/20-1)*.035;lx=a+sx*i/100+w*sz/length;lz=b+sz*i/100-w*sx/length;assert dry(*world(lx,lz))
print('PASS: two dry launch widths, wet deck ends, 2121 dry waterfront strip probes',flush=True)
source=(root/'src/scene.ts').read_text(encoding='utf8');centers=json.loads(re.sub(r'(?<!\d)\.(\d)',r'0.\1',re.search(r'const shipCenters=(\[\[.*?\]\])',source).group(1)))
def pathOK(cx,cy,rx,ry):
 return all(.012<=cx+math.cos(n*math.tau/56)*rx<=.988 and .012<=cy+math.sin(n*math.tau/56)*ry<=.988 and not land(cx+math.cos(n*math.tau/56)*rx,cy+math.sin(n*math.tau/56)*ry) for n in range(56))
minimum=99;paths=0
for i,(cx0,cy0) in enumerate(centers):
 cx,cy=cx0,cy0;rx=.010+(i%4)*.003;ry=rx*1.35
 for step in range(7):
  if pathOK(cx,cy,rx,ry):break
  rx*=.72;ry*=.72
 if not pathOK(cx,cy,rx,ry):
  found=False
  for dy in range(-3,4):
   if found:break
   for dx0 in range(-3,4):
    xx=cx0+dx0*.009;yy=cy0+dy*.014
    if pathOK(xx,yy,.006,.009):cx,cy,rx,ry=xx,yy,.006,.009;found=True;break
  if not found:continue
 paths+=1
 for j in range(1440):
  a=j*math.tau/1440;xx=(cx+math.cos(a)*rx-x)*W;zz=(cy+math.sin(a)*ry-y)*H
  lx=xx*tx+zz*tz;lz=xx*dx+zz*dz
  for x0,x1,z0,z1 in rect:minimum=min(minimum,math.hypot(max(x0-lx,0,lx-x1),max(z0-lz,0,lz-z1)))
assert minimum>.60
print('PASS:',paths,'existing routes,',paths*1440,'ship-center probes; minimum quay clearance',round(minimum,3),flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-hvella'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=.65,-.42&entry=psd-180&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-180]');marker.wait_for(state='visible');page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-180]')?.dataset.modelDistrictGround==='native-terraces'")
  actual=json.loads(marker.get_attribute('data-model-district-levels'));assert set(actual)==set(levels) and all(abs(actual[i]-levels[i])<.008 for i in actual),(actual,levels)
  assert 0<float(marker.get_attribute('data-model-terrace-max-exposed'))<.19
  assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
  assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),[x,y])) and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
  world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0' and world.get_attribute('data-field-plots')=='50' and world.get_attribute('data-local-field-suppression-extra')=='15' and json.loads(world.get_attribute('data-local-field-suppression-core-ids'))==['psd-137','psd-151','psd-153','psd-155','psd-155','psd-158','psd-160','psd-161','psd-162','psd-162','psd-162','psd-168','psd-179','psd-180','psd-181']
  page.wait_for_function("document.querySelector('.wend-world-render').dataset.honarPiers==='2'&&document.querySelector('.wend-world-render').dataset.honarPierWalks==='1'")
  page.screenshot(path=str(out/'psd-180-native.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
  assert canvas.get_attribute('data-archetype')=='hvella-terraced-courts' and int(canvas.get_attribute('data-triangles'))==d['all']['tris']
  style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}')
  canvas.screenshot(path=str(out/'psd-180-studio.png'));style.evaluate('e=>e.remove()');page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
  page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label['xy']);page.wait_for_function("document.querySelector('.wend-world-render').dataset.honarPiers==='0'&&document.querySelector('.wend-world-render').dataset.honarPierWalks==='0'")
  page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y]);assert json.loads(marker.get_attribute('data-model-district-levels'))==actual
  assert not errors,errors;print('PASS: actual two terrace levels',actual,'clear source road, two piers/one link, studio geometry and 2D/3D Travel',flush=True);browser.close()
finally:
 server.shutdown();server.server_close()
