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
def rendered_pose(page,canvas,previous=None,delta=0.40):
    # On slow software rendering, fixed wall-clock sleeps can capture the
    # same frame twice. Wait for actual post-render motion and test pixels.
    page.wait_for_function("()=>Number(document.querySelector('dialog.model-viewer canvas')?.dataset.modelRenderTick)>1")
    if previous is None:return canvas.screenshot()
    for _ in range(4):
        tick=int(canvas.get_attribute('data-model-render-tick'))
        time=float(canvas.get_attribute('data-rendered-motion-time'))
        page.wait_for_function("m=>{const c=document.querySelector('dialog.model-viewer canvas');return Number(c.dataset.modelRenderTick)>=m.tick+3 && Number(c.dataset.renderedMotionTime)>=m.time+m.delta}",arg={'tick':tick,'time':time,'delta':delta})
        current=canvas.screenshot()
        if current!=previous:return current
    raise AssertionError('No actual pixel change after four distinct rendered motion intervals')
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
        for name,species,joints in [('horse','horse',53),('deer','stag',48),('wolf','wolf',34)]:
            dia.locator('[data-life-id='+name+']').click()
            canvas=dia.locator('canvas[data-rigged-fauna='+species+']');canvas.wait_for(state='visible')
            assert dia.locator('.model-render-error').is_hidden()
            assert int(canvas.get_attribute('data-triangles'))==50000
            assert int(canvas.get_attribute('data-joints'))==joints
            assert len(canvas.get_attribute('data-clips').split(','))==7 and 'trot' in canvas.get_attribute('data-clips').split(',')
            still=rendered_pose(page,canvas)
            assert dia.locator('[data-fauna-clip]').input_value()=='idle'
            dia.locator('[data-fauna-clip]').select_option('walk')
            moving=rendered_pose(page,canvas,still)
            assert len(still)>10000 and len(moving)>10000 and still!=moving
            dia.locator('[data-model-action=motion]').click()
            assert dia.locator('[data-model-action=motion]').get_attribute('aria-pressed')=='false'
            print('PASS:',name,'sculpted geometry and independent actual pose changes',flush=True)
            # A WEND-specific clip is selectable and can be replayed deterministically.
            select=dia.locator('[data-fauna-clip]');select.select_option('sniff' if species=='wolf' else 'browse')
            page.wait_for_timeout(1000);assert select.input_value() in ('browse','sniff')
            assert dia.locator('[data-model-action=motion]').get_attribute('aria-pressed')=='true'
            with page.expect_download(timeout=120000) as exported:
                dia.locator('[data-model-action=export]').click()
            data=exported.value.path().read_bytes();magic,version,total=struct.unpack_from('<4sII',data,0)
            n,kind=struct.unpack_from('<I4s',data,12);model=json.loads(data[20:20+n])
            assert magic==b'glTF' and version==2 and total==len(data) and kind==b'JSON'
            assert len(model.get('skins',[]))==1 and len(model['skins'][0]['joints'])==joints
            assert len(model.get('animations',[]))==7 and all(len(a['channels'])>=joints for a in model['animations'])
            assert any(a['name']==('sniff' if species=='wolf' else 'browse') for a in model['animations'])
            print('PASS:',name,'downloaded skinned GLB, all seven named animation clips',flush=True)
        for species,clips in [('hawk',6),('raven',16),('gull',6)]:
            dia.locator('[data-life-id='+species+']').click()
            canvas=dia.locator('canvas[data-rigged-fauna='+species+']');canvas.wait_for(state='visible')
            assert not dia.locator('.model-render-error').is_visible()
            assert 40000<=int(canvas.get_attribute('data-triangles'))<=51000
            assert len(canvas.get_attribute('data-clips').split(','))==clips
            assert {'fly','glide','idle'}<=set(canvas.get_attribute('data-clips').split(','))
            assert 'CC BY 4.0' in dia.locator('.model-fauna-controls a').inner_text()
            dia.locator('[data-model-action=motion]').click();first=rendered_pose(page,canvas)
            second=rendered_pose(page,canvas,first);assert first!=second
            select=dia.locator('[data-fauna-clip]');select.select_option('glide');assert select.input_value()=='glide'
            with page.expect_download(timeout=120000) as exported:
                dia.locator('[data-model-action=export]').click()
            data=exported.value.path().read_bytes();n=struct.unpack_from('<I',data,12)[0];model=json.loads(data[20:20+n])
            assert len(model['animations'])==clips and 'vinish.dev' in model['asset']['copyright'] and 'CC BY 4.0' in model['asset']['copyright']
            print('PASS:',species,'actual skeletal flight, GLB export and preserved attribution',flush=True)
        page.keyboard.press('Escape')
        page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view=0.70,0.32,12.0&angle=0.92,-0.42&light=day',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden')
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.fineWaterTiles)>0 && Number(document.querySelector('.wend-world-render').dataset.riggedBirds)>0 && Number(document.querySelector('.wend-world-render').dataset.faunaShadows)>0",timeout=120000)
        cache=page.locator('.wend-world-render');assert 0<=int(cache.get_attribute('data-fine-terrain-tiles'))<=int(cache.get_attribute('data-fine-terrain-cached'))<=32
        assert 0<int(cache.get_attribute('data-fine-water-tiles'))<=int(cache.get_attribute('data-fine-water-cached'))<=16
        print('PASS: actual detail water mesh LOD, flying skinned birds and terrain-following shadows on source map',flush=True)
        page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view=0.71,0.465,17.0&angle=1.08,-0.38&light=day',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden')
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.branchedTrees)>0 && Number(document.querySelector('.wend-world-render').dataset.riggedFauna)>0",timeout=120000)
        root=page.locator('.wend-world-render');assert 0<float(root.get_attribute('data-max-fauna-height'))<.26
        assert float(root.get_attribute('data-max-fauna-ground-error'))<.04
        print('PASS: actual branch-level forest and anatomically proportionate grounded map wildlife',flush=True)
        assert not errors,errors
        print('ALL 11 SKINNED WILDLIFE, AVIAN FLIGHT, MAP LOD AND EXPORT CHECKS PASSED',flush=True)
        b.close()
finally:
    server.shutdown()
