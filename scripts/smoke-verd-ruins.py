"""Verd source-registered roofless ruins on the dry western shore."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from PIL import Image
import json,sys,os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
root=Path(__file__).resolve().parents[1];m=root/'public/map';id='psd-135'
label=next(p['xy'] for p in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if p['id']==id)
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))[id]
assert label==[.6635622817229336,.7791991101223582] and glyph==[.653076,.750817,.016602,.028931]
x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2;W,H=120,120*2411/4608;anchor=[x,y]
land=Image.open(m/'3d/elevation.png').convert('RGBA');geo=Image.open(m/'3d/geography.png').convert('RGBA');roads=Image.open(m/'roads.png').convert('RGBA')
layer=next(l for l in json.loads((m/'layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (layer['x'],layer['y'],layer['width'],layer['height'])==(690,479,3349,1507)
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
# Conservative audited world envelope containing every baked ruin vertex.
for i in range(101):
    for j in range(101):
        xx=x+(-.82+.78*i/100)/W;yy=y+(-.42+1.04*j/100)/H
        u,v=round(xx*4608-layer['x']),round(yy*2411-layer['y'])
        assert pix(land,xx,yy)[1]>190 and pix(geo,xx,yy)[0]==0 and max(roads.getpixel((u+a,v+b))[3] for a in range(-2,3) for b in range(-2,3))==0,(xx,yy)
print('PASS: 10,201 dry-road/river-clear Verd ruin envelope samples',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-verd'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
        page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=.65,-.42&entry={id}&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
        marker=page.locator(f'.wend-map-marker[data-id={id}]');marker.wait_for(state='visible');page.wait_for_function("()=>document.querySelector('.wend-map-marker[data-id=psd-135]')?.dataset.modelRuinGround==='native-terrain'")
        assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph' and int(marker.get_attribute('data-model-ruin-vertices'))==51108
        assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),anchor)) and json.loads(marker.get_attribute('data-model-label-anchor'))==label
        world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0' and world.get_attribute('data-field-plots')=='60'
        page.screenshot(path=str(out/'verd-native.png'))
        page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')=='verd-coastal-ruins' and int(canvas.get_attribute('data-triangles'))==17036;page.keyboard.press('Escape');dialog.wait_for(state='hidden')
        def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
        page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label);page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord(anchor)
        assert not errors,errors;print('PASS: Verd exact glyph, terrain-fitted ruin, inspector, source road and 2D/3D Travel',flush=True);browser.close()
finally:
    server.shutdown();server.server_close()