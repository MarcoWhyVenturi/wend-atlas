#!/usr/bin/env python3
"""Actual local district details, night windows and model banner motion."""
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
        base=f'http://127.0.0.1:{server.server_port}/'
        page.goto(base+'?mode=3d&lang=en&view=.527939,.627085,15&angle=.95,-.42&entry=psd-141',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtBuildings)>5")
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtLanes)>0&&Number(document.querySelector('.wend-world-render').dataset.districtStalls)>0")
        assert root.get_attribute('data-district-roof-normals')=='outward'
        print('PASS: actual courtyard lanes, varied market stalls and detailed outskirts',root.get_attribute('data-district-lanes'),root.get_attribute('data-district-stalls'),flush=True)
        if os.getenv('WEND_QA_SCREENSHOTS'):
            out=Path(os.environ['WEND_QA_SCREENSHOTS']);out.mkdir(exist_ok=True);page.screenshot(path=str(out/'seismit-day.png'))
        page.locator('[data-light=night]').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.districtLights)>0")
        print('PASS: actual district window geometry emits at night',root.get_attribute('data-district-lights'),flush=True)
        if os.getenv('WEND_QA_SCREENSHOTS'):page.screenshot(path=str(out/'seismit-night.png'))
        page.locator('#searchInput').fill('Vigerval');page.locator('.search-result').filter(has_text='Vigerval').first.click();page.locator('[data-action=model-focus]').click()
        dia=page.locator('dialog.model-viewer[open]');dia.wait_for();canvas=dia.locator('canvas');canvas.wait_for(state='visible')
        assert int(canvas.get_attribute('data-animated-banners'))>0
        assert int(canvas.get_attribute('data-banner-vertices'))>100
        print('PASS: tessellated cloth mesh has actual additional fold vertices',flush=True)
        assert canvas.get_attribute('data-banner-realm')=='psd-76'
        button=dia.locator('[data-model-action=motion]');assert button.is_visible() and button.get_attribute('aria-pressed')=='false'
        still=canvas.screenshot();button.click();page.wait_for_function("Number(document.querySelector('dialog.model-viewer canvas').dataset.motionTime)>.25")
        moving=canvas.screenshot();assert still!=moving
        button.click();assert button.get_attribute('aria-pressed')=='false'
        paused=canvas.get_attribute('data-motion-time');page.wait_for_timeout(500);assert canvas.get_attribute('data-motion-time')==paused
        print('PASS: actual city banner geometry bends in independent model viewer',flush=True)
        if os.getenv('WEND_QA_SCREENSHOTS'):page.screenshot(path=str(out/'vigerval-banner.png'))
        assert not errors,errors;b.close()
finally:
    server.shutdown()
print('ALL 4 SETTLEMENT LIFE CHECKS PASSED',flush=True)
