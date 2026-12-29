"""Real localized mixer, saved mute, gesture unlock, and non-silent WebAudio output.
Only playback of the existing WEND audio packet is used. Optional WEND_QA_AUDIO_FAST=1
checks the same mixer in the lightweight 2D fallback, not the 3D renderer.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os, math
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-audio-mixer'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=os.environ.get('WEND_QA_DIST',str(ROOT/'dist'))));Thread(target=s.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{s.server_port}/'
FAST=os.environ.get('WEND_QA_AUDIO_FAST')=='1'
def ck(ok,msg):assert ok,msg;print('PASS:',msg,flush=True)
PROBE="""(()=>{
 const Native=window.AudioContext||window.webkitAudioContext;
 window.__mixerProbe={contexts:[],decoded:[],started:0,targets:[],limiters:0,analysers:[],signal(){return Math.max(0,...this.analysers.map(a=>{const samples=new Float32Array(a.fftSize);a.getFloatTimeDomainData(samples);return Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length)}))}};
 if(!Native)return;
 window.AudioContext=class extends Native {
  constructor(...args){super(...args);window.__mixerProbe.contexts.push(this)}
  decodeAudioData(...args){return super.decodeAudioData(...args).then(buffer=>{const data=buffer.getChannelData(0);let sq=0,n=0;for(let i=0;i<data.length;i+=101){sq+=data[i]*data[i];n++}window.__mixerProbe.decoded.push({duration:buffer.duration,rms:Math.sqrt(sq/n)});return buffer})}
  createGain(){const n=super.createGain();const set=n.gain.setTargetAtTime.bind(n.gain);n.gain.setTargetAtTime=(value,...rest)=>{window.__mixerProbe.targets.push(value);return set(value,...rest)};return n}
  createBufferSource(){const n=super.createBufferSource(),start=n.start.bind(n);n.start=(...args)=>{window.__mixerProbe.started++;return start(...args)};return n}
  createDynamicsCompressor(){const n=super.createDynamicsCompressor(),a=this.createAnalyser(),silenced=super.createGain();a.fftSize=2048;silenced.gain.value=0;n.connect(a);a.connect(silenced);silenced.connect(this.destination);window.__mixerProbe.limiters++;window.__mixerProbe.analysers.push(a);return n}
 };
})()"""
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio']+(['--disable-webgl'] if FAST else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  b=p.chromium.launch(**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}),headless=True,args=args)
  page=b.new_page(viewport={'width':1280,'height':800},reduced_motion='reduce');page.set_default_timeout(180000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and 'favicon' not in e.text and not (FAST and ('WebGL' in e.text)) else None)
  page.add_init_script(PROBE)
  url=URL+('?mode=2d' if FAST else '?mode=3d')+'&lang=en&view=.46333,.44049,25&entry=psd-145'
  page.goto(url,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  ck(page.evaluate('window.__mixerProbe.contexts.length')==0 and page.locator('#soundPanel').get_attribute('data-sound-state')=='waiting','No forbidden sound autoplay before interaction')
  page.locator('#openSound').click()
  page.wait_for_function("document.querySelector('#soundPanel').dataset.soundState==='playing' && window.__mixerProbe.started>=2 && window.__mixerProbe.contexts[0].state==='running'",timeout=45000)
  page.wait_for_function("window.__mixerProbe.signal()>.0005",timeout=12000)
  measured=page.evaluate("({rms:window.__mixerProbe.signal(),decoded:window.__mixerProbe.decoded,started:window.__mixerProbe.started})")
  ck(measured['started']>=2 and all(d['rms']>.001 for d in measured['decoded']),'Native music and regional samples decoded and playing after one trusted click')
  ck(measured['rms']>.0005,f"Nonzero post-compressor master signal: {measured['rms']:.6f} RMS ({20*math.log10(measured['rms']):.1f} dBFS)")
  def move(id,val):page.locator('#'+id).evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}',str(val))
  move('musicVolume',.30);move('natureVolume',.60);move('volume',.45)
  ck(page.locator('#musicVolumeLabel').inner_text()=='30%' and page.locator('#natureVolumeLabel').inner_text()=='60%','Two independent channel volume sliders')
  ck(page.locator('#volumeLabel').inner_text()=='45%','Master volume distinct from channel levels')
  page.wait_for_function("window.__mixerProbe.limiters===1 && window.__mixerProbe.targets.some(x=>Math.abs(x-.216)<.005) && window.__mixerProbe.targets.some(x=>Math.abs(x-.45)<.005)")
  if not FAST:page.wait_for_function("window.__mixerProbe.targets.some(x=>Math.abs(x-.528)<.005)")
  ck(True,'Actual WebAudio channel gain routing and peak compressor initialized')
  page.screenshot(path=str(OUT/'sound-mixer-desktop.png'))
  page.locator('#musicToggle').click();ck(page.locator('#musicVolumeLabel').inner_text()=='30%' and page.locator('#musicToggle').get_attribute('aria-checked')=='false','Mute preserves selected music level')
  page.locator('#soundToggle').click();page.wait_for_function("window.__mixerProbe.contexts[0].state==='suspended'")
  ck(page.locator('#soundPanel').get_attribute('data-sound-state')=='muted','Master mute suspends the playback graph')
  page.reload(wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');page.locator('#openSound').click()
  ck(page.locator('#musicVolumeLabel').inner_text()=='30%' and page.locator('#natureVolumeLabel').inner_text()=='60%' and page.locator('#volumeLabel').inner_text()=='45%','Independent mix levels persist on reload')
  ck(page.locator('#musicToggle').get_attribute('aria-checked')=='false' and page.locator('#natureToggle').get_attribute('aria-checked')=='true','Independent channel mute survives reload')
  ck(page.locator('#soundToggle').get_attribute('aria-checked')=='false' and page.evaluate('window.__mixerProbe.contexts.length')==0,'Saved master mute survives reload and opening mixer')
  page.locator('#soundToggle').click();page.wait_for_function("document.querySelector('#soundPanel').dataset.soundState==='playing' && window.__mixerProbe.started>=1 && window.__mixerProbe.signal()>.0001",timeout=45000)
  ck(True,'Explicit re-enable resumes an actual audible nature-only mix')
  move('volume',0);ck(page.locator('#soundPanel').get_attribute('data-sound-state')=='silent','Zero volume gives a visible silent-mix explanation')
  ck(not errors,'No unexpected browser errors '+repr(errors));page.close()
  for lang,a,b_ in [('uk','Гучність музики','Гучність природи'),('ru','Громкость музыки','Громкость природы')]:
   page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True);page.set_default_timeout(180000);page.add_init_script(PROBE)
   if lang=='ru':page.add_init_script("localStorage.setItem('wend-atlas-sound-enabled','false')")
   page.goto(URL+'?mode=2d&lang='+lang,wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
   if lang=='uk':
    page.locator('#zoomIn').tap();page.wait_for_function("window.__mixerProbe.started>=2 && window.__mixerProbe.signal()>.0005",timeout=45000);ck(True,'First touch on map camera control unlocks actual sound')
   page.locator('#openSound').tap()
   ck(page.locator('label[for=musicVolume]').inner_text().startswith(a) and page.locator('label[for=natureVolume]').inner_text().startswith(b_),lang+' localized mixer')
   box=page.locator('#soundPanel').bounding_box();ck(box['x']>=0 and box['x']+box['width']<=391 and box['y']+box['height']<=845,lang+' mixer fits mobile viewport')
   page.screenshot(path=str(OUT/('sound-mixer-'+lang+'.png')));page.close()
  b.close()
finally:s.shutdown()
print('ALL AUDIO MIXER CHECKS PASSED')
