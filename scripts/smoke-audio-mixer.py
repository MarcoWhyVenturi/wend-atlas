"""Real localized cartographer sound mixer, stored levels and WebAudio routing.
Only playback of the existing WEND audio packet is used."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-audio-mixer'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=os.environ.get('WEND_QA_DIST',str(ROOT/'dist'))));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 page=b.new_page(viewport={'width':1280,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text else None)
 page.add_init_script("""window.__mixerProbe={targets:[],limiters:0};const ac=window.AudioContext||window.webkitAudioContext;if(ac){const g=ac.prototype.createGain;ac.prototype.createGain=function(){const n=g.call(this);const old=n.gain.setTargetAtTime.bind(n.gain);n.gain.setTargetAtTime=(value,...rest)=>{window.__mixerProbe.targets.push(value);return old(value,...rest)};return n};const c=ac.prototype.createDynamicsCompressor;ac.prototype.createDynamicsCompressor=function(){window.__mixerProbe.limiters++;return c.call(this)}}""")
 page.goto(URL+'?mode=3d&lang=en&view=.46333,.44049,25&entry=psd-145',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');page.locator('#openSound').click()
 def move(id,val):page.locator('#'+id).evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}',str(val))
 move('musicVolume',.30);move('natureVolume',.60);move('volume',.45)
 ck(page.locator('#musicVolumeLabel').inner_text()=='30%' and page.locator('#natureVolumeLabel').inner_text()=='60%','Two independent channel volume sliders')
 ck(page.locator('#volumeLabel').inner_text()=='45%','Master volume distinct from channel levels')
 page.locator('#soundToggle').click();page.wait_for_function("document.querySelector('#soundToggle').getAttribute('aria-checked')==='true' && !document.querySelector('#soundToggle').disabled")
 page.wait_for_function("window.__mixerProbe.limiters===1 && window.__mixerProbe.targets.some(x=>Math.abs(x-.216)<.005) && window.__mixerProbe.targets.some(x=>Math.abs(x-.528)<.005)")
 ck(True,'Actual WebAudio gain routing and peak compressor initialized')
 page.screenshot(path=str(OUT/'sound-mixer-desktop.png'))
 page.locator('#musicToggle').click();ck(page.locator('#musicVolumeLabel').inner_text()=='30%' and page.locator('#musicToggle').get_attribute('aria-checked')=='false','Mute preserves selected music level')
 page.locator('#soundToggle').click()
 page.reload(wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');page.locator('#openSound').click();ck(page.locator('#musicVolumeLabel').inner_text()=='30%' and page.locator('#natureVolumeLabel').inner_text()=='60%' and page.locator('#volumeLabel').inner_text()=='45%','Independent mix levels persist on reload')
 ck(not errors,'No unexpected browser errors '+repr(errors));page.close()
 for lang,a,b_ in [('uk','Гучність музики','Гучність природи'),('ru','Громкость музыки','Громкость природы')]:
  page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce');page.set_default_timeout(180000);page.goto(URL+'?mode=2d&lang='+lang,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');page.locator('#openSound').click()
  ck(page.locator('label[for=musicVolume]').inner_text().startswith(a) and page.locator('label[for=natureVolume]').inner_text().startswith(b_),lang+' localized mixer')
  box=page.locator('#soundPanel').bounding_box();ck(box['x']>=0 and box['x']+box['width']<=391 and box['y']+box['height']<=845,lang+' mixer fits mobile viewport')
  page.screenshot(path=str(OUT/('sound-mixer-'+lang+'.png')));page.close()
 b.close()
s.shutdown();print('ALL AUDIO MIXER CHECKS PASSED')
