#!/usr/bin/env python3
"""Playable smoke test for the free-travel UI; 2D fallback, no GPU required.
Run against the integrated candidate via WEND_TEST_URL or local dist.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import os
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
proof=os.getenv('WEND_FREE_TRAVEL_PROOF') or os.getenv('WEND_QA_SCREENSHOTS')
if proof:Path(proof).mkdir(parents=True,exist_ok=True)
server=None
base=os.getenv('WEND_TEST_URL') or os.getenv('WEND_TEST_BASE')
if not base:
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')))
    Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/'

def screenshot(page,name):
    if proof:page.screenshot(path=str(Path(proof)/name))
try:
    with sync_playwright() as p:
        opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-webgl','--mute-audio'],**opts)
        errors=[]
        def ready(page,lang):
            page.set_default_timeout(60000)
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(base.rstrip('/')+f'/?mode=2d&lang={lang}&view=.5,.5,1',wait_until='domcontentloaded')
            page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000)
            page.wait_for_function('document.querySelector("#mapFrame").dataset.mode==="2d"',timeout=180000)
        route_line='#atlasScene svg polyline[stroke="#f6cc83"]'
        route_rings='#atlasScene svg circle[stroke="#f7d28b"]'
        page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
        ready(page,'en')
        page.locator('[data-tab=journeys]').click()
        panel=page.locator('#panelContent')
        assert panel.locator('[data-journey-start]').count()==4
        card=panel.locator('[data-action="free-travel"]')
        d=page.locator('.free-travel-dialog')
        card.click(); d.wait_for(state='visible')
        assert d.locator('[name="from"] option').count()==52
        assert d.locator('[name="from"] option[value^="supp-irvainen"]').count()==0
        assert d.locator('[name="from"] option[value="psd-142"]').count()==0
        def plan(a,b,mode):
            d.locator('select[name="from"]').select_option(a)
            d.locator('select[name="to"]').select_option(b)
            d.locator(f'label:has(input[name="mode"][value="{mode}"])').click()
            d.locator('button[type="submit"]').click()
        plan('psd-131','psd-151','land')
        assert d.locator('.free-travel-result li').count()>=1
        assert 'Vigerval' in d.locator('.free-travel-result').inner_text()
        screenshot(page,'free-travel-land.png')
        d.locator('[data-free-travel-leg="0"]').click()
        d.wait_for(state='hidden')
        page.locator(route_line).wait_for()
        assert page.locator(route_rings).count()==2
        assert len(page.locator(route_line).get_attribute('points').split())>2
        screenshot(page,'free-travel-land-map.png')
        card.click()
        # Change the plan: the previous map overlay must disappear.
        plan('psd-162','psd-163','land')
        assert 'No connected route' in d.locator('.free-travel-empty').inner_text()
        assert page.locator(route_rings).count()==0
        plan('psd-141','psd-162','mixed')
        result=d.locator('.free-travel-result')
        assert result.locator('li').count()==2
        text=result.inner_text()
        assert all(s in text for s in ('Seismit','Revirrium','Asgin','Roads','Sea'))
        screenshot(page,'free-travel-mixed.png')
        # The full map view draws separate road/sea polylines so it does
        # not invent any local connector from road end to harbor water.
        d.locator('[data-free-travel-action="show-all"]').click()
        d.wait_for(state='hidden')
        shadows='#atlasScene svg polyline[stroke="#152020"]'
        page.wait_for_function('document.querySelectorAll(\'#atlasScene svg polyline[stroke="#f6cc83"]\').length===2')
        assert page.locator(shadows).count()==2
        assert page.locator(route_rings).count()==4
        screenshot(page,'free-travel-full-map.png')
        card.click()
        d.locator('[data-free-travel-action="clear-preview"]').click()
        assert page.locator(route_line).count()==0
        assert page.locator(shadows).count()==0
        assert page.locator(route_rings).count()==0
        d.locator('[data-free-travel-leg="1"]').click()
        d.wait_for(state='hidden')
        page.locator(route_line).wait_for()
        assert page.locator(route_rings).count()==2
        screenshot(page,'free-travel-sea-map.png')
        card.click()
        d.locator('[data-free-travel-action="clear-preview"]').click()
        assert page.locator(route_rings).count()==0
        d.locator('[data-free-travel-action="close"]').click()
        # A pre-existing geographic tour must still place its full set of
        # stop rings, rather than inherit endpoint-only planner selection.
        panel.locator('[data-journey-start="heartlands"]').click()
        page.locator('#journeyHud').wait_for(state='visible')
        page.locator(route_line).wait_for()
        assert page.locator(route_rings).count()==6
        page.locator('#journeyHud [data-tour-action="exit"]').click()
        assert page.locator(route_rings).count()==0
        print('PASS: land and mixed routes, separate full-route segments, endpoint-only map rings, clearing, disconnected land route, and existing 6-stop tour',flush=True)
        page.close()
        ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True,reduced_motion='reduce')
        mp=ctx.new_page();ready(mp,'uk')
        if mp.locator('#mobileOpen').get_attribute('aria-expanded')!='true':mp.locator('#mobileOpen').click()
        mp.locator('[data-tab=journeys]').click()
        mp.locator('#panelContent [data-action="free-travel"]').click()
        md=mp.locator('.free-travel-dialog');md.wait_for(state='visible')
        assert md.locator('#freeTravelTitle').inner_text()=='Вільна подорож'
        md.locator('select[name="from"]').select_option('psd-162')
        md.locator('select[name="to"]').select_option('psd-163')
        md.locator('label:has(input[name="mode"][value="sea"])').click()
        md.locator('button[type="submit"]').click()
        assert md.locator('.free-travel-result li').count()>=1
        assert md.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert md.bounding_box()['width']<=390
        screenshot(mp,'free-travel-mobile-uk.png')
        md.locator('[data-free-travel-action="close"]').click()
        if mp.locator('#mobileOpen').get_attribute('aria-expanded')=='true':mp.locator('#mobileClose').click()
        mp.locator('.language-picker [data-lang="ru"]').click()
        if mp.locator('#mobileOpen').get_attribute('aria-expanded')!='true':
            mp.locator('#mobileOpen').click()
        mp.locator('#panelContent [data-action="free-travel"]').click()
        assert md.locator('#freeTravelTitle').inner_text()=='Свободное путешествие'
        assert md.locator('.free-travel-result li').count()>=1
        assert md.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        screenshot(mp,'free-travel-mobile-ru.png')
        ctx.close();browser.close()
        assert not errors,errors
        print('PASS: 390x844 Ukrainian/Russian touch UI, preserved route, no horizontal overflow, no page errors',flush=True)
finally:
    if server:server.shutdown()
