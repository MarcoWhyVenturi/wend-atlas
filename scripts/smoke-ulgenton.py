"""Ulgenton's exact native city, open-water piers, source mask and travel."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,math,os,re,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1];m=root/'public/map'
label=next(a for a in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if a['id']=='psd-182')
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-182']
assert label['xy']==[.1522118742724098,.6443270300333704] and glyph==[.143555,.615959,.015625,.027065]
x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2;W,H=120,120*2411/4608
layer=next(l for l in json.loads((m/'layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (layer['x'],layer['y'],layer['width'],layer['height'])==(690,479,3349,1507)
elevation=Image.open(m/'3d/elevation.png').convert('RGBA');geo=Image.open(m/'3d/geography.png').convert('RGBA');roads=Image.open(m/'roads.png').convert('RGBA')
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def land(xx,yy):return 0<=xx<=1 and 0<=yy<=1 and pix(elevation,xx,yy)[1]>190
def dry(lx,lz):return land(x+lx/W,y+lz/H)
def mask(lx,lz,margin=2):
 xx=x+lx/W;yy=y+lz/H;u,v=round(xx*4608-layer['x']),round(yy*2411-layer['y'])
 return (land(xx,yy),pix(geo,xx,yy)[0]==0,max(roads.getpixel((u+i,v+j))[3] for i in range(-margin,margin+1) for j in range(-margin,margin+1)))
d=json.loads(subprocess.check_output(['node','scripts/check-ulgenton-geometry.mjs','--json'],cwd=root,encoding='utf8'))
points=set(tuple(round(k,6) for k in p) for p in d['points']);assert all(mask(a,c)==(True,True,0) for a,b,c in points)
outline=d['outline'];xs,zs=zip(*outline);a,b,c,e=min(xs),max(xs),min(zs),max(zs);count=0
for i in range(121):
 for j in range(121):
  xx=a+(b-a)*i/120;zz=c+(e-c)*j/120
  if all((u-a0)*(zz-b0)-(v-b0)*(xx-a0)>=-1e-9 for (a0,b0),(u,v) in zip(outline,outline[1:]+outline[:1])):
   assert mask(xx,zz)==(True,True,0);count+=1
print('PASS:',len(points),'actual vertices and',count,'dry core probes',flush=True)
a=d['approach']
for i in range(101):
 for j in range(51):
  xx=a['x']+a['half']*(2*i/100-1);zz=a['start']+(a['end']-a['start'])*j/50;k=mask(xx,zz,0);assert k[0] and k[1] and k[2]<195
print('PASS: 5151 road-mouth probes',flush=True)
walk=d['quayWalk'];pts=walk['points']
for (a,b),(c,e) in zip(pts,pts[1:]):
 dx,dz=c-a,e-b;length=math.hypot(dx,dz)
 for i in range(101):
  for j in range(51):
   w=(2*j/50-1)*walk['half'];xx=a+dx*i/100+w*dz/length;zz=b+dz*i/100-w*dx/length;assert mask(xx,zz)==(True,True,0)
for j in range(120):
 xx=pts[1][0]+math.cos(j*math.tau/120)*walk['half']*1.15;zz=pts[1][1]+math.sin(j*math.tau/120)*walk['half']*1.15;assert mask(xx,zz)==(True,True,0)
print('PASS: 10302 dry quay stair probes and 120 bend perimeter probes',flush=True)
assert d['bearing']==270
launches=[];rect=[]
for slot in [-.34,0,.34]:
 r=.06;last=0
 while dry(-r,slot) and r<3.2:last=r;r+=.055
 lo,hi=last,r
 for j in range(7):
  q=(lo+hi)/2
  if dry(-q,slot):lo=q
  else:hi=q
 r=(lo+hi)/2
 for off in [-.095,0,.095]:
  assert dry(-r+.11,slot+off) and not dry(-r-.48,slot+off)
 launches.append((slot,r-.135));rect.append((-r-.54,-r+.15,slot-.14,slot+.14))
for (a,b),(c,e) in zip(launches,launches[1:]):
 dx,dz=c-a,e-b;length=math.hypot(dx,dz)
 for i in range(101):
  for j in range(21):
   w=(2*j/20-1)*.035;lx=a+dx*i/100+w*dz/length;lz=b+dz*i/100-w*dx/length;assert dry(-lz,lx)
print('PASS: three pier launch widths dry and deck ends wet; 4242 dry waterfront strip probes',flush=True)
# Re-evaluate the existing ship-center paths, not a fabricated substitute.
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
   for dx in range(-3,4):
    xx=cx0+dx*.009;yy=cy0+dy*.014
    if pathOK(xx,yy,.006,.009):cx,cy,rx,ry=xx,yy,.006,.009;found=True;break
  if not found:continue
 paths+=1
 for j in range(1440):
  a=j*math.tau/1440;xx=(cx+math.cos(a)*rx-x)*W;zz=(cy+math.sin(a)*ry-y)*H
  for xmin,xmax,zmin,zmax in rect:minimum=min(minimum,math.hypot(max(xmin-xx,0,xx-xmax),max(zmin-zz,0,zz-zmax)))
assert minimum>1.0
print('PASS:',paths,'existing routes,',paths*1440,'ship-center probes; nearest center to quay',round(minimum,3),'world units',flush=True)
if '--static-only' in sys.argv:sys.exit(0)

from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-ulgenton'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=.65,-.42&entry=psd-182&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-182]');marker.wait_for(state='visible');page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-182]')?.dataset.modelTerrace==='native-terrain'")
  assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
  assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),[x,y])) and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
  world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0' and world.get_attribute('data-field-plots')=='50'
  page.wait_for_function("document.querySelector('.wend-world-render').dataset.honarPiers==='3'&&document.querySelector('.wend-world-render').dataset.honarPierWalks==='2'")
  page.screenshot(path=str(out/'psd-182-native.png'))
  page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
  assert canvas.get_attribute('data-archetype')=='ulgenton-coastal-ward' and int(canvas.get_attribute('data-triangles'))==d['tris']
  style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}')
  canvas.screenshot(path=str(out/'psd-182-studio.png'));style.evaluate('e=>e.remove()');page.keyboard.press('Escape');dialog.wait_for(state='hidden')
  def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
  page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label['xy'])
  page.wait_for_function("document.querySelector('.wend-world-render').dataset.honarPiers==='0'&&document.querySelector('.wend-world-render').dataset.honarPierWalks==='0'")
  page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y])
  assert not errors,errors;print('PASS: actual Ulgenton native city, three west-coast piers, two connected walkways, inspector geometry and 2D/3D Travel',flush=True);browser.close()
finally:
 server.shutdown();server.server_close()
