import raw from './world-evidence.json'
import type {Entry,Lang} from './data'
import type {Lens} from './map-lenses'
export const epochs=['source','before','during','after'] as const
export const politics=['states','orders','clans','dynasties','pacts'] as const
export type Epoch=typeof epochs[number]
export type Political=typeof politics[number]
export type State={epoch:Epoch;political:Political}
export type Evidence={id:string;epoch:Exclude<Epoch,'source'>[];category:Political|null;marker:string;anchors:string[];evidence:string;sources:(string|number)[];spoiler:boolean;title:Record<Lang,string>;body:Record<Lang,string>}
export const allEvidence=raw.records as Evidence[]
export const defaults=():State=>({epoch:'source',political:'states'})
export function parseState(epoch:string|null,political:string|null):State{return {epoch:epochs.includes(epoch as Epoch)?epoch as Epoch:'source',political:politics.includes(political as Political)?political as Political:'states'}}
export function recordsFor(lens:Lens,state:State,spoilers:boolean,lookup:(id:string)=>Entry|undefined):Evidence[]{return allEvidence.filter(r=>(lens==='history'&&state.epoch!=='source'&&r.epoch.includes(state.epoch)||lens==='political'&&r.category===state.political)&&(!r.spoiler||spoilers)&&!!lookup(r.anchors[0]))}
export function evidenceOverrides(lens:Lens,state:State):Record<string,boolean>{return lens==='history'&&state.epoch!=='source'?{roads:false,borders:false,occupation:false,lore:false,details:false}:lens==='political'&&state.political!=='states'?{occupation:false}:{}}
export function evidenceLabelOverrides(lens:Lens,state:State):Record<string,boolean>{return lens==='history'&&state.epoch!=='source'?{'historic-site':false,'occupation-labels':false}:lens==='political'&&state.political!=='states'?{'occupation-labels':false}:{}}
export function evidenceMarkers(lens:Lens,state:State,spoilers:boolean,lang:Lang,lookup:(id:string)=>Entry|undefined){return recordsFor(lens,state,spoilers,lookup).map(r=>{const anchor=lookup(r.anchors[0])!;return {id:'evidence:'+r.id,x:anchor.xy[0],y:anchor.xy[1],kind:'evidence-'+r.marker,label:r.title[lang]}})}
export const isEvidenceKind=(k:string)=>k.startsWith('evidence-')
const glyphs:Record<string,string>={polity:'◈',institution:'◆',crisis:'✦',restoration:'✚',fortification:'▣',conflict:'⚑',pact:'◇','road-control':'↔',clan:'◉',dynasty:'♜'}
export const evidenceGlyph=(k:string)=>glyphs[k.replace(/^evidence-/,'')]??'◇'
