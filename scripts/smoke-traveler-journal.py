#!/usr/bin/env python3
"""Actual traveler journal UI smoke on the 2D fallback; no GPU required."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1]
base=os.getenv('WEND_TEST_URL') or os.getenv('WEND_TEST_BASE')
server=None
if not base:
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(os.getenv('WEND_TEST_DIST',root/'dist')))))
    Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/'
base=base.rstrip('/')+'/'
shot=Path(os.environ['WEND_QA_SCREENSHOTS']) if os.getenv('WEND_QA_SCREENSHOTS') else None
if shot:shot.mkdir(parents=True,exist_ok=True)
key='wend-atlas-traveler-journal-v1'
with sync_playwright() as p:
    opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-webgl','--mute-audio'],**opts)
    page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(40000)
    def load(lang='en'):
        page.goto(base+'?mode=2d&lang='+lang+'&view=.5,.5,1.2',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden',timeout=120000)
    def search(name):
        page.locator('#searchInput').fill(name);page.locator('#searchResults .search-result').first.click()
    def journal():
        page.locator('[data-tab=world]').click();page.locator('[data-journal-action=open]').click()
    def state():return page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',key)
    load();search('Kerrot')
    btn=page.locator('[data-journal-action=favorite]');btn.wait_for();k=btn.get_attribute('data-journal-key');btn.click();assert btn.get_attribute('aria-pressed')=='true'
    read=page.locator('[data-journal-action=read]');read.click();assert read.get_attribute('aria-pressed')=='true'
    assert k in state()['visited'] and k in state()['favorites'] and k in state()['read']
    journal();panel=page.locator('.traveler-panel');assert panel.locator('[data-journal-action=record][data-journal-key="'+k+'"]').count()==1
    panel.locator('[data-journal-list=read]').click();assert panel.locator('[data-journal-key="'+k+'"]').count()>=1
    panel.locator('[data-journal-action=record][data-journal-key="'+k+'"]').click();assert page.locator('[data-journal-action=read]').get_attribute('aria-pressed')=='true'
    page.locator('[data-tab=journeys]').click();page.locator('[data-journey-start=heartlands]').click();page.locator('#panelContent [data-tour-stop="1"]').click();assert page.locator('#panelContent [data-tour-stop="1"]').get_attribute('aria-current')=='step'
    j=next(j for j in state()['journeys'] if j['id']=='heartlands');assert len(j['seen'])==2
    page.locator('[data-tab=world]').click();page.locator('[data-journal-action=open]').click();page.locator('[data-journal-route=heartlands]').wait_for();
    assert panel.locator('.traveler-record-link img').count()==1
    panel.locator('.traveler-record-link img').evaluate('(img)=>img.decode()')
    assert panel.locator('.traveler-record-link img').evaluate('(img)=>img.naturalWidth>0')
    if shot:page.screenshot(path=str(shot/'journal-en.png'))
    page.locator('[data-journal-route=heartlands]').click();assert page.locator('#panelContent [data-tour-stop="1"]').get_attribute('aria-current')=='step'
    load('uk');journal();assert k in state()['favorites'] and panel.locator('[data-journal-action=record][data-journal-key="'+k+'"]').count()==1
    # Locale change persists the underlying stable IDs, not translated text.
    assert not panel.locator('h1').inner_text().startswith('Traveler')
    page.locator('[data-lang=ru]').click();assert 'Журнал' in panel.locator('h1').text_content()
    page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(350)
    if not panel.is_visible():page.locator('#mobileOpen').click()
    assert panel.evaluate('(p)=>p.scrollWidth<=p.clientWidth+2')
    if shot:page.screenshot(path=str(shot/'journal-mobile-ru.png'))
    assert not errors,errors;print('PASS: favorite/read/visit, record return, two-stop resume, persistence, EN UK RU, mobile no overflow',flush=True)
    browser.close()
if server:server.shutdown()