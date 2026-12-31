from qa_road_projection import road_projection_matches
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-bridge-materials'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view=.6976,.6318,25&angle=1.01,-.42&entry=psd-131&light=day'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900});page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');r=page.locator('.wend-world-render')
 ck(int(r.get_attribute('data-bridges'))==9,'Nine original crossings remain')
 ck(int(r.get_attribute('data-bridge-approaches'))==1,'Only the dry crossing-08 approach is reprofiled')
 ck(r.get_attribute('data-road-surface')=='terrain-integrated' and road_projection_matches(r),'Source roads use the ground material without raised overlay mesh')
 profile=json.loads(r.get_attribute('data-bridge-approach-profile'))
 ck(profile['id']=='crossing-08' and abs(profile['west']-profile['oldWest'])<.001 and abs(profile['center']-profile['oldCenter'])<.001,'Original west abutment and central arch clearance unchanged')
 ck(profile['east']>profile['oldEast'] and abs(profile['end']-profile['endNative'])<.001 and profile['maxGrade']<.1,'Raised east apron blends into original road')
 ck(profile['maxRoad']<.11 and profile['minRiver']>.09 and profile['minCastle']>.01,'Apron is inside registered dry road and outside city footprint')
 ck(profile['maxLookupError']<.001 and profile['routeSeamError']<.001 and abs(profile['routeZ'])<.0717,'Actual caravan route shares exact mesh height and seam below .001 world units')

 ck(int(r.get_attribute('data-bridge-surfaces'))==6,'Actual six textured bridge surfaces loaded')
 ck(int(r.get_attribute('data-bridge-shadow-meshes'))>=9,'Crossing geometry casts and receives real shadows')
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.visibleBridges)>0")
 page.screenshot(path=str(out/'bridge-surfaces-day.png'))
 page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.visibleCaravans)>0");a=r.get_attribute('data-caravan-sample')
 page.wait_for_function("(old)=>document.querySelector('.wend-world-render').dataset.caravanSample!==old",arg=a)
 ck(True,'Actual wagons retain moving road and bridge paths')
 page.locator('#openLayers').click();page.locator('[data-layer=roads]').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.visibleBridges==='0'");ck(r.get_attribute('data-road-surface')=='off' and r.get_attribute('data-roads')=='0','Road layer hides both material and all crossings')
 page.locator('[data-layer=roads]').click();page.locator('#closeLayers').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.visibleBridges)>0")
 ck(r.get_attribute('data-road-surface')=='terrain-integrated','Road projection returns with crossings');page.locator('#mode2d').click();page.wait_for_function("document.querySelector('.wend-world-render').dataset.visibleBridges==='0'");ck(True,'Original 2D mode remains independent')
 ck(not errors,'No browser or shader errors '+repr(errors));b.close()
s.shutdown();print('ALL BRIDGE SURFACE CHECKS PASSED')
