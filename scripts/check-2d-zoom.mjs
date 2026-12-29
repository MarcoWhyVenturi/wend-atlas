import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const source=ts.transpileModule(readFileSync(new URL('../src/map-pixel-limit.ts',import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {FLAT_MAP_WIDTH,FLAT_MAP_HEIGHT,flatFitScale,flatZoomLimit,flatDetailZoom}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
assert.equal(FLAT_MAP_WIDTH,4608);assert.equal(FLAT_MAP_HEIGHT,2411);
for(const [width,height,pixelRatio] of [[1920,1080,1],[2560,1440,1],[1440,900,2],[390,844,1.65],[1280,800,1],[3840,2160,1]]){
 for(const mode of ['dom','webgl'])for(const rasterWidth of [4608,4096]){
  const scale=flatFitScale(width,height,mode),max=flatZoomLimit(scale,pixelRatio,rasterWidth);
  assert.ok(max>=1&&max<=14);
  assert.ok(scale*pixelRatio*max*FLAT_MAP_WIDTH/rasterWidth<=1.351||max===1,'No aggressive source-pixel enlargement: '+[width,height,pixelRatio,rasterWidth,max].join('/'));
  assert.ok(flatDetailZoom(max,max)>=5,'Every map detail level remains accessible at the quality limit');
  if(max>1.01)assert.equal(flatDetailZoom(1,max),1);
 }
}
assert.ok(flatZoomLimit(flatFitScale(1920,1080,'webgl'),1)<4);
assert.ok(flatZoomLimit(flatFitScale(1920,1080,'webgl'),2)<flatZoomLimit(flatFitScale(1920,1080,'webgl'),1));
console.log('2D source-pixel zoom and label detail verified on desktop, 4K and mobile (24 combinations).');
