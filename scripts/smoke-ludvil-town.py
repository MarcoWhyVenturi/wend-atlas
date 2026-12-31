"""Ludvil native glyph and stone town: source registration, clear roads and browser checks."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from PIL import Image
import os,json,math,sys
root=Path(__file__).resolve().parents[1];maproot=root/'public/map'
label=next(x for x in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if x['id']=='psd-159')
assert label['xy']==[.7913271245634459,.7027252502780867] and label['kind']=='city'
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-159'];assert glyph==[.783936,.676622,.015625,.027065]
anchor=[glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2];assert all(abs(a-b)<1e-12 for a,b in zip(anchor,[.7917485,.6901545]))
land=Image.open(maproot/'3d/elevation.png').convert('RGBA');geo=Image.open(maproot/'3d/geography.png').convert('RGBA');roads=Image.open(maproot/'roads.png').convert('RGBA')
lay=next(l for l in json.loads((maproot/'layers.json').read_text(encoding='utf8')) if l['id']=='roads');assert (lay['x'],lay['y'],lay['width'],lay['height'])==(690,479,3349,1507)
relief=Image.open(maproot/'3d/eroded-relief-v14.png').convert('RGBA');W,H=120,120*2411/4608;scale=.87*1.34
pix=lambda im,x,y:im.getpixel((round(x*(im.width-1)),round(y*(im.height-1))))
def h(x,y):
    u,v=x*(relief.width-1),y*(relief.height-1);i,j=int(u),int(v);a,b=u-i,v-j
    p=lambda k,l:(relief.getpixel((k,l))[0]*256+relief.getpixel((k,l))[1])*4.5/65535
    return (1-a)*(1-b)*p(i,j)+a*(1-b)*p(i+1,j)+(1-a)*b*p(i,j+1)+a*b*p(i+1,j+1)
def uv(x,z):return anchor[0]+x*scale/W,anchor[1]+z*scale/H
def road(x,z,radius=2):
    x,y=uv(x,z);xx,yy=round(x*4608-lay['x']),round(y*2411-lay['y'])
    return max(roads.getpixel((xx+dx,yy+dy))[3] if 0<=xx+dx<roads.width and 0<=yy+dy<roads.height else 0 for dx in range(-radius,radius+1) for dy in range(-radius,radius+1))
base=h(*anchor)+.015
assert pix(land,*anchor)[1]>190 and road(0,0)==0
def local_height(x,z):return (h(*uv(x,z))-base)/scale
def clear(x,z):return pix(land,*uv(x,z))[1]>190 and pix(geo,*uv(x,z))[0]==0 and road(x,z)==0
rects=[('twin tower terrace',.15,-.22,.452,.382,.012,-.059,.47,.40),('west house',-.265,-.36,.186,.200,.016,-.045,.215,.220),('near house',.12,.10,.188,.214,.026,-.045,.215,.23),('east house',.41,.055,.188,.224,.020,-.048,.212,.24),('south house',.40,.33,.188,.188,.034,-.030,.212,.212)]
footprint_probes=0;support=[]
for n,cx,cz,bw,bd,cap,foot,w,d in rects:
    envelope=[(cx+w*(i/60-.5),cz+d*(j/60-.5)) for i in range(61) for j in range(61)]
    assert all(clear(x,z) for x,z in envelope),n;footprint_probes+=len(envelope)
    ground=[local_height(cx+bw*(i/40-.5),cz+bd*(j/40-.5)) for i in range(41) for j in range(41)]
    assert min(ground)>foot and max(ground)<cap,(n,min(ground),max(ground),foot,cap)
    support.append([n,round(min(ground)-foot,6),round(cap-max(ground),6)])
print('PASS: exact unchanged label and native city glyph,',footprint_probes,'dry road-clear envelope probes, footing/cap margins',support,flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-ludvil'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view={anchor[0]},{anchor[1]},36&angle=.65,-.42&entry=psd-159&light=day'
try:
    with sync_playwright() as p:
        args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
        b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
        page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
        page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
        marker=page.locator('.wend-map-marker[data-id=psd-159]');marker.wait_for(state='visible');page.wait_for_function("()=>document.querySelector('.wend-map-marker[data-id=psd-159]')?.dataset.modelGrounded==='true'")
        assert marker.get_attribute('data-model')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
        assert all(abs(a-c)<1e-12 for a,c in zip(json.loads(marker.get_attribute('data-model-anchor')),anchor)) and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
        world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0'
        assert world.get_attribute('data-local-field-suppression')=='1' and int(world.get_attribute('data-field-plots'))>=50
        page.wait_for_timeout(3500);page.screenshot(path=str(out/'ludvil-native-glyph.png'))
        page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')=='ludvil-refuge-town';assert int(canvas.get_attribute('data-triangles'))==17061
        dialog.screenshot(path=str(out/'ludvil-inspector.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden');page.locator('#mode2d').click();assert page.locator('#mapFrame').get_attribute('data-mode')=='2d' and marker.get_attribute('data-selected')=='true'
        page.locator('[data-action=focus]').click();page.wait_for_function("()=>document.querySelector('#coordsText').textContent.includes('X 79.1')&&document.querySelector('#coordsText').textContent.includes('Y 70.3')")
        page.locator('#mode3d').click();page.locator('[data-action=focus]').click();page.wait_for_function("()=>document.querySelector('#coordsText').textContent.includes('X 79.2')&&document.querySelector('#coordsText').textContent.includes('Y 69.0')")
        assert not errors,errors;print('PASS: exact native city, dedicated inspector, local field clearance, 2D and 3D Travel and unchanged source counts',flush=True);b.close()
finally:
    s.shutdown();s.server_close()
