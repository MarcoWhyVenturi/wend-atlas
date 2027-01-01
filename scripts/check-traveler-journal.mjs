#!/usr/bin/env node
import assert from 'node:assert/strict';
import {createJournalState,sanitizeJournal,JOURNAL_STORAGE_KEY} from '../src/traveler-journal-state.ts';

const rows=[
  {key:'entry:city-a',kind:'place',title:'City A'},
  {key:'entry:city-b',kind:'place',title:'City B'},
  {key:'entry:secret-place',kind:'place',title:'Secret City'},
  {key:'entry:secret-event',kind:'chronicle',title:'Secret event'},
  {key:'codex:book-a',kind:'codex',title:'Book A'}
];
const visible=rows.filter(r=>!r.key.includes('secret'));
const route={id:'route-a',title:'Route A',stops:[{id:'city-a',title:'City A'},{id:'secret-event',title:'Secret event'},{id:'city-b',title:'City B'}]};
const safeRoute={...route,stops:route.stops.filter(s=>s.id!=='secret-event')};
const hiddenOnly={id:'hidden-route',title:'Secret route',stops:[{id:'secret-event',title:'Secret event'}]};
const noStops={...hiddenOnly,stops:[]};
let writes=0;const values=new Map();
const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>{writes++;values.set(key,value);}};
let s=createJournalState(storage);
assert.equal(s.isPersisted(),true);
assert.deepEqual(s.progress(rows),{visited:0,total:3,read:0,readTotal:5,favorites:0});
s.visit('entry:city-a');
const firstWrite=writes;
s.visit('entry:city-a');assert.equal(writes,firstWrite,'repeat opening current record must not write storage');
assert.equal(s.toggleFavorite('entry:city-a'),true);
assert.equal(s.toggleFavorite('entry:city-a'),false);
s.toggleFavorite('entry:city-b');
s.toggleFavorite('entry:secret-place');
s.toggleRead('codex:book-a');
s.toggleRead('entry:secret-event');
s.visit('entry:secret-place');
s.recordStop(route.id,'city-a');
s.recordStop(route.id,'secret-event');
s.recordStop(hiddenOnly.id,'secret-event');
assert.deepEqual(s.progress(visible),{visited:1,total:2,read:1,readTotal:3,favorites:1},'hidden records must not affect counts');
assert.deepEqual(s.records('favorites',visible).map(x=>x.title),['City B']);
assert.deepEqual(s.records('read',visible).map(x=>x.title),['Book A']);
assert.deepEqual(s.records('visited',visible).map(x=>x.key),['codex:book-a','entry:city-a']);
assert.equal(s.routeProgress(route).resumeIndex,1);
assert.equal(s.routeProgress(safeRoute).resumeIndex,0,'hidden current chapter must resume at prior visible one');
assert.deepEqual(s.journeyRecords([safeRoute,noStops]).map(x=>x.id),['route-a'],'hidden-only route excluded');
assert.equal(s.routeProgress(safeRoute).visited,1);
s.recordStop(route.id,'city-b');
assert.equal(s.routeProgress(safeRoute).complete,true);
assert.equal(s.routeProgress(route).complete,true);
const raw=values.get(JOURNAL_STORAGE_KEY);
assert.equal(raw.includes('Secret event'),false,'storage contains no labels');
assert.equal(raw.includes('City B'),false,'storage contains no labels');
assert.equal(raw.includes('Book A'),false,'storage contains no labels');
s=createJournalState(storage);
assert.equal(s.routeProgress(route).resumeIndex,2,'journey persisted by stop ID');
assert.equal(s.routeProgress(safeRoute).resumeIndex,1,'route filtering changes indices safely');
assert.equal(s.isFavorite('entry:city-b'),true);
assert.equal(s.isRead('codex:book-a'),true);
assert.equal(s.toggleRead('codex:book-a'),false);
assert.equal(s.records('visited',visible).some(x=>x.key==='codex:book-a'),true,'unread does not unvisit');
const snapshot=s.snapshot();snapshot.favorites.push('entry:bogus');assert.equal(s.isFavorite('entry:bogus'),false);
const broken={getItem(){throw new Error('blocked')},setItem(){throw new Error('quota')}};
const memory=createJournalState(broken);
memory.visit('entry:city-a');memory.toggleFavorite('entry:city-a');memory.recordStop(route.id,'city-a');
assert.equal(memory.isPersisted(),false);
assert.equal(memory.progress(visible).visited,1);
assert.equal(memory.isFavorite('entry:city-a'),true);
assert.equal(memory.routeProgress(safeRoute).started,true);
const corrupted=createJournalState({getItem(){return '{invalid'},setItem(){}});assert.equal(corrupted.progress(rows).visited,0);
assert.deepEqual(sanitizeJournal({version:2,favorites:['entry:city-a']}),{version:1,favorites:[],read:[],visited:[],journeys:[]});
const malformed=sanitizeJournal({version:1,favorites:[null,'entry:city-a','entry:city-a','<script>','entry:city b'],read:['codex:book-a'],visited:{bad:1},journeys:[null,{id:'route-a',last:'city-a',seen:['city-a','city-a',null]},{id:'route-a',last:'city-b',seen:[]},{id:'no-stop',last:42,seen:[]} ]});
assert.deepEqual(malformed.favorites,['entry:city-a']);
assert.deepEqual(malformed.visited,['codex:book-a']);
assert.deepEqual(malformed.journeys,[{id:'route-a',last:'city-a',seen:['city-a']}]);
console.log('PASS traveler journal: persistence, explicit read/favorite, stable stop resume, spoiler-hidden records/routes/counts, malformed/storage-failed data, no redundant writes');

