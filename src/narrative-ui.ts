import './narrative.css';
import {byId,src,titleFor,type Lang} from './data';
import {codexEntries} from './codex';
import {icon} from './ui-icons';
import {narrativeConversations,narrativeSpeakers,findDialogueNode,getAvailableChoices,applyDialogueChoice,type NarrativeConversation,type DialogueNode,type DialogueDiscovery} from './narrative-data';

const esc=(s:unknown)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const en={
  stories:'Stories',narrativeLabel:'NARRATIVE ATLAS',storiesTitle:'Voices of WEND',storiesIntro:'Meet the people behind the map. Follow a conversation, choose what to ask, and discover a wider world through the perspectives of its inhabitants.',
  dramatized:'Dramatized atlas conversation',notice:'Original dialogue inspired by established lore. The speakers are interpretive voices; your choices do not rewrite canon.',
  enter:'Enter conversation',resume:'Resume conversation',revisit:'Read again',notStarted:'Unread',inProgress:'In progress',finished:'Completed',spoiler:'Contains story spoilers',
  journey:'Conversation',journal:'Journal',close:'Return to atlas',choose:'Your response',discoveries:'Unlocked discoveries',places:'Map record',codex:'World codex',
  noDiscoveries:'No discoveries recorded yet. Continue the conversation.',yourChoice:'Your response',journalIntro:'Your trail through this dialogue is saved on this device. Other branches can be explored by beginning again.',
  reset:'Start again',resetAsk:'Erase this conversation’s local choices and start again?',confirmReset:'Confirm restart',cancel:'Cancel',end:'Conversation complete',endNote:'Your discoveries and responses have been saved in the journal. Return to the atlas or begin again to explore a different branch.',
  backToDialogue:'Back to dialogue',spoilerTitle:'This conversation contains spoilers',spoilerNotice:'Turn on story spoilers to reveal this conversation and its related discoveries.',
  revealSpoilers:'Reveal spoilers',unknownSpeaker:'An unnamed voice',narrator:'Narration',chapter:'Dialogue',entry:'Encounter',you:'You',relatedStory:'A voice from this place',readStory:'Open story',startStories:'Explore the stories',localSaved:'Progress saved locally',sessionOnly:'Progress retained for this session',unavailable:'This conversation is unavailable.',branch:'Branch',progress:'Progress',unlock:'Unlocked',
  keyboard:'Use the number keys to choose, or select a response.',related:'Related discoveries',journeyNote:'Fictional conversation · established geography and lore',
  storiesCompleted:'completed',flow:'Dialogue flow',flowNote:'Design explorer · not a native articy project',storyNoArt:'Illustrative scene',allStories:'All stories',journalEmpty:'No responses yet.',scene:'Scene',
};
const ru:typeof en={
  stories:'Истории',narrativeLabel:'НАРРАТИВНЫЙ АТЛАС',storiesTitle:'Голоса Вэнда',storiesIntro:'Познакомьтесь с теми, кто живет за пределами карты. Выбирайте, о чем спросить собеседника, и открывайте мир через его жителей.',
  dramatized:'Художественный диалог атласа',notice:'Авторский диалог на основе канонического лора. Герои бесед служат художественной интерпретацией; выборы не переписывают канон.',
  enter:'Начать беседу',resume:'Продолжить беседу',revisit:'Прочитать снова',notStarted:'Не прочитано',inProgress:'В процессе',finished:'Завершено',spoiler:'Содержит сюжетные спойлеры',
  journey:'Беседа',journal:'Журнал',close:'Вернуться к атласу',choose:'Ваш ответ',discoveries:'Открытые сведения',places:'Точка карты',codex:'Кодекс мира',
  noDiscoveries:'Пока нет записанных открытий. Продолжите беседу.',yourChoice:'Ваш ответ',journalIntro:'Ваш путь в этом диалоге сохраняется на этом устройстве. Другие ветви можно исследовать, начав заново.',
  reset:'Начать заново',resetAsk:'Удалить локальные решения этой беседы и начать заново?',confirmReset:'Подтвердить перезапуск',cancel:'Отмена',end:'Беседа завершена',endNote:'Открытия и ответы сохранены в журнале. Вернитесь в атлас или начните снова, чтобы исследовать другую ветвь.',
  backToDialogue:'К диалогу',spoilerTitle:'В этой беседе есть спойлеры',spoilerNotice:'Включите сюжетные спойлеры, чтобы открыть эту беседу и связанные с ней сведения.',
  revealSpoilers:'Разрешить спойлеры',unknownSpeaker:'Безымянный голос',narrator:'Повествование',chapter:'Диалог',entry:'Встреча',you:'Вы',relatedStory:'Голос этого места',readStory:'Открыть историю',startStories:'Открыть истории',localSaved:'Прогресс сохранен локально',sessionOnly:'Прогресс хранится в этой сессии',unavailable:'Эта беседа недоступна.',branch:'Ветвь',progress:'Прогресс',unlock:'Открыто',
  keyboard:'Выберите ответ мышью или клавишами с цифрами.',related:'Связанные открытия',journeyNote:'Вымышленный диалог · канонические география и лор',
  storiesCompleted:'завершено',flow:'Граф диалогов',flowNote:'Инструмент дизайна · не нативный проект articy',storyNoArt:'Художественная сцена',allStories:'Все истории',journalEmpty:'Ответов пока нет.',scene:'Сцена',
};
const uk:typeof en={
  stories:'Історії',narrativeLabel:'НАРАТИВНИЙ АТЛАС',storiesTitle:'Голоси Венду',storiesIntro:'Познайомтеся з тими, хто живе за межами мапи. Обирайте, про що запитати співрозмовника, і відкривайте світ через його мешканців.',
  dramatized:'Художній діалог атласу',notice:'Авторський діалог на основі канонічного лору. Герої бесід є художньою інтерпретацією; вибори не переписують канон.',
  enter:'Почати бесіду',resume:'Продовжити бесіду',revisit:'Прочитати знову',notStarted:'Не прочитано',inProgress:'У процесі',finished:'Завершено',spoiler:'Містить сюжетні спойлери',
  journey:'Бесіда',journal:'Журнал',close:'Повернутися до атласу',choose:'Ваша відповідь',discoveries:'Відкриті відомості',places:'Точка мапи',codex:'Кодекс світу',
  noDiscoveries:'Поки немає записаних відкриттів. Продовжіть бесіду.',yourChoice:'Ваша відповідь',journalIntro:'Ваш шлях у цьому діалозі зберігається на цьому пристрої. Інші гілки можна дослідити, почавши знову.',
  reset:'Почати спочатку',resetAsk:'Видалити локальні рішення цієї бесіди й почати спочатку?',confirmReset:'Підтвердити перезапуск',cancel:'Скасувати',end:'Бесіду завершено',endNote:'Відкриття й відповіді збережені в журналі. Поверніться до атласу або почніть знову, щоб дослідити іншу гілку.',
  backToDialogue:'До діалогу',spoilerTitle:'У цій бесіді є спойлери',spoilerNotice:'Увімкніть сюжетні спойлери, щоб відкрити цю бесіду та пов’язані з нею відомості.',
  revealSpoilers:'Дозволити спойлери',unknownSpeaker:'Безіменний голос',narrator:'Оповідь',chapter:'Діалог',entry:'Зустріч',you:'Ви',relatedStory:'Голос цього місця',readStory:'Відкрити історію',startStories:'Відкрити історії',localSaved:'Поступ збережено локально',sessionOnly:'Поступ зберігається в цій сесії',unavailable:'Ця бесіда недоступна.',branch:'Гілка',progress:'Поступ',unlock:'Відкрито',
  keyboard:'Оберіть відповідь мишею або клавішами з цифрами.',related:'Пов’язані відкриття',journeyNote:'Вигаданий діалог · канонічні географія та лор',
  storiesCompleted:'завершено',flow:'Граф діалогів',flowNote:'Інструмент дизайну · не нативний проєкт articy',storyNoArt:'Художня сцена',allStories:'Усі історії',journalEmpty:'Відповідей поки немає.',scene:'Сцена',
};
const dictionaries={en,ru,uk};
export const narrativePhrase=(lang:Lang,key:string)=>dictionaries[lang][key as keyof typeof en];
type Localized=Record<Lang,string>;
type Step={from:string;choice:string;to:string};
type Progress={nodeId:string;flags:string[];steps:Step[];discoveries:string[];complete:boolean};
type HistoryRecord={conversation:string;choices:string[]};
type NarrativeOptions={
  getLang:()=>Lang;
  getSpoilers:()=>boolean;
  setLanguage:(lang:Lang)=>void;
  revealSpoilers:()=>void;
  navigatePlace:(id:string)=>void;
  navigateCodex:(id:string)=>void;
  onOpen?:()=>void;
  onChange?:()=>void;
};
const KEY='wend-atlas-narrative-v1';
const failSafeArt='map/overview.webp';
const knownCodex=new Map(codexEntries.map(x=>[x.id,x]));
const conversationById=new Map(narrativeConversations.map(c=>[c.id,c]));
const loc=(map:Localized|undefined,lang:Lang,fallback='')=>map?.[lang]??map?.en??fallback;
const placeArt=(id:string)=>{const item=byId.get(id);return item?.art??item?.image??failSafeArt};
const portraitSrc=(speaker:string)=>'map/narrative/portraits/'+encodeURIComponent(speaker)+'.webp';
const isNarrator=(speaker:string)=>/^(narrator|narration|narrative|scene)$/i.test(speaker);
function opening(c:NarrativeConversation){return findDialogueNode(c,c.startNodeId)}
function updateDiscoveries(progress:Progress,node:DialogueNode){
  for(const d of node.discoveries??[]){if(!progress.discoveries.includes(d.id))progress.discoveries.push(d.id)}
}
function replay(conversation:NarrativeConversation,choiceIds:readonly string[]):Progress|undefined{
  let node=opening(conversation);if(!node)return;
  const result:Progress={nodeId:node.id,flags:[],steps:[],discoveries:[],complete:false};
  updateDiscoveries(result,node);
  const safe=choiceIds.slice(0,300);
  for(const choiceId of safe){
    const flags=new Set(result.flags),choice=getAvailableChoices(node,flags).find(c=>c.id===choiceId);
    if(!choice)break;
    const next=applyDialogueChoice(conversation,choice,flags);if(!next)break;
    result.steps.push({from:node.id,choice:choice.id,to:next.node.id});
    node=next.node;result.nodeId=node.id;result.flags=[...next.flags];updateDiscoveries(result,node);
  }
  result.complete=getAvailableChoices(node,new Set(result.flags)).length===0;
  return result;
}
function loadProgress():Map<string,Progress>{
  const result=new Map<string,Progress>();
  try{
    const raw=localStorage.getItem(KEY);if(!raw)return result;
    const state=JSON.parse(raw) as unknown;if(!Array.isArray(state))return result;
    for(const item of state as HistoryRecord[]){
      if(!item||typeof item.conversation!=='string'||!Array.isArray(item.choices)||!item.choices.every(v=>typeof v==='string'))continue;
      const conversation=conversationById.get(item.conversation);if(!conversation)continue;
      const progress=replay(conversation,item.choices);if(progress)result.set(conversation.id,progress);
    }
  }catch{/* Invalid/blocked browser storage falls back safely. */}
  return result;
}
const paragraphs=(s:string)=>s.split(/\n\s*\n|\n/).filter(x=>x.trim()).map(x=>'<p>'+esc(x)+'</p>').join('');
export function createNarrativeUI(options:NarrativeOptions){
  const progress=loadProgress();
  let active:NarrativeConversation|null=null;
  let showJournal=false;
  let resetConfirm=false;
  let storageAvailable=true;
  let lastFocused:HTMLElement|null=null;
  const dialog=document.createElement('dialog');dialog.className='nar-dialog';dialog.id='narrativeDialog';dialog.setAttribute('aria-labelledby','narrative-title');
  document.body.append(dialog);
  const lang=()=>options.getLang();
  const t=(key:keyof typeof en)=>dictionaries[lang()][key];
  const allowed=(c:NarrativeConversation)=>!c.spoiler||options.getSpoilers();
  const name=(id:string)=>loc(narrativeSpeakers[id as keyof typeof narrativeSpeakers],lang(),isNarrator(id)?t('narrator'):t('unknownSpeaker'));
  const localized=(v:Localized)=>loc(v,lang());
  const place=(id:string)=>{const e=byId.get(id);return e?titleFor(e,lang()):t('scene')};
  function save(){try{localStorage.setItem(KEY,JSON.stringify([...progress.entries()].map(([conversation,p])=>({conversation,choices:p.steps.map(step=>step.choice)}))))}catch{storageAvailable=false}}
  function discover(c:NarrativeConversation,p:Progress){
    const seen=new Set(p.discoveries),result=new Map<string,DialogueDiscovery>();
    for(const n of c.nodes){for(const d of n.discoveries??[]){if(seen.has(d.id))result.set(d.id,d)}}
    return [...result.values()];
  }
  function renderDiscoveryLink(id:string,type:'entry'|'codex'){
    if(type==='entry'){
      const e=byId.get(id);if(!e||e.spoiler==='high'&&!options.getSpoilers())return '';
      return '<button type="button" class="nar-discovery" data-nar-action="place" data-nar-target="'+esc(id)+'"><img src="'+esc(src(e.art??e.image))+'" loading="lazy" alt=""><span><small>'+esc(t('places'))+'</small><b>'+esc(titleFor(e,lang()))+'</b></span>'+icon('chevr')+'</button>';
    }
    const c=knownCodex.get(id);if(!c||c.spoiler&&!options.getSpoilers())return '';
    return '<button type="button" class="nar-discovery" data-nar-action="codex" data-nar-target="'+esc(id)+'"><img src="'+esc(src(c.art))+'" loading="lazy" alt=""><span><small>'+esc(t('codex'))+'</small><b>'+esc(localized(c.title))+'</b></span>'+icon('chevr')+'</button>';
  }
  function renderDiscoveries(c:NarrativeConversation,p:Progress){
    const found=discover(c,p);
    if(!found.length)return '';
    return '<section class="nar-discoveries"><h2>'+esc(t('discoveries'))+' · '+found.length+'</h2>'+found.map(d=>'<article class="nar-unlock"><strong>'+esc(localized(d.title))+'</strong><p>'+esc(localized(d.description))+'</p>'+[...new Set(d.entryIds)].map(id=>renderDiscoveryLink(id,'entry')).join('')+[...new Set(d.codexIds)].map(id=>renderDiscoveryLink(id,'codex')).join('')+'</article>').join('')+'</section>';
  }
  function renderJournal(c:NarrativeConversation,p:Progress){
    return '<div class="nar-chapter-label">'+esc(t('narrativeLabel'))+'</div><h1 id="narrative-title">'+esc(t('journal'))+'</h1><div class="nar-journal"><p class="nar-journal-note">'+esc(t('journalIntro'))+'</p><h2>'+esc(t('yourChoice'))+' · '+p.steps.length+'</h2>'+
      (p.steps.length?p.steps.map((step,i)=>{const n=findDialogueNode(c,step.from),choice=n?.choices.find(item=>item.id===step.choice);return '<div class="nar-journal-entry"><small>'+esc(t('branch'))+' '+(i+1)+' · '+esc(n?name(n.speaker):t('you'))+'</small><strong>'+esc(choice?localized(choice.label):'')+'</strong></div>'}).join(''):'<p class="nar-journal-note">'+esc(t('journalEmpty'))+'</p>')+
      (renderDiscoveries(c,p)||'<p class="nar-journal-note">'+esc(t('noDiscoveries'))+'</p>')+
      '<div class="nar-reset-row">'+(resetConfirm?'<span class="nar-reset-note">'+esc(t('resetAsk'))+'</span><button type="button" class="nar-quiet" data-nar-action="reset-confirm">'+esc(t('confirmReset'))+'</button><button type="button" class="nar-quiet" data-nar-action="reset-cancel">'+esc(t('cancel'))+'</button>':'<button type="button" class="nar-quiet" data-nar-action="reset">'+icon('replay')+esc(t('reset'))+'</button><button type="button" class="nar-primary" data-nar-action="dialogue">'+esc(t('backToDialogue'))+icon('arrow')+'</button>')+'</div></div>';
  }
  function renderDialogue(c:NarrativeConversation,p:Progress,node:DialogueNode){
    const available=getAvailableChoices(node,new Set(p.flags));
    const speaking=isNarrator(node.speaker)?t('narrator'):name(node.speaker);
    return '<div class="nar-chapter-label">'+esc(t('chapter'))+' · '+String(p.steps.length+1).padStart(2,'0')+'</div><h1 id="narrative-title">'+esc(localized(c.title))+'</h1><div class="nar-separator"></div><div class="nar-line '+(isNarrator(node.speaker)?'nar-narration':'')+'"><div class="nar-speaking">'+esc(speaking)+'</div>'+paragraphs(localized(node.body))+'</div>'+
      (available.length?'<div class="nar-choice-head">'+esc(t('choose'))+'</div><div class="nar-choices">'+available.map((choice,i)=>'<button type="button" class="nar-choice" data-nar-action="choice" data-nar-target="'+esc(choice.id)+'"><span class="nar-choice-number" aria-hidden="true">'+(i+1)+'</span><span class="nar-choice-text">'+esc(localized(choice.label))+'</span>'+icon('chevr')+'</button>').join('')+'</div><div class="nar-keyboard">'+esc(t('keyboard'))+'</div>':
      '<section class="nar-ending"><strong>'+esc(t('end'))+'</strong><p>'+esc(t('endNote'))+'</p><div class="nar-ending-actions"><button type="button" class="nar-primary" data-nar-action="journal">'+icon('book')+esc(t('journal'))+'</button><button type="button" class="nar-quiet" data-nar-action="close">'+icon('map')+esc(t('close'))+'</button></div></section>')+
      renderDiscoveries(c,p);
  }
  function render(preserveScroll=false){
    if(!active||!dialog.open)return;
    const c=active,p=progress.get(c.id)??replay(c,[]);
    const node=p&&findDialogueNode(c,p.nodeId);
    const unlocked=allowed(c);
    const previousTop=dialog.querySelector<HTMLElement>('.nar-content')?.scrollTop??0;
    const previousMobile=dialog.querySelector<HTMLElement>('.nar-view')?.scrollTop??0;
    const speaker=unlocked&&node?node.speaker:'narrator';
    const speakerName=name(speaker),portrait=!isNarrator(speaker)&&unlocked;
    dialog.innerHTML='<div class="nar-shell"><header class="nar-topbar"><span class="nar-brand">'+icon('scroll')+'<div><small>'+esc(t('narrativeLabel'))+'</small><b>'+esc(t('storiesTitle'))+'</b></div></span><div class="nar-topbar-actions">'+
      '<button type="button" class="nar-quiet" data-nar-action="dialogue" aria-pressed="'+String(!showJournal)+'" title="'+esc(t('journey'))+'" aria-label="'+esc(t('journey'))+'">'+icon('scroll')+'<span class="nar-action-label">'+esc(t('journey'))+'</span></button><button type="button" class="nar-quiet" data-nar-action="journal" aria-pressed="'+String(showJournal)+'" title="'+esc(t('journal'))+'" aria-label="'+esc(t('journal'))+'" '+(!unlocked?'disabled':'')+'>'+icon('book')+'<span class="nar-action-label">'+esc(t('journal'))+'</span></button>'+
      '<div class="nar-langs" role="group" aria-label="Language">'+(['en','uk','ru'] as const).map(l=>'<button type="button" class="nar-lang" data-nar-action="lang" data-nar-target="'+l+'" aria-pressed="'+String(l===lang())+'">'+l.toUpperCase()+'</button>').join('')+'</div><button type="button" data-nar-action="close" class="nar-close" title="'+esc(t('close'))+'" aria-label="'+esc(t('close'))+'">'+icon('cross')+'</button></div></header>'+
      '<main class="nar-view"><div class="nar-image-area"><img class="nar-location-art" alt="" src="'+esc(src(unlocked?placeArt(c.locationId):failSafeArt))+'"><div class="nar-location-tag">'+icon('location')+esc(unlocked?place(c.locationId):t('stories'))+'</div><figure class="nar-portrait '+(!portrait?'is-anonymous':'')+'">'+(portrait?'<img class="nar-portrait-image" src="'+esc(src(portraitSrc(speaker)))+'" alt="'+esc(speakerName)+'">':'')+'<figcaption><strong>'+esc(speakerName)+'</strong></figcaption></figure></div><section class="nar-content" tabindex="-1">'+(!unlocked?'<div class="nar-chapter-label">'+esc(t('narrativeLabel'))+'</div><h1 id="narrative-title">'+esc(t('spoilerTitle'))+'</h1><div class="nar-locked"><p>'+esc(t('spoilerNotice'))+'</p><button class="nar-primary" type="button" data-nar-action="reveal">'+esc(t('revealSpoilers'))+'</button></div>':p&&node?(showJournal?renderJournal(c,p):renderDialogue(c,p,node)):'<h1 id="narrative-title">'+esc(t('unavailable'))+'</h1>')+'</section></main><footer class="nar-footer"><span></span><span>'+esc(unlocked&&p?t(storageAvailable?'localSaved':'sessionOnly'):t('storyNoArt'))+'</span></footer><span role="status" class="nar-sr" id="nar-announcement"></span></div>';
    const portraitImg=dialog.querySelector<HTMLImageElement>('.nar-portrait-image');
    if(portraitImg){const error=()=>{portraitImg.parentElement?.classList.add('is-anonymous');portraitImg.remove()};portraitImg.addEventListener('error',error,{once:true});if(portraitImg.complete&&!portraitImg.naturalWidth)error()}
    const content=dialog.querySelector<HTMLElement>('.nar-content'),mobile=dialog.querySelector<HTMLElement>('.nar-view');
    if(preserveScroll){if(content)content.scrollTop=previousTop;if(mobile)mobile.scrollTop=previousMobile;}
    content?.focus({preventScroll:true});
  }
  function open(id:string){
    const c=conversationById.get(id);if(!c)return;
    active=c;showJournal=false;resetConfirm=false;
    if(allowed(c)&&!progress.has(c.id)){const initial=replay(c,[]);if(initial){progress.set(c.id,initial);save()}}
    if(!dialog.open){lastFocused=document.activeElement as HTMLElement;options.onOpen?.();dialog.showModal()}
    render();dialog.querySelector<HTMLElement>('.nar-content')?.focus({preventScroll:true})
  }
  function close(){if(dialog.open)dialog.close()}
  function choose(id:string){
    if(!active||!allowed(active)||showJournal)return;
    const c=active,p=progress.get(c.id);if(!p||p.complete)return;
    const node=findDialogueNode(c,p.nodeId),flags=new Set(p.flags);if(!node)return;
    const choice=getAvailableChoices(node,flags).find(v=>v.id===id);if(!choice)return;
    const next=applyDialogueChoice(c,choice,flags);if(!next)return;
    p.steps.push({from:node.id,choice:choice.id,to:next.node.id});p.nodeId=next.node.id;p.flags=[...next.flags];updateDiscoveries(p,next.node);
    p.complete=getAvailableChoices(next.node,new Set(p.flags)).length===0;
    save();render();options.onChange?.();
    const status=dialog.querySelector('#nar-announcement');if(status)status.textContent=p.complete?t('end'):t('chapter')+' '+(p.steps.length+1);
    dialog.querySelector<HTMLElement>('.nar-content')?.focus({preventScroll:true});
  }
  function restart(){
    if(!active||!allowed(active))return;
    const initial=replay(active,[]);if(!initial)return;
    progress.set(active.id,initial);showJournal=false;resetConfirm=false;save();render();options.onChange?.();
  }
  dialog.addEventListener('close',()=>{const openedId=active?.id;dialog.innerHTML='';active=null;showJournal=false;resetConfirm=false;const restore=lastFocused;lastFocused=null;options.onChange?.();if(restore?.isConnected)restore.focus({preventScroll:true});else if(openedId)document.querySelector<HTMLElement>('[data-narrative-open="'+CSS.escape(openedId)+'"]')?.focus({preventScroll:true})});
  dialog.addEventListener('click',ev=>{
    const button=(ev.target as HTMLElement).closest<HTMLElement>('[data-nar-action]');if(!button)return;
    const action=button.dataset.narAction,target=button.dataset.narTarget??'';
    if(action==='close')close();
    else if(action==='choice')choose(target);
    else if(action==='dialogue'){showJournal=false;resetConfirm=false;render()}
    else if(action==='journal'&&active&&allowed(active)){showJournal=true;resetConfirm=false;render()}
    else if(action==='lang'&&(['en','ru','uk'] as string[]).includes(target)){options.setLanguage(target as Lang);render(true)}
    else if(action==='reset'){resetConfirm=true;render(true)}
    else if(action==='reset-cancel'){resetConfirm=false;render(true)}
    else if(action==='reset-confirm'&&resetConfirm)restart();
    else if(action==='reveal'&&active){const c=active;options.revealSpoilers();open(c.id)}
    else if((action==='place'||action==='codex')&&active&&allowed(active)){
      const p=progress.get(active.id);if(!p)return;
      const found=discover(active,p);
      if(action==='place'&&found.some(d=>d.entryIds.includes(target))){const item=byId.get(target);if(item&&(item.spoiler!=='high'||options.getSpoilers())){close();options.navigatePlace(target)}}
      else if(action==='codex'&&found.some(d=>d.codexIds.includes(target))){const item=knownCodex.get(target);if(item&&(!item.spoiler||options.getSpoilers())){close();options.navigateCodex(target)}}
    }
  });
  dialog.addEventListener('keydown',ev=>{
    if(!active||showJournal||!dialog.open||ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||!/^\d$/.test(ev.key))return;
    const index=Number(ev.key)-1;
    const choices=dialog.querySelectorAll<HTMLButtonElement>('.nar-choice');if(index>=0&&index<choices.length){ev.preventDefault();ev.stopPropagation();choices[index].click()}
  });
  const status=(c:NarrativeConversation)=>!allowed(c)?t('spoiler'):progress.get(c.id)?.complete?t('finished'):progress.has(c.id)?t('inProgress'):t('notStarted');
  function renderIndex(){
    const unlocked=narrativeConversations.filter(allowed);const n=unlocked.filter(c=>progress.get(c.id)?.complete).length;
    return '<div class="index-head"><div class="small-label accent">'+icon('scroll')+' '+esc(t('narrativeLabel'))+'</div><h1>'+esc(t('storiesTitle'))+'</h1><p class="nar-index-intro">'+esc(t('storiesIntro'))+'</p></div><div class="nar-index-meta">'+n+' / '+unlocked.length+' '+esc(t('storiesCompleted'))+'</div><div class="nar-flow-note"><a target="_blank" rel="noopener" href="'+esc(src('flow/'))+'">'+icon('route')+esc(t('flow'))+icon('arrow')+'</a><small>'+esc(t('flowNote'))+'</small></div><div class="nar-index">'+narrativeConversations.map(c=>{
      const can=allowed(c),p=progress.get(c.id),label=!can?t('spoiler'):p?.complete?t('revisit'):p?t('resume'):t('enter');
      return '<button class="nar-story-card" type="button" data-narrative-open="'+esc(c.id)+'"><img src="'+esc(src(can?placeArt(c.locationId):failSafeArt))+'" alt="" loading="lazy"><span class="nar-story-content"><small>'+esc(can?place(c.locationId):t('spoiler'))+'</small><strong>'+esc(can?localized(c.title):t('spoilerTitle'))+'</strong><p>'+esc(can?localized(c.description):t('spoilerNotice'))+'</p><span class="nar-card-bottom"><span>'+esc(label)+'</span><span class="nar-chip">'+esc(status(c))+'</span>'+icon('chevr')+'</span></span></button>'
    }).join('')+'</div><details class="nar-index-disclaimer"><summary>'+esc(({en:'About the stories',ru:'\u041e \u0431\u0435\u0441\u0435\u0434\u0430\u0445',uk:'\u041f\u0440\u043e \u0431\u0435\u0441\u0456\u0434\u0438'})[lang()])+'</summary><p>'+esc(t('notice'))+'</p></details>';
  }
  function renderPlaceLinks(id:string){
    const matches=narrativeConversations.filter(c=>allowed(c)&&(c.locationId===id||c.relatedEntryIds.includes(id)));
    if(!matches.length)return '';
    return '<section class="nar-place-links"><div class="section-heading"><span>'+esc(t('relatedStory'))+'</span><b>◆</b></div>'+matches.map(c=>'<button type="button" class="nar-place-cta" data-narrative-open="'+esc(c.id)+'">'+icon('scroll')+'<span><small>'+esc(t('readStory'))+'</small><b>'+esc(localized(c.title))+'</b></span>'+icon('chevr')+'</button>').join('')+'</section>';
  }
  function renderCodexLinks(id:string){
    const matches=narrativeConversations.filter(c=>allowed(c)&&c.relatedCodexIds.includes(id));
    if(!matches.length)return '';
    return '<section class="nar-place-links"><div class="section-heading"><span>'+esc(t('relatedStory'))+'</span><b>◆</b></div>'+matches.map(c=>'<button type="button" class="nar-place-cta" data-narrative-open="'+esc(c.id)+'">'+icon('scroll')+'<span><small>'+esc(t('readStory'))+'</small><b>'+esc(localized(c.title))+'</b></span>'+icon('chevr')+'</button>').join('')+'</section>';
  }
  function renderWelcomeButton(){return '<button type="button" class="nar-index-cta" data-action="stories">'+icon('scroll')+'<span><b>'+esc(t('storiesTitle'))+'</b><small>'+esc(t('startStories'))+'</small></span>'+icon('arrow')+'</button>'}
  function refresh(){if(dialog.open)render(true)}
  return {open,close,refresh,renderIndex,renderPlaceLinks,renderCodexLinks,renderWelcomeButton,isOpen:()=>dialog.open};
}
