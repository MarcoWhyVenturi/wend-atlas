"""Surveyed Astravar, Lok Igan and Urnas, source-mask and actual browser travel regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,math,os,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1];m=root/'public/map'
specs={'psd-138':([.453125,.614092,.015381,.026598],[.4607101280558789,.6412680756395995],None,1,0),'psd-151':([.755859,.531031,.016357,.027531],[.7657159487776485,.557007786429366],None,1,0),'psd-178':([.634766,.240317,.012207,.020065],[.6417345750873108,.26028921023359286],None,1,0),'psd-161':([0.866455, 0.723285, 0.01709, 0.029398],[0.8760186263096624, 0.7530589543937709],None,.88,0),'psd-162':([0.47998, 0.872608, 0.026611, 0.043397],[0.4947613504074505, 0.9135150166852057],None,1,0),'psd-171':([0.882568, 0.395707, 0.013184, 0.019599],[0.889988358556461, 0.41991101223581756],None,1,0),'psd-175':([0.512695, 0.241251, 0.012207, 0.019599],[0.520081490104773, 0.26195773081201335],None,.70,0)}
specs.update({'psd-155': ([0.801758, 0.384974, 0.016113, 0.024732], [0.8115541327124564, 0.40656284760845385], None, 0.76, 0), 'psd-157': ([0.71167, 0.798413, 0.016113, 0.025665], [0.719441210710128, 0.8242491657397107], None, 1, 0), 'psd-158': ([0.818604, 0.79608, 0.011963, 0.019132], [0.8245052386495926, 0.814238042269188], None, 0.76, 0), 'psd-168': ([0.841309, 0.559496, 0.019287, 0.035464], [0.8527357392316647, 0.5937152391546162], None, 0.76, 0)})
W,H=120,120*2411/4608
layer=next(l for l in json.loads((m/'layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (layer['x'],layer['y'],layer['width'],layer['height'])==(690,479,3349,1507)
land=Image.open(m/'3d/elevation-v4.png').convert('RGBA');geo=Image.open(m/'3d/geography-v4.png').convert('RGBA');roads=Image.open(m/'roads.png').convert('RGBA');rel=Image.open(m/'3d/eroded-relief-v18.png').convert('RGBA')
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def mask(lx,lz,margin=2):
 xx=x+lx/W;yy=y+lz/H;u,v=round(xx*4608-layer['x']),round(yy*2411-layer['y'])
 return (pix(land,xx,yy)[1]>190,pix(geo,xx,yy)[0]==0,max((roads.getpixel((u+i,v+j))[3] if 0<=u+i<roads.width and 0<=v+j<roads.height else 0) for i in range(-margin,margin+1) for j in range(-margin,margin+1)))
def elevation(lx,lz):
 xx=(x+lx/W)*(rel.width-1); yy=(y+lz/H)*(rel.height-1); ix,iy=math.floor(xx),math.floor(yy);u,v=xx-ix,yy-iy
 def z(a,b):
  r,g,*_=rel.getpixel((a,b));return (r*256+g)/65535*4.5
 return (1-v)*((1-u)*z(ix,iy)+u*z(ix+1,iy))+v*((1-u)*z(ix,iy+1)+u*z(ix+1,iy+1))


all_data=json.loads(subprocess.check_output(['node','scripts/check-surveyed-town-placement.mjs','--json'],cwd=root,encoding='utf8'))
import struct,hashlib
for d in all_data:
 id=d['id'];glyph,labelxy,asset,sc,origin=specs[id];label=next(a for a in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if a['id']==id);assert label['xy']==labelxy and json.loads((root/'src/settlement-glyphs.json').read_text())[id]==glyph
 x,y=((0.5227568333333333, 0.24866144981335547) if id=='psd-175' else (glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2))
 outline=d['outline'];dx,dz=d['shift']
 def inside(x,z):return all((c-a)*(z-b)-(e-b)*(x-a)>=-1e-6 for (a,b),(c,e) in zip(outline,outline[1:]+outline[:1]))
 projected={(round(a,6),round(c,6)) for a,b,c in d['after']['ps']}
 assert all(mask(a,c)==(True,True,0) and inside(a,c) for a,c in projected),(id,'model')
 foundation=[(i/200,j/200) for i in range(math.floor(min(p[0] for p in outline)*200),math.ceil(max(p[0] for p in outline)*200)+1) for j in range(math.floor(min(p[1] for p in outline)*200),math.ceil(max(p[1] for p in outline)*200)+1) if inside(i/200,j/200)]
 assert all(mask(*p)==(True,True,0) for p in foundation),(id,'foundation')
 walk=[];a=d.get('approach');path=a['points'] if a else [];hs=a['half'] if a else 0
 for (x0,z0),(x1,z1) in zip(path,path[1:]):
  length=math.hypot(x1-x0,z1-z0);nx=(z1-z0)/length;nz=-(x1-x0)/length
  for i in range(101):
   for j in range(21):
    u=i/100;q=(j/10-1)*hs;walk.append((x0+(x1-x0)*u+nx*q,z0+(z1-z0)*u+nz*q))
 assert all(mask(*p,0)[:2]==(True,True) and mask(*p,0)[2]<195 for p in walk),(id,'walk')
 assert not walk or max(mask(*p,0)[2] for p in walk)>30
 assert all(mask(a,c,0)[:2]==(True,True) and mask(a,c,0)[2]<195 for a,b,c in d['surface']['ps']),(id,'terrain mesh')
 if id in ('psd-161','psd-162','psd-171'):
  harbor=d['harbor'];assert harbor['tris']>100
  pts=harbor['ps'];assert any(not mask(a,c,0)[0] and b>0 for a,b,c in pts) and any(not mask(a,c,0)[0] and b<-.15 for a,b,c in pts)
  assert all(mask(a,c,0)[2]==0 for a,b,c in pts)
  for start,pier_root,end,z in {'psd-161':[(.85,1.15,1.80,-.30),(.88,1.22,1.93,.10)],'psd-162':[(-.737,-1.65,-2.28,.10),(-1.65,-1.75,-2.42,.60)],'psd-171':[(.31,.38,.74,.12)]}[id]:
   span=.043 if id=='psd-171' else .06
   assert all(mask(pier_root,z+i*span/15,0)[0] for i in range(-15,16))
   assert all(not mask(end,z+i*span/15,0)[0] for i in range(-15,16))
  print('PASS',id,'separate piers with dry roots, wet decks and submerged pilings',flush=True)
 if id in ('psd-157','psd-158'):
  piers=d['coastalQuays'];assert len(piers)==2 and d['harbor']['tris']>100
  for pier in piers:
   a,b=pier['path'];e=pier['end'];hs=pier['half'];dist=math.dist(a,b);dx=(b[0]-a[0])/dist;dz=(b[1]-a[1])/dist
   full=[(a[0]+(b[0]-a[0])*i/150+dz*q*hs/10,a[1]+(b[1]-a[1])*i/150-dx*q*hs/10) for i in range(151) for q in range(-10,11)]
   assert all(mask(*p,0)[:2]==(True,True) and mask(*p,0)[2]<195 for p in full),(id,'dry coastal walk')
   dist=math.dist(b,e);dx=(e[0]-b[0])/dist;dz=(e[1]-b[1])/dist
   assert all(mask(b[0]+dz*hs*q/20,b[1]-dx*hs*q/20,0)[0] for q in range(-20,21))
   assert all(not mask(e[0]+dz*hs*q/20,e[1]-dx*hs*q/20,0)[0] for q in range(-20,21))
  pts=d['harbor']['ps'];assert any(not mask(a,c,0)[0] and b>0 for a,b,c in pts) and any(not mask(a,c,0)[0] and b<-.15 for a,b,c in pts)
  assert all(mask(a,c,0)[2]==0 for a,b,c in pts)
  print('PASS',id,'two real coastal quays on registered shoreline with supported dry walks',flush=True)
 if id in ('psd-158','psd-161','psd-162'):assert d['studioDocksVisible'] and d['mapDocksHidden']
 print('PASS',id,len(projected),'original projections',len(foundation),'foundation',len(walk),'approach',flush=True)

if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-surveyed-town-placement'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  for d in all_data:
   if '--only' in sys.argv and d['id'] not in sys.argv[sys.argv.index('--only')+1].split(','):continue
   id=d['id'];glyph,labelxy,asset,sc,origin=specs[id];x,y=((0.5227568333333333, 0.24866144981335547) if id=='psd-175' else (glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2));dx,dz=d['shift'];page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
   page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle={"-2.05,-.66" if id=="psd-138" else "1.01,-.42"}&entry={id}&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
   marker=page.locator(f'.wend-map-marker[data-id={id}]');marker.wait_for(state='visible');world=page.locator('.wend-world-render')
   page.wait_for_function("id=>document.querySelector('.wend-map-marker[data-id='+id+']').dataset.modelNativeFit==='surveyed-glyph'",arg=id)
   assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
   if id in ('psd-158','psd-161','psd-162'):assert marker.get_attribute('data-model-dry-docks-hidden')=='true'
   assert abs(float(marker.get_attribute('data-model-scale'))-d['modelScale'])<.00002,(id,marker.get_attribute('data-model-scale'),d['modelScale'])
   assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),[x,y])) and json.loads(marker.get_attribute('data-model-label-anchor'))==labelxy
   assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-visual-anchor')),[x+dx/W,y+dz/H]))
   assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0'
   print('FIELD',world.get_attribute('data-field-plots'),world.get_attribute('data-local-field-suppression-extra'),world.get_attribute('data-local-field-suppression-core-ids'),flush=True)
   assert world.get_attribute('data-field-plots')=='50' and world.get_attribute('data-local-field-suppression-extra')=='15' and json.loads(world.get_attribute('data-local-field-suppression-core-ids'))==['psd-137','psd-151','psd-153','psd-155','psd-155','psd-158','psd-160','psd-161','psd-162','psd-162','psd-162','psd-168','psd-179','psd-180','psd-181']
   page.wait_for_timeout(4000 if os.getenv('WEND_HARDWARE')=='1' else 1500);print(id,'FPS',world.get_attribute('data-render-fps'),flush=True);page.screenshot(path=str(out/(id+'-native.png')))
   page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
   print(id,'studio',canvas.get_attribute('data-triangles'),canvas.get_attribute('data-archetype'),flush=True)
   assert int(canvas.get_attribute('data-triangles'))=={'psd-138':12962,'psd-151':29712,'psd-178':15658,'psd-161':15788,'psd-162':22364,'psd-171':10776,'psd-175':12046,'psd-155':48384,'psd-157':19212,'psd-158':15383,'psd-168':25763}[id]
   assert int(canvas.get_attribute('data-triangles'))==d['before']['tris']
   page.screenshot(path=str(out/(id+'-studio.png')));page.keyboard.press('Escape');dialog.wait_for(state='hidden')
   def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
   page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(labelxy)
   page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord([x,y]);assert marker.get_attribute('data-model-native-fit')=='surveyed-glyph'
   assert not errors,errors;print('PASS actual native',id,'and original studio/travel',flush=True);page.close()
  browser.close()
finally:server.shutdown();server.server_close()
