"""Regression of Community of Ebb / Okfurt native glyph terraces."""
from pathlib import Path
from PIL import Image
import json,re,sys,os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial

root=Path(__file__).resolve().parents[1]; maproot=root/'public/map'
labels={x['id']:x['xy'] for x in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels']}
glyphs=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))
places={'psd-140':([.5823632130384168,.6421023359288098],[.56958,.60476,.022949,.040131],'woodland-hall',16714),'psd-153':([.80034924330617,.37486095661846497],[.789307,.34251,.020996,.033598],'gothic',25097)}
land=Image.open(maproot/'3d/elevation.png').convert('RGBA'); geo=Image.open(maproot/'3d/geography.png').convert('RGBA'); roads=Image.open(maproot/'roads.png').convert('RGBA')
layer=next(l for l in json.loads((maproot/'layers.json').read_text(encoding='utf8')) if l['id']=='roads')
assert (layer['x'],layer['y'],layer['width'],layer['height'])==(690,479,3349,1507)
src=(root/'src/scene-native-town-terrace.ts').read_text(encoding='utf8'); W,H=120,120*2411/4608
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
anchors={};probes=0
for id,(label,glyph,archetype,tris) in places.items():
    assert labels[id]==label and glyphs[id]==glyph
    x,y=glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2; anchors[id]=[x,y]
    raw=re.search("'"+id+r"':(\[\[.*?\]\])",src).group(1); pts=json.loads(re.sub(r'(?<!\d)\.(\d)',r'0.\1',raw))
    xs,zs=zip(*pts); a,b,c,d=min(xs),max(xs),min(zs),max(zs)
    for i in range(91):
        for j in range(91):
            xx=x+(a+(b-a)*i/90)/W; yy=y+(c+(d-c)*j/90)/H
            assert pix(land,xx,yy)[1]>190 and pix(geo,xx,yy)[0]==0,(id,xx,yy)
            u,v=round(xx*4608-layer['x']),round(yy*2411-layer['y'])
            assert max(roads.getpixel((u+m,v+n))[3] for m in range(-2,3) for n in range(-2,3))==0,(id,xx,yy)
            probes+=1
print('PASS: native source anchors and',probes,'dry road/river-clear terrace envelope probes',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-native-towns'));out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
        page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
        for id,(label,glyph,archetype,tris) in places.items():
            x,y=anchors[id];page.goto(f'http://127.0.0.1:{server.server_port}/?mode=3d&lang=en&view={x},{y},36&angle=.65,-.42&entry={id}&light=day',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
            marker=page.locator(f'.wend-map-marker[data-id={id}]');marker.wait_for(state='visible');page.wait_for_function("id=>document.querySelector('.wend-map-marker[data-id='+id+']')?.dataset.modelTerrace==='native-terrain'",arg=id)
            assert marker.get_attribute('data-model-grounded')=='true' and marker.get_attribute('data-model-source')=='native-glyph' and int(marker.get_attribute('data-model-terrace-triangles'))>0
            assert all(abs(a-b)<1e-12 for a,b in zip(json.loads(marker.get_attribute('data-model-anchor')),anchors[id])) and json.loads(marker.get_attribute('data-model-label-anchor'))==label
            world=page.locator('.wend-world-render');assert world.get_attribute('data-roads')=='40822' and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13476' and world.get_attribute('data-water-anchored-settlements')=='0'
            assert world.get_attribute('data-local-field-suppression')=='1' and world.get_attribute('data-local-field-suppression-extra')=='1' and int(world.get_attribute('data-field-plots'))==64
            page.screenshot(path=str(out/(id+'-native.png')))
            page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')==archetype and int(canvas.get_attribute('data-triangles'))==tris;page.keyboard.press('Escape');dialog.wait_for(state='hidden')
            def coord(xy):page.wait_for_function("xy=>document.querySelector('#coordsText').textContent.includes('X '+(xy[0]*100).toFixed(1))&&document.querySelector('#coordsText').textContent.includes('Y '+(xy[1]*100).toFixed(1))",arg=xy)
            page.locator('#mode2d').click();page.locator('[data-action=focus]').click();coord(label);page.locator('#mode3d').click();page.locator('[data-action=focus]').click();coord(anchors[id])
        assert not errors,errors;print('PASS: both source anchors, unchanged inspectors, field clearance, native roads and 2D/3D Travel',flush=True);browser.close()
finally:
    server.shutdown();server.server_close()