#!/usr/bin/env python3
"""Smoke test for integrated compare + introduction UX (2D, no hardware GPU).
Set WEND_TEST_URL to a separate candidate preview; otherwise serves WEND_TEST_DIST/dist.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright
import os

ROOT=Path(__file__).resolve().parents[1]
base=os.getenv('WEND_TEST_URL','').rstrip('/')
server=None
if not base:
    dist=Path(os.environ.get('WEND_TEST_DIST', ROOT/'dist'))
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args): pass
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(dist)))
    Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}'
ss=Path(os.environ['WEND_QA_SCREENSHOTS']) if os.getenv('WEND_QA_SCREENSHOTS') else None
if ss:ss.mkdir(parents=True,exist_ok=True)
def open_view(page,**params):
    q={'mode':'2d','lang':'en','view':'.5,.5,1.2',**params}
    page.goto(base+'/?'+urlencode(q),wait_until='domcontentloaded')
    page.locator('#mapFrame').wait_for(state='attached',timeout=180000)
    page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000)
    page.wait_for_function('document.querySelector("#mapFrame")?.dataset.mode==="2d"',timeout=180000)
def shot(page,name):
    if ss:page.screenshot(path=str(ss/(name+'.png')))
def show_layers(page):
    if not page.locator('#layersPanel').is_visible():page.locator('#openLayers').click()
def groups(page):
    return page.locator('[data-epoch-compare-open]').count()
def marks(page):
    return page.locator('[data-id^="epoch-compare:"],[data-marker^="epoch-compare:"]').count()
try:
    with sync_playwright() as p:
        opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-webgl','--mute-audio'],**opts)
        context=browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
        page=context.new_page()
        page.set_default_timeout(60000)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        open_view(page)
        page.locator('.atlas-intro-card').wait_for(state='visible')
        assert not page.locator('.atlas-intro-dialog').is_visible()
        shot(page,'first-visit')
        page.locator('[data-intro-open]').click()
        intro=page.locator('.atlas-intro-dialog')
        assert intro.is_visible() and intro.locator('li').count()==3
        shot(page,'intro-dialog')
        intro.locator('[data-intro-skip]').click()
        assert not intro.is_visible() and page.locator('.atlas-intro-card').count()==0
        page.reload(wait_until='domcontentloaded')
        page.locator('#mapFrame').wait_for(state='attached',timeout=180000)
        page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000)
        assert page.locator('.atlas-intro-card').count()==0
        page.locator('#about').click()
        page.locator('[data-intro-guide]').click()
        assert intro.is_visible()
        intro.locator('[data-intro-start]').click()
        page.locator('#journeyHud').wait_for(state='visible')
        assert page.locator('#journeyHud .journey-hud-heading small').text_content()=='The Heartlands'; assert page.locator('#journeyHud .journey-hud-count').text_content()=='01/06'
        assert not intro.is_visible() and not page.locator('#guideDialog').is_visible()
        assert page.locator('#journeyHud [data-tour-action="play"]').is_visible()
        page.locator('#journeyHud [data-tour-action="exit"]').click()
        print('PASS: optional introduction, instructions, skip persistence, Guide replay, actual six-stop journey',flush=True)
        show_layers(page)
        page.locator('[data-lens="history"]').click()
        page.locator('[data-epoch-compare-toggle]').click()
        assert page.locator('#worldEvidenceOptions').is_hidden()
        assert groups(page)==12 and marks(page)==12,(groups(page),marks(page))
        assert page.locator('#layersPanel [data-layer="roads"]').get_attribute('aria-checked')=='false'
        assert page.locator('#layersPanel [data-layer="borders"]').get_attribute('aria-checked')=='false'
        shot(page,'compare-map')
        page.locator('[data-epoch-period="1"]').select_option('during')
        assert groups(page)==4 and marks(page)==4,(groups(page),marks(page))
        both=page.locator('[data-epoch-compare-open]').filter(has=page.locator('[data-epoch-side="both"]')).first
        both.click()
        modal=page.locator('.epoch-compare-dialog')
        assert modal.is_visible()
        assert modal.locator('.epoch-compare-column[data-epoch-side="a"] article').count()>0
        assert modal.locator('.epoch-compare-column[data-epoch-side="b"] article').count()>0
        assert 'No record is not evidence of absence' in modal.inner_text()
        shot(page,'compare-details')
        modal.locator('[data-epoch-close]').click()
        page.locator('#layersPanel [data-layer="spoilers"]').click()
        assert groups(page)==7 and marks(page)==7,(groups(page),marks(page))
        page.locator('#layersPanel [data-layer="spoilers"]').click()
        assert groups(page)==4 and marks(page)==4
        page.locator('[data-epoch-compare-toggle]').click()
        assert page.locator('#worldEvidenceOptions').is_visible() and marks(page)==0
        print('PASS: same-map 12 before/after anchors, pair update, parallel detail, spoiler gate and return to single era',flush=True)
        open_view(page,lens='history',compare='during,after',lang='uk')
        show_layers(page)
        assert page.locator('[data-epoch-compare-toggle]').get_attribute('aria-pressed')=='true'
        assert 'Повернутися' in page.locator('[data-epoch-compare-toggle]').inner_text()
        assert groups(page)==10 and marks(page)==10
        print('PASS: translated share-state restore, hidden spoilers, map markers',flush=True)
        assert not errors,errors
        context.close()
        mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True,reduced_motion='reduce')
        mp=mobile.new_page();mp.set_default_timeout(60000)
        open_view(mp,lang='uk')
        if not mp.locator('.atlas-intro-card').is_visible():mp.locator('#mobileOpen').click()
        mp.locator('[data-intro-open]').click()
        md=mp.locator('.atlas-intro-dialog')
        assert md.is_visible() and md.locator('li').count()==3
        box=md.bounding_box();assert box and box['width']<=390 and box['height']<=844
        assert md.evaluate('(el)=>el.scrollWidth<=el.clientWidth+2')
        shot(mp,'intro-mobile-uk')
        md.locator('[data-intro-skip]').click()
        # Restore compare directly in phone locale, avoid the reading drawer.
        open_view(mp,lens='history',compare='before,during',lang='ru')
        show_layers(mp)
        assert groups(mp)==4 and marks(mp)==4
        mp.locator('[data-epoch-compare-open]').first.click()
        modal=mp.locator('.epoch-compare-dialog')
        assert modal.is_visible() and modal.locator('.epoch-compare-head small').text_content()=='Сквозь века'
        assert modal.evaluate('(el)=>el.scrollWidth<=el.clientWidth+2')
        shot(mp,'compare-mobile-ru')
        print('PASS: 390x844 touch layouts in Ukrainian and Russian, no horizontal dialog overflow',flush=True)
        mobile.close();browser.close()
finally:
    if server:server.shutdown()
