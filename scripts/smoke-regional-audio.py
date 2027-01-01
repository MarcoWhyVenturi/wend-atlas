"""Actual regional audio crossfade and recoverable load/decoder failures.
Uses only the existing local WEND sound packet, muted hardware output and a
post-compressor signal probe. No music or audio samples are generated/exported.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json,struct,os
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('WEND_QA_SCREENSHOTS','/tmp/wend-regional-audio'))
out.mkdir(parents=True,exist_ok=True)
asset=(root/'public/audio/soundscape.bin').read_bytes()
n=struct.unpack_from('<I',asset,4)[0];meta=json.loads(asset[8:8+n]);base=8+n
def fingerprint(data):
 v=2166136261
 for x in data[:4096]:v=((v^x)*16777619)&0xffffffff
 return str(v)
ids={fingerprint(asset[base+v['offset']:base+v['offset']+v['length']]):k for k,v in meta['tracks'].items()};assert len(ids)==6
PROBE="""(()=>{const Native=window.AudioContext||window.webkitAudioContext;const ids=FINGERPRINTS, names=new WeakMap();
 const p=window.__soundQA={active:{},events:[],ctx:null,analyser:null,delay:'forest',delayMs:4500,failOnce:'mountain',signal(){const a=this.analyser;if(!a)return 0;const s=new Float32Array(a.fftSize);a.getFloatTimeDomainData(s);return Math.sqrt(s.reduce((n,x)=>n+x*x,0)/s.length)},snapshot(){return {region:document.querySelector('#soundBiomeText')?.textContent,mode:document.querySelector('#mapFrame')?.dataset.mode,state:document.querySelector('#soundPanel')?.dataset.soundState,clock:this.ctx?.currentTime,ctx:this.ctx?.state,signal:this.signal(),tracks:Object.fromEntries(Object.entries(this.active).map(([k,v])=>[k,v.gain.value]))}}};
 window.AudioContext=class extends Native {
  constructor(...args){super(...args);p.ctx=this}
  decodeAudioData(...args){const a=new Uint8Array(args[0]);let h=2166136261;for(let i=0;i<Math.min(a.length,4096);i++)h=Math.imul(h^a[i],16777619)>>>0;const id=ids[String(h)]||'unknown';p.events.push({event:'decode',id,t:performance.now()});return super.decodeAudioData(...args).then(async b=>{if(p.delay===id)await new Promise(r=>setTimeout(r,p.delayMs));if(p.failOnce===id){p.failOnce=null;p.events.push({event:'decode-failed',id,t:performance.now()});throw Error('Injected one-time regional decoder fault')}names.set(b,id);p.events.push({event:'ready',id,t:performance.now()});return b})}
  createBufferSource(){const n=super.createBufferSource(),connect=n.connect.bind(n),start=n.start.bind(n);let gain;n.connect=(destination,...rest)=>{gain=destination?.gain;return connect(destination,...rest)};n.start=(...args)=>{const id=names.get(n.buffer);if(id&&gain)p.active[id]={gain,n};p.events.push({event:'start',id,t:performance.now()});return start(...args)};return n}
  createDynamicsCompressor(){const n=super.createDynamicsCompressor(),a=this.createAnalyser(),g=super.createGain();a.fftSize=2048;g.gain.value=0;n.connect(a);a.connect(g);g.connect(this.destination);p.analyser=a;return n}
 }
})()""".replace('FINGERPRINTS',json.dumps(ids))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=s.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  args=['--no-sandbox','--mute-audio']+(['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer'] if os.getenv('WEND_HARDWARE')=='1' else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  b=p.chromium.launch(headless=True,args=args,**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}))
  page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.set_default_timeout(120000);page.add_init_script(PROBE)
  page.add_init_script("localStorage.setItem('wend-atlas-music-enabled','false');localStorage.setItem('wend-atlas-sound-enabled','true')")
  requests=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def handler(route):
   requests.append(route.request.url)
   if len(requests)==1:route.abort()
   else:route.continue_()
  page.route('**/audio/soundscape.bin',handler)
  page.goto(f'http://127.0.0.1:{s.server_port}/?mode=3d&lang=en&view=.46333,.44049,7.2&entry=psd-145',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden')
  def snap():return page.evaluate('window.__soundQA.snapshot()')
  def live(id):page.wait_for_function("id=>window.__soundQA.active[id]&&window.__soundQA.active[id].gain.value>.65&&window.__soundQA.signal()>.0005",arg=id,timeout=45000)
  def travel(x,y):
   nav=page.locator('.navigator-map');r=nav.bounding_box();page.mouse.click(r['x']+r['width']*x,r['y']+r['height']*y)
  def screenshot(name):page.screenshot(path=str(out/(name+'.png')))
  page.locator('#openSound').click();page.wait_for_function("document.querySelector('#soundPanel').dataset.soundState==='error'")
  assert len(requests)==1;screenshot('initial-error')
  page.locator('#soundToggle').click();page.wait_for_function("document.querySelector('#soundPanel').dataset.soundState==='playing'")
  live('city');assert len(requests)==2;initial=snap();screenshot('retry-success')
  print('PASS initial request failure and one explicit retry',initial,flush=True)
  page.locator('#openSound').click()
  travel(.64751,.49091)
  page.wait_for_function("window.__soundQA.events.some(x=>x.event==='decode'&&x.id==='forest')",timeout=30000)
  page.wait_for_timeout(3000);during=snap()
  assert 'forest' not in during['tracks'] and during['tracks']['city']>.65 and during['signal']>.0005,during
  assert during['state']=='playing' and during['region']=='Woodland'
  live('forest');page.wait_for_timeout(2200);forest=snap()
  assert forest['tracks']['city']<.08 and forest['signal']>.0005,forest
  print('PASS nature-only mix stays audible while next region decodes, then crossfades',during,forest,flush=True);screenshot('forest')
  travel(.08,.51);live('sea');page.wait_for_timeout(800);sea=snap();assert sea['region']=='Sea & coast';screenshot('sea')
  travel(.82,.65);page.wait_for_function("document.querySelector('#soundPanel').dataset.soundState==='error' && window.__soundQA.events.some(x=>x.event==='decode-failed'&&x.id==='mountain')")
  page.wait_for_timeout(1500);failed=snap()
  assert failed['tracks']['sea']>.65 and failed['signal']>.0005 and 'mountain' not in failed['tracks'],failed
  # A normal trusted click, not a mute/unmute cycle, retries this region.
  page.locator('#openSound').click();live('mountain')
  page.wait_for_function("document.querySelector('#soundPanel').dataset.soundState==='playing' && document.querySelector('#soundError').hidden")
  mountain=snap();assert mountain['region']=='Highlands' and page.locator('#soundToggle').get_attribute('aria-checked')=='true'
  screenshot('mountain-recovered');page.locator('#openSound').click()
  print('PASS failed regional decode preserves audible fallback and recovers on ordinary gesture',failed,mountain,flush=True)
  travel(.50,.52);live('plains');plains=snap();screenshot('plains')
  travel(.46333,.44049);live('city');city=snap();assert city['region']=='Settlement'
  page.locator('#mode2d').click();page.wait_for_function("document.querySelector('#mapFrame').dataset.mode==='2d' && window.__soundQA.signal()>.0005");flat=snap()
  page.locator('#mode3d').click();page.wait_for_function("document.querySelector('#mapFrame').dataset.mode==='3d' && window.__soundQA.signal()>.0005")
  print('PASS all five source habitats and 2D/3D mode changes preserve playback',plains,city,flat,flush=True)
  page.locator('#openSound').click();page.locator('#musicToggle').click();page.wait_for_function("window.__soundQA.active.music && window.__soundQA.active.music.gain.value>.5")
  final=snap();assert set(final['tracks'])=={'music','sea','forest','plains','mountain','city'} and not errors,errors
  events=page.evaluate('window.__soundQA.events');starts=[x['id'] for x in events if x['event']=='start'];assert len(starts)==len(set(starts))==6,starts
  (out/'metrics.json').write_text(json.dumps({'initial':initial,'slowDecode':during,'forest':forest,'sea':sea,'failedRegion':failed,'recoveredMountain':mountain,'plains':plains,'returnedCity':city,'flat':flat,'final':final,'events':events,'requests':len(requests),'errors':errors},indent=2))
  print('PASS exactly six original buffers, single active graph, no duplicate loops or browser errors',flush=True)
  print('ALL REGIONAL AUDIO CHECKS PASSED',flush=True);page.close();b.close()
finally:s.shutdown();s.server_close()
