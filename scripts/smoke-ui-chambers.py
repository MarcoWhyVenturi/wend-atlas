"""Actual model, myth, archive, painting and narrative chambers on desktop and mobile."""
from pathlib import Path
from qa_art_coverage import expected_gallery_count
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ['WEND_QA_SCREENSHOTS']) if os.getenv('WEND_QA_SCREENSHOTS') else None
if OUT: OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def check(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
def launch(p,software):
 opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
 args=['--no-sandbox','--disable-dev-shm-usage']+(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if software else ['--disable-webgl'])
 return p.chromium.launch(**opts,headless=True,args=args)
def ready(page,lang):
 page.set_default_timeout(120000)
 page.goto(URL+'?lang='+lang,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
 page.evaluate('document.fonts.ready')
def snap(page,name):
 if not OUT:return
 page.evaluate('document.fonts.ready')
 page.wait_for_timeout(600)
 page.screenshot(path=str(OUT/(name+'.png')))
def visible_width(locator):
 return locator.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
def find(page,name):
 page.locator('#searchInput').fill(name);page.locator('.search-result').filter(has_text=name).first.click()
def open_home(page,mobile=False):
 if mobile:
  if not page.locator('#inspector').get_attribute('class').endswith('is-open'):page.locator('#mobileOpen').click()
  page.locator('[data-tab=world]').click()
 else:page.locator('#brand').click()
def click_home(page,action,mobile=False):
 open_home(page,mobile);page.locator('[data-action='+action+']').first.click()
with sync_playwright() as p:
 errors=[]
 def watch(page):
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text and not ('WebGL' in e.text or 'webgl' in e.text) else None)
 browser=launch(p,True)
 page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');watch(page);ready(page,'en')
 click_home(page,'model-gallery')
 gallery=page.locator('dialog.model-index-dialog');gallery.wait_for(state='visible')
 gallery.locator('.model-index-hero img').evaluate('e=>e.decode()')
 check(gallery.locator('.model-index-card').count()==70,'Real model cabinet has all 70 exhibits')
 snap(page,'model-gallery')
 gallery.locator('[data-model-index-filter=landmarks]').click()
 gallery.locator('[data-model-index-lang=uk]').click()
 check(gallery.locator('#modelIndexTitle').inner_text()=='Галерея моделей картографа' and gallery.locator('.model-index-card').count()==41,'Model gallery language switch preserves active category')
 gallery.locator('[data-model-index-lang=en]').click()
 idis=gallery.locator('.model-index-card [data-model-index-id=psd-183]')
 check(idis.count()==1 and idis.locator('img').evaluate('async e=>{await e.decode();return e.naturalWidth===610}'),'Idis exhibits its real native-render thumbnail')
 idis.click()
 idis_view=page.locator('dialog.model-viewer');idis_view.locator('canvas').wait_for(state='visible')
 check(idis_view.locator('#modelTitle').inner_text()=='Ruined Peak of Idis' and int(idis_view.locator('canvas').get_attribute('data-triangles'))>15000,'The new gallery exhibit opens the exact detailed geometry')
 page.keyboard.press('Escape');gallery.wait_for(state='visible')
 for ident,archetype in [('psd-144','emaritt-mining-town'),('psd-151','mountain-town'),('psd-177','helziver-mountain-courts'),('psd-179','rizerial-academy-courts'),('psd-180','hvella-terraced-courts'),('psd-182','ulgenton-coastal-ward')]:
  regional=gallery.locator('.model-index-card [data-model-index-id='+ident+']')
  regional.scroll_into_view_if_needed()
  check(regional.count()==1 and regional.locator('img').evaluate('async e=>{await e.decode();return e.naturalWidth===610}'),'Regional gallery native preview: '+ident)
  regional.click();model=page.locator('dialog.model-viewer');canvas=model.locator('canvas');canvas.wait_for(state='visible')
  check(canvas.get_attribute('data-archetype')==archetype and int(canvas.get_attribute('data-triangles'))>5000,'Regional gallery opens exact modeled town: '+ident)
  page.keyboard.press('Escape');gallery.wait_for(state='visible')
 gallery.locator('#modelIndexSearch').fill('Ulgenton')
 check(gallery.locator('.model-index-card').count()==1 and gallery.locator('[data-model-index-id=psd-182]').count()==1,'Regional landmark search resolves Ulgenton')
 gallery.locator('#modelIndexSearch').clear()
 gallery.locator('.model-index-card [data-model-index-id=psd-131]').click()
 model=page.locator('dialog.model-viewer');canvas=model.locator('canvas');canvas.wait_for(state='visible')
 page.evaluate("window.__uiModelCanvas=document.querySelector('dialog.model-viewer canvas')")
 description=model.locator('.model-life-description')
 en_description=description.inner_text()
 check(description.is_visible() and len(en_description)>80 and model.locator('.model-concept img').evaluate('async e=>{await e.decode();return e.naturalWidth>0}'),'Place model inspector includes its map dossier and painting')
 model.locator('[data-model-lang=uk]').click()
 check(page.evaluate("document.documentElement.lang==='uk' && document.querySelector('dialog.model-viewer canvas')===window.__uiModelCanvas"),'Model inspector changes language without destroying active WebGL canvas')
 check(model.locator('#modelTitle').inner_text()!='Vigerval' and model.locator('[data-model-lang=uk]').get_attribute('aria-pressed')=='true','Native model name and selected language are localized')
 uk_description=description.inner_text()
 check(len(uk_description)>80 and uk_description!=en_description,'Place dossier updates to Ukrainian')
 model.locator('[data-model-lang=ru]').click();ru_description=description.inner_text()
 check(len(ru_description)>80 and ru_description not in [en_description,uk_description],'Place dossier updates to Russian')
 model.locator('[data-model-lang=en]').click()
 snap(page,'model-inspector')
 page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(500)
 check(visible_width(model) and visible_width(model.locator('.model-viewer-head')),'Model viewer and language header fit narrow viewport')
 snap(page,'mobile-model-inspector')
 check(model.locator('.model-concept').is_visible() and description.is_visible() and visible_width(description),'Place painting and dossier remain present on mobile')
 description.scroll_into_view_if_needed();snap(page,'mobile-model-dossier')
 page.keyboard.press('Escape');gallery.wait_for(state='visible')
 check(visible_width(gallery),'Model gallery fits narrow viewport')
 snap(page,'mobile-model-gallery')
 page.set_viewport_size({'width':1440,'height':900});gallery.locator('[data-model-index-action=close]').click()
 click_home(page,'collection');model.wait_for(state='visible');model.locator('[data-life-id=horse]').click();canvas.wait_for(state='visible')
 check(model.locator('.model-life-description').is_visible() and model.locator('.model-disclaimer').count()==0,'Living model behavior description without redundant disclaimer')
 snap(page,'living-collection');page.keyboard.press('Escape');browser.close()
 # Rendering-disabled browser exercises the actual independent illustrated mode
 # with less GPU overhead; modal compositing is identical.
 browser=launch(p,False)
 page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');watch(page);ready(page,'en')
 click_home(page,'pantheon');divine=page.locator('dialog.pantheon-dialog');divine.wait_for(state='visible')
 check(divine.locator('.divine-card').count()==6,'Pantheon gallery shows the six portraits for its current allegiance')
 snap(page,'pantheon');divine.locator('.divine-card').first.click();snap(page,'deity')
 divine.locator('[data-divine-action=back]').click();divine.locator('[data-divine-action=web]').click()
 check(divine.locator('.divine-node').count()==18 and divine.locator('.divine-edge').count()==10,'Pantheon graph keeps the original relationships')
 snap(page,'pantheon-web');divine.locator('[data-divine-action=close]').click()
 click_home(page,'chronology');archive=page.locator('dialog.chronology-dialog');archive.wait_for(state='visible')
 check(archive.locator('.archive-person').count()==16,'Historical archive retains all sixteen dossiers')
 snap(page,'chronology');archive.locator('[data-archive-action=close]').click()
 click_home(page,'illustrated');page.locator('[data-action=art-index]').click()
 art=page.locator('dialog.art-index-dialog');art.wait_for(state='visible');art.locator('.art-index-feature-art img').evaluate('e=>e.decode()')
 check(art.locator('.gallery-full-card').count()==expected_gallery_count(),'Illustrated exhibition retains all mapped paintings')
 snap(page,'art-gallery');art.locator('.gallery-full-card').first.click();lightbox=page.locator('dialog.art-lightbox');lightbox.wait_for(state='visible');snap(page,'art-lightbox');page.keyboard.press('Escape');art.locator('[data-gallery-action=close]').click()
 find(page,'A lantern in the snow');nar=page.locator('#narrativeDialog');nar.wait_for(state='visible');snap(page,'dialogue')
 check(nar.locator('.nar-choice').count()>0,'Dialogue choices retain their functionality')
 nar.locator('[data-nar-target=ask-guide]').click()
 check(nar.locator('.nar-choice').count()>0,'Actual branching dialogue moves to next decision')
 page.keyboard.press('Escape');page.close()
 page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');watch(page);ready(page,'uk')
 page.locator('#mobileOpen').click()
 click_home(page,'pantheon',True);divine=page.locator('dialog.pantheon-dialog');divine.wait_for(state='visible')
 check(visible_width(divine),'Ukrainian pantheon fits phone width');snap(page,'mobile-pantheon')
 divine.locator('[data-divine-action=web]').click();check(visible_width(divine),'Ukrainian relation graph remains in phone width');snap(page,'mobile-pantheon-web')
 divine.locator('[data-divine-action=close]').click()
 open_home(page,True);page.locator('[data-action=chronology]').click();archive=page.locator('dialog.chronology-dialog');archive.wait_for(state='visible')
 check(visible_width(archive),'Historical archive fits phone width');snap(page,'mobile-chronology');archive.locator('[data-archive-action=close]').click()
 open_home(page,True);page.locator('[data-action=illustrated]').click();page.locator('[data-action=art-index]').click();art=page.locator('dialog.art-index-dialog');art.wait_for(state='visible')
 check(visible_width(art),'Illustrated gallery fits phone width');snap(page,'mobile-art-gallery');art.locator('[data-gallery-action=close]').click()
 page.locator('[data-lang=en]').click();find(page,'A lantern in the snow');nar=page.locator('#narrativeDialog');nar.wait_for(state='visible')
 check(visible_width(nar) and nar.locator('.nar-choice').first.evaluate('e=>e.getBoundingClientRect().width<=innerWidth'),'Mobile narrative and answer buttons fit')
 snap(page,'mobile-dialogue')
 browser.close()
 check(not errors,'No unexpected browser errors '+repr(errors))
s.shutdown();print('ALL UI CHAMBER CHECKS PASSED')
