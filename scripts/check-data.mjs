import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import ts from 'typescript';
import { createHash } from 'node:crypto';
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const data = json('src/atlas-public.json');
const localizedNames = json('src/places-names.json');
const placeLore = json('src/places-lore.json');
const placeGeo = json('src/places-geo.json');
const art = json('src/places-art.json');
const labels = data.labels, points = data.points;
const ids = new Set([...labels, ...points].map(x=>x.id));
assert.equal(labels.length,97);
assert.equal(points.length,20);
assert.equal(ids.size,117,'All IDs must be unique.');
const path = p => 'public/'+p;
const hasAsset=p=>assert.ok(existsSync(path(p)) && statSync(path(p)).size>0, p);
for (const e of [...labels,...points]){
  assert.ok(e.xy.length===2&&e.xy.every(x=>Number.isFinite(x)&&x>=0&&x<=1),e.id);
  if (e.type==='place'||labels.includes(e)){
    for (const lang of ['ru','uk']) assert.ok(localizedNames[e.id]?.[lang]?.trim(),e.id+' '+lang);
    for (const lang of ['en','ru','uk']) assert.ok((placeLore[e.id]??placeGeo[e.id])?.[lang]?.trim(),e.id+' '+lang);
    hasAsset('map/places/'+e.id+'.webp');
  }else{
    for (const lang of ['en','ru','uk']) {
      assert.ok(e.names[lang]&&e.description[lang],e.id+' '+lang);
    }
    hasAsset(e.preview);
  }
}
for(const [id,asset] of Object.entries(art)){assert.ok(ids.has(id),id);hasAsset(asset)}
const heraldicIds=labels.filter(e=>e.kind==='country-heraldry').map(e=>e.id);
assert.equal(heraldicIds.length,13);
for(const id of heraldicIds)hasAsset('map/3d/crests/'+id+'.png');
hasAsset('map/3d/geography.png');hasAsset('map/3d/celestial-sky.webp');
const conceptArt=readdirSync('public/map/illustrations').filter(f=>f.endsWith('.webp'));
assert.equal(conceptArt.length,22);
const codexJS=ts.transpileModule(readFileSync('src/codex.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {codexEntries}=await import('data:text/javascript;base64,'+Buffer.from(codexJS).toString('base64'));
assert.equal(codexEntries.length,13);
assert.equal(new Set(codexEntries.map(d=>d.id)).size,13);
for(const d of codexEntries){
  for(const lng of ['en','ru','uk'])for(const field of ['title','subtitle','body'])assert.ok(d[field][lng].trim().length>4,d.id+' '+field+' '+lng);
  hasAsset(d.art);assert.ok(d.places.length>3,d.id);for(const id of d.places)assert.ok(ids.has(id),id);
}
assert.equal(codexEntries.filter(d=>d.spoiler).length,3);
const journeySource=ts.createSourceFile('journeys.ts',readFileSync('src/journeys.ts','utf8'),ts.ScriptTarget.Latest,true);
let journeyCount=0,stopCount=0;
function inspect(node){
  if(ts.isVariableDeclaration(node)&&node.name.getText(journeySource)==='routes'&&node.initializer&&ts.isArrayLiteralExpression(node.initializer)){
    journeyCount=node.initializer.elements.length;
    for(const route of node.initializer.elements){
      assert.ok(ts.isObjectLiteralExpression(route));
      const stops=route.properties.find(p=>p.name?.getText(journeySource)==='stops')?.initializer;
      assert.ok(stops&&ts.isArrayLiteralExpression(stops));
      assert.ok(stops.elements.length>=4);
      for(const stop of stops.elements){assert.ok(ts.isStringLiteral(stop)&&ids.has(stop.text),stop.getText(journeySource));stopCount++}
    }
  }
  ts.forEachChild(node,inspect);
}
inspect(journeySource);assert.equal(journeyCount,4);assert.equal(stopCount,24);
const layers=json('public/map/layers.json');
for(const layer of layers){
  const bytes=readFileSync(path(layer.src));
  assert.equal(bytes.length,layer.bytes,layer.src);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), layer.sha256,layer.src);
}
const sound=readFileSync('public/audio/soundscape.bin');
assert.equal(sound.subarray(0,4).toString('ascii'),'WAT1');
const hdr=sound.readUInt32LE(4), pack=JSON.parse(sound.subarray(8,8+hdr).toString('utf8'));
assert.deepEqual(Object.keys(pack.tracks).sort(), ['city','forest','mountain','music','plains','sea']);
let offset=0;
for (const x of Object.values(pack.tracks)){
  assert.equal(x.offset,offset); assert.ok(x.length>0); assert.ok(x.seconds>20);
  offset+=x.length;
}
assert.equal(offset,sound.length-8-hdr);
console.log('Atlas data verified: 117 unique points, 97 trilingual place records, '+conceptArt.length+' concept scenes, '+codexEntries.length+' trilingual dossiers, '+journeyCount+' tours / '+stopCount+' stops, '+layers.length+' exact map layer hashes, 6 integrated playback tracks, '+heraldicIds.length+' exact crest textures, separate strategic relief and source map.');
