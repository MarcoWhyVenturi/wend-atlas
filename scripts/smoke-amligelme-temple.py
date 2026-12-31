"""Amligelme native glyph and rope approach: actual source registration and browser checks."""
from qa_road_projection import road_projection_matches
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from PIL import Image
import os,json,math,sys
root=Path(__file__).resolve().parents[1];maproot=root/'public/map'
label=next(x for x in json.loads((root/'src/atlas-public.json').read_text(encoding='utf8'))['labels'] if x['id']=='psd-148')
assert label['xy']==[.5273573923166472,.3567853170189099] and label['kind']=='landmark'
glyph=json.loads((root/'src/settlement-glyphs.json').read_text(encoding='utf8'))['psd-148'];assert glyph==[.519775,.328045,.013428,.026598]
anchor=[glyph[0]+glyph[2]/2,glyph[1]+glyph[3]/2];assert anchor==[.526489,.341344]
land=Image.open(maproot/'3d/elevation.png').convert('RGBA');geo=Image.open(maproot/'3d/geography.png').convert('RGBA');roads=Image.open(maproot/'roads.png').convert('RGBA')
lay=next(l for l in json.loads((maproot/'layers.json').read_text(encoding='utf8')) if l['id']=='roads');assert (lay['x'],lay['y'],lay['width'],lay['height'])==(690,479,3349,1507)
relief=Image.open(maproot/'3d/eroded-relief-v14.png').convert('RGBA');W,H=120,120*2411/4608;scale=.87*1.24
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
assert pix(land,*anchor)[1]>190 and h(*anchor)>h(*label['xy'])
def local_height(x,z):return (h(*uv(x,z))-base)/scale
def clear(x,z):return pix(land,*uv(x,z))[1]>190 and pix(geo,*uv(x,z))[0]==0 and road(x,z)==0
rects=[('temple',.18,-.04,.365,.365,.09,-.29,.400,.400),('landing',.21,.49,.104,.104,.012,-.28,.110,.110),('step1',.125,.475,.022,.050,-.050,-.12,.022,.050),('step2',.139,.475,.022,.050,-.029,-.13,.022,.050),('step3',.151,.475,.022,.050,-.008,-.145,.022,.050)]
footprint_probes=0;support=[]
for n,cx,cz,bw,bd,cap,foot,w,d in rects:
    envelope=[(cx+w*(i/60-.5),cz+d*(j/60-.5)) for i in range(61) for j in range(61)]
    assert all(clear(x,z) for x,z in envelope),n;footprint_probes+=len(envelope)
    ground=[local_height(cx+bw*(i/40-.5),cz+bd*(j/40-.5)) for i in range(41) for j in range(41)]
    assert min(ground)>foot and max(ground)<cap,(n,min(ground),max(ground),foot,cap)
    support.append([n,round(min(ground)-foot,6),round(cap-max(ground),6)])
# The bridge does not create a new crossing over water. Dense samples on
# actual tilted deck board undersides, including both edges, remain above
# the baked source relief. The lower ropes are also clear of that relief.
N=14;ax,az,bx,bz=.18,.151,.21,.439;dx,dz=bx-ax,bz-az;length=math.hypot(dx,dz);ux,uz=dz/length,-dx/length;turn=math.atan2(dx,dz)
def deck(t,side=0,lift=0):return (ax+dx*t+ux*side,.104*(1-t)+.020*t-.018*4*t*(1-t)+lift,az+dz*t+uz*side)
margin=[];deck_probes=0
for i in range(N):
    t=(i+.5)/N;cx,cy,cz=deck(t);slope=(-.084-.072*(1-2*t))/length;rx=-math.atan(slope)
    for a in range(9):
        for b in range(9):
            u=(a/8-.5)*.088;v=-.005;w=(b/8-.5)*length/N*.94
            x=u*math.cos(turn)+w*math.sin(turn);z=-u*math.sin(turn)+w*math.cos(turn)
            xx=cx+x;yy=cy+v*math.cos(rx)-z*math.sin(rx);zz=cz+v*math.sin(rx)+z*math.cos(rx)
            assert clear(xx,zz),(i,a,b);margin.append(yy-local_height(xx,zz));deck_probes+=1
assert min(margin)>.010,min(margin)
rope_margin=[];rope_probes=0
for side in [-.044,.044]:
    for i in range(N):
        q=deck(i/N,side,-.006);e=deck((i+1)/N,side,-.006)
        for j in range(13):
            t=j/12;x,y,z=[q[a]*(1-t)+e[a]*t for a in range(3)]
            for vx,vz in [(0,0),(.0045,0),(-.0045,0),(0,.0045),(0,-.0045)]:
                assert clear(x+vx,z+vz),(side,i,j);rope_probes+=1;rope_margin.append(y-.0045-local_height(x+vx,z+vz))
assert min(rope_margin)>.004,min(rope_margin)
# Both end post bottoms intersect the physical stone boarding surfaces.
for t,cx,cz,w,cap in [(0,.18,-.04,.378,.098),(1,.21,.49,.110,.013)]:
    for side in [-.044,.044]:
        x,y,z=deck(t,side,.035)
        assert abs(x-cx)<w/2+.008 and abs(z-cz)<w/2+.008 and y-.047<cap<y+.047
print('PASS: exact unchanged label and native temple glyph,',footprint_probes,'dry road-clear envelope probes, foot/top support margins',support,flush=True)
print('PASS:',deck_probes,'plank underside,',rope_probes,'lower rope probes; min local relief clearances',min(margin),min(rope_margin),'and both end posts seated',flush=True)
if '--static-only' in sys.argv:sys.exit(0)
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-amligelme-temple'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view={anchor[0]},{anchor[1]},36&angle=.80,-.42&entry=psd-148&light=day'
try:
    with sync_playwright() as p:
        args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        if os.getenv('WEND_HARDWARE')=='1':args=['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer']
        b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
        page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None);page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
        page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
        marker=page.locator('.wend-map-marker[data-id=psd-148]');marker.wait_for(state='visible');page.wait_for_function("()=>document.querySelector('.wend-map-marker[data-id=psd-148]')?.dataset.modelGrounded==='true'")
        assert marker.get_attribute('data-model')=='true' and marker.get_attribute('data-model-source')=='native-glyph'
        assert json.loads(marker.get_attribute('data-model-anchor'))==anchor and json.loads(marker.get_attribute('data-model-label-anchor'))==label['xy']
        world=page.locator('.wend-world-render');assert road_projection_matches(world) and world.get_attribute('data-bridges')=='9' and world.get_attribute('data-rivers')=='13486' and world.get_attribute('data-water-anchored-settlements')=='0'
        page.wait_for_timeout(3500);page.screenshot(path=str(out/'amligelme-native-glyph.png'))
        page.locator('[data-action=model-focus]').click();dialog=page.locator('dialog.model-viewer');dialog.wait_for(state='visible');canvas=dialog.locator('canvas').first;assert canvas.get_attribute('data-archetype')=='amligelme-rope-temple';assert int(canvas.get_attribute('data-triangles'))==11502 and int(canvas.get_attribute('data-animated-banners'))==0
        dialog.screenshot(path=str(out/'amligelme-inspector.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden');page.locator('#mode2d').click();assert page.locator('#mapFrame').get_attribute('data-mode')=='2d' and marker.get_attribute('data-selected')=='true'
        assert not errors,errors;print('PASS: actual exact native temple glyph, rope-model inspector without faction banners, independent 2D and unchanged source counts',flush=True);b.close()
finally:
    s.shutdown();s.server_close()
