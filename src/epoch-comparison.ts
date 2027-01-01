import {src,type Entry,type Lang} from './data'
import type {Lens} from './map-lenses'
import type {AtlasMarker} from './scene'
import {allEvidence,type Evidence,type Epoch} from './world-evidence'
import './epoch-comparison.css'

export const comparisonEpochs=['before','during','after'] as const
export type ComparisonEpoch=typeof comparisonEpochs[number]
export type EpochPair=readonly [ComparisonEpoch,ComparisonEpoch]
type Lookup=(id:string)=>Entry|undefined
export type EpochGroup={anchor:Entry;a:Evidence[];b:Evidence[];side:'a'|'b'|'both'}
export const defaultPair:EpochPair=['before','after']
export const isComparisonEpoch=(x:unknown):x is ComparisonEpoch=>typeof x==='string'&&(comparisonEpochs as readonly string[]).includes(x)
export function parseComparison(value:string|null):EpochPair|undefined{
 const parts=value?.split(',');if(!parts||parts.length!==2||!isComparisonEpoch(parts[0])||!isComparisonEpoch(parts[1])||parts[0]===parts[1])return undefined
 return [parts[0],parts[1]]
}
/** Associate documents with the existing named anchors. Empty columns mean
 * no visible record, never the absence of a place, state or event. */
export function compareEpochs(pair:EpochPair,spoilers:boolean,lookup:Lookup,source:readonly Evidence[]=allEvidence):EpochGroup[]{
 if(pair[0]===pair[1])return []
 const groups=new Map<string,Omit<EpochGroup,'side'>>()
 for(const record of source){
  if((record.spoiler&&!spoilers)||!lookup(record.anchors[0]))continue
  const a=record.epoch.includes(pair[0]),b=record.epoch.includes(pair[1])
  if(!a&&!b)continue
  // A related location may be geographic context, not an exact event site.
  // Preserve the existing spoiler-filtered lookup for every anchor.
  for(const id of new Set(record.anchors)){
   const anchor=lookup(id);if(!anchor)continue
   let group=groups.get(anchor.id)
   if(!group){group={anchor,a:[],b:[]};groups.set(anchor.id,group)}
   if(a)group.a.push(record);if(b)group.b.push(record)
  }
 }
 return [...groups.values()].map(g=>({...g,side:g.a.length&&g.b.length?'both':g.a.length?'a':'b'}))
}

const words={
 en:{title:'Compare eras',heading:'Across the Ages',before:'Before the Second Turmoil',during:'During the Second Turmoil',after:'After the Second Turmoil',first:'Period A',second:'Period B',start:'Compare on the map',stop:'Return to a single era',note:'Chronicles are linked to their known places and regions. The original geography remains fixed; these are not reconstructed borders.',absence:'No record is not evidence of absence.',onlyA:'Records in A',onlyB:'Records in B',both:'Records in both',choose:'Select a marker or place below to compare its chronicles.',empty:'No visible chronicles in this period for this place.',noPlaces:'No visible places in the selected periods.',source:'Chronicle',bestiary:'WEND bestiary',author:'Author clarification',close:'Close',travel:'Explore this place',place:'Place or region associated with the record',spoilers:'Spoilers are currently hidden.',region:'Associated region',related:'Associated place',area:'Source map area',variant:'Approximate map variant',view:'Read the comparison'},
 ru:{title:'Сравнить эпохи',heading:'Сквозь века',before:'До Второй смуты',during:'Во время Второй смуты',after:'После Второй смуты',first:'Период A',second:'Период B',start:'Сравнить на карте',stop:'Вернуться к одной эпохе',note:'Хроники связаны с известными местами и регионами. Исходная география сохраняется; это не реконструкция границ.',absence:'Отсутствие записи не доказывает отсутствие события.',onlyA:'Записи в A',onlyB:'Записи в B',both:'Записи в обоих',choose:'Выберите отметку на карте или место ниже, чтобы сравнить его хроники.',empty:'Нет доступных хроник этого периода для выбранного места.',noPlaces:'Нет доступных мест в выбранных периодах.',source:'Хроника',bestiary:'Бестиарий ВЭНДА',author:'Уточнение автора',close:'Закрыть',travel:'Исследовать это место',place:'Место или регион, связанный с записью',spoilers:'Сюжетные спойлеры скрыты.',region:'Связанный регион',related:'Связанное место',area:'Область исходной карты',variant:'Приблизительный вариант карты',view:'Прочитать сравнение'},
 uk:{title:'Порівняти епохи',heading:'Крізь віки',before:'До Другої смути',during:'Під час Другої смути',after:'Після Другої смути',first:'Період A',second:'Період B',start:'Порівняти на мапі',stop:'Повернутися до однієї епохи',note:'Хроніки пов’язані з відомими місцями й регіонами. Вихідна географія збережена; це не реконструкція меж.',absence:'Відсутність запису не доводить відсутності події.',onlyA:'Записи в A',onlyB:'Записи в B',both:'Записи в обох',choose:'Оберіть позначку на мапі або місце нижче, щоб порівняти його хроніки.',empty:'Немає доступних хронік цього періоду для обраного місця.',noPlaces:'Немає доступних місць в обраних періодах.',source:'Хроніка',bestiary:'Бестіарій ВЕНДУ',author:'Уточнення автора',close:'Закрити',travel:'Дослідити це місце',place:'Місце або регіон, пов’язаний із записом',spoilers:'Сюжетні спойлери приховано.',region:'Пов’язаний регіон',related:'Пов’язане місце',area:'Область вихідної мапи',variant:'Приблизний варіант мапи',view:'Прочитати порівняння'}
} as const
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const badges={a:'A',b:'B',both:'A+B'} as const
export type EpochComparisonOptions={
 container:HTMLElement
 getLang:()=>Lang
 getLens:()=>Lens
 getSpoilers:()=>boolean
 lookup:Lookup
 onChange:()=>void
 onTravel:(entry:Entry)=>void
}

