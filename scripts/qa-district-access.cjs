/* Isolated local hardware QA for WEND. This starts a temporary headless
 * browser on the locally built site; no personal browser/profile is used. */
const path=require('path'),fs=require('fs'),http=require('http'),{chromium}=require(process.env.WEND_PLAYWRIGHT||'playwright');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const server=http.createServer((req,res)=>{try{let url=new URL(req.url,'http://localhost'),name=decodeURIComponent(url.pathname).replace(/^\/+/,'');if(!name||name.endsWith('/'))name+='index.html';let p=path.resolve(root,name);if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);res.end();return}if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);res.end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)}catch(e){res.writeHead(500);res.end(String(e))}})
const scenes=[['metronus',.19208,.66963,'psd-181','signatureMetronusPalace'],['seismit',.52794,.62709,'psd-141','signatureSeismitHall'],['fer',.51717,.44772,'psd-146','signatureFerKeep'],['asaliy',.46333,.44049,'psd-145','signatureAsaliyHall'],['karve',.47701,.22608,'psd-173','signatureKarveHall']];
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 const results=[],errors=[];try{
  browser=await chromium.launch({headless:true,executablePath:process.env.WEND_CHROMIUM,args:['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--enable-webgl','--enable-webgl-developer-extensions','--disable-software-rasterizer','--mute-audio','--no-first-run','--no-default-browser-check']});
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'no-preference'});page.setDefaultTimeout(180000);
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text())});
  for(const [name,x,y,id,key] of scenes){
   await page.goto('http://127.0.0.1:'+server.address().port+'/?mode=3d&lang=en&view='+x+','+y+',25&angle=1.01,-.42&entry='+id+'&light=day',{waitUntil:'domcontentloaded'});
   await page.locator('#sceneLoading').waitFor({state:'hidden'});await page.waitForFunction(k=>document.querySelector('.wend-world-render')?.dataset[k]==='1',key);
   const gpu=await page.evaluate(()=>{const c=document.querySelector('.wend-world-render canvas'),gl=c?.getContext('webgl2');if(!gl)return 'No WebGL2';const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)});
   if(/swiftshader|llvmpipe|software|no webgl/i.test(gpu))throw Error('Not hardware accelerated: '+gpu);
   await page.waitForFunction(()=>Number(document.querySelector('.wend-world-render').dataset.fineTerrainTiles)>0&&Number(document.querySelector('.wend-world-render').dataset.renderFps)>0);
   await page.waitForTimeout(2500);const samples=[];
   for(let i=0;i<5;i++){await page.waitForTimeout(1250);samples.push(await page.locator('.wend-world-render').evaluate(e=>({fps:Number(e.dataset.renderFps),triangles:Number(e.dataset.renderTriangles),calls:Number(e.dataset.renderCalls),quality:e.dataset.graphics,microflora:Number(e.dataset.regionalMicroflora||0),groundPatches:Number(e.dataset.districtGroundPatches||0),groundTriangles:Number(e.dataset.districtGroundTriangles||0),wells:Number(e.dataset.districtPropWells||0),yards:Number(e.dataset.districtPropYards||0),storage:Number(e.dataset.districtPropStorage||0),props:Number(e.dataset.districtPropInstances||0),buildings:Number(e.dataset.districtBuildings||0),roadLinks:Number(e.dataset.districtRoadLinks||0),doorLanes:Number(e.dataset.districtDoorLanes||0),footprintsRejected:Number(e.dataset.districtFootprintRejected||0),pathsRejected:Number(e.dataset.districtPathRejected||0)})));}
   const result={scene:name,renderer:gpu,viewport:[1440,900],medianFps:median(samples.map(s=>s.fps)),minFps:Math.min(...samples.map(s=>s.fps)),medianTriangles:median(samples.map(s=>s.triangles)),medianCalls:median(samples.map(s=>s.calls)),samples};
   results.push(result);console.log(JSON.stringify(result));await page.screenshot({path:path.join(out,name+'-gpu.png')});fs.writeFileSync(path.join(out,'gpu-regions.json'),JSON.stringify({results,errors},null,2));
  }
  if(!results.every(r=>r.samples.every(s=>s.groundPatches>0&&s.groundTriangles>0&&s.props>0)))throw Error('Missing actual settlement props or ground geometry');if(!results.some(r=>r.samples.some(s=>s.wells>0&&s.yards>0&&s.storage>0)))throw Error('All three prop families must exist');if(errors.length)throw Error(JSON.stringify(errors));if(!results.some(r=>r.samples.some(s=>s.roadLinks>0&&s.doorLanes>0))||!results.every(r=>r.samples.some(s=>s.footprintsRejected>0)))throw Error('Access or actual footprint checks missing');console.log('GPU REGIONS COMPLETE')
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
