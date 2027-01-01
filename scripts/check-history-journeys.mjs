import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=(f)=>JSON.parse(readFileSync(resolve(root,f),'utf8'));
const load=(f,deps={})=>{
 const module={exports:{}};
 const out=ts.transpileModule(readFileSync(resolve(root,f),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
 new Function('require','module','exports',out)(id=>{assert.ok(id in deps,'Unexpected import '+id);return deps[id]},module,module.exports);
 return module.exports;
};
const raw=read('src/history-journeys.json');
const map=read('src/atlas-public.json'),art=read('src/places-art.json');
const entries=new Map([...map.labels,...map.points].map(x=>[x.id,x]));
const people=load('src/historical-people.ts').historicalPeople;
const history=load('src/history-journeys.ts',{'./history-journeys.json':raw});
const routes=load('src/journeys.ts',{'./data':{byId:entries},'./history-journeys':history});
const langs=['en','ru','uk'];
const assetDir=process.env.WEND_PUBLIC_ASSETS||resolve(root,'public');
const checkAssets=existsSync(resolve(assetDir,'map'));
const local=(x,min=0)=>{for(const l of langs)assert.ok(typeof x?.[l]==='string'&&x[l].trim().length>min,l)};
const heroIds=new Set(people.map(x=>x.id));
assert.equal(raw.schemaVersion,1);
assert.equal(raw.journeys.length,history.historyJourneys.length);
assert.equal(new Set(raw.journeys.map(x=>x.id)).size,raw.journeys.length,'unique route IDs');
assert.equal(routes.routes.length,4,'original geographic tours preserved');
assert.equal(routes.routes.reduce((n,r)=>n+r.stops.length,0),24);
assert.equal(routes.allRoutes.length,raw.journeys.length+routes.routes.length);
assert.equal(routes.routesById.size,routes.allRoutes.length);
const heroSubjects=new Set();
let episodes=0,publicEpisodes=0;
for(const r of raw.journeys){
 assert.match(r.id,/^history-(person|event)-[a-z0-9-]+$/);
 assert.equal(r.order,'thematic');
 local(r.title);local(r.summary,20);local(r.mood);
 for(const l of langs)assert.ok(r.summary[l].trim().split(/\s+/u).length>=(r.subject.kind==='hero'?40:20),r.id+': summary '+l);
 assert.ok(r.sourceRefs.length>0&&r.sourceRefs.every(x=>typeof x==='string'&&x.trim()),r.id);
 assert.ok(r.stops.length>=2,r.id);
 assert.equal(new Set(r.stops.map(x=>x.entryId)).size,r.stops.length,r.id);
 assert.ok(r.stops.some(x=>x.entryId===r.cover),r.id);
 assert.ok(entries.has(r.cover)&&art[r.cover],r.id);
 const route=routes.routesById.get(r.id);
 assert.equal(route.history.id,r.id);assert.deepEqual(route.stops,r.stops.map(s=>s.entryId));
 if(r.subject.kind==='hero'){
  assert.ok(heroIds.has(r.subject.id),r.id);
  assert.ok(!heroSubjects.has(r.subject.id),'Unique hero route');
  heroSubjects.add(r.subject.id);
  const p=people.find(x=>x.id===r.subject.id);
  assert.deepEqual(r.title,p.name,r.id);
  assert.equal(r.coverArt,p.portrait??p.art,r.id);
  assert.ok(r.sourceRefs.includes(p.source),r.id);
  if(checkAssets)assert.ok(existsSync(resolve(assetDir,r.coverArt)),r.coverArt);
 }else{
  assert.equal(r.subject.kind,'event');
  assert.ok(map.points.some(x=>x.id===r.subject.id),r.id);
 }
 assert.equal(history.historyJourneyFor(r.subject.kind,r.subject.id).id,r.id);
 assert.equal(routes.historicalRouteFor(r.subject.kind,r.subject.id).id,r.id);
 for(const s of r.stops){
  const entry=entries.get(s.entryId);
  assert.ok(entry&&art[s.entryId],r.id+': '+s.entryId);
  local(s.episode,25);
  for(const l of langs)assert.ok(s.episode[l].trim().split(/\s+/u).length>=(r.subject.kind==='hero'?20:23),r.id+': episode '+s.entryId+' '+l);
  assert.ok(['none','low','high'].includes(s.spoiler),s.entryId);
  if(entry.spoiler==='high')assert.equal(s.spoiler,'high',r.id);
  if(checkAssets)assert.ok(existsSync(resolve(assetDir,art[s.entryId])),art[s.entryId]);
  episodes++;
 }
 const publicStops=routes.availableRouteEntries(route,e=>e.spoiler!=='high',false).map(e=>e.id);
 const expected=r.stops.filter(s=>s.spoiler!=='high'&&entries.get(s.entryId).spoiler!=='high').map(s=>s.entryId);
 assert.deepEqual(publicStops,expected,r.id);
 publicEpisodes+=publicStops.length;
 assert.deepEqual(routes.availableRouteEntries(route,()=>true,true).map(e=>e.id),r.stops.map(s=>s.entryId));
 // An independently denied map entry is not reintroduced by a chapter.
 const denied=r.stops[0].entryId;
 assert.ok(!routes.availableRouteEntries(route,e=>e.id!==denied,true).some(e=>e.id===denied));
}
assert.ok([...heroSubjects].every(id=>heroIds.has(id)));
// New historical people may be added later; all currently authored routes must be linked.
// If the caller wants full portfolio coverage, explicitly opt in to require a route for every person.
if(process.env.WEND_REQUIRE_ALL_HERO_JOURNEYS==='1')assert.equal(heroSubjects.size,heroIds.size,'All historical people linked');
const amalia=routes.historicalRouteFor('hero','amalia-iznaver');
assert.deepEqual(routes.availableRouteEntries(amalia,e=>e.spoiler!=='high',false).map(e=>e.id),['psd-76','psd-132']);
assert.equal(routes.availableRouteEntries(amalia,()=>true,true).length,4);
const second=routes.historicalRouteFor('event','vigerval-conflict');
assert.equal(second.id,'history-event-second-turmoil');
assert.equal(routes.availableRouteEntries(second,e=>e.spoiler!=='high',false).length,0);
assert.equal(routes.availableRouteEntries(second,()=>true,true).length,3);
for(const l of langs){
 for(const k of ['journeyGeographic','journeyHeroes','journeyEvents','historyJourneyBegin','historyEpisode','historyJourneyNotice'])assert.equal(typeof routes.journeyPhrase(l,k),'string',l+':'+k);
}
console.log('Historical journeys OK:',heroSubjects.size,'hero routes;',raw.journeys.length-heroSubjects.size,'event routes;',episodes,'chapters;',publicEpisodes,'public chapters;',checkAssets?'all exact referenced assets exist':'asset directory unavailable');
