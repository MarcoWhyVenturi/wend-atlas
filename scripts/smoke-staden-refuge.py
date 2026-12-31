"""Staden Refuge native source glyph, road clearance and live model inspector."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
from PIL import Image
import os,json,math
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-staden-refuge'));out.mkdir(parents=True,exist_ok=True)
label=next(x for x in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if x['id']=='psd-174')
assert label['xy']==[.5544237485448196,.28587319243604004] and label['kind']=='landmark'
r=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-174'];assert r==[.548584,.263649,.012451,.020065]
anchor=[r[0]+r[2]/2,r[1]+r[3]/2];assert anchor==[.5548095,.2736815]
land=Image.open(root/'public/map/3d/elevation.png').convert('RGBA');geo=Image.open(root/'public/map/3d/geography.png').convert('RGBA');roads=Image.open(root/'public/map/roads.png').convert('RGBA');lay=next(l for l in json.loads((root/'public/map/layers.json').read_text(encoding='utf8')) if l['id']=='roads')
relief=Image.open(root/'public/map/3d/eroded-relief-v14.png').convert('RGBA');W,H=120,120*2411/4608;scale=.87*1.24
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def z(x,y):
 u,v=x*(relief.width-1),y*(relief.height-1);i,j=int(u),int(v);a,b=u-i,v-j
 h=lambda k,l:(relief.getpixel((k,l))[0]*256+relief.getpixel((k,l))[1])*4.5/65535
 return (1-a)*(1-b)*h(i,j)+a*(1-b)*h(i+1,j)+(1-a)*b*h(i,j+1)+a*b*h(i+1,j+1)
assert pix(land,*label['xy'])[1]<=190 and pix(land,*anchor)[1]>190
# Conservative outer roof envelopes, including eaves, lanterns and native snow.
for cx,cz,w,d,cap,drop in [(-.22,-.02,.268,.332,-.008,.065),(.29,.03,.17,.18,-.024,.052),(-.22,.245,.18,.18,-.027,.055)]:
 vals=[]
 for i in range(41):
  for j in range(41):
   x=anchor[0]+(cx+(i/40-.5)*w)*scale/W;y=anchor[1]+(cz+(j/40-.5)*d)*scale/H
   xx,yy=round(x*4608-lay['x']),round(y*2411-lay['y']);ra=roads.getpixel((xx,yy))[3] if 0<=xx<roads.width and 0<=yy<roads.height else 0
   assert pix(land,x,y)[1]>190 and pix(geo,x,y)[0]<44 and ra==0,(cx,cz,i,j,ra)
   vals.append(z(x,y))
 base=z(*anchor)+.015;assert base+cap*scale>max(vals) and base+(cap-drop)*scale<min(vals)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view=.55466,.27944,36&angle=1.01,-.42&entry=psd-174&light=day'
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-174]');marker.wait_for(state='visible');page.wait_for_function("()=>document.querySelector('.wend-map-marker[data-id=psd-174]')?.dataset.modelGrounded==='true'")
  assert marker.get_attribute('data-model')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
  assert json.loads(marker.get_attribute('data-model-anchor'))==anchor and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
  world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486'
  page.screenshot(path=str(out/'staden-map.png'));page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible')
  canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')=='staden-refuge-lodge';assert 1000<int(canvas.get_attribute('data-triangles'))<15000
  dialog.screenshot(path=str(out/'staden-inspector.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden');page.locator('#mode2d').click();assert page.locator('#mapFrame').get_attribute('data-mode')=='2d'
  assert not errors,errors;print('PASS: native glyph, 5043 dry road-clear envelope probes, supported model, native inspector and independent 2D',flush=True);b.close()
finally:
 s.shutdown();s.server_close()
