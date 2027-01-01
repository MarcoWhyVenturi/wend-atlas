import {type Entry,type Lang,src,titleFor,localizedEra,kindTitle} from './data'
import {historicalPeople} from './historical-people'
import {historicalRelations} from './historical-relations'
import {archiveGroups} from './chronology-data'
import {icon} from './ui-icons'
import './chronology.css'
import {createEncyclopediaUI} from './encyclopedia-ui'
import {historyJourneyWords} from './history-journeys'
export const archiveWords={
 en:{open:'Explore the historical archive',title:'The Archive of Ages',sub:'A chronicle told by places, records and memories.',intro:'Relative eras appear where the sources support them. Independent regional events and undated traces remain grouped rather than forced into a single invented timeline.',records:'records',hidden:'spoiler-protected entries',reveal:'Reveal historical spoilers',location:'Open map record',close:'Close archive',book:'Read the illustrated chronicle',bookText:'WEND: The Age of Battles and Kings connects the two historical browser games. The illustrated book preserves the aftermath of the Second Turmoil.',label:'HISTORICAL ARCHIVE'},
 ru:{open:'Открыть исторический архив',title:'Архив эпох',sub:'Хроника, рассказанная через места, свидетельства и воспоминания.',intro:'Относительные эпохи показаны там, где это подтверждают источники. Независимые региональные события и недатированные следы собраны в группы, а не в вымышленную единую хронологию.',records:'записи',hidden:'записи со спойлерами',reveal:'Показать исторические спойлеры',location:'Открыть запись на карте',close:'Закрыть архив',book:'Читать иллюстрированную хронику',bookText:'ВЭНД: Эпоха сражений и королей связывает две исторические браузерные игры. Иллюстрированная книга сохраняет историю после Второй Смуты.',label:'ИСТОРИЧЕСКИЙ АРХИВ'},
 uk:{open:'Відкрити історичний архів',title:'Архів епох',sub:'Хроніка, розказана через місця, свідчення та спогади.',intro:'Відносні епохи показано там, де це підтверджують джерела. Незалежні регіональні події та недатовані сліди зібрано в групи, а не у вигадану єдину хронологію.',records:'записи',hidden:'записи зі спойлерами',reveal:'Показати історичні спойлери',location:'Відкрити запис на мапі',close:'Закрити архів',book:'Читати ілюстровану хроніку',bookText:'ВЕНД: Епоха битв і королів пов’язує дві історичні браузерні ігри. Ілюстрована книга зберігає історію після Другої Смути.',label:'ІСТОРИЧНИЙ АРХІВ'}
} as const
export const personWords={en:{title:'People in the chronicles',note:'Meet the figures whose decisions shaped the chronicles of WEND.',associated:'Related place',portraitOpen:'View portrait',portraitClose:'Close portrait',source:'WEND bestiary',places:'Related places',connections:'Documented connections'},ru:{title:'Люди в хрониках',note:'Люди, чьи решения изменили хроники Вэнда.',associated:'Связанное место',portraitOpen:'Посмотреть портрет',portraitClose:'Закрыть портрет',source:'Бестиарий Вэнда',places:'Связанные места',connections:'Связи по источникам'},uk:{title:'Люди в хроніках',note:'Люди, чиї рішення змінили хроніки Венду.',associated:'Пов’язане місце',portraitOpen:'Переглянути портрет',portraitClose:'Закрити портрет',source:'Бестіарій Венду',places:'Пов’язані місця',connections:'Зв’язки за джерелами'}} as const
export function createChronologyUI(o:{getLang:()=>Lang;setLang:(l:Lang)=>void;lookup:(id:string)=>Entry|undefined;canReveal:(e:Entry)=>boolean;getSpoilers:()=>boolean;setSpoilers:(v:boolean)=>void;onPlace:(e:Entry)=>void;hasJourney?:(id:string)=>boolean;onJourney?:(id:string)=>void}){
 const d=document.createElement('dialog');d.className='chronology-dialog';d.setAttribute('aria-labelledby','archiveTitle')
 d.innerHTML='<header class="archive-head"><div><small data-archive-word="label"></small><h2 id="archiveTitle"></h2><p data-archive-word="sub"></p></div><div class="archive-head-actions"><div class="archive-langs">'+(['en','uk','ru'] as const).map(l=>'<button type="button" data-archive-lang="'+l+'">'+l.toUpperCase()+'</button>').join('')+'</div><button type="button" class="archive-close" data-archive-action="close">'+icon('cross')+'</button></div></header><div class="archive-intro"><p data-archive-word="intro"></p><button type="button" class="archive-spoiler" role="switch" data-archive-action="spoilers"><span></span><span data-archive-word="reveal"></span></button></div><nav class="archive-nav"></nav><div class="archive-groups"></div><footer class="archive-footer"><div><h3 data-archive-word="book"></h3><p data-archive-word="bookText"></p></div><a href="https://marcowhyventuri.github.io/wend-book/" target="_blank" rel="noopener noreferrer">'+icon('book')+'<span data-archive-word="book"></span>'+icon('arrow')+'</a></footer>'
 document.body.append(d)
 const portraitDialog=document.createElement('dialog');portraitDialog.className='archive-portrait-dialog';portraitDialog.setAttribute('aria-labelledby','archivePortraitTitle')
 portraitDialog.innerHTML='<header><h2 id="archivePortraitTitle"></h2><button type="button" data-close-portrait>'+icon('cross')+'</button></header><img alt="">'
 document.body.append(portraitDialog)
 const portraitImage=portraitDialog.querySelector<HTMLImageElement>('img')!
 const portraitClose=portraitDialog.querySelector<HTMLButtonElement>('[data-close-portrait]')!
 portraitClose.addEventListener('click',()=>portraitDialog.close())
 let portraitFocus:HTMLElement|null=null
 portraitDialog.addEventListener('close',()=>{portraitImage.removeAttribute('src');portraitFocus?.focus({preventScroll:true});portraitFocus=null})
 d.addEventListener('close',()=>{if(portraitDialog.open)portraitDialog.close()})
 function openPortrait(id:string,button:HTMLElement){const person=historicalPeople.find(x=>x.id===id);if(!person?.portrait)return;const l=o.getLang();portraitFocus=button;portraitDialog.querySelector('#archivePortraitTitle')!.textContent=person.name[l];portraitImage.alt=person.name[l];portraitImage.src=src(person.portrait);portraitClose.setAttribute('aria-label',personWords[l].portraitClose);portraitDialog.showModal();portraitClose.focus({preventScroll:true})}
 const sizeArchive=new ResizeObserver(()=>{const h=d.querySelector<HTMLElement>('.archive-head')!.offsetHeight,n=d.querySelector<HTMLElement>('.archive-nav')!.offsetHeight;if(h)d.style.setProperty('--archive-head-h',h+'px');if(n)d.style.setProperty('--archive-nav-h',n+'px')});sizeArchive.observe(d.querySelector('.archive-head')!);sizeArchive.observe(d.querySelector('.archive-nav')!)
 let focus:HTMLElement|null=null
 const q=<T extends HTMLElement>(s:string)=>d.querySelector<T>(s)!
 const livingEncyclopedia=createEncyclopediaUI(d,{
  ...o,
  setSpoilers:v=>{o.setSpoilers(v);render()},
  onPerson:id=>{const person=d.querySelector<HTMLElement>('#history-person-'+id);if(person){person.tabIndex=-1;person.focus({preventScroll:true});person.scrollIntoView({block:'start',behavior:'instant'})}},
  onMap:entry=>{if(o.canReveal(entry)){focus=null;d.close();o.onPlace(entry)}}
 })

 const e=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
 function connections(id:string,l:Lang){const rel=historicalRelations.filter(r=>(r.a===id||r.b===id)&&(!('spoiler'in r)||!r.spoiler||o.getSpoilers()));return rel.length?'<div class="person-connections"><small>'+e(personWords[l].connections)+'</small>'+rel.map(r=>{const p=historicalPeople.find(x=>x.id===(r.a===id?r.b:r.a));return p?'<button data-archive-person="'+e(p.id)+'" type="button"><strong>'+e(p.name[l])+'</strong><span>'+e(r.label[l])+'</span></button>':''}).join('')+'</div>':''}
 function render(){
   const l=o.getLang(),w=archiveWords[l],pw=personWords[l]
   q('#archiveTitle').textContent=w.title
   d.querySelectorAll<HTMLElement>('[data-archive-word]').forEach(a=>a.textContent=w[a.dataset.archiveWord as keyof typeof w])
   q<HTMLButtonElement>('.archive-close').setAttribute('aria-label',w.close)
   q<HTMLButtonElement>('.archive-spoiler').setAttribute('aria-checked',String(o.getSpoilers()))
   d.querySelectorAll<HTMLButtonElement>('[data-archive-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.archiveLang===l)))
   q('.archive-nav').innerHTML=archiveGroups.map((g,i)=>'<button type="button" data-archive-group="'+g.id+'"><small>'+String(i+1).padStart(2,'0')+'</small><span>'+e(g.title[l])+'</span></button>').join('')+'<button type="button" data-archive-group="people"><small>07</small><span>'+e(pw.title)+'</span></button>'
   q('.archive-groups').innerHTML=archiveGroups.map((g,i)=>{
     const all=g.ids.map(id=>o.lookup(id)).filter((x):x is Entry=>!!x),visible=all.filter(o.canReveal),hidden=all.length-visible.length
     return '<section class="archive-group" id="archive-'+g.id+'" data-archive-section="'+g.id+'"><div class="archive-badge">'+String(i+1).padStart(2,'0')+'</div><div class="archive-group-inner"><div class="archive-group-title"><h3>'+e(g.title[l])+'</h3><span>'+visible.length+' / '+all.length+' · '+e(w.records)+'</span></div><p class="archive-group-note">'+e(g.note[l])+'</p><div class="archive-card-grid">'+visible.map(x=>'<button type="button" class="archive-card" data-archive-entry="'+e(x.id)+'"><img loading="lazy" alt="" src="'+e(src(x.art??x.image))+'"><span class="archive-card-body"><small>'+e(localizedEra(l,x.era))+' · '+e(kindTitle(l,x))+'</small><strong>'+e(titleFor(x,l))+'</strong><span>'+e((x.description?.[l]??'').split(/\n\s*\n/)[0])+'</span><span class="archive-card-link">'+e(w.location)+icon('arrow')+'</span></span></button>').join('')+(hidden?'<div class="archive-protected">'+icon('book')+'<span>'+hidden+' · '+e(w.hidden)+'</span></div>':'')+'</div></div></section>'
   }).join('')+'<section class="archive-group" id="archive-people"><div class="archive-badge">07</div><div class="archive-group-inner"><div class="archive-group-title"><h3>'+e(pw.title)+'</h3><span>'+historicalPeople.length+'</span></div><p class="archive-group-note">'+e(pw.note)+'</p><div class="archive-person-grid">'+historicalPeople.map(person=>'<article class="archive-person'+(person.portrait?' archive-person--portrait':'')+'" id="history-person-'+person.id+'"><figure>'+(person.portrait?'<button type="button" class="archive-portrait-button" data-archive-portrait="'+e(person.id)+'" aria-label="'+e(pw.portraitOpen+': '+person.name[l])+'"><img loading="lazy" width="1122" height="1402" alt="'+e(person.name[l])+'" src="'+e(src(person.portrait.replace('/portraits/','/thumbs/')))+'"><span aria-hidden="true">'+icon('maximize')+'</span></button>':'<img loading="lazy" alt="" src="'+e(src(person.art))+'"><figcaption>'+e(pw.associated)+'</figcaption>')+'</figure><div class="archive-person-body"><small>'+e(person.role[l])+'</small><h4>'+e(person.name[l])+'</h4>'+person.summary[l].split(/\n\s*\n/).map(par=>'<p class="archive-person-summary">'+e(par)+'</p>').join('')+(person.spoiler&&o.getSpoilers()?'<p class="archive-person-spoiler">'+e(person.spoiler[l])+'</p>':person.spoiler?'<small class="archive-person-protected">'+e(w.hidden)+'</small>':'')+'<div class="archive-person-links" aria-label="'+e(pw.places)+'">'+person.placeIds.map(id=>o.lookup(id)).filter((x):x is Entry=>!!x&&o.canReveal(x)).map(x=>'<button type="button" data-archive-entry="'+e(x.id)+'">'+icon('location')+e(titleFor(x,l))+'</button>').join('')+'</div>'+connections(person.id,l)+(o.onJourney&&o.hasJourney?.(person.id)?'<button class="archive-history-launch" data-archive-journey="'+e(person.id)+'" type="button">'+icon('route')+e(historyJourneyWords[l].historyJourneyBegin)+icon('arrow')+'</button>':'')+'</div></article>').join('')+'</div></div></section>'
   livingEncyclopedia.refreshArchive()
 }
 function open(personId?:string){focus=document.activeElement instanceof HTMLElement?document.activeElement:null;render();if(!d.open)d.showModal();d.scrollTop=0;q<HTMLButtonElement>('.archive-close').focus({preventScroll:true});if(personId){const person=d.querySelector<HTMLElement>('#history-person-'+personId);if(person){person.tabIndex=-1;person.focus({preventScroll:true});person.scrollIntoView({block:'start',behavior:'instant'})}}}
 d.addEventListener('click',ev=>{
   const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return
   if(b.dataset.archivePortrait)openPortrait(b.dataset.archivePortrait,b)
   else if(b.dataset.archiveAction==='close')d.close()
   else if(b.dataset.archiveAction==='spoilers'){o.setSpoilers(!o.getSpoilers());render();q<HTMLButtonElement>('.archive-spoiler').focus({preventScroll:true})}
   else if(b.dataset.archiveLang)o.setLang(b.dataset.archiveLang as Lang)
   else if(b.dataset.archiveGroup)q('#archive-'+b.dataset.archiveGroup).scrollIntoView({behavior:'smooth',block:'start'})
   else if(b.dataset.archivePerson){const person=d.querySelector<HTMLElement>('#history-person-'+b.dataset.archivePerson);if(person){person.tabIndex=-1;person.focus({preventScroll:true});person.scrollIntoView({block:'start',behavior:'instant'})}}
   else if(b.dataset.archiveJourney&&o.onJourney&&o.hasJourney?.(b.dataset.archiveJourney)){focus=null;d.close();o.onJourney(b.dataset.archiveJourney)}
   else if(b.dataset.archiveEntry){const x=o.lookup(b.dataset.archiveEntry);if(x&&o.canReveal(x)){focus=null;d.close();o.onPlace(x)}}
 })
 d.addEventListener('close',()=>{focus?.focus({preventScroll:true});focus=null})
 return {open,refresh(){if(d.open)render()}}
}
