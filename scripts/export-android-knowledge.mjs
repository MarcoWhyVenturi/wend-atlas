/** Portable WEND knowledge package. No runtime/web/Unity dependencies. */
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
const args=process.argv.slice(2)
const arg=(name,d)=>args.includes(name)?args[args.indexOf(name)+1]:d
const root=path.resolve(arg('--root',process.cwd()))
const output=arg('--out',null)
if(!output)throw Error('Specify --out <directory outside source tree>')
const out=path.resolve(output)
if(out===root||out.startsWith(root+path.sep)&&!args.includes('--allow-inside'))throw Error('Output must be outside source tree (or explicitly --allow-inside)')
if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('Output must be new or empty; never reuse a previous projection directory')
const copy=args.includes('--copy-assets')
const ts=createRequire(path.join(root,'package.json'))('typescript')
const json=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'))
const cache=new Map()
function load(file){
 file=path.resolve(root,file);if(cache.has(file))return cache.get(file).exports
 if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'))
 const source=fs.readFileSync(file,'utf8').replaceAll("import.meta.env.BASE_URL","'/'")
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText
 const mod={exports:{}};cache.set(file,mod)
 new Function('module','exports','require',code)(mod,mod.exports,f=>{const target=path.resolve(path.dirname(file),f);return load(target.endsWith('.json')?target:target+'.ts')})
 return mod.exports
}
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim()
const commit=git('rev-parse','HEAD'), version=json('package.json').version
if(git('status','--porcelain','--untracked-files=no'))throw Error('Commit tracked source changes before exporting; manifest source must be exact')
const raw=json('src/atlas-public.json')
const {entries,byId}=load('src/data.ts')
const {faunaProfiles,wildlifeSeeds}=load('src/scene-fauna-motion.ts')
const {collectionEntries}=load('src/model-collection.ts')
const {bestiaryEntries,surveyedLandHabitat,surveyedAvianHabitat}=load('src/bestiary-data.ts')
const {travelLinks}=load('src/free-travel-network.ts')
const {avianHabitats,avianScalePolicy}=load('src/scene-avian-ecology.ts')
const avianSource={hawk:'https://vinish-models.pages.dev/eagles-hawks-and-owls/red-tailed-hawk.glb',gull:'https://vinish-models.pages.dev/birds/herring-gull.glb',raven:'https://vinish-characters.pages.dev/premium-birds/raven.glb'}
const faunaData={schemaVersion:1,policy:'Interpretive ambient wildlife; not canonical population claims. Verify all seed placements against source land, water, relief, climate and roads.',species:collectionEntries.filter(e=>e.category==='animal').map(e=>({...e,profile:faunaProfiles[e.species],mapModel:'map/3d/rigged/'+e.species+'-map.glb',studyModel:'map/3d/rigged/'+e.species+'-study.glb',preview:'map/3d/collection/'+e.id+'.webp',license:'CC0',source:'Grab3D'})),preferredRanges:wildlifeSeeds,avians:{habitats:avianHabitats,scalePolicy:avianScalePolicy,species:collectionEntries.filter(e=>e.category==='bird').map(e=>({...e,mapModel:'map/3d/rigged/'+e.species+'-map.glb',studyModel:'map/3d/rigged/'+e.species+'-study.glb',preview:'map/3d/collection/'+e.id+'.webp',creator:'vinish.dev',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',sourceUrl:avianSource[e.species],modifications:'Blender mesh decimation and texture resizing; original rigs and grounded clips retained, species-specific airborne posture and repeat cycles refined; raven tail and hawk head profile adapted.'}))}}
const {sourceGlyphRect,preferredModelAnchor}=load('src/settlement-placement.ts')
const {isSilentRuin}=load('src/ruin-sites.ts')
const {historicalPeople:people}=load('src/historical-people.ts')
const {historicalRelations:relations}=load('src/historical-relations.ts')
const {buildEncyclopediaGraph}=load('src/encyclopedia-graph.ts')
const {codexEntries:codex}=load('src/codex.ts')
const {pantheon,divineRelations}=load('src/pantheon.ts')
const {narrativeConversations:conversations,narrativeSpeakers:speakers}=load('src/narrative-data.ts')
const supplement=json('src/encyclopedia-network.json')
const evidence=json('src/world-evidence.json'), journeys=json('src/history-journeys.json')
const artManifest=json('public/map/illustration-restyle-manifest.json')
const locales=['en','uk','ru']
const assert=(cond,msg)=>{if(!cond)throw Error(msg)}
const clone=x=>JSON.parse(JSON.stringify(x))
const unique=(arr,label)=>assert(new Set(arr.map(x=>x.id)).size===arr.length,'Duplicate '+label+' ID')
const local=(x,label)=>assert(x&&locales.every(l=>typeof x[l]==='string'&&x[l].trim()),'Incomplete translations: '+label)
const sourceLabelById=new Map([...raw.labels,...raw.points].map(x=>[x.id,x]))
const graph=showSpoilers=>buildEncyclopediaGraph({lookup:id=>byId.get(id),canReveal:()=>true,showSpoilers})
const fullGraph=graph(true), safeGraph=graph(false)
const sha=b=>createHash('sha256').update(b).digest('hex')
const edgeId=e=>e.id??'relation-'+sha(JSON.stringify([[e.a,e.b].sort(),e.label.en,e.sources??e.source])).slice(0,24)
const safeEdgeIds=new Set(safeGraph.edges.map(edgeId))
const allIds=new Set([...entries,...people,...supplement.nodes,...codex].map(x=>x.id))
const publicMapIds=new Set(entries.filter(e=>e.spoiler!=='high').map(e=>e.id))
const publicCodexIds=new Set(codex.filter(c=>!c.spoiler).map(c=>c.id))
const publicGraphIds=new Set(safeGraph.nodes.map(n=>n.id))
const fullGraphIds=new Set(fullGraph.nodes.map(n=>n.id))
const validMap=(id)=>assert(byId.has(id),'Unknown map reference '+id)
const highMap=id=>!publicMapIds.has(id)
const localKeys=new Set(['title','name','names','summary','role','description','subtitle','body','label','episode','mood'])
function validateLocales(x,where='root'){
 if(!x||typeof x!=='object')return
 if(Array.isArray(x)){x.forEach((v,i)=>validateLocales(v,where+'['+i+']'));return}
 for(const [k,v] of Object.entries(x)){if(localKeys.has(k)&&v&&typeof v==='object'&&locales.some(l=>l in v))local(v,where+'.'+k);validateLocales(v,where+'.'+k)}
}
unique(entries,'entry');unique(people,'person');unique(journeys.journeys,'journey');unique(evidence.records,'evidence');unique(codex,'codex');unique(conversations,'dialogue');unique(fullGraph.nodes,'graph')
for(const e of entries){local(e.names,e.id);if(e.description)local(e.description,e.id);assert(e.xy.length===2&&e.xy.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'Invalid coordinates '+e.id)}
for(const j of journeys.journeys){j.stops.forEach(s=>validMap(s.entryId));validMap(j.cover)}
for(const e of evidence.records)e.anchors.forEach(validMap)
for(const p of people)p.placeIds.forEach(validMap)
for(const c of codex)c.places.forEach(validMap)
const byAsset=new Map()
for(const a of artManifest.artworks){
 for(const x of [a,a.thumbnail].filter(Boolean)){const src='map/'+x.path;byAsset.set(src,{id:a.id,category:a.category,width:x.width,height:x.height,sha256:x.sha256,bytes:x.bytes})}
}
const assetsFor=(x,set)=>{if(typeof x==='string'&&/^(?:map\/|flow\/)[^?#]+\.(?:webp|png|jpe?g|svg|glb)$/i.test(x)){set.add(x);return}if(x&&typeof x==='object')Object.values(x).forEach(v=>assetsFor(v,set))}
const optionalJSON=p=>fs.existsSync(path.join(root,p))?json(p):undefined
const sceneSource=fs.readFileSync(path.join(root,'src/scene.ts'),'utf8')
const activeRelief=[...sceneSource.matchAll(/loadImg\('(map\/3d\/eroded-relief-v\d+\.png)'\)/g)].map(m=>m[1]).find(p=>fs.existsSync(path.join(root,'public',p)))
const geometry={coordinateSystem:{origin:'top-left',x:'right',y:'down',unit:'normalized [0,1]',sourcePixels:[raw.map.width,raw.map.height]},map:raw.map,layers:raw.layers,classes:raw.classes,interpretiveRelief:{policy:'Artistic derived terrain, not measured elevation or new geography canon',elevation:'map/3d/elevation-v4.png',geography:'map/3d/geography-v4.png',palette:'map/3d/regional-palette.png',roadProfile:'map/3d/road-profile.png',activeRelief,bridgeAnchors:optionalJSON('src/bridge-anchors.json'),caravanRoutes:optionalJSON('src/caravan-routes.json')}}
const manifests=[]
const visibility={
 high:'major story detail; omit entirely from safe pack',
 low:'minor story detail; retained under original atlas behavior',
 none:'no declared spoiler',
 mapVisible:'original visible field is a layer/zoom flag, not a spoiler classification',
 geometry:'full includes original raster map and layers; safe includes normalized coordinates but no source rasters because their painted labels cannot be reliably scrubbed',
 dialogue:'whole high conversations omitted; references to hidden map/codex records removed from retained conversations, not merely hidden in UI',
 journey:'whole journey omitted if any high stop, high cover or high subject; retained routes remain thematic, not dated chronology'
}
for(const mode of ['full','safe']){
 const safe=mode==='safe'
 const selected=entries.filter(e=>!safe||publicMapIds.has(e.id)).map(e=>({...clone(e),sourceRecordId:e.id,sourceGlyph:e.type==='place'?sourceGlyphRect(e.id):undefined,preferredModelAnchor:e.type==='place'?preferredModelAnchor(e.id):undefined,scenePresentation:isSilentRuin(e.id)?{kind:'ruin',inhabited:false,ambient:'terrain'}:undefined,sourceCollection:e.type==='place'?'atlas-public.labels':'atlas-public.points',sourceName:e.type==='place'?sourceLabelById.get(e.id).sourceName:undefined}))
 const ps=people.map(p=>{const q=clone(p);if(safe){delete q.spoiler;q.placeIds=q.placeIds.filter(id=>publicMapIds.has(id))}return q})
 const gs=clone(safe?safeGraph:fullGraph)
 gs.nodes=gs.nodes.map(n=>({...n,spoiler:(!safe&&!publicGraphIds.has(n.id))?'high':'none'}))
 gs.edges=gs.edges.map(e=>({...e,id:edgeId(e),spoiler:(!safe&&!safeEdgeIds.has(edgeId(e)))?'high':'none'}))
 unique(gs.edges,'graph edge')
 // Preserve optional full-size artwork separately from graph-thumbnail rendering.
 for(const n of gs.nodes){const s=supplement.nodes.find(x=>x.id===n.id);if(s){for(const k of ['art','artwork','portrait','image','thumbnail'])if(s[k]!==undefined)n[k]=clone(s[k]);if(s.symbol&&!n.image)n.image=s.symbol}}
 const rs=relations.filter(r=>!safe||(!r.spoiler&&publicGraphIds.has(r.a)&&publicGraphIds.has(r.b))).map(r=>({...r,id:edgeId(r)}))
 const es={...evidence,records:evidence.records.filter(r=>!safe||(!r.spoiler&&r.anchors.every(id=>publicMapIds.has(id))))}
 const gods=pantheon.map(g=>{const q={...clone(g),portrait:'map/pantheon/'+g.id+'.webp',thumbnail:'map/pantheon/thumbs/'+g.id+'.webp'};if(safe){delete q.spoiler;if(q.places)q.places=q.places.filter(id=>publicMapIds.has(id))}return q})
 const js={...journeys,journeys:journeys.journeys.filter(j=>!safe||(!highMap(j.cover)&&!j.stops.some(s=>s.spoiler==='high'||highMap(s.entryId))&&(j.subject.kind==='hero'||!highMap(j.subject.id))))}
 const cs=codex.filter(c=>!safe||!c.spoiler).map(c=>({...clone(c),places:c.places.filter(id=>!safe||publicMapIds.has(id))}))
 const ds=conversations.filter(c=>!safe||(!c.spoiler&&!highMap(c.locationId))).map(c=>{
  const q=clone(c)
  if(!safe)return q
  q.relatedEntryIds=q.relatedEntryIds.filter(id=>publicMapIds.has(id))
  q.relatedCodexIds=q.relatedCodexIds.filter(id=>publicCodexIds.has(id))
  // Discovery identifiers are references, not standalone narrative text.
  function scrub(o){if(!o||typeof o!=='object')return;for(const k of ['entryIds','codexIds'])if(Array.isArray(o[k]))o[k]=o[k].filter(id=>(k==='entryIds'?publicMapIds:publicCodexIds).has(id));Object.values(o).forEach(scrub)}
  scrub(q)
  return q
 })
 const usedSpeakers=new Set(ds.flatMap(c=>c.nodes.map(n=>n.speaker).filter(Boolean)))
 const sp=Object.fromEntries(Object.entries(speakers).filter(([id])=>usedSpeakers.has(id)).map(([id,name])=>[id,{name,portrait:'map/narrative/portraits/'+encodeURIComponent(id)+'.webp'}]))
 const nodeIds=new Set(gs.nodes.map(x=>x.id));for(const e of gs.edges)assert(nodeIds.has(e.a)&&nodeIds.has(e.b),'Broken graph edge '+e.a+' '+e.b)
 if(safe){assert(!gs.nodes.some(n=>fullGraphIds.has(n.id)&&!publicGraphIds.has(n.id)),'Hidden graph node');assert(ps.every(p=>!p.spoiler),'Person spoiler leak')}
 for(const c of ds){const ids=new Set(c.nodes.map(n=>n.id));assert(ids.has(c.startNodeId),'Broken conversation '+c.id);for(const n of c.nodes)for(const choice of n.choices??[])assert(ids.has(choice.next),'Broken choice '+c.id+'/'+choice.id)}
 const bestiary=bestiaryEntries.filter(e=>!safe||!e.source||publicMapIds.has(e.source)).map(e=>({...clone(e),places:e.places.filter(id=>!safe||publicMapIds.has(id))}));const beastIds=new Set(bestiary.map(e=>e.id));for(const e of bestiary)if(e.related)e.related=e.related.filter(id=>beastIds.has(id));
 const freeTravel=travelLinks.filter(l=>!safe||publicMapIds.has(l.from)&&publicMapIds.has(l.to));
 const data={
  'bestiary.json':{schemaVersion:1,entries:bestiary,observationAreas:[...surveyedLandHabitat,...surveyedAvianHabitat]},
  'free-travel.json':{schemaVersion:1,unit:'1% of chart width; aspect-corrected, not world distance',policy:'Map-derived road traces and exploratory water courses, not confirmed service schedules or permission to travel.',links:freeTravel},
  'map-entries.json':{schemaVersion:1,entries:selected},
  'fauna-ecology.json':faunaData,
  'map-geometry.json':safe?{coordinateSystem:geometry.coordinateSystem,sourceRasterPolicy:'excluded from spoiler-safe projection'}:geometry,
  'world-evidence.json':es,'history-journeys.json':js,
  'historical-people.json':{schemaVersion:1,people:ps},
  'historical-relations.json':{schemaVersion:1,relations:rs},
  'encyclopedia-graph.json':gs,
  'codex.json':{schemaVersion:1,entries:cs},
  'pantheon.json':{schemaVersion:1,source:'EPOCH topic 3552 (14 April 2017); WEND bestiary Pantheon of the High Ones',deities:gods,relations:divineRelations},
  'narrative.json':{format:'wend-dialogue-graph',version:1,locales,provenance:'Interpretive fictional editorial guide voices; not historical transcripts. The graph preserves verified world facts.',speakers:sp,conversations:ds}
 }
 const set=new Set();Object.values(data).forEach(x=>{validateLocales(x);assetsFor(x,set)})
 // Include exact original thumbnails and full-size siblings for referenced art.
 for(const src of [...set]){const a=byAsset.get(src);if(a){for(const [p,b] of byAsset)if(b.id===a.id)set.add(p)}}
 if(!safe)for(const src of byAsset.keys())set.add(src)
 const assets=[...set].sort().map(src=>{
  assert(!src.includes('..'),'Unsafe asset path: '+src)
  const file=path.join(root,'public',src)
  assert(fs.existsSync(file),'Missing asset: '+src)
  const b=fs.readFileSync(file),hash=sha(b),declared=byAsset.get(src)
  if(declared){assert(hash===declared.sha256,'Art manifest hash mismatch '+src);assert(b.length===declared.bytes,'Art manifest byte mismatch '+src)}
  if(copy){const dest=path.join(out,mode,'assets',src);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(file,dest)}
  return {path:src,sha256:hash,bytes:b.length,...(declared?{artId:declared.id,category:declared.category,width:declared.width,height:declared.height}:{})}
 })
 data['assets.json']={schemaVersion:1,pathBase:'assets/',files:assets}
 data['artworks.json']={...artManifest,artworks:artManifest.artworks.filter(a=>set.has('map/'+a.path))}
 const dir=path.join(out,mode);fs.mkdirSync(dir,{recursive:true})
 const write=(name,obj)=>{const content=JSON.stringify(obj,null,2)+'\n';fs.writeFileSync(path.join(dir,name),content,'utf8');return {path:name,sha256:sha(content),bytes:Buffer.byteLength(content)}}
 const files=Object.entries(data).map(([k,v])=>write(k,v))
 const counts={bestiary:bestiary.length,freeTravelLinks:freeTravel.length,mapEntries:selected.length,worldEvidence:es.records.length,journeys:js.journeys.length,journeyStops:js.journeys.reduce((n,j)=>n+j.stops.length,0),people:ps.length,relations:rs.length,graphNodes:gs.nodes.length,graphEdges:gs.edges.length,codex:cs.length,deities:gods.length,artworks:data['artworks.json'].artworks.length,dialogues:ds.length,dialogueNodes:ds.reduce((n,c)=>n+c.nodes.length,0),assets:assets.length}
 const manifest={format:'wend-portable-knowledge',schemaVersion:1,source:{version,commit},projection:mode,locales,visibility,counts,assetsIncluded:copy,files}
 const m=write('manifest.json',manifest);manifests.push({mode,...m,counts})
}
assert(git('rev-parse','HEAD')===commit&&!git('status','--porcelain','--untracked-files=no'),'Tracked source changed; regenerate snapshot')
console.log(JSON.stringify({source:{version,commit},manifests},null,2))
