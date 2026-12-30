import type {Entry,Lang} from './data'
import {historicalPeople} from './historical-people'
import {historicalRelations} from './historical-relations'
import supplement from './encyclopedia-network.json'

export type LocalText=Record<Lang,string>
export type EntityKind='person'|'faction'|'relic'|'place'|'event'
export type SourceRef={kind:'bestiary'|'map'|'book'|'lore'|'archive';number?:number;entryId?:string}
type SupplementNode={id:string;kind:'faction'|'relic';name:LocalText;summary:LocalText;sources:number[];symbol?:string;image?:string;art?:string;spoiler?:boolean}
type SupplementEdge={a:string;b:string;label:LocalText;source:number|'archive';sourceEntry?:string;spoiler?:boolean}
export type GraphNode={id:string;kind:EntityKind;name:LocalText;summary?:LocalText;role?:LocalText;image?:string;art?:string;symbol?:boolean;sources:SourceRef[];target?:'person'|'map'}
export type GraphEdge={a:string;b:string;label:LocalText;sources:SourceRef[]}
export type EncyclopediaGraph={schemaVersion:1;nodes:GraphNode[];edges:GraphEdge[]}
export type GraphNeighbor={node:GraphNode;relations:GraphEdge[]}
const supplemental=supplement as {schemaVersion:number;nodes:SupplementNode[];edges:SupplementEdge[]}
const t=(en:string,ru:string,uk:string):LocalText=>({en,ru,uk})
const associated=t('Related historical place or record','Связанное историческое место или запись','Пов’язане історичне місце або запис')
const ref=(n:number):SourceRef=>({kind:'bestiary',number:n})
const archiveRef=(id:string):SourceRef=>({kind:'archive',entryId:id})
const personRef=(s:string):SourceRef[]=>{const number=Number(s.match(/\d+$/)?.[0]);return Number.isInteger(number)&&number>0?[ref(number)]:[{kind:'bestiary'}]}
const mapRefs=(entry:Entry):SourceRef[]=>{
 const kinds:SourceRef['kind'][]=entry.sources.map(s=>s==='author map'?'map':s==='book'?'book':s.toLowerCase().includes('bestiary')?'bestiary':'lore')
 return [...new Set(kinds)].map(kind=>({kind}))
}
const thumb=(path:string)=>path.includes('/illustrations/')?path.replace('/illustrations/','/illustrations/thumbs/'):path
const pair=(a:string,b:string)=>a<b?a+'\0'+b:b+'\0'+a

/**
 * Pure, serialisable graph built from the existing canonical archive, map records,
 * and the separately sourced faction/relic dataset. No DOM or web state is needed.
 * Existing archive and layer visibility is applied before nodes, text or edges are
 * returned, so searches, graph labels and counts cannot reveal guarded records.
 */
