import './check-fauna-ecology.mjs'
import assert from 'node:assert/strict';
import './check-2d-zoom.mjs';
import './check-shore-coverage.mjs';
import './check-static-batches.mjs';
import './check-waterline-geometry.mjs';
import './check-emaritt-geometry.mjs';
import './check-ulgenton-geometry.mjs';
import './check-revirrium-geometry.mjs';
import './check-hvella-geometry.mjs';
import './check-rizerial-geometry.mjs';
import './check-osgrove-geometry.mjs';
import './check-helziver-geometry.mjs';
import './check-seismit-placement.mjs';
import './check-metronus-placement.mjs';
import './check-karve-placement.mjs';
import './check-vigerval-placement.mjs';
import './check-kerrot-placement.mjs';
import './check-triumvirate-placement.mjs';
import './check-surveyed-town-placement.mjs';
import './check-arkheit-placement.mjs';
import './check-hearth-geometry.mjs';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import ts from 'typescript';
import { createHash } from 'node:crypto';
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const pacingSource=ts.transpileModule(readFileSync('src/frame-pacing.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {pacedFrame}=await import('data:text/javascript;base64,'+Buffer.from(pacingSource).toString('base64'));
for(const monitor of [60,75,90,120,144,165])for(const target of [30,60]){
 let previous=0,rendered=0;
 for(let i=1;i<=monitor*5;i++){const next=pacedFrame(i*1000/monitor,previous,1000/target);if(next!==null){previous=next;rendered++}}
 assert.ok(Math.abs(rendered-target*5)<=1,'Frame pacing '+monitor+' Hz -> '+target+' FPS: '+rendered);
}
const {validateDraft}=await import('../public/flow/draft-editor.js');
const flowGraph=json('public/flow/graph.json');
for(const story of flowGraph.conversations){const result=validateDraft(story,flowGraph.speakers);assert.deepEqual(result.errors,[],story.id);assert.equal(result.reachable,story.nodes.length,story.id);}
const invalid=structuredClone(flowGraph.conversations[0]);invalid.nodes[0].choices[0].next=invalid.startNodeId;
assert.ok(validateDraft(invalid,flowGraph.speakers).errors.includes('cycle'),'Draft validator rejects cycles');
invalid.nodes[0].choices[0].next='missing-target';
assert.ok(validateDraft(invalid,flowGraph.speakers).errors.includes('missing'),'Draft validator rejects broken branch destinations');
const data = json('src/atlas-public.json');
const localizedNames = json('src/places-names.json');
const chronicleLore=json('src/chronicle-lore.json');
const placeLore = json('src/places-lore.json');
const placeGeo = json('src/places-geo.json');
const art = json('src/places-art.json');
const labels = data.labels, points = data.points;
const ids = new Set([...labels, ...points].map(x=>x.id));
assert.equal(labels.length,103); // named source map records, five unnamed island settlements, and the creator-confirmed alternate-map Raven's March
assert.equal(points.length,19);
assert.equal(ids.size,122,'All IDs must be unique.');
const nativeGlyphs=json('src/settlement-glyphs.json');
assert.equal(Object.keys(nativeGlyphs).length,58,'All 53 named and 5 unnamed author-map architectural glyphs are registered');
for(const [id,rect] of Object.entries(nativeGlyphs)){assert.ok(ids.has(id)&&rect.length===4&&rect.every(Number.isFinite),id);assert.ok(rect[0]>=0&&rect[1]>=0&&rect[2]>0&&rect[3]>0&&rect[0]+rect[2]<=1&&rect[1]+rect[3]<=1,id+' source glyph rectangle');}
for(const id of ['psd-142','psd-152','psd-156','psd-166','supp-irvainen-north-city','supp-irvainen-east-village','supp-irvainen-innereast-village','supp-irvainen-west-village','supp-irvainen-south-village']){assert.ok(nativeGlyphs[id]?.length===4,id+' registered original icon');assert.ok(labels.some(e=>e.id===id&&['city','settlement','landmark'].includes(e.kind)),id+' physical marker');}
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
assert.equal(Object.keys(art).length,ids.size,'Every map and chronicle record requires a painting');
const richLoreIds=[...ids];for(const id of richLoreIds){const d=placeLore[id]??chronicleLore[id]??points.find(p=>p.id===id)?.description;for(const lang of ['en','uk','ru']){assert.ok(d?.[lang]?.split(/\n\s*\n/).length>=2,id+' rich paragraphs '+lang);assert.ok(d[lang].split(/\s+/).length>=50,id+' rich body '+lang);assert.ok(!/\b(?:source map|map marker|precise date|exact year)\b/i.test(d[lang]),id+' player-facing copy')}}
for(const id of ids){const asset=art[id];assert.ok(asset?.startsWith('map/illustrations/')&&!asset.includes('/thumbs/'),id+' must have a painted illustration, not a map crop');hasAsset(asset);hasAsset(asset.replace('map/illustrations/','map/illustrations/thumbs/'))}
const boundaryData=json('src/boundary-lines.json');
assert.equal(boundaryData.points.length,873);assert.equal(boundaryData.edges.length,872);
assert.equal(createHash('sha256').update(readFileSync(boundaryData.source)).digest('hex'),boundaryData.sourceSha256);
const seenBoundary=new Set;
for(const [a,b] of boundaryData.edges){
 assert.ok(a<b&&a>=0&&b<boundaryData.points.length);
 const key=a+':'+b;assert.ok(!seenBoundary.has(key));seenBoundary.add(key);
 const p=boundaryData.points[a],q=boundaryData.points[b];
 assert.ok([...p,...q].every(v=>v>=0&&v<=1)&&Math.hypot((p[0]-q[0])*4608,(p[1]-q[1])*2411)<=boundaryData.nativeMaxDistance+.002,'Only adjacent original border dots may connect');
}
const caravanData=json('src/caravan-routes.json');
assert.equal(caravanData.routes.length,12,'Twelve illustrative merchant routes');
assert.equal(createHash('sha256').update(readFileSync('public/map/roads.png')).digest('hex'),caravanData.roadSha256);
for(const r of caravanData.routes){assert.ok(ids.has(r.from)&&ids.has(r.to)&&r.from!==r.to,r.id);assert.ok(r.points.length>=10&&r.points.every(p=>p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)),r.id)}
const bridgeData=json('src/bridge-anchors.json');
assert.equal(bridgeData.anchors.length,9,'Nine derived road / river crossings');
assert.equal(new Set(bridgeData.anchors.map(a=>a.id)).size,9);
for(const [source,hash] of Object.entries(bridgeData.sourceSha256))assert.equal(createHash('sha256').update(readFileSync(source)).digest('hex'),hash,source);
for(const a of bridgeData.anchors){assert.ok(a.xy.every(v=>Number.isFinite(v)&&v>=0&&v<=1),a.id);assert.ok(Math.abs(Math.hypot(...a.axis)-1)<.001,a.id);assert.ok(a.spanPixels>0&&a.overlapPixels>=3,a.id)}
const heraldicIds=labels.filter(e=>e.kind==='country-heraldry').map(e=>e.id);
assert.equal(heraldicIds.length,13);
for(const id of heraldicIds)hasAsset('map/3d/crests/'+id+'.png');
for(const id of ['psd-131',...labels.filter(e=>e.kind==='capital').map(e=>e.id)])hasAsset('map/3d/landmarks/'+id+'.webp');
hasAsset('map/3d/landmarks/psd-131-hero.webp');for(const id of ['psd-183','psd-144','psd-151','psd-177','psd-179','psd-180','psd-182','psd-143','psd-150','psd-133','psd-134','psd-139','psd-154','psd-164','psd-165','psd-160','psd-170','psd-149','psd-167','psd-171','psd-176','psd-178'])hasAsset('map/3d/landmarks/'+id+'.webp');
hasAsset('map/navigator.webp');
hasAsset('map/3d/geography.png');hasAsset('map/3d/celestial-sky.webp');
for(const name of ['meadow','granite','dry-earth'])hasAsset('map/3d/materials/'+name+'.webp');
const conceptArt=readdirSync('public/map/illustrations').filter(f=>f.endsWith('.webp'));
assert.ok(conceptArt.length>=53, "Existing environment paintings are preserved");
const artworkManifest=json('public/map/illustrations/manifest.json').artworks;
assert.equal(artworkManifest.length,conceptArt.length);
assert.deepEqual(artworkManifest.map(x=>x.file).sort(),conceptArt.slice().sort());
for(const x of artworkManifest){assert.ok(x.width>=1250&&x.height>=700,x.file);assert.equal(createHash('sha256').update(readFileSync('public/map/illustrations/'+x.file)).digest('hex'),x.sha256,x.file)}

// A coherent art release: all 82 paintings plus their existing thumbnail derivatives.
const restyle=json('public/map/illustration-restyle-manifest.json');
assert.match(restyle.version,/^0\.\d+\.0$/);
const historicalPortraits=restyle.artworks.filter(x=>x.category==='history-portrait');
if(restyle.characterStyleReference){for(const ref of restyle.characterStyleReference){assert.ok(historicalPortraits.some(p=>p.id===ref.id&&p.path===ref.path&&p.sha256===ref.sha256),ref.id);assert.equal(createHash('sha256').update(readFileSync('public/map/'+ref.path)).digest('hex'),ref.sha256,ref.id);}const revised=restyle.artworks.filter(a=>a.styleReference);assert.equal(revised.filter(a=>a.category==='narrative').length,11);assert.equal(revised.filter(a=>a.category==='pantheon').length,18);for(const a of revised){assert.deepEqual(a.styleReference,restyle.characterStyleReference.map(r=>r.id),a.id);assert.equal(a.anatomyReview,'visually-checked');assert.match(a.previousSha256,/^[a-f0-9]{64}$/);assert.notEqual(a.sha256,a.previousSha256);}}
const encyclopediaArt=restyle.artworks.filter(x=>x.category==='encyclopedia');
const allEncyclopediaNodes=json('src/encyclopedia-network.json').nodes;for(const n of allEncyclopediaNodes){for(const lang of ['en','uk','ru']){assert.equal(n.summary[lang].split(/\n\s*\n/).length,2,n.id+' encyclopedia paragraphs '+lang);assert.ok(n.summary[lang].split(/\s+/).length>=50,n.id+' encyclopedia summary '+lang)}}
const encyclopediaNodes=allEncyclopediaNodes.filter(n=>!n.symbol);
assert.equal(encyclopediaArt.length,encyclopediaNodes.length);
assert.equal(restyle.artworks.length,conceptArt.length+18+11+historicalPortraits.length+encyclopediaArt.length);
const restyledPaths=new Set(restyle.artworks.map(x=>x.path));
assert.equal(restyledPaths.size,restyle.artworks.length);
for(const [category,count] of [['environment',conceptArt.length],['pantheon',18],['narrative',11],['history-portrait',historicalPortraits.length],['encyclopedia',encyclopediaArt.length]]){
  assert.equal(restyle.artworks.filter(x=>x.category===category).length,count);
}
for(const x of restyle.artworks){
  assert.ok(x.width>=1122&&x.height>=940,x.path);
  if(x.origin==='source-map-study'){
    assert.ok(x.sourceMapPath&&x.sourceMapSha256,x.path);
    assert.equal(createHash('sha256').update(readFileSync('public/map/'+x.sourceMapPath)).digest('hex'),x.sourceMapSha256,x.path);
  }else if(x.origin==='source-book-study'){
    assert.equal(x.category,'history-portrait');assert.match(x.sourceBookFile,/^[a-z0-9-]+\.webp$/);assert.match(x.sourceBookSha256,/^[a-f0-9]{64}$/);assert.notEqual(x.sha256,x.sourceBookSha256,x.path);
  }else if(x.origin==='source-bestiary-study'){
    assert.equal(x.category,'history-portrait');assert.ok(Number.isInteger(x.sourceBestiaryNumber)&&x.sourceBestiaryNumber>0,x.path);
  }else if(x.origin==='encyclopedia-bestiary-study'){
    assert.equal(x.category,'encyclopedia');const node=encyclopediaNodes.find(n=>n.id===x.id);assert.ok(node,x.id);assert.deepEqual(x.sourceBestiaryNumbers,node.sources,x.id);assert.equal(node.art,'map/'+x.path);assert.equal(node.image,'map/'+x.thumbnail.path);assert.deepEqual([x.width,x.height,x.thumbnail.width,x.thumbnail.height],[1122,1402,448,560]);
    if(x.depiction==='based-on-original-bestiary-art'){assert.ok(x.sourceReferencePath.startsWith('docs/source-references/relics/'));assert.equal(createHash('sha256').update(readFileSync(x.sourceReferencePath)).digest('hex'),x.sourceReferenceSha256,x.id);assert.ok(x.sourceReferenceUrl.startsWith('https://wend.serdyanuk.site/img/bestiary/'));}
  }else{
    assert.notEqual(x.sha256,x.previousSha256,x.path);
    assert.match(x.originalColorSha256,/^[a-f0-9]{64}$/,x.path);
    assert.notEqual(x.sha256,x.originalColorSha256,x.path);
  }
  const verify=e=>{
    const asset='public/map/'+e.path;
    assert.equal(statSync(asset).size,e.bytes,e.path);
    assert.equal(createHash('sha256').update(readFileSync(asset)).digest('hex'),e.sha256,e.path);
  };
  verify(x);
  if(x.sourceHeraldryPath){assert.equal(x.category,'history-portrait');assert.equal(createHash('sha256').update(readFileSync('public/map/'+x.sourceHeraldryPath)).digest('hex'),x.sourceHeraldrySha256,x.path)}
  if(x.category!=='narrative'){assert.ok(x.thumbnail,x.path);verify(x.thumbnail);}
}
for(const f of conceptArt)assert.ok(restyledPaths.has('illustrations/'+f),f);
for(const f of readdirSync('public/map/pantheon').filter(x=>x.endsWith('.webp')))assert.ok(restyledPaths.has('pantheon/'+f),f);
for(const f of readdirSync('public/map/narrative/portraits').filter(x=>x.endsWith('.webp')))assert.ok(restyledPaths.has('narrative/portraits/'+f),f);

// Native model geometry keeps its original art reference; later repainting must retain the exact historical hash.
const sculptureArtHistory=(path,hash)=>{const item=restyle.artworks.find(x=>'map/'+x.path===path);return !!item&&[item.sha256,item.previousSha256,item.originalColorSha256,...(item.previousColorRevisions??[])].includes(hash)};
const cathedralManifest=json('public/map/3d/landmarks/vigerval-cathedral-manifest.json');
const cathedralBytes=readFileSync('public/map/3d/landmarks/'+cathedralManifest.file);assert.equal(cathedralBytes.length,cathedralManifest.bytes);
assert.equal(createHash('sha256').update(cathedralBytes).digest('hex'),cathedralManifest.sha256);
assert.ok(sculptureArtHistory(cathedralManifest.sourceArtwork,cathedralManifest.currentArtworkSha256),'Native source painting provenance must remain in the revision history');
assert.ok(sculptureArtHistory(cathedralManifest.sourceArtwork,cathedralManifest.sourceArtworkSha256),'Vigerval original source remains in artwork lineage');
const cathedralModel=JSON.parse(cathedralBytes.subarray(20,20+cathedralBytes.readUInt32LE(12)).toString());
assert.ok(cathedralModel.asset.copyright.includes('WEND')&&cathedralManifest.triangles===38222&&cathedralModel.meshes.length===11);
assert.equal(cathedralModel.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+cathedralModel.accessors[p.indices].count/3,0),0),cathedralManifest.triangles);
assert.ok(cathedralModel.materials.some(m=>m.name==='glass-amber')&&cathedralModel.materials.some(m=>m.name==='glass-blue'));
const gateManifest=json('public/map/3d/landmarks/arkheit-river-gate-manifest.json');
const gateBytes=readFileSync('public/map/3d/landmarks/'+gateManifest.file);assert.equal(gateBytes.length,gateManifest.bytes);assert.equal(createHash('sha256').update(gateBytes).digest('hex'),gateManifest.sha256);
assert.ok(sculptureArtHistory(gateManifest.sourceArtwork,gateManifest.sourceArtworkSha256),'Native source painting provenance must remain in the revision history');
const gateModel=JSON.parse(gateBytes.subarray(20,20+gateBytes.readUInt32LE(12)).toString());assert.ok(gateModel.asset.copyright.includes('WEND')&&gateModel.meshes.length===7&&gateManifest.triangles===20962);assert.equal(gateModel.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+gateModel.accessors[p.indices].count/3,0),0),gateManifest.triangles);
const hallManifest=json('public/map/3d/landmarks/seismit-merchant-hall-manifest.json');
const hallBytes=readFileSync('public/map/3d/landmarks/'+hallManifest.file);assert.equal(hallBytes.length,hallManifest.bytes);assert.equal(createHash('sha256').update(hallBytes).digest('hex'),hallManifest.sha256);
assert.ok(sculptureArtHistory(hallManifest.sourceArtwork,hallManifest.sourceArtworkSha256),'Native source painting provenance must remain in the revision history');
const hallModel=JSON.parse(hallBytes.subarray(20,20+hallBytes.readUInt32LE(12)).toString());
assert.equal(hallModel.meshes.length,hallManifest.surfaces);assert.equal(hallModel.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+hallModel.accessors[p.indices].count/3,0),0),hallManifest.triangles);assert.ok(hallModel.asset.copyright.includes('WEND')&&hallModel.materials.some(m=>m.name==='cloth-red')&&hallModel.materials.some(m=>m.name==='glass-amber'));
const palaceManifest=json('public/map/3d/landmarks/metronus-domed-palace-manifest.json');
const palaceBytes=readFileSync('public/map/3d/landmarks/'+palaceManifest.file);assert.equal(palaceBytes.length,palaceManifest.bytes);assert.equal(createHash('sha256').update(palaceBytes).digest('hex'),palaceManifest.sha256);
assert.ok(sculptureArtHistory(palaceManifest.sourceArtwork,palaceManifest.sourceArtworkSha256),'Native source painting provenance must remain in the revision history');
const palaceModel=JSON.parse(palaceBytes.subarray(20,20+palaceBytes.readUInt32LE(12)).toString());assert.equal(palaceModel.meshes.length,palaceManifest.surfaces);
assert.equal(palaceModel.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+palaceModel.accessors[p.indices].count/3,0),0),palaceManifest.triangles);
assert.ok(palaceModel.asset.copyright.includes('WEND')&&palaceModel.materials.some(m=>m.name==='dome-panel')&&palaceModel.materials.some(m=>m.name==='glass-amber'));
const keepManifest=json('public/map/3d/landmarks/fer-citadel-keep-manifest.json');
const keepBytes=readFileSync('public/map/3d/landmarks/'+keepManifest.file);assert.equal(keepBytes.length,keepManifest.bytes);assert.equal(createHash('sha256').update(keepBytes).digest('hex'),keepManifest.sha256);
assert.ok(sculptureArtHistory(keepManifest.sourceArtwork,keepManifest.sourceArtworkSha256),'Native source painting provenance must remain in the revision history');
const keepModel=JSON.parse(keepBytes.subarray(20,20+keepBytes.readUInt32LE(12)).toString());assert.equal(keepModel.meshes.length,keepManifest.surfaces);
assert.equal(keepModel.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+keepModel.accessors[p.indices].count/3,0),0),keepManifest.triangles);assert.ok(keepModel.asset.copyright.includes('WEND')&&keepModel.materials.some(m=>m.name==='cloth-red')&&keepModel.materials.some(m=>m.name==='brazier-glow'));
const honarManifest=json('public/map/3d/landmarks/wend-honar-district-modules-manifest.json');
const honarBytes=readFileSync('public/map/3d/landmarks/'+honarManifest.file);assert.equal(honarBytes.length,honarManifest.bytes);assert.equal(createHash('sha256').update(honarBytes).digest('hex'),honarManifest.sha256);assert.ok(sculptureArtHistory(honarManifest.sourceArtwork,honarManifest.sourceArtworkSha256),'Native source painting provenance must remain in the revision history');
const honarModel=JSON.parse(honarBytes.subarray(20,20+honarBytes.readUInt32LE(12)).toString());assert.equal(honarModel.meshes.length,honarManifest.surfaces);assert.equal(honarModel.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+honarModel.accessors[p.indices].count/3,0),0),honarManifest.triangles);assert.ok(honarManifest.triangles<12500&&honarModel.asset.copyright.includes('WEND'));
const asaliyManifest=json('public/map/3d/landmarks/wend-asaliy-district-modules-manifest.json');
const asaliyBytes=readFileSync('public/map/3d/landmarks/'+asaliyManifest.file);assert.equal(asaliyBytes.length,asaliyManifest.bytes);assert.equal(createHash('sha256').update(asaliyBytes).digest('hex'),asaliyManifest.sha256);assert.ok(sculptureArtHistory(asaliyManifest.sourceArtwork,asaliyManifest.sourceArtworkSha256),'Native source painting provenance must remain in the revision history');
const asaliyModel=JSON.parse(asaliyBytes.subarray(20,20+asaliyBytes.readUInt32LE(12)).toString());assert.equal(asaliyModel.meshes.length,asaliyManifest.surfaces);assert.equal(asaliyModel.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+asaliyModel.accessors[p.indices].count/3,0),0),asaliyManifest.triangles);assert.ok(asaliyManifest.triangles<12500&&asaliyModel.asset.copyright.includes('WEND'));
const galleryProvenance=json('public/map/3d/gallery-preview-provenance.json');assert.equal(Object.keys(galleryProvenance.entries).length,56);
for(const item of Object.values(galleryProvenance.entries)){const content=readFileSync('public/map/3d/'+item.file);assert.equal(createHash('sha256').update(content).digest('hex'),item.sha256)}
for(const id of ['asaliy-council-hall','karve-winter-hall']){
 const manifest=json('public/map/3d/landmarks/'+id+'-manifest.json'),buf=readFileSync('public/map/3d/landmarks/'+manifest.file);assert.equal(buf.length,manifest.bytes);assert.equal(createHash('sha256').update(buf).digest('hex'),manifest.sha256);
 assert.ok(sculptureArtHistory(manifest.sourceArtwork,manifest.sourceArtworkSha256),'Native source painting provenance must remain in the revision history');
 const model=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString());assert.equal(model.meshes.length,manifest.surfaces);assert.equal(model.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+model.accessors[p.indices].count/3,0),0),manifest.triangles);assert.ok(model.asset.copyright.includes('WEND')&&model.materials.some(m=>m.name==='glass-amber'));
}
const cities=labels.filter(e=>e.kind==='city'||e.kind==='capital');
assert.equal(cities.length,36);
assert.ok(cities.every(e=>art[e.id]),'Every city and capital has a dedicated painting');
assert.equal(new Set(cities.map(e=>art[e.id])).size,cities.length,'City paintings must not be shared');
for(const file of conceptArt)hasAsset("map/illustrations/thumbs/"+file);
const atlasModule=async file=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
const {archiveGroups}=await atlasModule('src/chronology-data.ts');
assert.equal(archiveGroups.length,6);
const archiveIds=archiveGroups.flatMap(g=>g.ids);
assert.deepEqual(archiveIds.slice().sort(),points.map(x=>x.id).sort());
for(const g of archiveGroups)for(const l of ['en','uk','ru'])assert.ok(g.title[l].length&&g.note[l].length);
const {historicalPeople}=await atlasModule('src/historical-people.ts');
const {historicalRelations}=await atlasModule('src/historical-relations.ts');assert.equal(historicalRelations.length,12);const personIds=new Set(historicalPeople.map(p=>p.id));for(const r of historicalRelations){assert.ok(personIds.has(r.a)&&personIds.has(r.b)&&r.a!==r.b);for(const l of ['en','uk','ru'])assert.ok(r.label[l]);assert.ok(Number.isInteger(r.source))}
assert.equal(historicalPeople.length,16);assert.equal(new Set(historicalPeople.map(x=>x.id)).size,historicalPeople.length);
assert.equal(historicalPeople.filter(p=>p.portrait).length,historicalPeople.length,'All historical figures must have portraits');
assert.equal(historicalPortraits.length,historicalPeople.length);
for(const a of historicalPortraits){const p=historicalPeople.find(x=>x.id===a.id);assert.ok(p&&p.portrait==='map/'+a.path,a.id);if(a.origin==='source-bestiary-study')assert.equal(Number(p.source.match(/\d+$/)?.[0]),a.sourceBestiaryNumber,a.id);assert.equal(a.thumbnail.path,a.path.replace('/portraits/','/thumbs/'),a.id);assert.deepEqual([a.width,a.height,a.thumbnail.width,a.thumbnail.height],[1122,1402,448,560],a.id)}
for(const p of historicalPeople){hasAsset(p.art);if(p.portrait){hasAsset(p.portrait);assert.ok(historicalPortraits.some(a=>a.id===p.id&&'map/'+a.path===p.portrait),p.id);}assert.ok(p.source.startsWith('WEND bestiary'));for(const id of p.placeIds)assert.ok(ids.has(id),id);for(const l of ['en','uk','ru']){assert.ok(p.name[l].length&&p.role[l].length&&p.summary[l].length);assert.equal(p.summary[l].split(/\n\s*\n/).length,2,p.id+' two biography paragraphs '+l);assert.ok(p.summary[l].split(/\s+/).length>=50,p.id+' detailed biography '+l);if(p.spoiler)assert.ok(p.spoiler[l].length)}}

