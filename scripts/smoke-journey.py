#!/usr/bin/env python3
"""Actual scenic mode journey controls, optional reduced-motion choice and 2D fallback."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
DIST=Path(os.environ.get('WEND_TEST_DIST',ROOT/'dist'))
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)))
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
try:
    with sync_playwright() as p:
        opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        b=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],**opts)
        page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce');page.set_default_timeout(180000)
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view=.5,.5,1',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden')
        page.locator('[data-tab=journeys]').click();page.locator('[data-journey-start=heartlands]').click()
        toggle=page.locator('[data-tour-action=cinematic]');assert toggle.get_attribute('aria-pressed')=='false'
        page.wait_for_function("parseInt(document.querySelector('#zoomText').textContent)===380")
        print('PASS: reduced-motion users retain normal guided map by default',flush=True)
        toggle.click();assert toggle.get_attribute('aria-pressed')=='true'
        page.wait_for_function("parseInt(document.querySelector('#zoomText').textContent)===880&&Number(document.querySelector('.wend-world-render').dataset.cameraPhi)>1")
        first=page.locator('#coordsText').inner_text();assert '40.3' in first and '63.6' in first
        print('PASS: optional scenic harbor camera preserves exact geographic stop',flush=True)
        page.locator('#panelContent [data-tour-action=next]').click()
        page.wait_for_function("parseInt(document.querySelector('#zoomText').textContent)===980&&document.querySelector('.journey-now strong').textContent.includes('02')")
        second=page.locator('#coordsText').inner_text();assert first!=second and '41.4' in second
        print('PASS: next urban stop chooses distinct close-up camera and true coordinates',flush=True)
        hud=page.locator('#journeyHud').bounding_box();nav=page.locator('.world-navigator').bounding_box()
        assert nav['y']+nav['height']<=hud['y']+1
        label=page.locator('#journeyHud .journey-play span');assert label.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
        print('PASS: journey HUD and navigator no longer overlap; compact labels fit',flush=True)
        toggle.click();page.wait_for_function("parseInt(document.querySelector('#zoomText').textContent)===380")
        page.locator('#mode2d').click();assert toggle.count()==0
        assert not errors,errors
        print('PASS: normal journey and separate 2D remain available',flush=True);b.close()
finally:
    server.shutdown()
print('ALL 5 SCENIC JOURNEY CHECKS PASSED',flush=True)
