#!/usr/bin/env python3
"""Independent browser checks for the sculpted moving collection models."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os,struct,json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'dist'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)))
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
try:
    with sync_playwright() as p:
        args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
        b=p.chromium.launch(headless=True,args=args,**opts)
        page=b.new_page(viewport={'width':1250,'height':800},reduced_motion='reduce',accept_downloads=True)
        page.set_default_timeout(180000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon.ico' not in e.text else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden')
        root=page.locator('.wend-world-render')
        assert int(root.get_attribute('data-visible-wakes') or 0)>0
        page.locator('[data-action=collection]').click()
        dia=page.locator('dialog.model-viewer')
        for name,minimum in [('horse',30000),('deer',24000)]:
            dia.locator('[data-life-id='+name+']').click()
            canvas=dia.locator('canvas');canvas.wait_for(state='visible')
            assert dia.locator('.model-render-error').is_hidden()
            assert int(canvas.get_attribute('data-triangles'))>=minimum
            page.wait_for_timeout(400)
            still=canvas.screenshot()
            dia.locator('[data-model-action=motion]').click()
            page.wait_for_timeout(900)
            moving=canvas.screenshot()
            assert len(still)>10000 and len(moving)>10000 and still!=moving
            dia.locator('[data-model-action=motion]').click()
            assert dia.locator('[data-model-action=motion]').get_attribute('aria-pressed')=='false'
            print('PASS:',name,'sculpted geometry and independent actual pose changes',flush=True)
            if name=='horse':
                with page.expect_download(timeout=120000) as exported:
                    dia.locator('[data-model-action=export]').click()
                data=exported.value.path().read_bytes()
                magic,version,total=struct.unpack_from('<4sII',data,0)
                n,kind=struct.unpack_from('<I4s',data,12)
                model=json.loads(data[20:20+n])
                assert magic==b'glTF' and version==2 and total==len(data) and kind==b'JSON'
                assert len(model.get('meshes',[]))>10 and len(model.get('animations',[]))==1
                assert len(model['animations'][0]['channels'])>=8
                print('PASS: downloaded actual GLB geometry, materials and baked animation channels',flush=True)
        page.keyboard.press('Escape')
        assert not errors,errors
        print('ALL 3 SCULPTED WILDLIFE AND EXPORT CHECKS PASSED',flush=True)
        b.close()
finally:
    server.shutdown()
