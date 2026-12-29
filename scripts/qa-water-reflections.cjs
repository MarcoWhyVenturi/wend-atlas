/* Real browser screenshots of water along cliffs, warm coast, and a closed lake. */
const path=require('path'),fs=require('fs'),http=require('http'),{chromium}=require(process.env.WEND_PLAYWRIGHT||'playwright');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff2':'font/woff2','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{const n=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html';const p=path.resolve(root,n);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)){res.writeHead(404);res.end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let b;const results=[],errors=[];
try {b=await chromium.launch({headless:true,executablePath:process.env.WEND_CHROMIUM,args:['--no-sandbox','--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
const page=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text())});
const scenes=[['north','psd-177',.58993015,.22080089,23],['arkheit','psd-137',.4137,.66852,28],['honar','psd-182',.15221,.64433,25],['vatuno','author-export-22',.16455,.745098,18]];
for(const [name,id,x,y,z] of scenes) {
await page.goto('http://127.0.0.1:'+server.address().port+'/?mode=3d&lang=en&view='+x+','+y+','+z+'&angle=.94,-.42&entry='+id+'&light=day',{waitUntil:'domcontentloaded'});await page.locator('#sceneLoading').waitFor({state:'hidden'});await page.waitForFunction(()=>Number(document.querySelector('.wend-world-render').dataset.fineWaterTiles)>0);
await page.waitForTimeout(3000);
const state=await page.locator('.wend-world-render').evaluate(e=>({fps:+e.dataset.renderFps,triangles:+e.dataset.renderTriangles,waterTiles:+e.dataset.fineWaterTiles,reflection:e.dataset.waterReflection??'legacy',shipError:+e.dataset.shipWaterlineError}));results.push({name,...state});console.log(JSON.stringify(results.at(-1)));await page.screenshot({path:path.join(out,name+'-day.png')});
if(name==='north'||name==='arkheit'){await page.locator('[data-light=dusk]').click();await page.waitForTimeout(850);await page.screenshot({path:path.join(out,name+'-dusk.png')});}
}if(errors.length)throw Error(errors.join('; '));
}finally{if(b)await b.close();server.close();fs.writeFileSync(path.join(out,'water-reflections.json'),JSON.stringify({results,errors},null,2))}})().catch(e=>{console.error(e);process.exitCode=1});
