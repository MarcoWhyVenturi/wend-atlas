"""Opt-in runtime checks of the integrated bestiary. Uses 2D DOM fallback; no hardware GPU."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=None
url=os.getenv('WEND_TEST_BASE')
if not url:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(os.getenv('WEND_TEST_DIST', ROOT/'dist')))))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
url=url.rstrip('/')+'/'
try:
    with sync_playwright() as p:
        opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-webgl','--mute-audio'],**opts)
        page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
        page.set_default_timeout(30000)
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        out=os.getenv('WEND_QA_SCREENSHOTS')
        if out: Path(out).mkdir(parents=True,exist_ok=True)
        def open_dialog(lang='en',mobile=False):
            page.goto(url+f'?mode=2d&lang={lang}&view=.5,.5,1',wait_until='domcontentloaded')
            page.locator('#sceneLoading').wait_for(state='hidden',timeout=120000)
            if mobile and page.locator('#mobileOpen').get_attribute('aria-expanded')!='true':
                page.locator('#mobileOpen').click()
            page.locator('[data-action=bestiary]').first.click()
            dialog=page.locator('.bestiary-dialog[open]')
            dialog.wait_for(state='visible')
            return dialog
        d=open_dialog()
        assert d.locator('.bestiary-card').count()==14
        assert d.locator('img').evaluate_all("async imgs=>{await Promise.all(imgs.map(i=>{i.loading='eager';return i.decode()}));return imgs.every(i=>i.naturalWidth>0)}")
        if out: page.screenshot(path=str(Path(out)/'bestiary-desktop.png'))
        d.locator('[data-bestiary-filter=bird]').click();assert d.locator('.bestiary-card').count()==3
        d.locator('[data-bestiary-filter=creature]').click();assert d.locator('.bestiary-card').count()==2
        assert d.locator('[data-bestiary-entry=giant-wilds]').count()==1
        d.locator('[data-bestiary-filter=legend]').click();assert d.locator('.bestiary-card').count()==2
        d.locator('[data-bestiary-filter=animal]').click();assert d.locator('.bestiary-card').count()==7
        d.locator('[data-bestiary-entry=wolf] [data-bestiary-related=urnas-spirits]').click()
        assert d.locator('[data-bestiary-filter=legend]').get_attribute('aria-pressed')=='true'
        assert d.locator('[data-bestiary-entry=urnas-spirits]').is_visible()
        d.locator('[data-bestiary-filter=all]').click()
        d.locator('input').fill('Гігантські Дикі')
        assert d.locator('.bestiary-card').count()==1
        assert d.locator('[data-bestiary-entry=giant-wilds]').is_visible()
        d.locator('input').fill('nomatchzxy');assert d.locator('.bestiary-empty').is_visible()
        d.locator('input').fill('')
        d.locator('[data-bestiary-lang=uk]').click()
        assert 'Бестіарій' in d.locator('#bestiaryTitle').inner_text()
        d.locator('[data-bestiary-lang=ru]').click()
        assert 'Бестиарий' in d.locator('#bestiaryTitle').inner_text()
        d.locator('[data-bestiary-lang=en]').click()
        habitat=d.locator('[data-bestiary-entry=horse] [data-bestiary-x]').first
        coords=[float(habitat.get_attribute('data-bestiary-x'))*100,float(habitat.get_attribute('data-bestiary-y'))*100]
        habitat.click();d.wait_for(state='hidden')
        page.wait_for_function("xy=>{const s=document.querySelector('#coordsText')?.textContent||'';return s.includes('X '+xy[0].toFixed(1))&&s.includes('Y '+xy[1].toFixed(1))}",arg=coords)
        d=open_dialog()
        d.locator('[data-bestiary-entry=giant-wilds] [data-bestiary-place]').click();d.wait_for(state='hidden')
        page.wait_for_function("document.querySelector('#panelContent h1')?.textContent.includes('Dense Idle Forest')")
        page.set_viewport_size({'width':390,'height':844})
        d=open_dialog('uk',True)
        assert d.locator('.bestiary-card').count()==14
        metrics=d.evaluate("e=>({width:e.clientWidth,scroll:e.scrollWidth,columns:getComputedStyle(e.querySelector('.bestiary-grid')).gridTemplateColumns})")
        assert metrics['scroll']<=metrics['width']+2 and len(metrics['columns'].split())==1,metrics
        assert d.locator('.bestiary-close').bounding_box()['height']>=44
        if out: page.screenshot(path=str(Path(out)/'bestiary-mobile-uk.png'))
        page.keyboard.press('Escape');d.wait_for(state='hidden')
        assert not errors,errors
        browser.close()
        print('PASS: bestiary artwork, categories, search, 3 locales, related lore, habitat and place links, mobile single-column and keyboard close',flush=True)
finally:
    if server: server.shutdown();server.server_close()
