import type {Lang} from './data';
import {icon} from './ui-icons';
import {createJournalState,type JournalStorage,type JournalRecord,type JournalRoute,type JournalList} from './traveler-journal-state';
import './traveler-journal.css';
export type {JournalRecord,JournalRoute,JournalList} from './traveler-journal-state';

const en={
  title:'Traveler’s journal',kicker:'YOUR ATLAS',intro:'Keep the places, stories and journeys you discover in one personal collection.',
  shortcut:'Your exploration, bookmarks and journeys',back:'Return to the atlas',visitedTitle:'Places explored',readTitle:'Records read',
  favorite:'Save to favorites',favorited:'Saved to favorites',markRead:'Mark as read',markedRead:'Read',
  favorites:'Favorites',read:'Read records',visited:'Explored records',of:'of',
  emptyFavorites:'Save a place or story from its record to find it here.',
  emptyRead:'Mark a place, chronicle or codex record as read to keep track of it.',
  emptyVisited:'Explore places and records on the atlas to begin your journal.',
  journeyTitle:'Your journeys',journeyEmpty:'Start a guided journey to return to its last stop here.',stops:'stops explored',
  resume:'Continue journey',replay:'Replay journey',finished:'Complete',storageNote:'Your journal stays on this device.',
  storageUnavailable:'Browser storage is unavailable. Your journal is kept for this session only.',
  place:'Place',chronicle:'Chronicle',codex:'Codex',show:'Show list',journeyList:'Browse journeys',
};
const ru:typeof en={
  title:'Журнал путешественника',kicker:'ВАШ АТЛАС',intro:'Собирайте открытые места, прочитанные истории и путешествия в личном журнале.',
  shortcut:'Ваш прогресс, закладки и путешествия',back:'Вернуться к атласу',visitedTitle:'Открытые места',readTitle:'Прочитанные записи',
  favorite:'В избранное',favorited:'В избранном',markRead:'Отметить прочитанным',markedRead:'Прочитано',
  favorites:'Избранное',read:'Прочитанные',visited:'Открытые',of:'из',
  emptyFavorites:'Добавьте место или историю в избранное из ее карточки.',
  emptyRead:'Отметьте запись о месте, событии или лоре прочитанной, чтобы сохранить прогресс.',
  emptyVisited:'Открывайте места и записи атласа, чтобы начать вести журнал.',
  journeyTitle:'Ваши путешествия',journeyEmpty:'Начните путешествие по атласу, чтобы вернуться к последней остановке.',stops:'остановок пройдено',
  resume:'Продолжить путешествие',replay:'Повторить путешествие',finished:'Завершено',storageNote:'Ваш журнал хранится только на этом устройстве.',
  storageUnavailable:'Хранилище браузера недоступно. Журнал сохранится только в текущем сеансе.',
  place:'Место',chronicle:'Хроника',codex:'Кодекс',show:'Показать список',journeyList:'Выбрать путешествие',
};
const uk:typeof en={
  title:'Журнал мандрівника',kicker:'ВАШ АТЛАС',intro:'Збирайте відкриті місця, прочитані історії та подорожі в особистому журналі.',
  shortcut:'Ваш поступ, обране та подорожі',back:'Повернутися до атласу',visitedTitle:'Відкриті місця',readTitle:'Прочитані записи',
  favorite:'До обраного',favorited:'В обраному',markRead:'Позначити прочитаним',markedRead:'Прочитано',
  favorites:'Обране',read:'Прочитані',visited:'Відкриті',of:'з',
  emptyFavorites:'Додайте місце чи історію до обраного з її картки.',
  emptyRead:'Позначте запис про місце, подію чи лор прочитаним, щоб зберегти поступ.',
  emptyVisited:'Відкривайте місця й записи атласу, щоб почати вести журнал.',
  journeyTitle:'Ваші подорожі',journeyEmpty:'Розпочніть подорож атласом, щоб повернутися до останньої зупинки.',stops:'зупинок пройдено',
  resume:'Продовжити подорож',replay:'Повторити подорож',finished:'Завершено',storageNote:'Ваш журнал зберігається лише на цьому пристрої.',
  storageUnavailable:'Сховище браузера недоступне. Журнал збережеться лише в поточному сеансі.',
  place:'Місце',chronicle:'Хроніка',codex:'Кодекс',show:'Показати список',journeyList:'Обрати подорож',
};
export const JOURNAL_WORDS={en,ru,uk} as const;
const escape=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const star=(filled=false)=>`<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.8 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z"/></svg>`;
const check=()=>'<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>';
function meter(value:number,total:number,title:string){
  const width=total>0?Math.max(0,Math.min(100,value/total*100)):0;
  return `<span class="traveler-meter" role="progressbar" aria-label="${escape(title)}" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${Math.max(1,total)}"><span style="width:${width}%"></span></span>`;
}
type JournalCallbacks={
  records:readonly JournalRecord[];
  routes:readonly JournalRoute[];
  onOpen:(record:JournalRecord)=>void;
  onResume:(route:JournalRoute,stopId:string)=>void;
  onJournal:()=>void;
  onBack:()=>void;
  onJourneys:()=>void;
  onChange:()=>void;
};

