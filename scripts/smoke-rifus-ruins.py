"""Real native Rifus ruin grounding and silent Okaime atmosphere regression."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS',str(ROOT/'art-proof')))
OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
Thread(target=s.serve_forever,daemon=True).start()
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']
base=f'http://127.0.0.1:{s.server_port}/'
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.getenv('WEND_CHROMIUM')} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
 glyphs=json.loads((ROOT/'src/settlement-glyphs.json').read_text(encoding='utf8'));entries=json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf8'))['labels'];e=next(x for x in entries if x['id']=='psd-134')
 x,y,w,h=glyphs['psd-134'];anchor=[x+w/2,y+h/2]
 metrics=[]
 for name,xy,zoom,light in [('label',e['xy'],25,'day'),('glyph',anchor,36,'day'),('night',anchor,36,'night')]:
  page.goto(base+f'?mode=3d&lang=en&view={xy[0]},{xy[1]},{zoom}&angle=1.01,-.42&entry=psd-134&light={light}',wait_until='domcontentloaded')
  page.locator('#sceneLoading').wait_for(state='hidden')
  marker=page.locator('.wend-map-marker[data-id=psd-134]')
  marker.wait_for(state='visible')
  page.wait_for_function("document.querySelector('.wend-map-marker[data-id=psd-134]').dataset.modelRuinGround==='native-pieces'")
  actual=json.loads(marker.get_attribute('data-model-anchor'))
  pieces=int(marker.get_attribute('data-model-ruin-pieces'));foundation=int(marker.get_attribute('data-model-ruin-foundation-vertices'));gap=float(marker.get_attribute('data-model-ruin-support-gap'))
  assert all(abs(a-b)<1e-12 for a,b in zip(actual,anchor)) and json.loads(marker.get_attribute('data-model-label-anchor'))==e['xy']
  assert marker.get_attribute('data-model-source')=='native-glyph' and pieces>=20 and foundation>100 and gap<.001
  assert 'Historical ruin' in page.locator('#panelContent').inner_text()
  assert page.locator('#soundBiomeText').inner_text()!='Settlement'
  world=page.locator('.wend-world-render')
  assert road_projection_matches(world) and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-field-plots')=='60'
  fps=[]
  for i in range(3):
   page.wait_for_timeout(750);fps.append(float(world.get_attribute('data-render-fps')))
  page.screenshot(path=str(OUT/f'rifus-{name}.png'))
  metrics.append(dict(view=name,fps=fps,pieces=pieces,foundation=foundation,maximumSupportGap=gap,biome=page.locator('#soundBiomeText').inner_text()))
  print('PASS',name,pieces,foundation,gap,fps,flush=True)
 page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first
 assert canvas.get_attribute('data-archetype')=='rifus-highland-ruins' and int(canvas.get_attribute('data-triangles'))==15748
 style=page.add_style_tag(content='.model-stage-kicker,.model-viewer-tools,.model-gesture{visibility:hidden!important}')
 canvas.screenshot(path=str(OUT/'psd-134-studio.png'));style.evaluate('e=>e.remove()')
 page.keyboard.press('Escape');dialog.wait_for(state='hidden')
 def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
 page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(e['xy']);page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord(anchor)
 for lang in ['uk','ru','en']:
  page.goto(base+f'?mode=2d&lang={lang}&entry=psd-135&view=.661377,.76528,3',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  assert page.locator('#soundBiomeText').inner_text() not in ['Settlement','Поселение','Поселення']
 page.locator('#brand').click();page.locator('[data-action=model-gallery]').click()
 gallery=page.locator('dialog.model-index-dialog');gallery.wait_for(state='visible');assert gallery.locator('.model-index-card').count()==66
 gallery.locator('[data-model-index-filter=landmarks]').click();assert gallery.locator('.model-index-card').count()==41
 card=gallery.locator('[data-model-index-id=psd-134]');assert card.count()==1
 assert card.locator('img').evaluate('async e=>{e.loading="eager";await e.decode();return e.naturalWidth===610}')
 gallery.locator('[data-model-index-lang=en]').click();assert card.locator('small').text_content().strip()=='Historical ruin';card.scroll_into_view_if_needed();assert gallery.locator('.model-index-card img').evaluate_all("async es=>{await Promise.all(es.map(e=>{e.loading='eager';return e.decode()}));return es.every(e=>e.naturalWidth>0)}");page.screenshot(path=str(OUT/'rifus-gallery.png'))
 assert not errors,errors
 (OUT/'metrics.json').write_text(json.dumps(metrics,indent=2))
 print('PASS: both silent ruin sites, source anchor travel, actual studio geometry; no browser errors',flush=True)
 page.close();b.close()
s.shutdown()
