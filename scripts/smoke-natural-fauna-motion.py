#!/usr/bin/env python3
"""Capture actual animated study frames for all seven natural-gait rigs.
Optional WEND_TEST_DIST points to a staged build, never the live review server.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import os, json, io, time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
DIST=Path(os.environ.get('WEND_TEST_DIST',ROOT/'dist'))
OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS',ROOT/'art-proof'/'natural-fauna'))
OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(DIST)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':
    args=['--no-sandbox','--mute-audio','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
baseline=os.getenv('WEND_BASELINE')=='1'
species=[('horse','horse',1.06),('deer','stag',1.04),('wolf','wolf',1.08),('boar','boar',.89),('camel','camel',1.4),('bear','bear',1.35),('snowcat','snowcat',1.28)]
metrics={};errors=[];sheet_rows=[]
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=args,**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}))
        page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
        page.set_default_timeout(120000);page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+'?mode=2d&lang=en',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden')
        page.locator('[data-action=collection]').click()
        dia=page.locator('dialog.model-viewer[open]')
        for name,s,duration in species:
            dia.locator('[data-life-id='+name+']').click()
            canvas=dia.locator('canvas[data-rigged-fauna='+s+']');canvas.wait_for(state='visible')
            assert not dia.locator('.model-render-error').is_visible()
            select=dia.locator('[data-fauna-clip]');clips=canvas.get_attribute('data-clips').split(',')
            if not baseline:assert 'trot' in clips and select.input_value()=='idle'
            motion=dia.locator('[data-model-action=motion]')
            select.select_option('walk')
            if motion.get_attribute('aria-pressed')=='false':motion.click()
            if not baseline:page.wait_for_function("()=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>.45")
            first_time=float(canvas.get_attribute('data-rendered-motion-time') or 0)
            frames=[];times=[]
            for i in range(6):
                target=first_time+i*duration/6
                page.wait_for_function("t=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>=t",arg=target)
                frame=canvas.screenshot();frames.append(frame)
                times.append(float(canvas.get_attribute('data-rendered-motion-time')))
            assert len(set(frames))>=5,(s,'walk rendered pose variation')
            if not baseline:
                select.select_option('trot')
                assert select.input_value()=='trot'
                start=float(canvas.get_attribute('data-rendered-motion-time'))
                page.wait_for_function("t=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>t+.45",arg=start)
                t1=canvas.screenshot();start=float(canvas.get_attribute('data-rendered-motion-time'))
                page.wait_for_function("t=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>t+.18",arg=start)
                t2=canvas.screenshot();assert t1!=t2
                (OUT/(s+'-trot.png')).write_bytes(t2)
            if not baseline:
                labels={o.get_attribute('value'):o.inner_text() for o in select.locator('option').all()}
                assert labels['trot']==('Pace' if s=='camel' else 'Running walk' if s=='bear' else 'Trot')
                select.select_option('run')
                run_frames=[];run_times=[]
                for i in range(6):
                    start=float(canvas.get_attribute('data-rendered-motion-time'))
                    page.wait_for_function("t=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>t+.055",arg=start)
                    run_frame=canvas.screenshot()
                    run_frames.append(run_frame);run_times.append(float(canvas.get_attribute('data-rendered-motion-time')))
                assert len(set(run_frames))>=4,(s,'run rendered pose variation')
                rowrun=Image.new('RGB',(1320,210),'#14232b');drun=ImageDraw.Draw(rowrun);drun.text((8,8),s+' | run (actual gallery frames)',fill='#edddb6')
                for i,run_frame in enumerate(run_frames):
                    (OUT/(s+'-run-'+str(i)+'.png')).write_bytes(run_frame)
                    im=Image.open(io.BytesIO(run_frame)).convert('RGB');im.thumbnail((216,185));rowrun.paste(im,(i*220+(220-im.width)//2,25))
                metrics[s]={'uniqueRunFrames':len(set(run_frames)),'runRenderTimes':run_times,'intermediateLabel':labels['trot']}
            metrics.setdefault(s,{}).update({'clips':clips,'actualRenderTimes':times,'uniqueWalkFrames':len(set(frames)),'triangles':int(canvas.get_attribute('data-triangles'))})
            for i,frame in enumerate(frames):(OUT/(s+'-walk-'+str(i)+'.png')).write_bytes(frame)
            row=Image.new('RGB',(1320,210),'#14232b');draw=ImageDraw.Draw(row)
            draw.text((8,8),s+' | walk',fill='#edddb6')
            for i,data in enumerate(frames):
                im=Image.open(io.BytesIO(data)).convert('RGB');im.thumbnail((216,185))
                row.paste(im,(i*220+(220-im.width)//2,25))
            sheet_rows.append(row)
            if not baseline:sheet_rows.append(rowrun)
            print('PASS',s,metrics[s],flush=True)
        page.keyboard.press('Escape');dia.wait_for(state='hidden')
        page.emulate_media(reduced_motion='no-preference')
        page.goto(url+'?mode=3d&lang=en&view=.71,.465,17&angle=.72,-.25&light=day',wait_until='domcontentloaded')
        page.locator('#sceneLoading').wait_for(state='hidden');root=page.locator('.wend-world-render')
        page.wait_for_function("Number(document.querySelector('.wend-world-render').dataset.riggedFauna)>0")
        observed=set();map_samples=[]
        until=time.monotonic()+14
        while time.monotonic()<until:
            v=root.evaluate("e=>Object.fromEntries(['riggedFauna','mapGaits','maxFaunaGroundError','renderFps','gaitMin','gaitMax'].map(k=>[k,e.dataset[k]]))")
            if v['mapGaits']:
                observed.update(k for k,n in json.loads(v['mapGaits']).items() if n)
                map_samples.append(v)
            if len(observed)>=2:break
            page.wait_for_timeout(600)
        assert map_samples and len(observed)>=2,observed
        assert all(float(v['maxFaunaGroundError'])<.08 for v in map_samples),map_samples
        metrics['map']={'observedGaits':sorted(observed),'stats':map_samples}
        page.screenshot(path=str(OUT/'actual-map-fauna.png'))
        sheet=Image.new('RGB',(1320,len(sheet_rows)*210),'#14232b')
        for i,row in enumerate(sheet_rows):sheet.paste(row,(0,i*210))
        sheet.save(OUT/'gait-contact-sheet.png')
        assert not errors,errors
        (OUT/'motion-browser-metrics.json').write_text(json.dumps(metrics,indent=2),encoding='utf-8')
        print('PASS map',metrics['map'],flush=True)
        page.close();b.close()
finally:
    server.shutdown();server.server_close()
