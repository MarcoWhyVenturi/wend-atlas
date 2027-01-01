"""Native Triumvirate capitals, source-mask and actual browser travel regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,math,os,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1];m=root/'public/map'
specs={'psd-145':([.446777,.40504,.029785,.038264],[.46332945285215366,.44048943270300334],'asaliy-council-hall',1,-.25),'psd-146':([.500977,.405973,.029297,.041531],[.5171711292200233,.44771968854282534],'fer-citadel-keep',.93,-.25),'psd-147':([.659668,.434438,.029785,.037797],[.6762223515715948,.4727474972191324],None,1,0)}
W,H=120,120*2411/4608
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


all_data=json.loads(subprocess.check_output(['node','scripts/check-triumvirate-placement.mjs','--json'],cwd=root,encoding='utf8'))
import struct,hashlib
for d in all_data:
 id=d['id'];glyph,labelxy,asset,sc,origin=specs[id];label=next(a for a in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if a['id']==id);assert label['xy']==labelxy and json.loads((root/'src/settlement-glyphs.json').read_text())[id]==glyph
 x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2
 outline=d['outline'];dx,dz=d['shift']
 def inside(x,z):return all((c-a)*(z-b)-(e-b)*(x-a)>=-1e-6 for (a,b),(c,e) in zip(outline,outline[1:]+outline[:1]))
 projected={(round(a,6),round(c,6)) for a,b,c in d['after']['ps']}
 assert all(mask(a,c)==(True,True,0) and inside(a,c) for a,c in projected),(id,'model')
 hall=set()
 if asset:
  f=m/'3d/landmarks'/(asset+'.glb');blob=f.read_bytes();jslen=struct.unpack_from('<I',blob,12)[0];g=json.loads(blob[20:20+jslen]);data=blob[28+jslen:]
  assert all(not any(k in n for k in ['translation','rotation','scale','matrix']) for n in g['nodes'])
  manifest=json.loads((m/'3d/landmarks'/(asset+'-manifest.json')).read_text(encoding='utf8'));assert hashlib.sha256(blob).hexdigest()==manifest['sha256']
  for mesh in g['meshes']:
   for pr in mesh['primitives']:
    a=g['accessors'][pr['attributes']['POSITION']];v=g['bufferViews'][a['bufferView']];start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12)
    for i in range(a['count']):
     xx,yy,zz=struct.unpack_from('<fff',data,start+i*stride);hall.add((xx*.96*1.48*sc+dx,(zz*sc+origin)*.96*1.48+dz))
  assert all(mask(*p)==(True,True,0) and inside(*p) for p in hall),(id,'authored')
 foundation=[(i/200,j/200) for i in range(-250,250) for j in range(-270,240) if inside(i/200,j/200)]
 assert all(mask(*p)==(True,True,0) for p in foundation),(id,'foundation')
 walk=[];a=d['approach'];path=a['points'];hs=a['half']
 for (x0,z0),(x1,z1) in zip(path,path[1:]):
  length=math.hypot(x1-x0,z1-z0);nx=(z1-z0)/length;nz=-(x1-x0)/length
  for i in range(101):
   for j in range(21):
    u=i/100;q=(j/10-1)*hs;walk.append((x0+(x1-x0)*u+nx*q,z0+(z1-z0)*u+nz*q))
 assert all(mask(*p,0)[:2]==(True,True) and mask(*p,0)[2]<195 for p in walk),(id,'walk')
 assert max(mask(*p,0)[2] for p in walk)>30
 assert all(mask(a,c,0)[:2]==(True,True) and mask(a,c,0)[2]<195 for a,b,c in d['surface']['ps']),(id,'terrain mesh')
 print('PASS',id,len(projected),'original projections',len(hall),'authored',len(foundation),'foundation',len(walk),'approach',flush=True)

if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-triumvirate-placement'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  for d in all_data:
   id=d['id'];glyph,labelxy,asset,sc,origin=specs[id];x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2;dx,dz=d['shift'];page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
   page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=1.01,-.42&entry={id}&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
   marker=page.locator(f'.wend-map-marker[data-id={id}]');marker.wait_for(state='visible');world=page.locator('.wend-world-render')
   page.wait_for_function("id=>document.querySelector('.wend-map-marker[data-id='+id+']').dataset.modelNativeFit==='triumvirate-glyph'",arg=id)
   key={'psd-145':'signatureAsaliyHall','psd-146':'signatureFerKeep'}.get(id)
   if key:page.wait_for_function("key=>document.querySelector('.wend-world-render').dataset[key]==='1'",arg=key)
   assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
   assert abs(float(marker.get_attribute('data-model-scale'))-.96*1.48)<.00002
   assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),[x,y])) and json.loads(marker.get_attribute('data-model-label-anchor'))==labelxy
   assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-visual-anchor')),[x+dx/W,y+dz/H]))
   assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0'
   assert world.get_attribute('data-field-plots')=='50' and world.get_attribute('data-local-field-suppression-extra')=='15' and json.loads(world.get_attribute('data-local-field-suppression-core-ids'))==['psd-137','psd-151','psd-153','psd-155','psd-155','psd-158','psd-160','psd-161','psd-162','psd-162','psd-162','psd-168','psd-179','psd-180','psd-181']
   page.wait_for_timeout(1500);print(id,'FPS',world.get_attribute('data-render-fps'),flush=True);page.screenshot(path=str(out/(id+'-native.png')))
   page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
   print(id,'studio',canvas.get_attribute('data-triangles'),canvas.get_attribute('data-archetype'),flush=True)
   assert int(canvas.get_attribute('data-triangles'))=={'psd-145':39540,'psd-146':48495,'psd-147':15439}[id]
   if not key:assert int(canvas.get_attribute('data-triangles'))==d['before']['tris']
   else:assert canvas.get_attribute({'psd-145':'data-signature-asaliy-hall','psd-146':'data-signature-fer-keep'}[id])=='true'
   page.screenshot(path=str(out/(id+'-studio.png')));page.keyboard.press('Escape');dialog.wait_for(state='hidden')
   def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
   page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(labelxy)
   page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y]);assert marker.get_attribute('data-model-native-fit')=='triumvirate-glyph'
   assert not errors,errors;print('PASS actual native',id,'and original studio/travel',flush=True);page.close()
  browser.close()
finally:server.shutdown();server.server_close()
