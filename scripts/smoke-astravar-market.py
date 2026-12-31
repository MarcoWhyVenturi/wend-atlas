
from qa_road_projection import road_projection_matches
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from PIL import Image
import os,json,math,sys
root=Path(__file__).resolve().parents[1]
label=next(x for x in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if x['id']=='psd-138')
assert label['xy']==[.4607101280558789,.6412680756395995] and label['kind']=='city'
anchor=label['xy']
land=Image.open(root/'public/map/3d/elevation.png').convert('RGBA')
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
def road(x,y,radius=2):
 xx,yy=round(x*4608-lay['x']),round(y*2411-lay['y'])
 return max(roads.getpixel((xx+dx,yy+dy))[3] if 0<=xx+dx<roads.width and 0<=yy+dy<roads.height else 0 for dx in range(-radius,radius+1) for dy in range(-radius,radius+1))
# Conservative roof/structure envelopes with 2px road clearance in exact source coordinates.
# The lower footprint dimensions test embedded foundations below each local terrain.
for cx,cz,bw,bd,cap,drop,w,d in [(-.37,-.46,.270,.306,-.044,.073,.29,.330),(.35,-.035,.143,.147,.005,.078,.18,.19),(.43,.22,.145,.155,.080,.091,.17,.18),(.16,.19,.325,.173,.083,.100,.34,.18),(-.135,.35,.140,.141,.119,.095,.17,.17)]:
 for i in range(61):
  for j in range(61):
   x=anchor[0]+(cx+(i/60-.5)*w)*scale/W;y=anchor[1]+(cz+(j/60-.5)*d)*scale/H
   assert pix(land,x,y)[1]>190 and pix(geo,x,y)[0]==0 and road(x,y)==0,(cx,cz,i,j)
 vals=[z(anchor[0]+(cx+(i/40-.5)*bw)*scale/W,anchor[1]+(cz+(j/40-.5)*bd)*scale/H) for i in range(41) for j in range(41)]
 base=z(*anchor)+.015
 assert base+cap*scale>max(vals) and base+(cap-drop)*scale<min(vals)
print('PASS: exact registered road plus 2px margin, 18605 dry conservative roof-envelope probes and supported foundations',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-astravar-market'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view={anchor[0]},{anchor[1]},36&angle=.43,-.42&entry=psd-138&light=day'
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-138]');marker.wait_for(state='visible');page.wait_for_function("()=>document.querySelector('.wend-map-marker[data-id=psd-138]')?.dataset.modelGrounded==='true'")
  assert marker.get_attribute('data-model')=='true'
  world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486'
  page.screenshot(path=str(out/'astravar-map.png'));page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible')
  canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')=='astravar-market';assert int(canvas.get_attribute('data-triangles'))==12962
  dialog.screenshot(path=str(out/'astravar-inspector.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden');page.locator('#mode2d').click();assert page.locator('#mapFrame').get_attribute('data-mode')=='2d'
  assert not errors,errors;print('PASS: actual grounded Astravar road-clear native model, inspector and independent 2D',flush=True);b.close()
finally:
 s.shutdown();s.server_close()
