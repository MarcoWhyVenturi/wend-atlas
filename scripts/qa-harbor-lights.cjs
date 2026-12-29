/* Verify actual source-anchored water highlights at dusk and their day reset. */
const path=require('path'),fs=require('fs'),http=require('http'),{chromium}=require(process.env.WEND_PLAYWRIGHT||'playwright');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff2':'font/woff2','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{const n=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html';const p=path.resolve(root,n);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)){res.writeHead(404);res.end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let b;const results=[],errors=[];
try {b=await chromium.launch({headless:true,executablePath:process.env.WEND_CHROMIUM,args:['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
const page=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text())});
for(const [name,id,x,y,z] of [['arkheit','psd-137',.4137,.66852,28],['metronus','psd-181',.19208,.66963,25],['karve','psd-173',.47701,.22608,25],['ulgenton','psd-182',.15221,.64433,25],['fer','psd-146',.51717,.44772,25]]) {
await page.goto('http://127.0.0.1:'+server.address().port+'/?mode=3d&lang=en&view='+x+','+y+','+z+'&angle=.94,-.42&entry='+id+'&light=day',{waitUntil:'domcontentloaded'});await page.locator('#sceneLoading').waitFor({state:'hidden'});await page.waitForFunction(()=>Number(document.querySelector('.wend-world-render').dataset.fineTerrainTiles)>0);
await page.waitForTimeout(2900);
const read=()=>page.locator('.wend-world-render').evaluate(e=>({lights:+e.dataset.localLanterns,refs:+e.dataset.waterLightReflections,source:e.dataset.localLanternSource,quality:e.dataset.graphics,fps:+e.dataset.renderFps}));
const day=await read();if(day.refs!==0)throw Error('Day water incorrectly reflecting lit fixtures');await page.locator('[data-light=dusk]').click();const duskSamples=[];for(const delay of [400,800,1200]){await page.waitForTimeout(delay);duskSamples.push(await read())}const dusk=duskSamples.at(-1);if(dusk.refs<0||dusk.refs>4||dusk.lights<1)throw Error('Invalid source reflections '+JSON.stringify(dusk));
await page.screenshot({path:path.join(out,name+'-dusk.png')});
await page.locator('[data-light=night]').click();await page.waitForTimeout(1000);const night=await read();await page.screenshot({path:path.join(out,name+'-night.png')});
await page.locator('[data-light=day]').click();await page.waitForFunction(()=>document.querySelector('.wend-world-render').dataset.waterLightReflections==='0');
if(name==='fer'&&(dusk.refs!==0||night.refs!==0))throw Error('Inland dry town must not invent water highlights');
results.push({name,day,dusk,night,duskSamples});console.log(JSON.stringify(results.at(-1)));
}if(!results.some(r=>r.dusk.refs>0||r.night.refs>0))throw Error('No actual source fixtures reflected in any coastal scene');if(errors.length)throw Error(errors.join('; '));
}finally{if(b)await b.close();server.close();fs.writeFileSync(path.join(out,'harbor-lights.json'),JSON.stringify({results,errors},null,2))}})().catch(e=>{console.error(e);process.exitCode=1});
