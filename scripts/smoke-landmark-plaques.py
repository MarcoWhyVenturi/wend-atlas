"""Native selected-landmark plaques: safe in three languages and photo export."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,struct
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-plaques'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=server.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{server.server_port}/'
def ck(ok,msg):
 assert ok,msg
 print('PASS:',msg,flush=True)
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce',accept_downloads=True);page.set_default_timeout(180000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  def visit(lang,id,x,y,zoom=25):
   page.goto(URL+f'?mode=3d&lang={lang}&view={x},{y},{zoom}&angle=1.01,-.42&entry={id}&light=day',wait_until='domcontentloaded')
   page.locator('#sceneLoading').wait_for(state='hidden')
   marker=page.locator(f'.wend-map-marker[data-id={id}][data-selected=true][data-model=true]')
   marker.wait_for(state='visible')
   if page.viewport_size['width']<=800:
    page.wait_for_timeout(650)
    close=page.locator('#mobileClose')
    if close.is_visible():close.click()
    page.wait_for_timeout(450)
   page.wait_for_function("id=>{const m=document.querySelector('.wend-map-marker[data-id='+id+']');return m?.dataset.model==='true'&&m.querySelector('.wend-map-marker-name').getBoundingClientRect().width>0}",arg=id)
   return marker
  def read(marker):
   return marker.evaluate("""m=>{const l=m.querySelector('.wend-map-marker-name'),a=m.getBoundingClientRect(),r=l.getBoundingClientRect(),s=m.closest('.wend-world-render').getBoundingClientRect(),c=getComputedStyle(l);return {text:l.textContent,above:r.bottom<=a.top+1,fit:r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1,overflow:l.scrollWidth>l.clientWidth+2,height:r.height,background:c.backgroundImage,border:c.borderTopWidth}}""")
  for lang in ['en','uk','ru']:
   for name,id,x,y in [('idis','psd-183',.17403958,.72080089),('metronus','psd-181',.19208,.66963),('helziver','psd-177',.58993015,.22080089)]:
    m=visit(lang,id,x,y);page.wait_for_timeout(400);v=read(m)
    ck(v['above'] and v['fit'] and not v['overflow'] and v['height']<30 and v['border']=='1px' and 'gradient' in v['background'],f'{name} {lang}: plaque above model and inside atlas without overflow {v}')
    if name=='idis':page.screenshot(path=str(OUT/f'idis-{lang}-desktop.png'))
  m=visit('en','psd-183',.17403958,.72080089);page.locator('#openPhoto').click();page.wait_for_timeout(300)
  with page.expect_download(timeout=120000) as download:page.locator('#photoSave').click()
  data=download.value.path().read_bytes();ck(data[:8]==b'\x89PNG\r\n\x1a\n' and len(data)>100000,'Photo mode exports full actual PNG with plaque');(OUT/'idis-photo.png').write_bytes(data)
  page.locator('#photoClose').click()
  page.close()
  page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');page.set_default_timeout(60000)
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
  for lang in ['en','uk','ru']:
   m=visit(lang,'psd-183',.17403958,.72080089)
   close=page.locator('#mobileClose')
   if close.is_visible():close.click()
   page.wait_for_timeout(400);v=read(m)
   ck(v['fit'] and not v['overflow'],f'Idis {lang} 390px plaque fits {v}')
   page.screenshot(path=str(OUT/f'idis-{lang}-mobile.png'))
  page.locator('#mode2d').click();ck(page.locator('#mapFrame').get_attribute('data-mode')=='2d','Original 2D mode remains independent')
  ck(not errors,'No unexpected browser or shader errors: '+repr(errors));b.close()
finally:server.shutdown();server.server_close()
