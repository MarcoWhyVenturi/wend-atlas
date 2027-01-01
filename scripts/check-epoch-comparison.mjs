import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
const root=path.resolve(import.meta.dirname,'..')
const loaded=new Map()
function load(relative){
 const filename=path.resolve(root,relative)
 if(loaded.has(filename))return loaded.get(filename).exports
 if(filename.endsWith('.css'))return {}
 if(filename.endsWith('.json'))return JSON.parse(fs.readFileSync(filename,'utf8'))
 const input=fs.readFileSync(filename,'utf8').replaceAll('import.meta.env.BASE_URL','"/"')
 const compiled=ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText
 const module={exports:{}};loaded.set(filename,module)
 const localRequire=specifier=>{
  let target=path.resolve(path.dirname(filename),specifier)
  if(!path.extname(target))target+='.ts'
  return load(path.relative(root,target))
 }
 vm.runInThisContext('(function(require,exports,module){'+compiled+'\n})',{filename})(localRequire,module.exports,module)
 return module.exports
}
const {compareEpochs,parseComparison,comparisonEpochs}=load('src/epoch-comparison.ts')
const {introDismissed,saveIntroDismissed,introStorageKey}=load('src/atlas-intro.ts')
const {allEvidence}=load('src/world-evidence.ts')
const {byId}=load('src/data.ts')
assert.equal(parseComparison('before,after')?.join(','),'before,after')
assert.equal(parseComparison('during,before')?.join(','),'during,before')
for(const malformed of [null,'','source,after','before,before','before,after,during','bad,after'])assert.equal(parseComparison(malformed),undefined)
const checks=[]
for(const a of comparisonEpochs)for(const b of comparisonEpochs){
 if(a===b){assert.deepEqual(compareEpochs([a,b],false,id=>byId.get(id)),[]);continue}
 for(const spoilers of [false,true]){
  const lookup=id=>{const e=byId.get(id);return e&&(spoilers||e.spoiler!=='high')?e:undefined}
  const result=compareEpochs([a,b],spoilers,lookup)
  assert.equal(new Set(result.map(g=>g.anchor.id)).size,result.length)
  const actual=new Set()
  for(const group of result){
   const entry=lookup(group.anchor.id);assert.ok(entry);assert.equal(group.anchor,entry);assert.equal(group.anchor.xy,entry.xy)
   assert.ok(group.a.length||group.b.length)
   assert.equal(group.side,group.a.length&&group.b.length?'both':group.a.length?'a':'b')
   for(const [period,records] of [[a,group.a],[b,group.b]])for(const record of records){
    assert.ok(record.epoch.includes(period));assert.ok(record.anchors.includes(group.anchor.id));assert.ok(lookup(record.anchors[0]))
    assert.ok(spoilers||!record.spoiler)
    for(const lang of ['en','ru','uk'])assert.ok(record.title[lang]&&record.body[lang]&&group.anchor.names[lang])
    actual.add(group.anchor.id+'|'+record.id+'|'+period)
   }
  }
  const expected=new Set()
  for(const record of allEvidence){
   if((record.spoiler&&!spoilers)||!lookup(record.anchors[0]))continue
   for(const period of [a,b])if(record.epoch.includes(period))for(const anchor of record.anchors)if(lookup(anchor))expected.add(anchor+'|'+record.id+'|'+period)
  }
  assert.deepEqual([...actual].sort(),[...expected].sort())
  checks.push({pair:a+'/'+b,spoilers,anchors:result.length,A:result.filter(x=>x.side==='a').length,B:result.filter(x=>x.side==='b').length,both:result.filter(x=>x.side==='both').length,recordAnchors:actual.size})
 }
}
const store=new Map(),local={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)}
assert.equal(introDismissed(local),false);saveIntroDismissed(local);assert.equal(store.get(introStorageKey),'done');assert.equal(introDismissed(local),true)
assert.equal(introDismissed({getItem(){throw Error('denied')}}),false);assert.doesNotThrow(()=>saveIntroDismissed({setItem(){throw Error('denied')}}))
console.table(checks)
console.log('PASS: all six directed period pairs, current data, exact anchors, source record membership, spoiler filtering, locale strings and resilient intro persistence.')
