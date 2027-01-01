import {type Entry,type Lang,langs,normalize,places,src,titleFor} from './data'
import {icon} from './ui-icons'
import {bestiaryEntries,habitatSamples,nearestHabitatPlace,revealBestiaryEntry,type BestiaryEntry} from './bestiary-data'
import './bestiary.css'
export {bestiaryEntries} from './bestiary-data'
export const bestiaryWords={
 en:{title:'The naturalist’s bestiary',subtitle:'Wildlife, creatures and legends',intro:'Follow the tracks of WEND’s living world. Discover its animals in the landscape and the creatures remembered in its chronicles.',label:'WEND · THE LIVING WORLD',all:'All entries',animal:'Land animals',bird:'Birds',creature:'Creatures',legend:'Legends',search:'Find an animal or creature',close:'Close bestiary',language:'Language',entries:'entries',empty:'No entries match your search.',habitat:'Habitat',areas:'Observe on the map',places:'Related places',related:'Related regional lore',near:'Near',area:'Observation area',model:'3D specimen',setting:'Illustrated setting',inspect:'Observe model in 3D',natural:'Ecology',chronicle:'From the chronicles',legendTag:'Local tradition',note:'Follow the observation areas to discover wildlife in the living atlas.'},
 ru:{title:'Бестиарий натуралиста',subtitle:'Животные, существа и предания',intro:'Следуйте по следам живого мира Венда. Откройте его животных в природном окружении и существ, о которых повествуют хроники.',label:'ВЕНД · ЖИВОЙ МИР',all:'Все записи',animal:'Наземные животные',bird:'Птицы',creature:'Существа',legend:'Предания',search:'Найти животное или существо',close:'Закрыть бестиарий',language:'Язык',entries:'записей',empty:'Ничего не найдено по этому запросу.',habitat:'Среда обитания',areas:'Наблюдать на карте',places:'Связанные места',related:'Предания этих земель',near:'Окрестности',area:'Место наблюдения',model:'3D-экспонат',setting:'Иллюстрация местности',inspect:'Рассмотреть в 3D',natural:'Живая природа',chronicle:'Из хроник',legendTag:'Местное предание',note:'Следуйте к местам наблюдения, чтобы увидеть животных в живом атласе.'},
 uk:{title:'Бестіарій природознавця',subtitle:'Тварини, істоти й перекази',intro:'Ідіть слідами живого світу Венду. Відкрийте його тварин у природному середовищі та істот, про яких оповідають хроніки.',label:'ВЕНД · ЖИВИЙ СВІТ',all:'Усі записи',animal:'Наземні тварини',bird:'Птахи',creature:'Істоти',legend:'Перекази',search:'Знайти тварину або істоту',close:'Закрити бестіарій',language:'Мова',entries:'записів',empty:'За цим запитом нічого не знайдено.',habitat:'Середовище існування',areas:'Спостерігати на мапі',places:'Пов’язані місця',related:'Перекази цих земель',near:'Околиці',area:'Місце спостереження',model:'3D-експонат',setting:'Ілюстрація місцевості',inspect:'Роздивитися у 3D',natural:'Жива природа',chronicle:'З хронік',legendTag:'Місцевий переказ',note:'Вирушайте до місць спостереження, щоб побачити тварин у живому атласі.'},
} as const
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const filters=['all','animal','bird','creature','legend'] as const
type Filter=typeof filters[number]
type Options={getLang:()=>Lang;setLang:(lang:Lang)=>void;lookup:(id:string)=>Entry|undefined;canReveal:(entry:Entry)=>boolean;onPlace:(entry:Entry)=>void;onHabitat:(x:number,y:number)=>void;inspectLife:(id:string)=>void;canInspect?:()=>boolean}
const flag=(l:Lang)=>({en:'English',ru:'Русский',uk:'Українська'})[l]
export function createBestiaryUI(o:Options){
 const d=document.createElement('dialog');d.className='bestiary-dialog';d.setAttribute('aria-labelledby','bestiaryTitle')
 d.innerHTML='<header class="bestiary-head"><div class="bestiary-head-copy"><small></small><h2 id="bestiaryTitle"></h2><p></p></div><div class="bestiary-actions"><nav class="bestiary-langs">'+langs.map(l=>'<button type="button" data-bestiary-lang="'+l+'" aria-label="'+flag(l)+'">'+l.toUpperCase()+'</button>').join('')+'</nav><button type="button" class="bestiary-close" data-bestiary-close>'+icon('cross')+'</button></div></header><div class="bestiary-tools"><div class="bestiary-filters"></div><label class="bestiary-search">'+icon('search')+'<input type="search" autocomplete="off"></label><span class="bestiary-count" role="status" aria-live="polite"></span></div><div class="bestiary-grid"></div><footer class="bestiary-foot"></footer>'
 document.body.append(d)
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>d.querySelector<T>(s)!
 const search=q<HTMLInputElement>('.bestiary-search input')
 let filter:Filter='all',focus:HTMLElement|null=null
 function lookup(id:string){const x=o.lookup(id);return x&&o.canReveal(x)?x:undefined}
 function visible(entry:BestiaryEntry){return revealBestiaryEntry(entry,o.lookup,o.canReveal)}
 function liveSamples(){
  const world=document.querySelector<HTMLElement>('.wend-world-render')
  const parse=(s?:string)=>{try{return JSON.parse(s??'null')}catch{return null}}
  return {land:parse(world?.dataset.faunaHabitatSamples),birds:parse(world?.dataset.avianHabitats)}
 }
 function renderCard(entry:BestiaryEntry){
  const l=o.getLang(),w=bestiaryWords[l],species=entry.species,live=species?liveSamples():null
  const linked=entry.places.map(lookup).filter((e):e is Entry=>!!e)
  const related=(entry.related??[]).flatMap(id=>{const e=bestiaryEntries.find(e=>e.id===id);return e&&visible(e)?[e]:[]})
  const habitats=species?habitatSamples(species,live?.land,live?.birds):[]
  const links=habitats.map((h,i)=>{
    const nearest=nearestHabitatPlace(h,places,o.canReveal),name=nearest?w.near+' '+titleFor(nearest,l):w.area+' '+(i+1)
    return '<button type="button" class="bestiary-place" data-bestiary-x="'+h.x+'" data-bestiary-y="'+h.y+'" title="'+esc(name)+'">'+icon('location')+'<span>'+esc(name)+'</span></button>'
   })
  // Avoid suggesting two different sites share the same exact point when their nearest visible place is the same.
  const seen=new Map<string,number>();const linkNames=habitats.map(h=>{const nearest=nearestHabitatPlace(h,places,o.canReveal);return nearest?titleFor(nearest,l):''})
  linkNames.forEach(n=>{if(n)seen.set(n,(seen.get(n)??0)+1)})
  const dupIndex=new Map<string,number>()
  const habLinks=links.map((html,i)=>{const n=linkNames[i];if(n&&(seen.get(n)??0)>1){const ordinal=(dupIndex.get(n)??0)+1;dupIndex.set(n,ordinal);return html.replace('</span></button>',' · '+ordinal+'</span></button>')}return html}).join('')
  return '<article class="bestiary-card" data-bestiary-entry="'+esc(entry.id)+'"><figure class="bestiary-picture '+(species?'specimen':'setting')+'"><img loading="lazy" decoding="async" alt="'+esc(species?entry.title[l]:w.setting+': '+entry.habitat[l])+'" src="'+esc(src(entry.image))+'"><figcaption>'+esc(species?w.model:w.setting)+'</figcaption></figure><div class="bestiary-card-body"><small>'+esc(entry.category==='legend'?w.legendTag:entry.category==='creature'?w.chronicle:w.natural)+'</small><h3>'+esc(entry.title[l])+'</h3><p class="bestiary-habitat"><span>'+esc(w.habitat)+'</span> '+esc(entry.habitat[l])+'</p><p class="bestiary-description">'+esc(entry.description[l])+'</p>'+
    (habLinks?'<div class="bestiary-related"><h4>'+esc(w.areas)+'</h4><div class="bestiary-place-list">'+habLinks+'</div></div>':'')+
    (linked.length?'<div class="bestiary-related"><h4>'+esc(w.places)+'</h4><div class="bestiary-place-list">'+linked.map(e=>'<button type="button" class="bestiary-place" data-bestiary-place="'+esc(e.id)+'">'+icon('location')+'<span>'+esc(titleFor(e,l))+'</span></button>').join('')+'</div></div>':'')+
    (related.length?'<div class="bestiary-related"><h4>'+esc(w.related)+'</h4><div class="bestiary-place-list">'+related.map(e=>'<button type="button" class="bestiary-place" data-bestiary-related="'+esc(e.id)+'">'+icon('book')+'<span>'+esc(e.title[l])+'</span></button>').join('')+'</div></div>':'')+
    (species&&(o.canInspect?.()??true)?'<button type="button" class="bestiary-inspect" data-bestiary-inspect="'+esc(entry.id)+'">'+icon('shape')+'<span>'+esc(w.inspect)+'</span>'+icon('chevr')+'</button>':'')+'</div></article>'
 }
 function renderGrid(){
  const l=o.getLang(),w=bestiaryWords[l],term=normalize(search.value)
  const rows=bestiaryEntries.filter(visible).filter(e=>filter==='all'||e.category===filter).filter(e=>!term||normalize([...Object.values(e.title),...Object.values(e.habitat),...Object.values(e.description),...e.places.map(id=>lookup(id)).filter((entry):entry is Entry=>!!entry).flatMap(entry=>Object.values(entry.names))].join(' ')).includes(term))
  q('.bestiary-count').textContent=rows.length+' · '+w.entries
  q('.bestiary-grid').innerHTML=rows.length?rows.map(renderCard).join(''):'<p class="bestiary-empty">'+esc(w.empty)+'</p>'
  q('.bestiary-filters').innerHTML=filters.map(k=>'<button type="button" data-bestiary-filter="'+k+'" aria-pressed="'+String(k===filter)+'">'+esc(w[k])+'</button>').join('')
 }
 function render(){
  const l=o.getLang(),w=bestiaryWords[l]
  q('.bestiary-head-copy small').textContent=w.label;q('#bestiaryTitle').textContent=w.title;q('.bestiary-head-copy p').textContent=w.intro
  q('.bestiary-langs').setAttribute('aria-label',w.language);q('.bestiary-close').setAttribute('aria-label',w.close)
  d.querySelectorAll<HTMLButtonElement>('[data-bestiary-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bestiaryLang===l)))
  search.placeholder=w.search;search.setAttribute('aria-label',w.search)
  q('.bestiary-foot').textContent=w.note
  renderGrid()
 }
 function open(){focus=document.activeElement instanceof HTMLElement?document.activeElement:null;filter='all';search.value='';render();if(!d.open)d.showModal();d.scrollTop=0;q<HTMLButtonElement>('.bestiary-close').focus({preventScroll:true})}
 function leave(action:()=>void){focus=null;d.close();action()}
 d.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b||!d.contains(b))return
  if(b.hasAttribute('data-bestiary-close')){d.close();return}
  if(b.dataset.bestiaryLang){const l=b.dataset.bestiaryLang as Lang;if(langs.includes(l))o.setLang(l);return}
  if(b.dataset.bestiaryFilter){const f=b.dataset.bestiaryFilter as Filter;if(filters.includes(f)){filter=f;renderGrid();q<HTMLButtonElement>('[data-bestiary-filter="'+f+'"]').focus({preventScroll:true})}return}
  if(b.dataset.bestiaryRelated){const entry=bestiaryEntries.find(e=>e.id===b.dataset.bestiaryRelated&&visible(e));if(entry){search.value='';filter=entry.category;renderGrid();const target=q<HTMLElement>('[data-bestiary-entry="'+entry.id+'"]');target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'auto'})}return}
  if(b.dataset.bestiaryPlace){const entry=lookup(b.dataset.bestiaryPlace);if(entry)leave(()=>o.onPlace(entry));return}
  if(b.dataset.bestiaryInspect){const entry=bestiaryEntries.find(e=>e.id===b.dataset.bestiaryInspect&&e.species);if(entry&&(o.canInspect?.()??true))leave(()=>o.inspectLife(entry.id));return}
  if(b.dataset.bestiaryX!==undefined&&b.dataset.bestiaryY!==undefined){const x=Number(b.dataset.bestiaryX),y=Number(b.dataset.bestiaryY);if(Number.isFinite(x+y)&&x>=0&&x<=1&&y>=0&&y<=1)leave(()=>o.onHabitat(x,y))}
 })
 search.addEventListener('input',renderGrid)
 d.addEventListener('close',()=>{focus?.focus({preventScroll:true});focus=null})
 return {open,refresh(){if(d.open)render()}}
}
