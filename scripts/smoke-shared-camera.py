"""Shared camera startup: prime only a valid explicit 3D view, preserve restoring/fallback."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
errors=[]
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1': args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
opts={'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=args,**opts)
        page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
        page.set_default_timeout(180000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
        page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
        page.add_init_script("""localStorage.setItem('wend-atlas-graphics','high');localStorage.setItem('wend-atlas-sound-enabled','false');window.zoomDuringLoading=[];new MutationObserver(()=>{const l=document.querySelector('#sceneLoading'),z=document.querySelector('#zoomText')?.textContent;if(l&&!l.hidden&&z&&!window.zoomDuringLoading.includes(z))window.zoomDuringLoading.push(z)}).observe(document,{subtree:true,childList:true,attributes:true});""")
        def load(q):
            page.goto(url+q,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
        def zoom(s): page.wait_for_function("s=>document.querySelector('#zoomText')?.textContent===s",arg=s)
        def mode(s): page.wait_for_function("s=>document.querySelector('#mapFrame')?.dataset.mode===s",arg=s)
        def title(s): page.wait_for_function("s=>document.querySelector('.detail-head h1')?.textContent===s",arg=s)
        load('?mode=3d&lang=en&view=.5544237485448196,.28587319243604004,36&angle=1.01,-.42&entry=psd-174&light=day')
        zoom('3600%');mode('3d');title('Staden Refuge')
        assert '3600%' in page.evaluate('window.zoomDuringLoading')
        root=page.locator('.wend-world-render')
        assert root.get_attribute('data-camera-phi')=='1.0100' and root.get_attribute('data-camera-theta')=='-0.4200'
        marker=page.locator('.wend-map-marker[data-id=psd-174]')
        assert marker.get_attribute('data-selected')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
        assert '55.4' in page.locator('#coordsText').inner_text() and '28.6' in page.locator('#coordsText').inner_text()
        page.locator('#mode2d').click();mode('2d');title('Staden Refuge')
        assert marker.get_attribute('data-selected')=='true'
        page.locator('#mode3d').click();mode('3d');title('Staden Refuge');zoom('3600%')
        print('PASS: 3D regional camera active during loading, exact selected source, coordinates, angle and 2D/3D round-trip',flush=True)
        load('?mode=2d&lang=en&view=.5544237485448196,.28587319243604004,3&entry=psd-174')
        zoom('300%');mode('2d');title('Staden Refuge')
        assert '300%' not in page.evaluate('window.zoomDuringLoading')
        print('PASS: explicit 2D link remains on existing restore path',flush=True)
        load('?mode=3d&lang=en&view=NaN,.285,36&angle=1.01,-.42')
        mode('3d');zoom('100%');assert '3600%' not in page.evaluate('window.zoomDuringLoading')
        assert not errors,errors
        print('PASS: invalid 3D link remains at global overview; no JS or HTTP errors',flush=True)
        b.close()
finally:
    server.shutdown();server.server_close()
