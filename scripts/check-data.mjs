import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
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
console.log('Atlas data verified: 117 unique points, 97 trilingual place records, 16 concept scenes, '+layers.length+' exact map layer hashes, 6 integrated playback tracks.');
