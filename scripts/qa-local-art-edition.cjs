/* Isolated actual desktop-GPU review of the complete regional art edition.
 * Requires existing Playwright and Chromium; no profile, credential or API.
 * Run: node qa-local-art-edition.cjs <dist> <output directory> */
const path=require('path'),fs=require('fs'),http=require('http'),{chromium}=require(process.env.WEND_PLAYWRIGHT||'playwright');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const server=http.createServer((req,res)=>{try{let url=new URL(req.url,'http://localhost'),name=decodeURIComponent(url.pathname).replace(/^\/+/,'' );if(!name||name.endsWith('/'))name+='index.html';let p=path.resolve(root,name);if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);res.end();return}if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);res.end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)}catch(e){res.writeHead(500);res.end(String(e))}})
const results=[],errors=[];const ck=(pass,n)=>{if(!pass)throw Error(n);results.push(n);console.log('PASS: '+n);fs.writeFileSync(path.join(out,'art-edition-checks.json'),JSON.stringify({results,errors},null,2))};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const base='http://127.0.0.1:'+server.address().port+'/';
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.WEND_CHROMIUM,args:['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--enable-webgl','--enable-webgl-developer-extensions','--disable-software-rasterizer','--mute-audio','--no-first-run','--no-default-browser-check']});
 const make=async(viewport)=>{const p=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true});p.setDefaultTimeout(120000);p.on('pageerror',e=>errors.push(String(e)));p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text())});return p};
 let page=await make({width:1440,height:900});await page.goto(base+'?mode=3d&lang=en',{waitUntil:'domcontentloaded'});await page.locator('#sceneLoading').waitFor({state:'hidden'});
 const gpu=await page.evaluate(()=>{const gl=document.querySelector('.wend-world-render canvas')?.getContext('webgl2');const e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'Unavailable'});ck(!/swiftshader|llvmpipe|software|Unavailable/i.test(gpu),'Real hardware WebGL: '+gpu);
 await page.locator('[data-action=collection]').click();const dia=page.locator('dialog.model-viewer');
 for(const [id,species,biome,n,plants,label] of [['horse','horse','meadow',120,235,'Living meadow'],['deer','stag','woodland',92,132,'Living woodland'],['wolf','wolf','boreal-winter',540,72,'Winter habitat']]){
  await dia.locator('[data-life-id='+id+']').click();const c=dia.locator('canvas[data-rigged-fauna='+species+']');await c.waitFor({state:'visible'});
  ck(await c.getAttribute('data-habitat')==='studio',id+' original model studio');
  const btn=dia.locator('[data-model-action=habitat]');await btn.click();await page.waitForFunction(()=>document.querySelector('dialog.model-viewer canvas')?.dataset.habitat==='natural-3d');
  ck(await c.getAttribute('data-habitat-biome')===biome&&Number(await c.getAttribute('data-habitat-atmosphere'))===n&&Number(await c.getAttribute('data-habitat-understory'))===plants,id+' exact native habitat ecology and local atmosphere');
  ck((await dia.locator('[data-model-word=geometry]').textContent()).trim()===label,id+' localized habitat heading');
  await page.screenshot({path:path.join(out,id+'-habitat-final.png')});
  await dia.locator('[data-fauna-clip]').selectOption('run');await page.waitForFunction(()=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>.15);
  const start=Number(await c.getAttribute('data-rendered-motion-time'));await page.waitForFunction(t=>Number(document.querySelector('dialog.model-viewer canvas').dataset.renderedMotionTime)>t+.18,start);
  await dia.locator('[data-model-action=motion]').click();await page.waitForFunction(()=>document.querySelector('[data-model-action=motion]').getAttribute('aria-pressed')==='false');
  const tick=Number(await c.getAttribute('data-model-render-tick')),frozen=await c.getAttribute('data-rendered-motion-time');await page.waitForFunction(t=>Number(document.querySelector('dialog.model-viewer canvas').dataset.modelRenderTick)>t+2,tick);ck(await c.getAttribute('data-rendered-motion-time')===frozen,id+' actual rendered clock pauses');
  await btn.click();ck(await c.getAttribute('data-habitat')==='studio'&&await c.getAttribute('data-habitat-understory')==='0',id+' scenery clears independently from model');
 }
 await page.keyboard.press('Escape');await page.close();
 for(const [lang,music,nature] of [['en','Music level','Nature level'],['uk','Гучність музики','Гучність природи'],['ru','Громкость музыки','Громкость природы']]){
  page=await make({width:390,height:844});await page.goto(base+'?mode=2d&lang='+lang,{waitUntil:'domcontentloaded'});await page.locator('#sceneLoading').waitFor({state:'hidden'});await page.locator('#openSound').click();
  ck((await page.locator('label[for=musicVolume]').innerText()).startsWith(music)&&(await page.locator('label[for=natureVolume]').innerText()).startsWith(nature),lang+' localized audio mixer');
  const box=await page.locator('#soundPanel').boundingBox();ck(box.x>=0&&box.x+box.width<=391&&box.y+box.height<=845,lang+' mobile sound panel stays in viewport');
  await page.screenshot({path:path.join(out,'mixer-'+lang+'-mobile.png')});await page.close();
 }
 ck(errors.length===0,'No unexpected browser errors');console.log('ALL LOCAL ART EDITION CHECKS PASSED');
}finally{if(browser)await browser.close();server.close();fs.writeFileSync(path.join(out,'art-edition-checks.json'),JSON.stringify({results,errors},null,2))}})().catch(e=>{console.error(e);process.exitCode=1});