export function createEpochComparison(p:EpochComparisonOptions){
 let enabled=false,pair:EpochPair=defaultPair,selectedId='',returnFocus:HTMLElement|null=null
 let cacheKey='',cacheGroups:EpochGroup[]=[]
 const detail=document.createElement('dialog')
 detail.className='epoch-compare-dialog';detail.setAttribute('aria-labelledby','epochCompareDetailTitle');document.body.append(detail)
 const w=()=>words[p.getLang()]
 const active=()=>enabled&&p.getLens()==='history'
 const groups=()=>{
  // Markers are read every camera frame. Cache until the visibility/period
  // settings change; all lookups are filtered by the original spoiler gate.
  const key=pair.join(',')+':'+String(p.getSpoilers())
  if(key!==cacheKey){cacheKey=key;cacheGroups=compareEpochs(pair,p.getSpoilers(),p.lookup)}
  return cacheGroups
 }
 const counts=(g:EpochGroup)=>g.side==='a'?w().onlyA:g.side==='b'?w().onlyB:w().both
 const label=(g:EpochGroup)=>g.anchor.names[p.getLang()]+' · '+counts(g)
 const sourceText=(r:Evidence)=>r.sources.map(s=>typeof s==='number'?w().bestiary+' #'+s:w().author).join(' · ')
 const relation=(r:Evidence)=>r.evidence==='source-area'?w().area:r.evidence==='associated-region'?w().region:r.evidence==='chart-variant'?w().variant:w().related
 function recordsMarkup(list:Evidence[],which:'a'|'b',epoch:ComparisonEpoch){
  const copy=w(),lang=p.getLang()
  return '<section class="epoch-compare-column" data-epoch-side="'+which+'"><h3><b>'+badges[which]+'</b><span>'+esc(copy[epoch])+'</span></h3>'+(list.length?list.map(r=>'<article><small>'+esc(relation(r))+'</small><h4>'+esc(r.title[lang])+'</h4><p>'+esc(r.body[lang])+'</p><small>'+esc(copy.source)+': '+esc(sourceText(r))+'</small></article>').join(''):'<p class="epoch-compare-empty">'+esc(copy.empty)+'</p>')+'</section>'
 }
 function renderDetail(){
  const g=active()?groups().find(x=>x.anchor.id===selectedId):undefined
  if(!g){if(detail.open)detail.close();return}
  const copy=w(),a=g.anchor,lang=p.getLang()
  detail.innerHTML='<header class="epoch-compare-head"><div><small>'+esc(copy.heading)+'</small><h2 id="epochCompareDetailTitle">'+esc(a.names[lang])+'</h2></div><button type="button" class="epoch-compare-close" data-epoch-close aria-label="'+esc(copy.close)+'" title="'+esc(copy.close)+'">×</button></header><div class="epoch-compare-place"><img src="'+esc(src(a.art??a.image))+'" alt=""><div><span class="epoch-compare-key" data-epoch-side="'+g.side+'">'+badges[g.side]+'</span><p>'+esc(copy.place)+'</p><button type="button" data-epoch-travel>'+esc(copy.travel)+' <span aria-hidden="true">↗</span></button></div></div><div class="epoch-compare-columns">'+recordsMarkup(g.a,'a',pair[0])+recordsMarkup(g.b,'b',pair[1])+'</div><footer>'+esc(copy.note)+' '+esc(copy.absence)+(!p.getSpoilers()?' '+esc(copy.spoilers):'')+'</footer>'
 }
 function open(id:string){
  if(!active()||!groups().some(x=>x.anchor.id===id))return false
  returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;selectedId=id;renderDetail()
  if(!detail.open)detail.showModal()
  return true
 }
 function selectMarker(id:string){return id.startsWith('epoch-compare:')&&open(id.slice('epoch-compare:'.length))}
 function setPair(which:0|1,next:ComparisonEpoch){
  if(next===pair[which])return
  const other=which===0?1:0
  pair=next===pair[other]?[pair[1],pair[0]]:which===0?[next,pair[1]]:[pair[0],next]
  cacheKey='';p.onChange()
 }
 detail.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest('button')
  if(ev.target===detail||b?.hasAttribute('data-epoch-close')){detail.close();return}
  if(b?.hasAttribute('data-epoch-travel')){
   const group=active()?groups().find(x=>x.anchor.id===selectedId):undefined
   if(group){detail.close();p.onTravel(group.anchor)}
  }
 })
 detail.addEventListener('close',()=>{selectedId='';if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null})
 p.container.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return
  if(b.hasAttribute('data-epoch-compare-toggle')){
   enabled=!enabled;if(!enabled&&detail.open)detail.close();p.onChange()
   p.container.querySelector<HTMLButtonElement>('[data-epoch-compare-toggle]')?.focus({preventScroll:true})
  }else if(b.dataset.epochCompareOpen)open(b.dataset.epochCompareOpen)
 })
 p.container.addEventListener('change',ev=>{
  const s=ev.target as HTMLSelectElement
  if(!isComparisonEpoch(s.value))return
  const n=s.dataset.epochPeriod
  if(n!=='0'&&n!=='1')return
  setPair(n==='0'?0:1,s.value)
  p.container.querySelector<HTMLSelectElement>('[data-epoch-period="'+n+'"]')?.focus({preventScroll:true})
 })
 function render(){
  p.container.hidden=p.getLens()!=='history'
  if(p.container.hidden){p.container.innerHTML='';if(detail.open)detail.close();return}
  const copy=w(),lang=p.getLang(),on=active()
  // The host renders this module immediately after the original epoch controls.
  // Hide those while comparing, so two independent modes cannot compete.
  document.getElementById('worldEvidenceOptions')?.toggleAttribute('hidden',on)
  const rows=on?groups().slice().sort((a,b)=>a.anchor.names[lang].localeCompare(b.anchor.names[lang],lang)):[]
  const options=(which:0|1)=>'<label data-epoch-side="'+(which===0?'a':'b')+'"><span>'+esc(which===0?copy.first:copy.second)+'</span><select data-epoch-period="'+which+'">'+comparisonEpochs.map(k=>'<option value="'+k+'"'+(k===pair[which]?' selected':'')+'>'+esc(copy[k])+'</option>').join('')+'</select></label>'
  p.container.innerHTML='<h3>'+esc(copy.title)+'</h3><button class="epoch-compare-toggle" type="button" aria-pressed="'+on+'" data-epoch-compare-toggle><span aria-hidden="true">◈</span> '+esc(on?copy.stop:copy.start)+'</button>'+(!on?'':'<div class="epoch-compare-selects">'+options(0)+options(1)+'</div><p class="epoch-compare-note">'+esc(copy.note)+' '+esc(copy.absence)+'</p><div class="epoch-compare-legend">'+(['a','b','both'] as const).map(k=>'<span><b class="epoch-compare-key" data-epoch-side="'+k+'">'+badges[k]+'</b>'+esc(k==='a'?copy.onlyA:k==='b'?copy.onlyB:copy.both)+'</span>').join('')+'</div><p class="epoch-compare-note">'+esc(copy.choose)+'</p><div class="epoch-compare-list">'+(rows.length?rows.map(g=>'<button type="button" data-epoch-compare-open="'+esc(g.anchor.id)+'"><span class="epoch-compare-key" data-epoch-side="'+g.side+'">'+badges[g.side]+'</span><span><strong>'+esc(g.anchor.names[lang])+'</strong><small>'+esc(copy.first)+': '+g.a.length+' · '+esc(copy.second)+': '+g.b.length+'</small></span><span aria-hidden="true">›</span></button>').join(''):'<p class="epoch-compare-note">'+esc(copy.noPlaces)+'</p>')+'</div>')
  if(detail.open)renderDetail()
 }
 function markers():AtlasMarker[]{
  if(!active())return []
  return groups().map(g=>({id:'epoch-compare:'+g.anchor.id,x:g.anchor.xy[0],y:g.anchor.xy[1],kind:'evidence-compare-'+g.side,label:label(g)}))
 }
 const overrides=(lens:Lens):Record<string,boolean>=>enabled&&lens==='history'?{roads:false,borders:false,occupation:false,lore:false,details:false}:{}
 const labelOverrides=():Record<string,boolean>=>active()?{'historic-site':false,'occupation-labels':false}:{}
 const status=()=>active()?w().heading+' · '+w()[pair[0]]+' / '+w()[pair[1]]:undefined
 const reset=()=>{enabled=false;pair=defaultPair;cacheKey='';if(detail.open)detail.close()}
 const share=(params:URLSearchParams)=>{if(active()){params.set('compare',pair.join(','));params.delete('epoch')}}
 const restore=(params:URLSearchParams)=>{const parsed=parseComparison(params.get('compare'));enabled=!!parsed&&params.get('lens')==='history';pair=parsed??defaultPair;cacheKey=''}
 return {render,active,markers,selectMarker,overrides,labelOverrides,status,reset,share,restore}
}
