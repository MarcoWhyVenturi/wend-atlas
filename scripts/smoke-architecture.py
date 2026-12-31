#!/usr/bin/env python3
"""Real regional landmark regression, isolated from the photo/flow browser.

The main production suite checks the first four signature cities. This second
fresh software-WebGL renderer verifies all other capitals and regional styles.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'dist'
if not (DIST/'index.html').exists(): raise SystemExit('Run npm run build first.')
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)))
thread=Thread(target=server.serve_forever,daemon=True);thread.start()
url=f'http://127.0.0.1:{server.server_port}/'
models=[('Arkheit','arkheit-harbor-capital'),('Asaliy','asaliy-council'),('Fer','fer-military-citadel'),('Mirr','mirr-old-market'),('Asgin','asgin-island-capital'),('Vegeliad','vegeliad-court'),('Nafaret','nafaret-curio-town'),('Community of Ebb','woodland-hall'),('Helziver','helziver-mountain-courts'),('Rizerial','rizerial-academy-courts'),('Hvella','hvella-terraced-courts'),('Virminyon','indram-port')]
try:
    with sync_playwright() as p:
        args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        cfg={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        b=p.chromium.launch(args=args,**cfg)
        page=b.new_page(viewport={'width':1280,'height':800},reduced_motion='reduce')
        page.set_default_timeout(180000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon.ico' not in e.text else None)
        page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and not r.url.endswith('favicon.ico') else None)
        page.goto(url,wait_until='domcontentloaded',timeout=180000)
        page.locator('#sceneLoading').wait_for(state='hidden')
        assert page.locator('#mapFrame').get_attribute('data-mode')=='3d'
        # Use the lighter map while navigating between cities. The inspector
        # itself continues to draw the exact detailed model at native quality.
        page.locator('#openLayers').click()
        page.locator('button[data-graphics=low]').click()
        page.locator('#closeLayers').click()
        dialog=page.locator('dialog.model-viewer')
        for name,archetype in models:
            page.locator('#searchInput').fill(name)
            page.locator('.search-result').filter(has_text=name).first.click()
            page.locator('[data-action=model-focus]').click()
            dialog.wait_for(state='visible')
            canvas=dialog.locator('canvas');canvas.wait_for(state='visible')
            assert dialog.locator('#modelTitle').inner_text()==name
            assert canvas.get_attribute('data-archetype')==archetype and int(canvas.get_attribute('data-triangles'))>5000,(name,archetype,canvas.get_attribute('data-archetype'),canvas.get_attribute('data-triangles'))
            assert dialog.locator('.model-render-error').is_hidden()
            if os.getenv('WEND_QA_SCREENSHOTS'):
                folder=Path(os.environ['WEND_QA_SCREENSHOTS']);folder.mkdir(parents=True,exist_ok=True)
                page.wait_for_timeout(700);page.screenshot(path=str(folder/(name.lower().replace(' ','-')+'.png')))
            page.keyboard.press('Escape');dialog.wait_for(state='hidden')
            print('PASS:',name,archetype,flush=True)
        assert not errors,errors
        print(f'ALL {len(models)} REGIONAL ARCHITECTURE CHECKS PASSED',flush=True)
        b.close()
finally:
    server.shutdown();server.server_close();thread.join(timeout=5)
