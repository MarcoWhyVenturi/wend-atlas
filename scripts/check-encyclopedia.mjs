import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const cache=new Map();
function load(file){
 file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;
 if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
 const src=fs.readFileSync(file,'utf8').replaceAll("import.meta.env.BASE_URL","'/'");
 const code=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const module={exports:{}};cache.set(file,module);
 new Function('module','exports','require',code)(module,module.exports,f=>{const target=path.resolve(path.dirname(file),f);return load(target.endsWith('.json')?target:target+'.ts')});return module.exports;
}
const {byId}=load('src/data.ts'),{historicalPeople}=load('src/historical-people.ts'),{historicalRelations}=load('src/historical-relations.ts');
const {buildEncyclopediaGraph,graphNeighbors,searchEncyclopedia,networkLayout}=load('src/encyclopedia-graph.ts');
const supplement=load('src/encyclopedia-network.json');
const allIds=new Set([...byId.keys(),...historicalPeople.map(p=>p.id),...supplement.nodes.map(n=>n.id)]);
assert.equal(new Set(supplement.nodes.map(n=>n.id)).size,supplement.nodes.length);
for(const n of supplement.nodes){assert(!byId.has(n.id));assert(!historicalPeople.some(p=>p.id===n.id)); for(const l of ['en','ru','uk'])assert(n.name[l]&&n.summary[l],n.id);for(const source of n.sources)assert(source>0)}
for(const e of supplement.edges){assert(allIds.has(e.a)&&allIds.has(e.b),JSON.stringify(e));assert(e.a!==e.b);assert(typeof e.source==='number'?e.source>0:byId.has(e.sourceEntry));for(const l of ['en','ru','uk'])assert(e.label[l]);}
const graph=sp=>buildEncyclopediaGraph({lookup:id=>byId.get(id),canReveal:()=>true,showSpoilers:sp});
const publicGraph=graph(false),full=graph(true);
const verify=g=>{
 const ids=new Set(g.nodes.map(n=>n.id));assert.equal(ids.size,g.nodes.length);
 for(const e of g.edges){assert(ids.has(e.a));assert(ids.has(e.b));assert(e.sources.length)}
 const ek=g.edges.map(e=>[...[e.a,e.b].sort(),e.label.en].join('|'));assert.equal(ek.length,new Set(ek).size);
 for(const n of g.nodes){assert(n.name.en&&n.name.ru&&n.name.uk);assert(n.sources.length,n.id);if(n.target==='map')assert(byId.has(n.id));if(n.target==='person')assert(historicalPeople.some(p=>p.id===n.id))}
 for(const p of historicalPeople)assert(ids.has(p.id));
};
verify(publicGraph);verify(full);
assert(!publicGraph.nodes.some(n=>n.id==='morning-star'||n.id==='forge-freedom'||byId.get(n.id)?.spoiler==='high'));
assert(full.nodes.some(n=>n.id==='morning-star'));assert(full.nodes.some(n=>n.id==='forge-freedom'));
for(const p of historicalPeople)if(p.spoiler){const n=publicGraph.nodes.find(n=>n.id===p.id);for(const l of ['en','ru','uk'])assert.equal(n.summary[l],p.summary[l]);}
for(const r of historicalRelations)if(r.spoiler)assert(!publicGraph.edges.some(e=>e.label.en===r.label.en&&[e.a,e.b].includes(r.a)&&[e.a,e.b].includes(r.b)));
const tsiven=historicalPeople.find(p=>p.name.en.includes('Tsiven'));assert(tsiven);
const neighbors=graphNeighbors(publicGraph,tsiven.id,'en');
console.log('Tsiven public connections:',neighbors.map(i=>i.node.id).join(', '));
assert(neighbors.some(n=>n.node.id==='house-riddon'));assert(neighbors.some(n=>n.node.id==='blood-parish'));
assert(!neighbors.some(n=>n.node.id==='morning-star'));
assert(graphNeighbors(full,tsiven.id,'en').some(n=>n.node.id==='morning-star'));
for(const q of Object.values(tsiven.name))assert(searchEncyclopedia(publicGraph,q,'all','en').some(n=>n.id===tsiven.id),q);
assert.equal(searchEncyclopedia(publicGraph,'Morning Star','all','en').length,0);
assert(searchEncyclopedia(full,'Morning Star','relic','en').some(n=>n.id==='morning-star'));
const restricted=buildEncyclopediaGraph({lookup:id=>byId.get(id),canReveal:()=>false,showSpoilers:true});assert(!restricted.nodes.some(n=>n.target==='map'));
for(const n of full.nodes){const l=networkLayout(graphNeighbors(full,n.id,'en'));assert(l.height>=392);assert(l.nodes.every(p=>p.y>0&&p.y<100&&[16,84].includes(p.x)));assert.equal(new Set(l.nodes.map(p=>p.x+','+p.y)).size,l.nodes.length)}
const publicPath=process.env.WEND_ATLAS_PUBLIC||path.resolve('public');
const missing=full.nodes.flatMap(n=>[n.image,n.art].filter(p=>p&&!fs.existsSync(path.join(publicPath,p))).map(p=>[n.id,p]));
for(const s of supplement.nodes){const n=full.nodes.find(n=>n.id===s.id);assert.ok(n?.image,s.id);if(s.symbol){assert.equal(n.image,s.symbol);assert.equal(n.symbol,true);assert.equal(n.art,undefined)}else{assert.equal(n.image,s.image);assert.equal(n.art,s.art);assert.ok(n.art&&n.image,s.id);assert.equal(n.symbol,false)}}
for(const n of publicGraph.nodes)assert(!['morning-star','forge-freedom'].some(id=>n.art?.includes(id)||n.image?.includes(id)));
console.log('Missing art:',missing);assert.equal(missing.length,0,'missing graph images');
console.log('PASS:',historicalPeople.length,'archive people,',supplement.nodes.length,'factions/relics,',supplement.edges.length,'supplemental edges;',publicGraph.nodes.length,publicGraph.edges.length,'visible nodes/edges;',full.nodes.length,full.edges.length,'with spoilers.');
