#!/usr/bin/env python3
"""Verify that only source ash-biome terrain supports the new 3D dead woodland."""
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
        page.goto(base+'?mode=3d&lang=en&view=.663,.715,17&angle=.96,-.42&entry=author-export-92',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.deadTrees)>25")
        print('PASS: real branch geometry in the mapped ash biome',root.get_attribute('data-dead-trees'), 'of',root.get_attribute('data-dead-tree-count'),flush=True)
        if os.getenv('WEND_QA_SCREENSHOTS'):
            out=Path(os.environ['WEND_QA_SCREENSHOTS']);out.mkdir(exist_ok=True);page.screenshot(path=str(out/'okaime-ashwood.png'))
        page.locator('#mode2d').click();page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.deadTrees)===0")
        print('PASS: independent illustrated 2D contains no deadwood overlay',flush=True)
        page.goto(base+'?mode=3d&lang=en&view=.527939,.627085,16&angle=.95,-.42&entry=psd-141',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden');page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.deadTrees)===0")
        assert not errors,errors
        print('PASS: unburnt region remains untouched',flush=True);b.close()
finally:
    server.shutdown()
print('ALL 3 REGIONAL ASHWOOD CHECKS PASSED',flush=True)