// Vite's transpiler output is intentionally not needed for these render
// regressions. Use the installed TypeScript compiler and inline module imports.
import fs from 'node:fs';
import ts from '../node_modules/typescript/lib/typescript.js';
const uri=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const transform=name=>ts.transpileModule(fs.readFileSync(new URL('../src/'+name+'.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const uiCode=transform('traveler-journal').replace("'./ui-icons'","'"+uri(transform('ui-icons'))+"'").replace("'./traveler-journal-state'","'"+uri(transform('traveler-journal-state'))+"'").replace("import './traveler-journal.css';","");
const {createTravelerJournal,JOURNAL_WORDS}=await import(uri(uiCode));
const ui=createTravelerJournal(null);
const safeUi=[{key:'entry:visible',title:'Visible & <City>',kind:'place',subtitle:'City'},{key:'codex:known',title:'A codex',kind:'codex'}];
const allUi=[...safeUi,{key:'entry:hidden',title:'Secret title',kind:'chronicle'}];
ui.visit('entry:hidden');ui.toggleFavorite('entry:hidden');
ui.visit('entry:visible');ui.toggleFavorite('entry:visible');ui.toggleRead('codex:known');
ui.recordStop('history-a','secret');ui.recordStop('history-a','visible');
const uiRoutes=[{id:'history-a',title:'A route',stops:[{id:'visible',title:'Visible'},{id:'next',title:'Later'}]}];
for(const lang of ['en','ru','uk']){
 const markup=ui.renderPanel(lang,safeUi,uiRoutes);
 assert.ok(markup.includes(JOURNAL_WORDS[lang].title));
 assert.ok(markup.includes('Visible &amp; &lt;City&gt;'));
 assert.ok(!markup.includes('Secret title'));
 assert.ok(!markup.includes('data-journal-key="entry:hidden"'));
 assert.ok(markup.includes('1/2'));
 assert.ok(markup.includes(JOURNAL_WORDS[lang].storageUnavailable));
 assert.ok(ui.renderTools(lang,'entry:visible').includes('aria-pressed="true"'));
 for(const html of [ui.renderShortcut(lang,safeUi),markup])assert.ok(html.includes('role="progressbar"'));
}
assert.ok(ui.renderPanel('en',allUi,uiRoutes).includes('Secret title'));
console.log('PASS journal UI renderer: EN/UK/RU copy, escaped labels and hidden content, route progress, private fallback');