/** Rendering and click handling are independent of map/camera state. All
 * visible records and route stops come from the caller's existing spoiler gate. */
export function createTravelerJournal(storage?:JournalStorage|null){
  const state=createJournalState(storage);
  let list:JournalList='favorites';
  function renderShortcut(lang:Lang,records:readonly JournalRecord[]){
    const w=JOURNAL_WORDS[lang],p=state.progress(records);
    return `<button type="button" class="traveler-shortcut" data-journal-action="open"><span class="traveler-shortcut-icon">${icon('book')}</span><span><strong>${escape(w.title)}</strong><small>${escape(w.shortcut)}</small>${meter(p.visited,p.total,w.visitedTitle)}</span><span class="traveler-shortcut-stat">${p.visited}/${p.total}${icon('chevr')}</span></button>`;
  }
  function renderTools(lang:Lang,key:string){
    const w=JOURNAL_WORDS[lang],favorite=state.isFavorite(key),read=state.isRead(key);
    return `<div class="traveler-record-tools" aria-label="${escape(w.title)}" role="group"><button type="button" data-journal-action="favorite" data-journal-key="${escape(key)}" aria-pressed="${favorite}">${star(favorite)}<span>${escape(favorite?w.favorited:w.favorite)}</span></button><button type="button" data-journal-action="read" data-journal-key="${escape(key)}" aria-pressed="${read}">${read?check():icon('book')}<span>${escape(read?w.markedRead:w.markRead)}</span></button></div>`;
  }
  function renderRecordRow(lang:Lang,record:JournalRecord,eager=false){
    const w=JOURNAL_WORDS[lang],glyph=record.kind==='place'?'location':record.kind==='chronicle'?'book':'scroll';
    return `<li class="traveler-record-row"><button type="button" data-journal-action="record" data-journal-key="${escape(record.key)}" class="traveler-record-link">${record.image?`<img loading="${eager?'eager':'lazy'}" decoding="async" src="${escape(record.image)}" alt="">`:`<span class="traveler-record-icon">${icon(glyph)}</span>`}<span><small>${escape(record.subtitle??w[record.kind])}</small><strong>${escape(record.title)}</strong></span>${icon('chevr')}</button>${state.isFavorite(record.key)?`<button type="button" class="traveler-remove-favorite" data-journal-action="favorite" data-journal-key="${escape(record.key)}" aria-pressed="true" aria-label="${escape(w.favorited+': '+record.title)}">${star(true)}</button>`:''}</li>`;
  }
  function renderJourneyRow(lang:Lang,route:JournalRoute){
    const w=JOURNAL_WORDS[lang],p=state.routeProgress(route);
    const next=p.complete?route.stops[0]:route.stops[p.resumeIndex];
    return `<article class="traveler-journey"><div class="traveler-journey-label">${icon('route')}<strong>${escape(route.title)}</strong>${p.complete?`<span>${check()} ${escape(w.finished)}</span>`:''}</div><div class="traveler-journey-progress"><span>${p.visited}/${p.total} ${escape(w.stops)}</span>${meter(p.visited,p.total,w.stops)}</div>${next?`<button type="button" data-journal-action="resume" data-journal-route="${escape(route.id)}"><span>${escape(p.complete?w.replay:w.resume)}${p.complete?'':`<small>${escape(next.title)}</small>`}</span>${icon(p.complete?'replay':'arrow')}</button>`:''}</article>`;
  }
  function renderPanel(lang:Lang,records:readonly JournalRecord[],routes:readonly JournalRoute[]){
    const w=JOURNAL_WORDS[lang],p=state.progress(records),visible=state.records(list,records),journeys=state.journeyRecords(routes);
    const counts={favorites:p.favorites,read:p.read,visited:state.records('visited',records).length};
    const empty=list==='favorites'?w.emptyFavorites:list==='read'?w.emptyRead:w.emptyVisited;
    return `<section class="traveler-panel"><div class="detail-head"><button class="back-link" type="button" data-journal-action="back">${icon('chevr')} ${escape(w.back)}</button><div class="small-label accent">${icon('book')} ${escape(w.kicker)}</div><h1>${escape(w.title)}</h1><p>${escape(w.intro)}</p></div><div class="traveler-overview"><div><span>${icon('location')}${escape(w.visitedTitle)}</span><strong>${p.visited} <small>${escape(w.of)} ${p.total}</small></strong>${meter(p.visited,p.total,w.visitedTitle)}</div><div><span>${icon('book')}${escape(w.readTitle)}</span><strong>${p.read} <small>${escape(w.of)} ${p.readTotal}</small></strong>${meter(p.read,p.readTotal,w.readTitle)}</div></div><div class="traveler-tab-list" role="group" aria-label="${escape(w.show)}">${(['favorites','read','visited'] as const).map(id=>`<button type="button" aria-pressed="${list===id}" data-journal-action="list" data-journal-list="${id}">${escape(w[id])}<span>${counts[id]}</span></button>`).join('')}</div>${visible.length?`<ul class="traveler-record-list">${visible.map((record,index)=>renderRecordRow(lang,record,index<6)).join('')}</ul>`:`<p class="traveler-empty">${escape(empty)}</p>`}<div class="section-heading"><span>${escape(w.journeyTitle)}</span><b>◆</b></div>${journeys.length?`<div class="traveler-journey-list">${journeys.map(route=>renderJourneyRow(lang,route)).join('')}</div>`:`<p class="traveler-empty">${escape(w.journeyEmpty)}</p>`}<button class="traveler-browse" type="button" data-journal-action="journeys">${icon('route')} <span>${escape(w.journeyList)}</span>${icon('arrow')}</button><p class="traveler-storage">${icon('lock')} ${escape(state.isPersisted()?w.storageNote:w.storageUnavailable)}</p></section>`;
  }
  function handleClick(ev:Event,cb:JournalCallbacks){
    const element=ev.target instanceof Element?ev.target.closest<HTMLElement>('[data-journal-action]'):null;
    if(!element)return false;
    const action=element.dataset.journalAction;
    if(action==='open'){cb.onJournal();return true}
    if(action==='back'){cb.onBack();return true}
    if(action==='journeys'){cb.onJourneys();return true}
    if(action==='resume'){
      const route=cb.routes.find(item=>item.id===element.dataset.journalRoute);
      if(route&&route.stops.length&&state.routeProgress(route).started){
        const p=state.routeProgress(route),stop=route.stops[p.complete?0:p.resumeIndex];
        if(stop)cb.onResume(route,stop.id);
      }
      return true;
    }
    if(action==='record'){
      const record=cb.records.find(item=>item.key===element.dataset.journalKey);
      if(record)cb.onOpen(record);return true;
    }
    const focus=typeof document!=='undefined'&&document.activeElement===element;
    if(action==='list'){
      const next=element.dataset.journalList;
      if(next==='favorites'||next==='read'||next==='visited'){list=next;cb.onChange()}
    }else if(action==='favorite'||action==='read'){
      const record=cb.records.find(item=>item.key===element.dataset.journalKey);
      if(record){if(action==='favorite')state.toggleFavorite(record.key);else state.toggleRead(record.key);cb.onChange()}
    }else return false;
    if(focus){
      const controls=Array.from(document.querySelectorAll<HTMLElement>('[data-journal-action]'));
      (controls.find(node=>node.dataset.journalAction===action&&node.dataset.journalKey===element.dataset.journalKey&&node.dataset.journalList===element.dataset.journalList)
        ??controls.find(node=>node.dataset.journalAction==='list'&&node.getAttribute('aria-pressed')==='true'))?.focus({preventScroll:true});
    }
    return true;
  }
  return {...state,renderTools,renderShortcut,renderPanel,handleClick};
}
