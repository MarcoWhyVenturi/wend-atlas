import type {Entry,Lang} from './data'
import {src} from './data'
import {icon} from './ui-icons'
import {buildEncyclopediaGraph,graphNeighbors,networkLayout,searchEncyclopedia,type EncyclopediaGraph,type EntityKind,type GraphNode,type SourceRef} from './encyclopedia-graph'
import './encyclopedia.css'

export const encyclopediaWords={
 en:{title:'Living encyclopedia',label:'CHRONICLES · LIVING NETWORK',intro:'Choose a person, faction, relic or place. Follow links to the records that connect them.',open:'Explore connections',search:'Find a name, realm or relic…',filter:'Entry type',all:'All entries',person:'People',faction:'Factions & houses',relic:'Relics',place:'Places',event:'Events',back:'Back',home:'Start at Tsiven',close:'Close encyclopedia',spoilers:'Reveal story spoilers',count:'visible connections',records:'visible records',empty:'No matching visible records.',noLinks:'No documented connections are available for this entry.',detail:'Historical record',sources:'Sources',bestiary:'WEND bestiary',map:'Author map',book:'Illustrated chronicle',lore:'World lore',archive:'Archive record',viewPerson:'Read full biography',viewMap:'Open on map',relationSources:'Documented links',relatedArt:'Related illustration',symbol:'Heraldic sign',legend:'People · factions · relics · places · events'},
 ru:{title:'Живая энциклопедия',label:'ХРОНИКИ · ЖИВАЯ СЕТЬ',intro:'Выбирай героя, фракцию, реликвию или место и открывай записи, которые их связывают.',open:'Исследовать связи',search:'Найти имя, державу или реликвию…',filter:'Тип записи',all:'Все записи',person:'Герои',faction:'Фракции и дома',relic:'Реликвии',place:'Места',event:'События',back:'Назад',home:'К Цивену',close:'Закрыть энциклопедию',spoilers:'Раскрыть сюжетные спойлеры',count:'видимых связей',records:'видимых записей',empty:'Нет подходящих открытых записей.',noLinks:'Для этой записи нет открытых документированных связей.',detail:'Историческая запись',sources:'Источники',bestiary:'Бестиарий Вэнда',map:'Авторская карта',book:'Иллюстрированная хроника',lore:'Лор мира',archive:'Запись архива',viewPerson:'Читать биографию',viewMap:'Открыть на карте',relationSources:'Документированные связи',relatedArt:'Связанная иллюстрация',symbol:'Гербовый знак',legend:'Герои · фракции · реликвии · места · события'},
 uk:{title:'Жива енциклопедія',label:'ХРОНІКИ · ЖИВА МЕРЕЖА',intro:'Обирай героя, фракцію, реліквію чи місце та відкривай записи, які їх пов’язують.',open:'Дослідити зв’язки',search:'Знайти ім’я, державу чи реліквію…',filter:'Тип запису',all:'Усі записи',person:'Герої',faction:'Фракції й доми',relic:'Реліквії',place:'Місця',event:'Події',back:'Назад',home:'До Цівена',close:'Закрити енциклопедію',spoilers:'Розкрити сюжетні спойлери',count:'видимих зв’язків',records:'видимих записів',empty:'Немає відповідних відкритих записів.',noLinks:'Для цього запису немає відкритих документованих зв’язків.',detail:'Історичний запис',sources:'Джерела',bestiary:'Бестіарій Венду',map:'Авторська мапа',book:'Ілюстрована хроніка',lore:'Лор світу',archive:'Запис архіву',viewPerson:'Читати біографію',viewMap:'Відкрити на мапі',relationSources:'Документовані зв’язки',relatedArt:'Пов’язана ілюстрація',symbol:'Гербовий знак',legend:'Герої · фракції · реліквії · місця · події'}
} as const
const kinds:EntityKind[]=['person','faction','relic','place','event']
const kindIcon:Record<EntityKind,string>={person:'book',faction:'shield',relic:'shape',place:'location',event:'scroll'}
const start='tsiven-riddon'
const h=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
type Options={getLang:()=>Lang;setLang:(l:Lang)=>void;lookup:(id:string)=>Entry|undefined;canReveal:(e:Entry)=>boolean;getSpoilers:()=>boolean;setSpoilers:(v:boolean)=>void;onPerson:(id:string)=>void;onMap:(e:Entry)=>void}
export function createEncyclopediaUI(archive:HTMLDialogElement,o:Options){
 const d=document.createElement('dialog')
 d.className='encyclopedia-dialog'
 d.setAttribute('aria-labelledby','encyclopediaTitle')
 d.innerHTML='<header class="ency-head"><div><small data-ency-word="label"></small><h2 id="encyclopediaTitle" data-ency-word="title"></h2><p data-ency-word="intro"></p></div><div class="ency-head-actions"><div class="ency-langs">'+(['en','uk','ru'] as const).map(l=>'<button type="button" data-ency-lang="'+l+'">'+l.toUpperCase()+'</button>').join('')+'</div><button type="button" class="ency-close" data-ency-action="close">'+icon('cross')+'</button></div></header><div class="ency-tools"><button type="button" data-ency-action="back">'+icon('previous')+'<span data-ency-word="back"></span></button><button type="button" data-ency-action="home">'+icon('home')+'<span data-ency-word="home"></span></button><label class="ency-search">'+icon('search')+'<input type="search" autocomplete="off" id="encySearch" /></label><label class="ency-filter"><span class="ency-sr" data-ency-word="filter"></span><select id="encyFilter"></select></label><button type="button" role="switch" class="ency-spoilers" data-ency-action="spoilers"><span class="ency-toggle-dot" aria-hidden="true"></span><span data-ency-word="spoilers"></span></button></div><div class="ency-results" hidden><p id="encyResultCount" aria-live="polite"></p><div id="encyResults"></div></div><div class="ency-workspace"><section class="ency-chart"><div class="ency-chart-head"><div><small class="ency-kicker" data-ency-word="title"></small><h3 id="encyFocusHeading" tabindex="-1" aria-live="polite"></h3></div><p id="encyConnectionCount"></p></div><div class="ency-legend" aria-hidden="true"></div><div class="ency-stage"></div></section><aside class="ency-detail" aria-labelledby="encyDetailHeading"></aside></div>'
 document.body.append(d)
 const artDialog=document.createElement('dialog');artDialog.className='ency-art-lightbox';artDialog.setAttribute('aria-labelledby','encyArtTitle')
 artDialog.innerHTML='<header><h2 id="encyArtTitle"></h2><button type="button" class="ency-art-close">'+icon('cross')+'</button></header><figure><img alt=""></figure>';document.body.append(artDialog)
 const artImg=artDialog.querySelector('img')!,artClose=artDialog.querySelector<HTMLButtonElement>('.ency-art-close')!;let artTrigger:HTMLButtonElement|null=null
 artClose.addEventListener('click',()=>artDialog.close());artDialog.addEventListener('click',ev=>{if(ev.target===artDialog)artDialog.close()});artDialog.addEventListener('close',()=>{artImg.removeAttribute('src');if(artTrigger?.isConnected&&d.open)artTrigger.focus({preventScroll:true});artTrigger=null})
 const q=<T extends HTMLElement=HTMLElement>(selector:string)=>d.querySelector<T>(selector)!
 const input=q<HTMLInputElement>('#encySearch'),filter=q<HTMLSelectElement>('#encyFilter'),close=q<HTMLButtonElement>('.ency-close')
 let graph:EncyclopediaGraph={schemaVersion:1,nodes:[],edges:[]}
 let focused=start,stack:string[]=[],query='',category:EntityKind|'all'='all'
 let returnFocus:HTMLElement|null=null,returnId=start,navigating=false
 const lang=()=>o.getLang()
 const w=()=>encyclopediaWords[lang()]
 function sourceLabel(ref:SourceRef){
  const word=w()[ref.kind]
  if(ref.kind==='archive'&&ref.entryId){const entry=o.lookup(ref.entryId);if(entry&&o.canReveal(entry)&&(o.getSpoilers()||entry.spoiler!=='high'))return word+' · '+entry.names[lang()]}
  return word+(ref.number?' · '+ref.number:'')
 }
 function sourceLabels(sources:SourceRef[]){return [...new Set(sources.map(sourceLabel))].join(' · ')}
 function avatar(node:GraphNode,detail=false){
  if(node.image)return '<span class="ency-avatar'+(node.symbol?' ency-symbol':'')+'"><img loading="'+(detail?'eager':'lazy')+'" decoding="async" alt="'+(detail?h(node.name[lang()]):'')+'" src="'+h(src(node.image))+'"></span>'
  return '<span class="ency-avatar ency-glyph">'+icon(kindIcon[node.kind])+'</span>'
 }
 function getNode(id:string){return graph.nodes.find(n=>n.id===id)}
 function updateGraph(){
  graph=buildEncyclopediaGraph({lookup:o.lookup,canReveal:o.canReveal,showSpoilers:o.getSpoilers()})
  stack=stack.filter(id=>!!getNode(id))
  if(!getNode(focused))focused=getNode(start)?.id??graph.nodes[0]?.id??''
 }
 function updateWords(){
  const words=w(),l=lang()
  d.querySelectorAll<HTMLElement>('[data-ency-word]').forEach(x=>x.textContent=words[x.dataset.encyWord as keyof typeof words])
  d.querySelectorAll<HTMLButtonElement>('[data-ency-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.encyLang===l)))
  close.setAttribute('aria-label',words.close);close.title=words.close
  input.placeholder=words.search;input.setAttribute('aria-label',words.search)
  filter.innerHTML=['all',...kinds].map(k=>'<option value="'+k+'">'+h(words[k as 'all'|EntityKind])+'</option>').join('')
  filter.value=category
  q('[data-ency-action="spoilers"]').setAttribute('aria-checked',String(o.getSpoilers()))
  q('.ency-legend').innerHTML=kinds.map(k=>'<span class="ency-kind-'+k+'"><i></i>'+h(words[k])+'</span>').join('')
 }
 function renderResults(){
  const results=searchEncyclopedia(graph,query,category,lang())
  const show=!!query.trim()||category!=='all'
  q('.ency-results').hidden=!show
  q('#encyResultCount').textContent=results.length+' '+w().records
  q('#encyResults').innerHTML=show?(results.length?results.map(node=>'<button type="button" class="ency-result ency-kind-'+node.kind+'" data-ency-focus="'+h(node.id)+'">'+avatar(node)+'<span><small>'+h(w()[node.kind])+'</small><strong>'+h(node.name[lang()])+'</strong></span>'+icon('arrow')+'</button>').join(''):'<p class="ency-empty">'+h(w().empty)+'</p>'):''
 }
 function renderFocus(){
  const node=getNode(focused)
  const heading=q('#encyFocusHeading'),stage=q('.ency-stage'),detail=q('.ency-detail')
  if(!node){heading.textContent=w().empty;stage.innerHTML='';detail.innerHTML='';return}
  const l=lang(),words=w(),neighbors=graphNeighbors(graph,node.id,l),layout=networkLayout(neighbors)
  heading.textContent=node.name[l];q('#encyConnectionCount').textContent=neighbors.length+' '+words.count
  q<HTMLButtonElement>('[data-ency-action="back"]').disabled=stack.length===0
  stage.style.setProperty('--ency-stage-height',layout.height+'px')
  const paths=layout.nodes.map(pos=>{const x=pos.side==='left'?30:70,control=pos.side==='left'?37:63;return '<path class="ency-line ency-kind-'+pos.neighbor.node.kind+'" d="M 50 50 C '+control+' 50 '+control+' '+pos.y+' '+x+' '+pos.y+'" vector-effect="non-scaling-stroke"/>'}).join('')
  stage.innerHTML='<svg class="ency-lines" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+paths+'</svg><div class="ency-node ency-center ency-kind-'+node.kind+'" style="--x:50%;--y:50%">'+avatar(node)+'<span><small>'+h(words[node.kind])+'</small><strong>'+h(node.name[l])+'</strong></span></div>'+layout.nodes.map(({neighbor,x,y})=>{const target=neighbor.node,label=neighbor.relations.map(edge=>edge.label[l]).join(' · ');return '<button type="button" class="ency-node ency-neighbor ency-kind-'+target.kind+'" style="--x:'+x+'%;--y:'+y+'%" data-ency-focus="'+h(target.id)+'" aria-label="'+h(target.name[l]+': '+label)+'">'+avatar(target)+'<span><small>'+h(words[target.kind])+'</small><strong>'+h(target.name[l])+'</strong><em>'+h(label)+'</em><small class="ency-mobile-source">'+h(sourceLabels(neighbor.relations.flatMap(e=>e.sources)))+'</small></span></button>'}).join('')+(!neighbors.length?'<p class="ency-empty">'+h(words.noLinks)+'</p>':'')
  const summary=node.summary?.[l]??''
  detail.innerHTML='<div class="ency-detail-top ency-kind-'+node.kind+'">'+(node.image&&!node.art?avatar(node,true):'')+'<div><small>'+h(words[node.kind])+'</small><h3 id="encyDetailHeading">'+h(node.name[l])+'</h3>'+(node.role?'<p>'+h(node.role[l])+'</p>':'')+(node.symbol?'<small>'+h(words.symbol)+'</small>':'')+'</div></div>'+(node.art?'<button type="button" class="ency-detail-art" data-ency-action="art" title="'+h(words.relatedArt)+'" aria-label="'+h(words.relatedArt+': '+node.name[l])+'"><img loading="eager" decoding="async" alt="'+h(node.name[l])+'" src="'+h(src(node.image??node.art))+'"><span aria-hidden="true">'+icon('maximize')+'</span></button>':'')+(summary?'<div class="ency-summary">'+summary.split('\n\n').map(p=>'<p>'+h(p)+'</p>').join('')+'</div>':'')+'<div class="ency-sources"><small>'+h(words.sources)+'</small><span>'+h(sourceLabels(node.sources))+'</span></div>'+(node.target?'<button type="button" class="ency-open-record" data-ency-action="record">'+icon(node.target==='person'?'book':'location')+h(node.target==='person'?words.viewPerson:words.viewMap)+icon('arrow')+'</button>':'')+'<div class="ency-edge-list"><h4>'+h(words.relationSources)+'</h4>'+(neighbors.length?neighbors.map(({node:target,relations})=>'<button type="button" class="ency-edge ency-kind-'+target.kind+'" data-ency-focus="'+h(target.id)+'"><strong>'+h(target.name[l])+'</strong>'+relations.map(e=>'<span>'+h(e.label[l])+'<small>'+h(sourceLabels(e.sources))+'</small></span>').join('')+'</button>').join(''):'<p class="ency-empty">'+h(words.noLinks)+'</p>')+'</div>'
 }
 function render(){updateGraph();updateWords();input.value=query;renderResults();renderFocus()}
 function changeFocus(id:string,recordHistory=true){
  if(!getNode(id))return
  if(id!==focused&&recordHistory){stack.push(focused);if(stack.length>50)stack.shift()}
  focused=id;query='';category='all';filter.value='all';input.value='';renderResults();renderFocus();q('#encyFocusHeading').focus({preventScroll:true});if(matchMedia('(max-width:600px)').matches)q('.ency-detail').scrollIntoView({block:'nearest',behavior:'instant'})
 }
 function open(id=start,trigger?:HTMLElement){
  if(d.open){changeFocus(id);return}
  returnFocus=trigger??(document.activeElement instanceof HTMLElement?document.activeElement:null);returnId=id;navigating=false
  focused=id;stack=[];query='';category='all';render();d.showModal();d.scrollTop=0;close.focus({preventScroll:true})
 }
 function navigateRecord(){
  const node=getNode(focused);if(!node?.target)return
  if(node.target==='map'){
   const entry=o.lookup(node.id)
   if(!entry||!o.canReveal(entry)||(!o.getSpoilers()&&entry.spoiler==='high'))return
   navigating=true;returnFocus=null;d.close();o.onMap(entry)
  }else{navigating=true;returnFocus=null;d.close();o.onPerson(node.id)}
 }
 d.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return
  if(b.dataset.encyFocus){changeFocus(b.dataset.encyFocus);return}
  if(b.dataset.encyLang){o.setLang(b.dataset.encyLang as Lang);render();return}
  switch(b.dataset.encyAction){
   case 'close':d.close();break
   case 'record':navigateRecord();break
   case 'art':{const node=getNode(focused);if(!node?.art)return;artTrigger=b;artImg.src=src(node.art);artImg.alt=node.name[lang()];artDialog.querySelector('h2')!.textContent=node.name[lang()];const label={en:'Close illustration',ru:'Закрыть иллюстрацию',uk:'Закрити ілюстрацію'}[lang()];artClose.setAttribute('aria-label',label);artClose.title=label;artDialog.showModal();artClose.focus({preventScroll:true});break}
   case 'home':changeFocus(start);break
   case 'back':{const previous=stack.pop();if(previous)changeFocus(previous,false);break}
   case 'spoilers':o.setSpoilers(!o.getSpoilers());render();q('[data-ency-action="spoilers"]').focus({preventScroll:true});break
  }
 })
 input.addEventListener('input',()=>{query=input.value;renderResults()})
 input.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();const target=q('#encyResults').querySelector<HTMLButtonElement>('[data-ency-focus]');if(target?.dataset.encyFocus)changeFocus(target.dataset.encyFocus)}})
 filter.addEventListener('change',()=>{category=filter.value as EntityKind|'all';renderResults()})
 d.addEventListener('close',()=>{if(artDialog.open)artDialog.close();if(!navigating&&archive.open){const next=returnFocus?.isConnected?returnFocus:Array.from(archive.querySelectorAll<HTMLElement>('[data-encyclopedia-open]')).find(b=>b.dataset.encyclopediaOpen===returnId);next?.focus({preventScroll:true})}returnFocus=null;navigating=false})
 archive.addEventListener('close',()=>{if(d.open){navigating=true;returnFocus=null;d.close()}})
 archive.addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-encyclopedia-open]');if(b?.dataset.encyclopediaOpen)open(b.dataset.encyclopediaOpen,b)})
 function archiveButton(id:string,primary=false){
  const b=document.createElement('button');b.type='button';b.dataset.encyclopediaOpen=id;b.className='archive-ency-button'+(primary?' archive-ency-primary':'');b.innerHTML=icon('link')+'<span></span>';return b
 }
 /** Called after each archive render, so entry points follow its language and
  * people list without changing the archive HTML string or journey integration. */
 function refreshArchive(){
  const intro=archive.querySelector('.archive-intro')
  if(intro&&!intro.querySelector('.archive-ency-primary'))intro.append(archiveButton(start,true))
  archive.querySelectorAll<HTMLElement>('.archive-person').forEach(card=>{const body=card.querySelector('.archive-person-body');if(!body||body.querySelector('.archive-ency-button'))return;const id=card.id.replace(/^history-person-/,'');if(!id)return;body.insertBefore(archiveButton(id),body.querySelector('.person-connections'))})
  archive.querySelectorAll<HTMLButtonElement>('[data-encyclopedia-open]').forEach(b=>{b.querySelector('span')!.textContent=b.classList.contains('archive-ency-primary')?w().title:w().open})
  if(d.open)render()
 }
 return {open,refreshArchive}
}
