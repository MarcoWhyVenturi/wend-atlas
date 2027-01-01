"""Real phone reading sheet, travel, layers and unchanged desktop map surface."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import sys,json,os
root=Path(__file__).resolve().parents[1]
out=Path(os.environ['WEND_QA_SCREENSHOTS']) if os.getenv('WEND_QA_SCREENSHOTS') else None
if out:out.mkdir(parents=True,exist_ok=True)
stage=sys.argv[1] if len(sys.argv)>1 else 'mobile-reader'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')))
Thread(target=s.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as p:
 opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
 gpu=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer'] if os.name=='nt' else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 b=p.chromium.launch(**opts,headless=True,args=['--no-sandbox','--mute-audio',*gpu])
 for w,h,mode,lang in [(390,844,'3d','uk'),(360,780,'2d','en'),(360,640,'3d','ru'),(1440,900,'2d','en')]:
  page=b.new_page(viewport={'width':w,'height':h},is_mobile=w<800,has_touch=w<800,reduced_motion='reduce')
  page.set_default_timeout(30000)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(f'http://127.0.0.1:{s.server_port}/?mode={mode}&lang={lang}&view=.7385224,.5995091,12',wait_until='domcontentloaded')
  page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000)
  if mode=='3d':assert page.locator('#mode3d').get_attribute('aria-pressed')=='true' and not page.locator('#mode3d').is_disabled()
  page.evaluate('document.fonts.ready')
  page.wait_for_timeout(2000)
  def snap(name):
   page.wait_for_timeout(350)
   data=page.evaluate("""()=>{let sels=['.masthead','.stage-top','.stage-controls','.stage-bottom','.map-window','.map-foot','.world-navigator','.inspector.is-open','.inspector-content','#layersPanel','#soundPanel','#photoPanel','#searchResults','#journeyHud'];let arr={};for(let s of sels){let e=document.querySelector(s);if(!e||e.hidden||getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).display==='none')continue;let r=e.getBoundingClientRect();if(r.width&&r.height)arr[s]={x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight}}return {width:innerWidth,height:innerHeight,body:document.documentElement.scrollWidth,rects:arr}}""")
   results.append({'viewport':w,'height':h,'mode':mode,'lang':lang,'stage':name,'data':data})
   if out:page.screenshot(path=str(out/f'{stage}-{w}x{h}-{name}.png'))
  snap('map')
  scene_size=page.locator('#atlasScene').evaluate('e=>[e.clientWidth,e.clientHeight]')
  assert not page.locator('#mapFrame').evaluate('e=>e.inert')
  page.locator('#openLayers').click();snap('layers')
  page.locator('#closeLayers').click()
  page.locator('#openSound').click();snap('sound')
  page.locator('#closeSound').click()
  page.locator('#openPhoto').click();snap('photo')
  page.locator('#photoClose').click()
  if w<800:page.locator('#mobileOpen').click()
  snap('index')
  if w<800:
   assert page.locator('#mobileOpen').get_attribute('aria-expanded')=='true'
   assert page.locator('#mapFrame').evaluate('e=>e.inert')
   assert page.locator('#atlasScene').evaluate('e=>[e.clientWidth,e.clientHeight]')==scene_size
   assert page.locator('#mapFrame').evaluate("e=>getComputedStyle(e).visibility==='hidden'")
   assert page.locator('.inspector').evaluate('e=>e.getBoundingClientRect().top-document.querySelector(".map-window").getBoundingClientRect().top<10')
  else:
   assert not page.locator('#mapFrame').evaluate('e=>e.inert')
  page.locator('[data-tab=chronicles]').click();snap('chronicles')
  page.locator('[data-tab=journeys]').click();snap('journeys')
  page.locator('[data-tab=world]').click()
  page.locator('#searchInput').fill('Kerrot' if lang=='en' else '\u041a\u0435\u0440\u0440\u043e\u0442')
  page.wait_for_timeout(400);snap('search')
  assert page.locator('[data-search-index]').count()>0
  if page.locator('[data-search-index]').count():
   page.locator('[data-search-index]').first.click();snap('place')
   if w<800:
    page.locator('[data-action=focus]').click();snap('travel')
    assert page.locator('#mobileOpen').get_attribute('aria-expanded')=='false'
    assert not page.locator('#mapFrame').evaluate('e=>e.inert')
    assert page.locator('#atlasScene').evaluate('e=>[e.clientWidth,e.clientHeight]')==scene_size
    page.locator('#mobileOpen').click()
    page.locator('[data-tab=journeys]').click()
    page.locator('[data-journey-start]').first.click()
    snap('journey')
    assert page.locator('#journeyHud').is_visible() and not page.locator('#mapFrame').evaluate('e=>e.inert')
    page.locator('#mobileOpen').click();snap('journey-reader')
    assert page.locator('#mapFrame').evaluate('e=>e.inert')
    page.locator('#mobileClose').click()
    assert not page.locator('#mapFrame').evaluate('e=>e.inert')
    page.locator('#openLayers').click();assert page.locator('#layersPanel').is_visible()
    page.locator('#mobileOpen').click()
    assert page.locator('#layersPanel').is_hidden() and page.locator('#mapFrame').evaluate('e=>e.inert')
    page.locator('#mobileOpen').click()
    assert page.locator('#layersPanel').is_hidden() and not page.locator('#mapFrame').evaluate('e=>e.inert')
  assert not errs,errs
  print(w,h,mode,'PASS all controls, scene dimensions, travel, journey and drawer',flush=True)
  if out:(out/f'{stage}.json').write_text(json.dumps(results,indent=2))
  page.close()
 print('DONE',flush=True)
 b.close()
s.shutdown()

