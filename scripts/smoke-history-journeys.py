#!/usr/bin/env python3
"""Opt-in runtime checks. Run against integrated dist; 2D fallback, no hardware GPU needed."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,traceback
ROOT=Path(__file__).resolve().parents[1]
DIST=Path(os.environ.get('WEND_TEST_DIST', ROOT/'dist'))
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        hardware=os.getenv('WEND_HARDWARE')=='1'
        args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--mute-audio'] if hardware else ['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']
        browser=p.chromium.launch(headless=True,args=args,**opts)
        page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
        page.set_default_timeout(60000)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        mode='3d' if hardware else '2d'
        page.goto(f'http://127.0.0.1:{server.server_port}/?mode={mode}&lang=en&view=.5,.5,1',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden',timeout=180000)
        page.wait_for_function('m=>document.querySelector("#mapFrame").dataset.mode===m',arg=mode,timeout=180000)
        panel=page.locator('#panelContent')
        def chapter(text):
            page.wait_for_function('(text)=>document.querySelector("#panelContent .historical-episode")?.textContent.includes(text)',arg=text)
        def coords(x,y):
            page.wait_for_function("xy=>{let t=document.querySelector('#coordsText').textContent;return t.includes('X '+xy[0].toFixed(1))&&t.includes('Y '+xy[1].toFixed(1))}",arg=[x,y])
        def spoiler_toggle():
            page.locator('#openLayers').click()
            page.locator('#layersPanel [data-layer=spoilers]').click()
            page.locator('#openLayers').click()
        def exit_route():
            page.locator('#journeyHud [data-tour-action=exit]').click()
        def search(text):
            page.locator('#searchInput').fill(text)
            page.locator('#searchResults [data-search-index]').filter(has_text=text).first.click()
        page.locator('[data-tab=journeys]').click()
        assert panel.locator('[data-journey-start]').count()==4
        panel.locator('[data-journey-group=event]').click()
        assert panel.locator('[data-journey-start=history-event-second-turmoil]').count()==0
        panel.locator('[data-journey-group=hero]').click()
        assert panel.locator('[data-journey-start=history-person-amalia-iznaver]').count()==1
        panel.locator('[data-journey-start=history-person-amalia-iznaver]').click()
        chapter('Amalia arrived in the Union')
        assert panel.locator('[data-tour-stop]').count()==2
        first=page.locator('#coordsText').inner_text()
        panel.locator('[data-tour-action=next]').click()
        chapter('The events surrounding Kerrot')
        assert page.locator('#coordsText').inner_text()!=first
        panel.locator('[data-tour-action=prev]').click()
        chapter('Amalia arrived in the Union')
        page.locator('.language-picker [data-lang=uk]').click()
        chapter('Амалія')
        page.locator('.language-picker [data-lang=en]').click()
        print('PASS: thematic hero route, map camera, reversible chapters and locale',flush=True)
        spoiler_toggle()
        assert panel.locator('[data-tour-stop]').count()==4
        panel.locator('[data-tour-stop="2"]').click()
        chapter('After the fire in Kerrot')
        spoiler_toggle()
        chapter('Amalia arrived in the Union')
        assert panel.locator('[data-tour-stop]').count()==2
        assert 'Rifus' not in panel.locator('.journey-stop-list').inner_text()
        print('PASS: chapter-level spoiler changes reconcile active camera and itinerary',flush=True)
        exit_route()
        search('Anni Erbir')
        card=page.locator('#history-person-anni-erbir')
        card.locator('[data-archive-journey]').click()
        chapter('Bassena was home')
        panel.locator('[data-tour-action=next]').click()
        chapter('Erbir organized an expedition')
        coords(74.267578125,71.61531279178338)
        if os.getenv('WEND_HISTORY_PROOF'):
            page.wait_for_timeout(300)
            page.screenshot(path=str(Path(os.environ['WEND_HISTORY_PROOF'])/f'history-hero-{mode}.png'))
        exit_route()
        search('Northern battlefields')
        panel.locator('[data-journey-start=history-event-staden]').click()
        chapter('The passage opened')
        panel.locator('[data-tour-action=next]').click()
        chapter('Staden Refuge records')
        coords(55.442375,28.587319)
        assert panel.locator('.journey-note').count()==0
        notes=panel.locator('.historical-episode .source-section')
        assert notes.locator('p').count()==1 and not notes.locator('p').is_visible()
        notes.locator('summary').click()
        assert notes.locator('p').is_visible() and 'thematic exploration' in notes.locator('p').inner_text()
        notes.locator('summary').click()
        print('PASS: chronicle is immersive and methodology remains accessible in source notes',flush=True)
        if os.getenv('WEND_HISTORY_PROOF'):
            page.wait_for_timeout(300)
            page.screenshot(path=str(Path(os.environ['WEND_HISTORY_PROOF'])/f'history-event-{mode}.png'))
        exit_route()
        assert not errors,errors
        print('PASS: archive and chronicle entry links start actual illustrated journeys',flush=True)
        print('ALL HISTORICAL JOURNEY RUNTIME SMOKES PASSED',flush=True)
        browser.close()
finally:
    server.shutdown()