const codexJS=ts.transpileModule(readFileSync('src/codex.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {codexEntries}=await import('data:text/javascript;base64,'+Buffer.from(codexJS).toString('base64'));
assert.equal(codexEntries.length,15);
assert.equal(new Set(codexEntries.map(d=>d.id)).size,15);
for(const d of codexEntries){
  for(const lng of ['en','ru','uk'])for(const field of ['title','subtitle','body'])assert.ok(d[field][lng].trim().length>4,d.id+' '+field+' '+lng);
  hasAsset(d.art);assert.ok(d.places.length>3,d.id);for(const id of d.places)assert.ok(ids.has(id),id);
}
assert.equal(codexEntries.filter(d=>d.spoiler).length,4);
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
const narrativeJS=ts.transpileModule(readFileSync('src/narrative-data.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {narrativeConversations,narrativeSpeakers}=await import('data:text/javascript;base64,'+Buffer.from(narrativeJS).toString('base64'));
const exportGraph=json('public/flow/graph.json');
assert.deepEqual(exportGraph.conversations,narrativeConversations,'Run npm run export:narrative after authoring.');
assert.deepEqual(exportGraph.speakers,narrativeSpeakers);
assert.equal(narrativeConversations.length,18);
let nodeCount=0,discoveryCount=0,reachablePaths=0,completePaths=0;
const codexIds=new Set(codexEntries.map(d=>d.id)),conversationIds=new Set();
const loc=(x,id)=>{for(const l of ['en','ru','uk'])assert.ok(typeof x[l]==='string'&&x[l].trim(),id+' '+l)};
for(const [id,v] of Object.entries(narrativeSpeakers)){loc(v,id);hasAsset('map/narrative/portraits/'+id+'.webp')}
for(const c of narrativeConversations){
 assert.ok(!conversationIds.has(c.id));conversationIds.add(c.id);
 assert.ok(c.dramatized===true);loc(c.title,c.id);loc(c.description,c.id);
 assert.ok(ids.has(c.locationId));for(const id of c.relatedEntryIds)assert.ok(ids.has(id),id);for(const id of c.relatedCodexIds)assert.ok(codexIds.has(id),id);
 const nodes=new Map(c.nodes.map(n=>[n.id,n]));assert.equal(nodes.size,c.nodes.length);
 assert.equal(new Set(c.nodes.flatMap(n=>n.choices.map(a=>a.id))).size,c.nodes.reduce((k,n)=>k+n.choices.length,0),'Choice IDs must be unique per story');
 const flags=new Set(c.nodes.flatMap(n=>n.choices.flatMap(v=>v.grantsFlag?[v.grantsFlag]:[]))),allChoices=new Set,allDiscoveries=new Set;
 for(const n of c.nodes){
   nodeCount++;assert.ok(narrativeSpeakers[n.speaker],n.id);loc(n.body,n.id);
   for(const d of n.discoveries??[]){discoveryCount++;assert.ok(!allDiscoveries.has(d.id));allDiscoveries.add(d.id);loc(d.title,d.id);loc(d.description,d.id);for(const id of d.entryIds)assert.ok(ids.has(id),id);for(const id of d.codexIds)assert.ok(codexIds.has(id),id)}
   for(const v of n.choices){assert.ok(nodes.has(v.next),v.next);assert.ok(!v.requiresFlag||flags.has(v.requiresFlag),v.id);assert.ok((v.requiresFlags??[]).every(f=>flags.has(f)),v.id);loc(v.label,v.id);allChoices.add(n.id+':'+v.id);}
 }
 const seen=new Set,reachable=new Set,choices=new Set,pending=[{id:c.startNodeId,flags:new Set()}];let end=0;
 while(pending.length){const state=pending.pop(),hash=state.id+'|'+[...state.flags].sort().join(',');if(seen.has(hash))continue;seen.add(hash);
   const n=nodes.get(state.id);assert.ok(n,state.id);reachable.add(n.id);if(!n.choices.length){end++;continue}
   const valid=n.choices.filter(a=>(!a.requiresFlag||state.flags.has(a.requiresFlag))&&(a.requiresFlags??[]).every(f=>state.flags.has(f)));assert.ok(valid.length,'No exit '+n.id)
   for(const a of valid){choices.add(n.id+':'+a.id);const next=new Set(state.flags);if(a.grantsFlag)next.add(a.grantsFlag);pending.push({id:a.next,flags:next})}
 }
 const countPaths=(id,flags,trail=new Set())=>{
  const key=id+'|'+[...flags].sort().join(',');
  assert.ok(!trail.has(key),'Cyclic narrative state: '+c.id+' '+id);
  const n=nodes.get(id);if(!n.choices.length)return 1;
  const nextTrail=new Set(trail).add(key);
  return n.choices.filter(a=>(!a.requiresFlag||flags.has(a.requiresFlag))&&(a.requiresFlags??[]).every(f=>flags.has(f))).reduce((sum,a)=>{
    const next=new Set(flags);if(a.grantsFlag)next.add(a.grantsFlag);return sum+countPaths(a.next,next,nextTrail);
  },0);
 };
 completePaths+=countPaths(c.startNodeId,new Set());
 reachablePaths+=end;assert.equal(reachable.size,nodes.size,'Unreachable node '+c.id);assert.equal(choices.size,allChoices.size,'Unreachable choice '+c.id);assert.ok(end>0);
}
assert.equal(nodeCount,130);assert.equal(discoveryCount,56);assert.ok(reachablePaths>=40);assert.equal(completePaths,92);
hasAsset('map/3d/regional-palette.png');
const pantheonJS=ts.transpileModule(readFileSync('src/pantheon.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {pantheon,divineRelations}=await import('data:text/javascript;base64,'+Buffer.from(pantheonJS).toString('base64'));
const deityIds=new Set(pantheon.map(p=>p.id));assert.equal(deityIds.size,18);assert.equal(pantheon.length,18);
for(const alignment of ['dark','light','neutral'])assert.equal(pantheon.filter(p=>p.alignment===alignment).length,6);
for(const p of pantheon){loc(p.name,p.id);loc(p.ideal,p.id);loc(p.body,p.id);for(const lang of ['en','ru','uk']){const blocks=p.body[lang].split(/\n\s*\n/);assert.equal(blocks.length,2,p.id+' '+lang);assert.ok(p.body[lang].trim().split(/\s+/).length>=50,p.id+' '+lang);}if(p.spoiler)loc(p.spoiler,p.id);for(const link of p.links??[]){assert.ok(deityIds.has(link.id),link.id);loc(link.label,p.id)}for(const id of p.places??[])assert.ok(ids.has(id),id);hasAsset('map/pantheon/'+p.id+'.webp');hasAsset('map/pantheon/thumbs/'+p.id+'.webp')}
assert.equal(divineRelations.length,10);assert.equal(new Set(divineRelations.map(r=>r.id)).size,10);
const alignmentTargets=new Set(['group:dark','group:light','group:neutral']);
for(const r of divineRelations){assert.ok(deityIds.has(r.from),r.id);assert.ok(deityIds.has(r.to)||alignmentTargets.has(r.to),r.id);assert.ok(r.from!==r.to,r.id);assert.equal(r.kind==='attitude',alignmentTargets.has(r.to),r.id);assert.ok(!r.mutual||r.kind==='bond',r.id);loc(r.label,r.id);loc(r.description,r.id)}


const collectionJS=ts.transpileModule(readFileSync('src/model-collection.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {collectionEntries}=await import('data:text/javascript;base64,'+Buffer.from(collectionJS).toString('base64'));
assert.equal(collectionEntries.length,16);assert.equal(new Set(collectionEntries.map(e=>e.id)).size,16);
for(const c of collectionEntries){loc(c.title,c.id);loc(c.description,c.id);hasAsset('map/3d/collection/'+c.id+'.webp')}

// Verify every portable skinned model, clip, and both LOD budgets as actual GLB.
for(const [species,joints] of [['horse',53],['stag',48],['wolf',34]])for(const [lod,limit] of [['study',50000],['map',10000]]){
 const f=readFileSync(`public/map/3d/rigged/${species}-${lod}.glb`);assert.equal(f.subarray(0,4).toString('ascii'),'glTF');assert.equal(f.readUInt32LE(4),2);assert.equal(f.readUInt32LE(8),f.length);
 const model=JSON.parse(f.subarray(20,20+f.readUInt32LE(12)).toString());assert.equal(model.skins.length,1);assert.equal(model.skins[0].joints.length,joints);assert.equal(model.animations.length,7);assert.ok(model.animations.some(c=>c.name==="trot"));assert.equal(model.extras?.wendNaturalGait,1);assert.ok(model.animations.some(c=>c.name===(species==='wolf'?'sniff':'browse')));assert.ok(model.animations.every(c=>c.channels.length>=joints));const tris=model.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+model.accessors[p.indices].count/3,0);assert.ok(tris<=limit&&tris>=limit*.97);assert.ok(model.images.length>=2);assert.ok(model.meshes.some(m=>m.primitives.some(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined)));
}
hasAsset('map/3d/eroded-relief-v2.png');hasAsset('map/3d/eroded-relief-v3.png');hasAsset('ui/atlas-leather.webp');for(const asset of ['woodland-floor.webp','coastal-sediment.webp','snow-crust.webp','bark.webp','bark-height.png'])hasAsset('map/3d/materials/'+asset);for(const material of ['stone','slate','paving']){hasAsset('map/3d/materials/architecture/'+material+'.webp');hasAsset('map/3d/materials/architecture/'+material+'-height.png')}
hasAsset('flow/index.html');hasAsset('flow/flow.js');hasAsset('flow/flow.css');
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
for(const species of ['hawk','gull','raven'])for(const lod of ['map','study']){
 const f=readFileSync(`public/map/3d/rigged/${species}-${lod}.glb`);assert.equal(f.subarray(0,4).toString('ascii'),'glTF');assert.equal(f.readUInt32LE(8),f.length);
 const j=JSON.parse(f.subarray(20,20+f.readUInt32LE(12)).toString());assert.ok(j.asset.copyright.includes('vinish.dev')&&j.asset.copyright.includes('CC BY 4.0'));
 assert.ok(j.skins.length>=1&&j.animations.some(a=>a.name==='Fly')&&j.animations.some(a=>a.name==='Glide'));
 assert.equal(j.asset.extras?.wendFlightAnatomy,'avian-flight-anatomy-v3');if(species==='hawk')assert.equal(j.asset.extras?.wendRaptorHead,'buteo-cere-hook-v1');const binStart=20+f.readUInt32LE(12)+8;for(const a of j.animations.filter(v=>['Fly','Glide'].includes(v.name)))for(const c of a.channels.filter(v=>v.target.path==='rotation')){const acc=j.accessors[a.samplers[c.sampler].output],view=j.bufferViews[acc.bufferView];assert.equal(acc.componentType,5126);assert.equal(acc.type,'VEC4');for(let k=0;k<acc.count;k++){const i=binStart+(view.byteOffset??0)+(acc.byteOffset??0)+k*(view.byteStride??16);const q=[0,4,8,12].map(o=>f.readFloatLE(i+o));assert(q.every(Number.isFinite)&&Math.abs(Math.hypot(...q)-1)<.003,`${species} ${lod} ${a.name} quaternion`)}}
 // All flight tracks must close their repeat seam, and the powered cycle
 // must use a biologically plausible species-specific cruise cadence.
 for(const a of j.animations.filter(v=>['Fly','Glide'].includes(v.name))){
   const r=(id,k)=>{const acc=j.accessors[id],view=j.bufferViews[acc.bufferView],width=acc.type==='SCALAR'?1:acc.type==='VEC4'?4:3,start=binStart+(view.byteOffset??0)+(acc.byteOffset??0)+k*(view.byteStride??width*4);return Array.from({length:width},(_,i)=>f.readFloatLE(start+i*4))};
   let duration=0;
   for(const c of a.channels){const sm=a.samplers[c.sampler],time=j.accessors[sm.input],value=j.accessors[sm.output];assert.equal(time.count,value.count);const first=r(sm.output,0),last=r(sm.output,value.count-1);duration=Math.max(duration,r(sm.input,time.count-1)[0]);if(c.target.path==='rotation')assert(Math.abs(first.reduce((n,v,i)=>n+v*last[i],0))>.9999);else assert(first.every((v,i)=>Math.abs(v-last[i])<1e-5));}
   if(a.name==='Fly')assert(Math.abs(duration-({hawk:.40,gull:.34,raven:.38}[species]))<1e-5);
 }
 const tris=j.meshes.reduce((sum,m)=>sum+m.primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0),0);assert.ok(tris<=(lod==='map'?9500:51000));
}
for(const id of heraldicIds){hasAsset('map/3d/crest-relief/'+id+'.png');hasAsset('map/3d/crest-enamel/'+id+'.webp');hasAsset('map/3d/crest-preview/'+id+'.webp')}
const roadProfile=json('public/map/3d/road-profile-provenance.json');
assert.equal(createHash('sha256').update(readFileSync('public/'+roadProfile.source)).digest('hex'),roadProfile.source_sha256);
assert.equal(createHash('sha256').update(readFileSync('public/map/3d/road-profile.png')).digest('hex'),roadProfile.derived_sha256);
assert.deepEqual(roadProfile.size,[2400,1256]);
const originalRoadLayer=data.layers.find(l=>l.id==='roads');for(const key of ['x','y','width','height'])assert.equal(roadProfile.mapping[key],originalRoadLayer[key]);
const relief4=json('public/map/3d/relief-v4-provenance.json');
assert.equal(relief4.width,2400);assert.equal(relief4.height,1256);assert.equal(relief4.coastMaxDelta,0);assert.equal(relief4.riverMaxDelta,0);
assert.equal(createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v3.png')).digest('hex'),relief4.sourceSha256);
assert.equal(createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v4.png')).digest('hex'),relief4.detailSha256);
const relief5=json('public/map/3d/relief-v5-provenance.json');
assert.equal(relief5.width,2400);assert.equal(relief5.height,1256);for(const k of ['coastMaxDelta','riverMaxDelta','roadMaxDelta','settlementMaxDelta'])assert.equal(relief5[k],0);
assert.equal(createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v4.png')).digest('hex'),relief5.sourceSha256);
assert.equal(createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v5.png')).digest('hex'),relief5.detailSha256);
const shelf=json('public/map/3d/relief-v6-provenance.json');
assert.equal(shelf.sourceSha256,relief5.detailSha256);assert.equal(createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v6.png')).digest('hex'),shelf.detailSha256);
const passRelief=json('public/map/3d/relief-v9-provenance.json');assert.equal(passRelief.sourceSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v8.png')).digest('hex'));assert.equal(passRelief.detailSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v9.png')).digest('hex'));assert.equal(passRelief.roadSha256,createHash('sha256').update(readFileSync('public/map/roads.png')).digest('hex'));assert(passRelief.changedPixels>100&&passRelief.protectedMaxDelta===0&&passRelief.meanSlopeAfter<passRelief.meanSlopeBefore&&passRelief.maxCut<.296&&passRelief.maxFill<.131,'Highland roads remain true to source and relief grade improved');
const townBenches=json('public/map/3d/relief-v10-provenance.json');assert.equal(townBenches.sourceSha256,passRelief.detailSha256);assert.equal(townBenches.detailSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v10.png')).digest('hex'));assert.equal(townBenches.roadSha256,passRelief.roadSha256);assert.equal(townBenches.maxProtected,0);assert.equal(townBenches.cities.length,2);for(const c of townBenches.cities){assert.deepEqual(c.anchor,labels.find(x=>x.id===c.id).xy);assert(c.footprintRangeAfter<.02&&c.footprintRangeAfter<c.footprintRangeBefore&&c.maxContactDelta<.02,'Mountain town structure fits the actual natural shelf');}
const erg=json('public/map/3d/relief-v11-provenance.json');assert.equal(erg.sourceSha256,townBenches.detailSha256);assert.equal(erg.detailSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v11.png')).digest('hex'));assert.equal(erg.roadSha256,passRelief.roadSha256);assert(erg.changedPixels>100&&erg.protectedMaxDelta===0&&erg.maxDelta<.41&&erg.maxCut<.025&&erg.representative.length>0,'Honar erg relief respects protected source geography');
const idis=json('public/map/3d/relief-v12-provenance.json');assert.equal(idis.sourceSha256,erg.detailSha256);assert.equal(idis.detailSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v12.png')).digest('hex'));assert.equal(idis.roadSha256,passRelief.roadSha256);assert.deepEqual(idis.anchor,labels.find(x=>x.id==='psd-183').xy);assert(idis.changedPixels>100&&idis.protectedMaxDelta===0&&idis.maxDelta<.31&&idis.maxCut===0&&idis.centerAfter-idis.centerBefore>.12,'Idis shoulder preserves original source geography and roads');
const longitudinalRoads=json('public/map/3d/relief-v13-provenance.json');
assert.equal(longitudinalRoads.sourceSha256,idis.detailSha256);
assert.equal(longitudinalRoads.detailSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v13.png')).digest('hex'));
assert.equal(longitudinalRoads.roadSha256,passRelief.roadSha256);
assert.equal(longitudinalRoads.profileSha256,createHash('sha256').update(readFileSync('public/map/3d/road-profile.png')).digest('hex'));
assert.equal(longitudinalRoads.geographySha256,createHash('sha256').update(readFileSync('public/map/3d/geography.png')).digest('hex'));
assert(longitudinalRoads.hotspots.length===3&&longitudinalRoads.changedPixels<5000&&longitudinalRoads.protectedMaxDelta===0&&longitudinalRoads.maxCut<.461&&longitudinalRoads.maxFill<.374);
for(const stat of [longitudinalRoads.gradeAudit.globalTracedRoute,longitudinalRoads.gradeAudit.globalCore])assert(stat.before.n===stat.after.n&&stat.after.max<stat.before.max&&stat.after.p99<stat.before.p99&&stat.after.over1<stat.before.over1,'Existing native road grades improve without changing source paths');
const roadRefinement=json('public/map/3d/relief-v14-provenance.json');
assert.equal(roadRefinement.sourceSha256,longitudinalRoads.detailSha256);
assert.equal(roadRefinement.detailSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v14.png')).digest('hex'));
const snowfield=json('public/map/3d/relief-v15-provenance.json');
for(const [p,h] of [['original.webp',snowfield.sourceMapSha256],['terrain.webp',snowfield.terrainSha256],['roads.png',snowfield.roadSha256],['3d/elevation.png',snowfield.sourceMaskSha256],['3d/elevation-v2.png',snowfield.correctedMaskSha256],['3d/geography.png',snowfield.geographySha256],['3d/geography-v2.png',snowfield.correctedGeographySha256],['3d/eroded-relief-v14.png',snowfield.sourceReliefSha256],['3d/eroded-relief-v15.png',snowfield.detailSha256]])assert.equal(createHash('sha256').update(readFileSync('public/map/'+p)).digest('hex'),h);
assert.equal(snowfield.sourceReliefSha256,roadRefinement.detailSha256);assert.deepEqual(snowfield.glyph,json('src/settlement-glyphs.json')['psd-176']);assert.equal(snowfield.nativeChanged,229);assert.equal(snowfield.detailChanged,916);assert.equal(snowfield.riverPixelsChanged,0);assert.equal(snowfield.changedOutsideComponent,0);
const staverMask=json('public/map/3d/relief-v16-provenance.json');
for(const [p,h] of [['original.webp',staverMask.sourceMapSha256],['terrain.webp',staverMask.terrainSha256],['roads.png',staverMask.roadSha256],['3d/elevation-v2.png',staverMask.sourceMaskSha256],['3d/elevation-v3.png',staverMask.maskSha256],['3d/geography-v2.png',staverMask.sourceGeographySha256],['3d/geography-v3.png',staverMask.geographySha256],['3d/eroded-relief-v15.png',staverMask.sourceReliefSha256],['3d/eroded-relief-v16.png',staverMask.detailSha256]])assert.equal(createHash('sha256').update(readFileSync('public/map/'+p)).digest('hex'),h);
assert.equal(staverMask.sourceMaskSha256,snowfield.correctedMaskSha256);assert.equal(staverMask.sourceGeographySha256,snowfield.correctedGeographySha256);assert.equal(staverMask.sourceReliefSha256,snowfield.detailSha256);assert.equal(staverMask.nativeChanged,371);assert.equal(staverMask.detailChanged,1484);assert.equal(staverMask.forestCells,331);assert.equal(staverMask.patches.length,5);assert.equal(staverMask.riverPixelsChanged,0);assert.equal(staverMask.changedOutsideComponent,0);
const karveMask=json('public/map/3d/relief-v17-provenance.json');
for(const [p,h] of [['original.webp',karveMask.sourceMapSha256],['terrain.webp',karveMask.terrainSha256],['roads.png',karveMask.roadSha256],['3d/elevation-v3.png',karveMask.sourceMaskSha256],['3d/elevation-v4.png',karveMask.maskSha256],['3d/geography-v3.png',karveMask.sourceGeographySha256],['3d/geography-v4.png',karveMask.geographySha256],['3d/eroded-relief-v16.png',karveMask.sourceReliefSha256],['3d/eroded-relief-v17.png',karveMask.detailSha256]])assert.equal(createHash('sha256').update(readFileSync('public/map/'+p)).digest('hex'),h);
assert.equal(karveMask.sourceMaskSha256,staverMask.maskSha256);assert.equal(karveMask.sourceGeographySha256,staverMask.geographySha256);assert.equal(karveMask.sourceReliefSha256,staverMask.detailSha256);assert.equal(karveMask.nativeChanged,449);assert.equal(karveMask.detailChanged,1796);assert.equal(karveMask.componentCells,443);assert.equal(karveMask.isolatedRimCells.length,6);assert.equal(karveMask.riverPixelsChanged,0);assert.equal(karveMask.changedOutsideComponent,0);


// Canonical LF for JSON source inputs makes the same committed content stable on Windows and Linux. Binary maps remain byte-exact.
const roadGradeHash=p=>createHash('sha256').update(p.startsWith('src/')&&p.endsWith('.json')?readFileSync(p,'utf8').replace(/\r\n/g,'\n'):readFileSync(p)).digest('hex');
const mountainRoadGrade=json('public/map/3d/relief-v18-provenance.json');
for(const [p,h] of Object.entries(mountainRoadGrade.hashes))assert.equal(roadGradeHash(p),h,p);
const staverRoadGrade=json('public/map/3d/relief-v19-provenance.json');
for(const [p,h] of Object.entries(staverRoadGrade.hashes))assert.equal(roadGradeHash(p),h,p);
assert.equal(staverRoadGrade.hashes['public/map/3d/eroded-relief-v18.png'],mountainRoadGrade.hashes['public/map/3d/eroded-relief-v18.png']);
assert.equal(staverRoadGrade.changedPixels,1005);assert(staverRoadGrade.maxChange<.062);
for(const scale of ['4','8','16'])for(let i=0;i<3;i++)assert(staverRoadGrade.after[scale][i]<staverRoadGrade.before[scale][i]);
for(const key of ['globalCore','affectedCore']){const {before,after}=staverRoadGrade[key];assert.equal(before.n,after.n);assert(after.max<=before.max&&after.p99<before.p99&&after.over1<=before.over1);}
assert.equal(mountainRoadGrade.changedPixels,9058);assert.equal(mountainRoadGrade.accepted.length,6);
for(const stat of [mountainRoadGrade.gradeAudit.globalTracedRoute,mountainRoadGrade.gradeAudit.globalCore])assert(stat.before.n===stat.after.n&&stat.after.max<=stat.before.max&&stat.after.p99<stat.before.p99&&stat.after.over1<stat.before.over1);
for(const k of ['roadSha256','profileSha256','geographySha256','bridgeAnchorsSha256','caravanRoutesSha256'])assert.equal(roadRefinement[k],longitudinalRoads[k]);
assert(roadRefinement.hotspots.length===2&&roadRefinement.changedPixels>100&&roadRefinement.changedPixels<2000&&roadRefinement.protectedMaxDelta===0&&roadRefinement.maxCut<.461&&roadRefinement.maxFill<.1);
for(const stat of [roadRefinement.gradeAudit.globalTracedRoute,roadRefinement.gradeAudit.globalCore])assert(stat.before.n===stat.after.n&&stat.after.max<=stat.before.max&&stat.after.p99<stat.before.p99&&stat.after.over1<stat.before.over1,'Secondary dry road grades improve without increasing global maximum');
const roadProtection=roadRefinement.independentProtection;assert(roadProtection.changedPixels===roadRefinement.changedPixels&&roadProtection.minTownClearance>=1.3&&roadProtection.minBridgeClearance>=1&&roadProtection.minNearWaterClearance>=.36&&roadProtection.maxRegionalPaletteR<122&&roadProtection.exactMaskAndAlpha);
const eastGrade=roadRefinement.gradeAudit.hotspots['east-staver-secondary'];assert(eastGrade.after.max<eastGrade.before.max&&eastGrade.after.over1===0);
const karveGrade=roadRefinement.gradeAudit.routes.find(x=>x.id==='caravan-10');assert(karveGrade.after.max<=karveGrade.before.max&&karveGrade.after.over1<karveGrade.before.over1);
const ferShoulder=json('public/map/3d/relief-v8-provenance.json');assert.equal(ferShoulder.sourceSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v7.png')).digest('hex'));assert.equal(ferShoulder.detailSha256,createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v8.png')).digest('hex'));assert(ferShoulder.changedPixels>100&&ferShoulder.protectedMaxDelta===0);const dunes=json('public/map/3d/relief-v7-provenance.json');assert.equal(dunes.sourceSha256,shelf.detailSha256);assert.equal(createHash('sha256').update(readFileSync('public/map/3d/eroded-relief-v7.png')).digest('hex'),dunes.detailSha256);assert(dunes.changedPixels>100&&dunes.protectedMaxDelta===0&&dunes.maxDelta<.26,'Honar native dune relief respects protected terrain and bounded elevation');
assert.deepEqual(shelf.anchor,labels.find(x=>x.id==='psd-131').xy);assert.equal(shelf.radiusWorld,1.62);assert.equal(shelf.outsideMaxDelta,0);assert.equal(shelf.riverMaxDelta,0);assert.equal(shelf.coastMaxDelta,0);assert.equal(shelf.outsideRoadMaxDelta,0);assert.ok(shelf.changedPixels>1000&&shelf.changedPixels<3000);

assert.ok(relief5.maxDelta<=.221&&relief5.detailPixels>50000);
const nature=json('public/map/3d/nature/manifest.json');
assert.equal(nature.models.length,11);assert.equal(nature.files.length,5);
const natureStats={};
for(const r of nature.files){
 const bytes=readFileSync('public/map/3d/nature/'+r.name);assert.equal(bytes.length,r.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256);
 assert.equal(bytes.subarray(0,4).toString(),'glTF');assert.equal(bytes.readUInt32LE(8),bytes.length);
 const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.ok(j.asset.copyright.includes('Poly Haven')&&j.asset.copyright.includes('CC0'));
 natureStats[r.name]=j.meshes.reduce((sum,m)=>sum+m.primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0),0);
 if(r.name==='nature-pines.glb')assert.ok(j.materials.some(m=>m.alphaMode==='MASK'));
}
assert.ok(natureStats['nature-boulder.glb']<=1200&&natureStats['nature-moss.glb']<=3600&&natureStats['nature-cliff.glb']<=4000&&natureStats['nature-pines.glb']<13000&&natureStats['nature-needles.glb']<14500);
const broadleaf=json('public/map/3d/nature/broadleaf-manifest.json');
const broadleafBytes=readFileSync('public/map/3d/nature/'+broadleaf.file);
assert.equal(broadleafBytes.length,broadleaf.bytes);
assert.equal(createHash('sha256').update(broadleafBytes).digest('hex'),broadleaf.sha256);
const broadleafGLB=JSON.parse(broadleafBytes.subarray(20,20+broadleafBytes.readUInt32LE(12)).toString());
assert.ok(broadleafGLB.asset.copyright.includes('Poly Haven')&&broadleafGLB.asset.copyright.includes('CC0'));
assert.equal(broadleafGLB.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+broadleafGLB.accessors[p.indices].count/3,0),0),broadleaf.triangles);assert.ok(broadleaf.triangles>=16800&&broadleaf.triangles<=19200);
assert.ok(broadleafGLB.materials.some(m=>m.alphaMode==='MASK'&&m.doubleSided));
for(const item of [json('public/map/3d/nature/broadleaf-medium-manifest.json'),json('public/map/3d/nature/pines-medium-manifest.json')]){
 const bytes=readFileSync('public/map/3d/nature/'+item.file);assert.equal(bytes.length,item.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
 const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.ok(j.asset.copyright.includes('Poly Haven')&&j.asset.copyright.includes('CC0'));
 assert.equal(j.meshes.reduce((sum,m)=>sum+m.primitives.reduce((q,p)=>q+j.accessors[p.indices].count/3,0),0),item.triangles);
 assert.ok(j.materials.some(m=>m.alphaMode==='MASK'));
 if(item.file.includes('broadleaf')){assert.equal(item.triangles,9500);assert.equal(item.sourceSha256,broadleaf.sha256)}
 else{assert.ok(item.triangles<14000);item.sources.forEach((f,i)=>assert.equal(createHash('sha256').update(readFileSync('public/map/3d/nature/'+f)).digest('hex'),item.sourceSha256[i]))}
}
const habitatDetails=json('public/map/3d/nature/habitat-detail-manifest.json');
assert.deepEqual(habitatDetails.map(x=>x.file).sort(),['habitat-moss-rock-01.glb','habitat-pine-02.glb']);
for(const item of habitatDetails){
 const bytes=readFileSync('public/map/3d/nature/'+item.file);
 assert.equal(bytes.length,item.bytes); assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
 assert.equal(bytes.subarray(0,4).toString(),'glTF'); assert.equal(bytes.readUInt32LE(8),bytes.length);
 const model=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.ok(model.asset.copyright.includes('Poly Haven')&&model.asset.copyright.includes('CC0'));
}
const districtKit=readFileSync('public/map/3d/landmarks/wend-district-modules.glb');
assert.equal(districtKit.length,1424356);assert.equal(createHash('sha256').update(districtKit).digest('hex'),'0741bc8361c92b3c34ad1f91d8f80f6e3e23545b05f54a889cf0f23c648ad7ba');
assert.equal(districtKit.subarray(0,4).toString(),'glTF');assert.equal(districtKit.readUInt32LE(8),districtKit.length);
const districtGLB=JSON.parse(districtKit.subarray(20,20+districtKit.readUInt32LE(12)).toString());const districtTriangles=districtGLB.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+districtGLB.accessors[p.indices].count/3,0);
assert.equal(districtTriangles,10930);assert.ok(districtGLB.asset.copyright.includes('WEND Living Atlas original'));
console.log('Atlas data verified: 122 unique points, 103 trilingual place records, '+conceptArt.length+' concept scenes, '+codexEntries.length+' trilingual dossiers, '+journeyCount+' tours / '+stopCount+' stops, '+layers.length+' exact map layer hashes, 6 integrated playback tracks, '+heraldicIds.length+' exact crest textures, separate strategic relief and source map, '+narrativeConversations.length+' branching conversations, '+nodeCount+' nodes, '+completePaths+' fully enumerated paths, '+discoveryCount+' journal discoveries, '+collectionEntries.length+' animated model studies, '+pantheon.length+' trilingual High Ones and 10 attested relations, 9 derived river crossings, 12 traced merchant routes.');
await import('./check-world-evidence.mjs');
await import('./check-history-journeys.mjs');
await import('./check-encyclopedia.mjs');

await import('./check-district-paths.mjs');

await import('./check-pine-needles.mjs');

await import('./check-district-variety.mjs');

await import('./check-district-foundations.mjs');

await import('./check-traveler-journal.mjs');
await import('./check-free-travel.mjs');
await import('./check-bestiary.mjs');
await import('./check-epoch-comparison.mjs');
await import('./check-natural-fauna-gait.mjs');
await import('./check-land-skin-quality.mjs');
await import('./check-fallback-fauna-gait.mjs');