export function buildEncyclopediaGraph(o:{lookup:(id:string)=>Entry|undefined;canReveal:(entry:Entry)=>boolean;showSpoilers:boolean}):EncyclopediaGraph{
 const nodes=new Map<string,GraphNode>(),edges:GraphEdge[]=[]
 for(const p of historicalPeople){
  const summary=o.showSpoilers&&p.spoiler?t(...(['en','ru','uk'] as const).map(l=>p.summary[l]+'\n\n'+p.spoiler![l]) as [string,string,string]):p.summary
  nodes.set(p.id,{id:p.id,kind:'person',name:p.name,summary,role:p.role,image:p.portrait?p.portrait.replace('/portraits/','/thumbs/'):thumb(p.art),sources:personRef(p.source),target:'person'})
 }
 const allSupplement=new Map(supplemental.nodes.map(n=>[n.id,n]))
 for(const n of supplemental.nodes){
  if(n.spoiler&&!o.showSpoilers)continue
  nodes.set(n.id,{id:n.id,kind:n.kind,name:n.name,summary:n.summary,image:n.image??n.symbol,art:n.art,symbol:!!n.symbol,sources:n.sources.map(ref)})
 }
 function addMapNode(id:string):GraphNode|undefined{
  const present=nodes.get(id);if(present)return present
  // A hidden supplemental record may not be reinterpreted as an atlas ID.
  if(allSupplement.has(id))return
  const x=o.lookup(id)
  if(!x||!o.canReveal(x)||(!o.showSpoilers&&x.spoiler==='high'))return
  const node:GraphNode={id,kind:x.type==='chronicle'||x.kind==='historic-site'?'event':'place',name:x.names,summary:x.description,image:thumb(x.art??x.image),sources:mapRefs(x),target:'map'}
  nodes.set(id,node);return node
 }
 function add(edge:GraphEdge){
  if(edge.a===edge.b||!addMapNode(edge.a)||!addMapNode(edge.b))return
  if(edges.some(e=>pair(e.a,e.b)===pair(edge.a,edge.b)&&e.label.en===edge.label.en))return
  edges.push(edge)
 }
 for(const r of historicalRelations){
  if('spoiler' in r&&r.spoiler&&!o.showSpoilers)continue
  add({a:r.a,b:r.b,label:r.label,sources:[ref(r.source)]})
 }
 for(const e of supplemental.edges){
  if(e.spoiler&&!o.showSpoilers)continue
  // Resolve both endpoints before adding either; a high-spoiler endpoint must
  // never make an otherwise unrelated map node visible in the public graph.
  const available=(id:string)=>nodes.has(id)||(!allSupplement.has(id)&&!!o.lookup(id)&&o.canReveal(o.lookup(id)!)&&(o.showSpoilers||o.lookup(id)!.spoiler!=='high'))
  if(!available(e.a)||!available(e.b))continue
  add({a:e.a,b:e.b,label:e.label,sources:typeof e.source==='number'?[ref(e.source)]:[archiveRef(e.sourceEntry??e.b)]})
 }
 // Retain every source-backed person/map association, including future archive
 // additions, while preferring more specific supplemental descriptions.
 const explicitPairs=new Set(edges.map(e=>pair(e.a,e.b)))
 for(const p of historicalPeople)for(const id of p.placeIds){
  if(explicitPairs.has(pair(p.id,id)))continue
  add({a:p.id,b:id,label:associated,sources:personRef(p.source)})
 }
 return {schemaVersion:1,nodes:[...nodes.values()],edges}
}
export const normalizeNetwork=(s:string)=>s.toLocaleLowerCase().replaceAll('ё','е').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const kindOrder:Record<EntityKind,number>={person:0,faction:1,relic:2,place:3,event:4}
export function searchEncyclopedia(graph:EncyclopediaGraph,query:string,kind:EntityKind|'all',lang:Lang){
 const q=normalizeNetwork(query)
 return graph.nodes.filter(n=>(kind==='all'||n.kind===kind)&&(!q||Object.values(n.name).some(v=>normalizeNetwork(v).includes(q))||normalizeNetwork(n.id).includes(q)))
 .sort((a,b)=>kindOrder[a.kind]-kindOrder[b.kind]||a.name[lang].localeCompare(b.name[lang],lang))
}
export function graphNeighbors(graph:EncyclopediaGraph,id:string,lang:Lang):GraphNeighbor[]{
 const byId=new Map(graph.nodes.map(n=>[n.id,n])),neighbors=new Map<string,GraphNeighbor>()
 for(const edge of graph.edges){
  const other=edge.a===id?edge.b:edge.b===id?edge.a:undefined
  if(!other)continue
  const node=byId.get(other);if(!node)continue
  const current=neighbors.get(other)
  if(current)current.relations.push(edge)
  else neighbors.set(other,{node,relations:[edge]})
 }
 return [...neighbors.values()].sort((a,b)=>kindOrder[a.node.kind]-kindOrder[b.node.kind]||a.node.name[lang].localeCompare(b.node.name[lang],lang))
}
/** Stable compact ego-network layout. Rendering uses HTML buttons, not a
 * force simulation; mobile renders the same neighbours as an accessible list. */
export function networkLayout(neighbors:GraphNeighbor[]){
 const sideCount=Math.ceil(neighbors.length/2)
 const rows=Math.max(3,sideCount)
 const nodes=neighbors.map((neighbor,i)=>{
  const side=i<sideCount?'left':'right'
  const row=i<sideCount?i:i-sideCount
  const count=side==='left'?sideCount:neighbors.length-sideCount
  return {neighbor,side,x:side==='left'?16:84,y:((row+(rows-count)/2+.5)/rows)*100}
 })
 return {height:Math.max(392,rows*96),nodes}
}
