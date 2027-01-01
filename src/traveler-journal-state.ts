/**
 * Private browser-only traveler journal. Stable content IDs are the only
 * persisted information. No localized text, art, coordinates or spoilers.
 */
export const JOURNAL_STORAGE_KEY='wend-atlas-traveler-journal-v1';
export type JournalStorage={getItem:(key:string)=>string|null;setItem:(key:string,value:string)=>void};
export type JournalRecordKind='place'|'chronicle'|'codex';
export type JournalRecord={key:string;title:string;kind:JournalRecordKind;subtitle?:string;image?:string};
export type JournalRoute={id:string;title:string;stops:readonly {id:string;title:string}[]};
export type JourneyMemory={id:string;last:string;seen:string[]};
export type JournalData={version:1;favorites:string[];read:string[];visited:string[];journeys:JourneyMemory[]};
export type JournalList='favorites'|'read'|'visited';

const validId=(v:unknown):v is string=>typeof v==='string'&&v.length<=160&&/^[A-Za-z0-9:_-]+$/.test(v);
const validKey=(v:unknown):v is string=>validId(v)&&/^(entry|codex):.+$/.test(v);
const recordLimit=2048;
const journeyLimit=256;
function uniqueIds(v:unknown,predicate:(id:unknown)=>id is string,limit:number):string[]{
  return Array.isArray(v)?Array.from(new Set(v.filter(predicate))).slice(0,limit):[];
}
function blank():JournalData{return {version:1,favorites:[],read:[],visited:[],journeys:[]}}
export function sanitizeJournal(value:unknown):JournalData{
  if(!value||typeof value!=='object'||!('version' in value)||value.version!==1)return blank();
  const raw=value as Partial<JournalData>;
  const journeys:JourneyMemory[]=[];
  if(Array.isArray(raw.journeys))for(const j of raw.journeys){
    if(!j||typeof j!=='object'||!validId(j.id)||!validId(j.last)||journeys.some(prior=>prior.id===j.id))continue;
    const seen=uniqueIds(j.seen,validId,journeyLimit);
    if(!seen.includes(j.last))seen.unshift(j.last);
    journeys.push({id:j.id,last:j.last,seen:seen.slice(0,journeyLimit)});
    if(journeys.length===journeyLimit)break;
  }
  const read=uniqueIds(raw.read,validKey,recordLimit);
  const visited=Array.from(new Set([...uniqueIds(raw.visited,validKey,recordLimit),...read])).slice(0,recordLimit);
  return {version:1,favorites:uniqueIds(raw.favorites,validKey,recordLimit),read,visited,journeys};
}
const moveToFront=(list:string[],id:string,limit=recordLimit)=>[id,...list.filter(existing=>existing!==id)].slice(0,limit);

export function createJournalState(storage?:JournalStorage|null){
  let backend=storage??null;
  if(storage===undefined)try{backend=globalThis.localStorage??null}catch{}
  let saved=!!backend;
  let state=blank();
  if(backend)try{const raw=backend.getItem(JOURNAL_STORAGE_KEY);if(raw!==null){try{state=sanitizeJournal(JSON.parse(raw))}catch{state=blank()}}}catch{saved=false}
  function persist(){if(backend)try{backend.setItem(JOURNAL_STORAGE_KEY,JSON.stringify(state));saved=true;return}catch{}saved=false}
  function visit(key:string){
    if(!validKey(key)||state.visited[0]===key)return;
    state.visited=moveToFront(state.visited,key);persist();
  }
  function toggleFavorite(key:string){
    if(!validKey(key))return false;
    const existing=state.favorites.includes(key);
    state.favorites=existing?state.favorites.filter(id=>id!==key):moveToFront(state.favorites,key);
    persist();return !existing;
  }
  function toggleRead(key:string){
    if(!validKey(key))return false;
    const existing=state.read.includes(key);
    state.read=existing?state.read.filter(id=>id!==key):moveToFront(state.read,key);
    if(!existing&&state.visited[0]!==key)state.visited=moveToFront(state.visited,key);
    persist();return !existing;
  }
  function recordStop(routeId:string,stopId:string){
    if(!validId(routeId)||!validId(stopId))return;
    const prev=state.journeys.find(j=>j.id===routeId);
    if(prev?.last===stopId&&prev.seen.includes(stopId)&&state.journeys[0]===prev)return;
    const memory={id:routeId,last:stopId,seen:moveToFront(prev?.seen??[],stopId,journeyLimit)};
    state.journeys=[memory,...state.journeys.filter(j=>j.id!==routeId)].slice(0,journeyLimit);
    persist();
  }
  function records(list:JournalList,visible:readonly JournalRecord[]){
    const lookup=new Map(visible.map(record=>[record.key,record]));
    return state[list].map(id=>lookup.get(id)).filter((record):record is JournalRecord=>!!record);
  }
  function progress(visible:readonly JournalRecord[]){
    const locations=visible.filter(record=>record.kind==='place');
    return {
      visited:locations.filter(record=>state.visited.includes(record.key)).length,total:locations.length,
      read:visible.filter(record=>state.read.includes(record.key)).length,readTotal:visible.length,
      favorites:visible.filter(record=>state.favorites.includes(record.key)).length
    };
  }
  function routeProgress(route:JournalRoute){
    const history=state.journeys.find(j=>j.id===route.id);
    const stops=route.stops,seen=new Set(history?.seen??[]);
    const visited=stops.filter(stop=>seen.has(stop.id)).length;
    const lastVisible=history?stops.findIndex(stop=>stop.id===history.last):-1;
    // If a remembered chapter is currently hidden, choose a previously visited
    // visible chapter; otherwise the first available chapter. Hidden IDs never
    // become labels, counters, links or camera targets.
    const prior=history?.seen.map(id=>stops.findIndex(stop=>stop.id===id)).find(index=>index>=0)??-1;
    const resumeIndex=lastVisible>=0?lastVisible:prior>=0?prior:0;
    return {visited,total:stops.length,resumeIndex,complete:stops.length>0&&visited===stops.length,started:visited>0};
  }
  function journeyRecords(visible:readonly JournalRoute[]){
    const lookup=new Map(visible.map(route=>[route.id,route]));
    return state.journeys.map(j=>lookup.get(j.id)).filter((route):route is JournalRoute=>!!route&&routeProgress(route).started);
  }
  return {
    visit,toggleFavorite,toggleRead,recordStop,records,progress,routeProgress,journeyRecords,
    isFavorite:(key:string)=>state.favorites.includes(key),
    isRead:(key:string)=>state.read.includes(key),
    resumeIndex:(route:JournalRoute)=>routeProgress(route).resumeIndex,
    isPersisted:()=>saved,
    snapshot:()=>sanitizeJournal(state)
  };
}