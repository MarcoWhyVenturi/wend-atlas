import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {buildSync}=createRequire(import.meta.resolve('vite'))('esbuild')
const root=fileURLToPath(new URL('../',import.meta.url))
const load=entry=>{
 const code=buildSync({entryPoints:[root+'src/'+entry],write:false,bundle:true,format:'cjs',platform:'node',logLevel:'silent',define:{'import.meta.env.BASE_URL':'"/"'}}).outputFiles[0].text,mod={exports:{}}
 new Function('require','module','exports',code)(require,mod,mod.exports)
 return mod.exports
}
const {bestiaryEntries,faunaBestiary,loreBestiary,habitatSamples,surveyedLandHabitat,surveyedAvianHabitat,validHabitatSample,nearestHabitatPlace,revealBestiaryEntry}=load('bestiary-data.ts')
const {places,byId}=load('data.ts')
const {collectionEntries}=load('model-collection.ts')
assert.equal(faunaBestiary.length,10)
assert.equal(loreBestiary.length,4)
assert.equal(new Set(bestiaryEntries.map(e=>e.id)).size,14)
const species=collectionEntries.filter(e=>['animal','bird'].includes(e.category))
assert.deepEqual(faunaBestiary.map(e=>e.id).sort(),species.map(e=>e.id).sort())
const languages=['en','ru','uk']
for(const e of bestiaryEntries){
  for(const l of languages){
    assert.ok(e.title[l].length>1,e.id+' title '+l)
    assert.ok(e.description[l].length>=80,e.id+' description '+l)
    assert.ok(e.habitat[l].length>4,e.id+' habitat '+l)
  }
  const asset=root+'public/'+e.image
  assert.ok(existsSync(asset),e.image)
  const image=readFileSync(asset);assert.equal(image.toString('ascii',0,4),'RIFF');assert.equal(image.toString('ascii',8,12),'WEBP')
  for(const place of e.places){assert.equal(byId.get(place)?.type,'place',e.id+' missing place '+place)}
  if(e.species){
   const groups=habitatSamples(e.species,null,null)
   assert.ok(groups.length>=1,e.id+' no surveyed habitat')
   assert.ok(groups.every(validHabitatSample))
   for(const g of groups){
     const nearest=nearestHabitatPlace(g,places,p=>p.spoiler!=='high')
     assert.ok(!nearest||nearest.spoiler!=='high')
   }
  }else{assert.ok(e.source&&byId.get(e.source)?.description?.en,e.id+' missing lore source');assert.ok(e.places.includes(e.source))}
}
for(const e of loreBestiary){assert.ok(revealBestiaryEntry(e,id=>byId.get(id),()=>true));assert.ok(!revealBestiaryEntry(e,id=>byId.get(id),()=>false));assert.ok(!revealBestiaryEntry(e,()=>undefined,()=>true))}
for(const e of faunaBestiary)assert.ok(revealBestiaryEntry(e,()=>undefined,()=>false));
assert.equal(surveyedLandHabitat.length,17);assert.equal(surveyedLandHabitat.reduce((n,h)=>n+h.count,0),45)
assert.equal(surveyedAvianHabitat.length,10);assert.equal(surveyedAvianHabitat.reduce((n,h)=>n+h.count,0),48)
const sample={species:'horse',x:.21,y:.32,count:2}
assert.deepEqual(habitatSamples('horse',[sample],null),[sample])
assert.deepEqual(habitatSamples('hawk',null,[{species:'hawk',cx:.2,cy:.4,count:1}]),[{species:'hawk',x:.2,y:.4,count:1}])
assert.ok(habitatSamples('horse',[{...sample,x:-1},null,{...sample,count:0},{...sample,species:'dragon'}],null).every(validHabitatSample))
const anchor=places.find(p=>p.visible&&!p.mapVariant&&p.kind==='city'&&p.spoiler!=='high')
assert.ok(anchor)
const target={species:'stag',x:anchor.xy[0],y:anchor.xy[1],count:1}
assert.equal(nearestHabitatPlace(target,[{...anchor,spoiler:'high'}],p=>p.spoiler!=='high'),undefined)
assert.equal(nearestHabitatPlace(target,[anchor],()=>true)?.id,anchor.id)
console.log('PASS: 14 trilingual bestiary cards, 10 species previews, 4 lore setting artworks, all map anchors and asset paths, 27 observation areas, live/fallback validation, spoiler-safe nearest labels')
