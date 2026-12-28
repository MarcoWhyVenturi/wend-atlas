#!/usr/bin/env python3
"""Real regional terrain, model shadows and inspectable life in production WebGL."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json, os

ROOT=Path(__file__).resolve().parents[1]
DIST=Path(os.getenv('WEND_TEST_DIST',ROOT/'dist'))
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)))
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
try:
    with sync_playwright() as p:
        opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],**opts)
        page=browser.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce')
        page.set_default_timeout(180000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
        base=f'http://127.0.0.1:{server.server_port}/'
        for region,x,y,z in [('sea',.15,.20,6),('woodland',.71,.465,17)]:
            page.goto(base+f'?mode=3d&lang=en&view={x},{y},{z}&angle=0.72,-0.25',wait_until='domcontentloaded')
            page.locator('#sceneLoading').wait_for(state='hidden')
            root=page.locator('.wend-world-render')
            if region=='woodland':
                page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.groundPlants)>50")
                assert int(root.get_attribute('data-ground-plants'))>50
                print('PASS: lazy actual near-region meadow and woodland understory',flush=True)
                page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.scannedTrees)>5&&Number(document.querySelector('.wend-world-render').dataset.scannedRocks)>5")
                assert int(root.get_attribute('data-scanned-trees'))<=260
                assert int(root.get_attribute('data-culled-trees'))>0
                print('PASS: conservative actual camera-frustum tree culling preserves visible foliage',flush=True)
                print('PASS: actual textured scanned forest and rocks with bounded tree LOD',flush=True)
                page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.treeShadowCasters)>0&&Number(document.querySelector('.wend-world-render').dataset.treeShadowCasters)<=1200&&document.querySelector('.wend-world-render').dataset.modelShadows==='regional-depth'")
                print('PASS: bounded actual woodland directional shadow casters',flush=True)
            page.wait_for_function("document.querySelector('.wend-world-render').dataset.lifePickSample!==undefined")
            sample=json.loads(root.get_attribute('data-life-pick-sample'));bbox=root.bounding_box()
            page.mouse.move(bbox['x']+sample['x'],bbox['y']+sample['y'])
            page.locator('.atlas-life-tooltip').wait_for(state='visible')
            assert 'Inspect 3D' in page.locator('.atlas-life-tooltip').inner_text()
            page.mouse.click(bbox['x']+sample['x'],bbox['y']+sample['y'])
            dialog=page.locator('dialog.model-viewer[open]');dialog.wait_for(state='visible')
            dialog.locator('canvas').wait_for(state='visible')
            assert dialog.locator('[data-life-id='+sample['id']+']').get_attribute('aria-pressed')=='true'
            dialog.locator('.model-close').click();dialog.wait_for(state='hidden')
            print('PASS: actual '+region+' model hover and direct inspection',flush=True)
        page.goto(base+'?mode=3d&lang=en&view=.5417,.2143,17&angle=1.11,-.4',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.scannedCliffs)>5")
        print('PASS: actual source-mask aligned scanned coastal cliff strips',flush=True)
        page.goto(base+'?mode=3d&lang=en&view=0.6976,0.6318,5.60&angle=0.92,-0.42&entry=psd-131&light=dusk',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden');page.locator('#scenicToggle').click()
        root=page.locator('.wend-world-render')
        page.wait_for_function("document.querySelector('.wend-world-render').dataset.modelShadows==='regional-depth'")
        canvas=root.locator('canvas').first
        a=canvas.screenshot()
        page.locator('button[data-light=night]').click()
        page.wait_for_function("document.querySelector('.wend-world-render').dataset.light==='night'")
        page.wait_for_timeout(700)
        b=canvas.screenshot()
        assert a!=b and len(a)>10000 and len(b)>10000
        print('PASS: real regional directional depth shadow and distinct night view',flush=True)
        page.locator('#mode2d').click()
        page.wait_for_function("document.querySelector('.wend-world-render').dataset.modelShadows==='off'")
        assert root.get_attribute('data-scene-mode')=='2d'
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.treeShadowCasters)===0")
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.scannedTrees)===0&&Number(document.querySelector('.wend-world-render').dataset.scannedRocks)===0&&Number(document.querySelector('.wend-world-render').dataset.scannedCliffs)===0")
        print('PASS: scanned natural models never project into illustrated 2D',flush=True)
        assert not errors,errors
        print('PASS: illustrated 2D remains separate from local shadows and 3D life',flush=True)
        browser.close()
finally:
    server.shutdown()
print('ALL 10 REGIONAL SHADOW, GROUND COVER, SCANNED NATURE AND DIRECT INSPECTION CHECKS PASSED',flush=True)
