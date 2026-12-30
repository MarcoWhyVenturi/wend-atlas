import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const cwd=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(cwd,p),'utf8');
const data=JSON.parse(read('src/world-evidence.json'));
const map=JSON.parse(read('src/atlas-public.json'));
const entries=new Map([...map.labels,...map.points].map(e=>[e.id,e]));
const lookup=(id)=>entries.get(id),safe=(id)=>{const e=lookup(id);return e?.spoiler==='high'?undefined:e};
const code=ts.transpileModule(read('src/world-evidence.ts'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/import raw from ['"]\.\/world-evidence\.json['"];?/, 'const raw='+JSON.stringify(data)+';');
const mod=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
assert.equal(data.schemaVersion,1);
assert.equal(new Set(data.records.map(r=>r.id)).size,data.records.length);
for(const r of data.records){
 assert.match(r.id,/^[a-z][a-z0-9-]*$/); assert.equal(typeof r.spoiler,'boolean');
 assert(r.epoch.every(e=>mod.epochs.includes(e)&&e!=='source'));
 assert(r.category===null||mod.politics.includes(r.category));
 assert(r.anchors.length&&r.anchors.every(id=>entries.has(id)),r.id+' uses only source anchors');
 assert(r.sources.length&&r.sources.every(s=>Number.isInteger(s)||s==='author-2026-12-29-helziver'));
 for(const k of ['en','ru','uk']){assert(r.title[k]?.length>3);assert(r.body[k]?.length>30);}
 assert(!('polygon' in r)&&!('coordinates' in r)&&!('roads' in r));
 assert.notEqual(mod.evidenceGlyph(r.marker),'',r.id);
 if(r.category==='states')assert.equal(r.evidence,'source-area');
 if(lookup(r.anchors[0]).spoiler==='high')assert(r.spoiler,r.id+' has a high-spoiler anchor');
}
const first=mod.defaults();
assert.equal(mod.recordsFor('history',first,true,lookup).length,0);
for(const epoch of mod.epochs.slice(1)){
 const state={epoch,political:'states'};
 const all=mod.recordsFor('history',state,true,lookup);
 const hidden=mod.recordsFor('history',state,false,safe);
 assert(all.length>0); assert(hidden.length>0); assert(hidden.every(r=>!r.spoiler));
 assert.deepEqual(mod.evidenceOverrides('history',state),{roads:false,borders:false,occupation:false,lore:false,details:false});
 for(const marker of mod.evidenceMarkers('history',state,true,'uk',lookup)){
   const record=all.find(r=>'evidence:'+r.id===marker.id); assert(record);
   assert.deepEqual([marker.x,marker.y],lookup(record.anchors[0]).xy); assert(mod.isEvidenceKind(marker.kind));
 }
}
for(const political of mod.politics){const s={epoch:'source',political};const records=mod.recordsFor('political',s,true,lookup);assert(records.length>0);assert(mod.recordsFor('political',s,false,safe).every(r=>!r.spoiler));if(political!=='states')assert.deepEqual(mod.evidenceOverrides('political',s),{occupation:false});}
assert.deepEqual(mod.parseState('not-an-era','not-a-category'),first);
assert.deepEqual(mod.parseState('during','clans'),{epoch:'during',political:'clans'});
assert.deepEqual(mod.recordsFor('living',first,true,lookup),[]);
assert.deepEqual(mod.recordsFor('nature',first,true,lookup),[]);
assert(mod.recordsFor('political',{epoch:'source',political:'orders'},true,lookup).some(r=>r.id==='red-raven-order'));
console.log('World evidence: '+data.records.length+' records, source coordinates, five political categories, three historical intervals, localization and spoiler gates verified.');
