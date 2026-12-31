
from qa_road_projection import road_projection_matches
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from PIL import Image
import os,json,math,sys
root=Path(__file__).resolve().parents[1]
label=next(x for x in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if x['id']=='psd-157')
assert label['xy']==[.719441210710128,.8242491657397107] and label['kind']=='city'
anchor=label['xy'];land=Image.open(root/'public/map/3d/elevation.png').convert('RGBA')
geo=Image.open(root/'public/map/3d/geography.png').convert('RGBA')
roads=Image.open(root/'public/map/roads.png').convert('RGBA')
lay=next(l for l in json.loads((root/'public/map/layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (lay['x'],lay['y'],lay['width'],lay['height'])==(690,479,3349,1507)
relief=Image.open(root/'public/map/3d/eroded-relief-v14.png').convert('RGBA');W,H=120,120*2411/4608;scale=.87*1.34
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def z(x,y):
 u,v=x*(relief.width-1),y*(relief.height-1);i,j=int(u),int(v);a,b=u-i,v-j
 h=lambda k,l:(relief.getpixel((k,l))[0]*256+relief.getpixel((k,l))[1])*4.5/65535
 return (1-a)*(1-b)*h(i,j)+a*(1-b)*h(i+1,j)+(1-a)*b*h(i,j+1)+a*b*h(i+1,j+1)
assert pix(land,*anchor)[1]>190
# Use the exact native nearest-shore orientation search; no generic rotation.
best,theta=math.inf,0
for k in range(48):
 t=k*2*math.pi/48
 for j in range(15):
  r=.18+.20*j
  if r>=3:break
  x=anchor[0]+math.sin(t)*r/W;y=anchor[1]+math.cos(t)*r/H
  if pix(land,x,y)[1]<=190 and r<best:best,theta=r,t;break
assert theta==0
def road(x,y,radius=2):
 xx,yy=round(x*4608-lay['x']),round(y*2411-lay['y'])
 return max(roads.getpixel((xx+dx,yy+dy))[3] if 0<=xx+dx<roads.width and 0<=yy+dy<roads.height else 0 for dx in range(-radius,radius+1) for dy in range(-radius,radius+1))
base=z(*anchor)+.015
boxes=[(.35,.23,.50,.255,.050,.17,.52,.28),(-.245,-.235,.151,.195,-.033,.079,.17,.22),(-.10,.24,.125,.112,-.056,.075,.16,.15),(-.105,.12,.141,.107,-.024,.083,.16,.12)]
for zz,top in [(.365,.020),(.388,-.014),(.411,-.046)]:
 boxes.append((.28,zz,.109,.030,top,top+.123,.116,.032))
# Buildings and dry steps have only dry, river/road-clear sampled footprints.
for cx,cz,bw,bd,cap,drop,w,d in boxes:
 for i in range(61):
  for j in range(61):
   x=anchor[0]+(cx+(i/60-.5)*w)*scale/W;y=anchor[1]+(cz+(j/60-.5)*d)*scale/H
   assert pix(land,x,y)[1]>190 and pix(geo,x,y)[0]==0 and road(x,y)==0,(cx,cz,i,j)
 vals=[z(anchor[0]+(cx+(i/40-.5)*bw)*scale/W,anchor[1]+(cz+(j/40-.5)*bd)*scale/H) for i in range(41) for j in range(41)]
 assert base+cap*scale>max(vals) and base+(cap-drop)*scale<min(vals)
# Only the small timber landing intentionally reaches the existing water.
dockPts=[(anchor[0]+(.28+.13*(i/60-.5))*scale/W,anchor[1]+(.52+.25*(j/60-.5))*scale/H) for i in range(61) for j in range(61)]
assert all(pix(geo,x,y)[0]==0 and road(x,y)==0 for x,y in dockPts)
dry=[(x,y) for x,y in dockPts if pix(land,x,y)[1]>190];assert 0<len(dry)<len(dockPts)
deckUnderside=base-.073*scale
waveAbs=.041+.031+.011+.008+.026
assert deckUnderside>max(z(x,y) for x,y in dry) and deckUnderside>-.09+waveAbs
assert base-.35*scale<-.09-waveAbs
print('PASS: 26047 dry terrain/road-clear envelopes and supported steps; designated quay 3721 probes, deck above and piles below conservative sea bounds',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-samora-town'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view={anchor[0]},{anchor[1]},36&angle=.65,-.42&entry=psd-157&light=day'
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-157]');marker.wait_for(state='visible');page.wait_for_function("()=>document.querySelector('.wend-map-marker[data-id=psd-157]')?.dataset.modelGrounded==='true'")
  assert marker.get_attribute('data-model')=='true'
  world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486'
  page.screenshot(path=str(out/'samora-map.png'));page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible')
  canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')=='samora-dry-town';assert int(canvas.get_attribute('data-triangles'))==19212
  dialog.screenshot(path=str(out/'samora-inspector.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden');page.locator('#mode2d').click();assert page.locator('#mapFrame').get_attribute('data-mode')=='2d'
  assert not errors,errors;print('PASS: actual grounded Samora with road-clear dry quarter, quay, inspector and 2D',flush=True);b.close()
finally:
 s.shutdown();s.server_close()
