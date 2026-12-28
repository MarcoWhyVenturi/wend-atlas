import {createDraftEditor,draftWords,normalizeImportedDraft} from './draft-editor.js';
const q=s=>document.querySelector(s);
const copy={
 en:{sampleDraft:'Download a sample local draft',fit:'Fit graph',zoomOut:'Zoom out',zoomIn:'Zoom in',return:'Back to the living atlas',workshop:'NARRATIVE WORKSHOP',title:'Dialogue Flow Explorer',authored:'AUTHORED CONVERSATIONS',library:'Story library',spoilers:'Reveal story spoilers',json:'Export JSON',csv:'Export CSV',provenance:'Articy:draft-inspired flow design. Neutral, portable data, not a native .articy project.',graph:'BRANCHING GRAPH',current:'Current',visited:'Visited',conditional:'Condition',graphHint:'Select a node to inspect authored text; play through choices in the simulator to see the actual reachable path.',simulator:'PLAYABLE PREVIEW',footer:'WEND · Authored world, interpretive dialogue',search:'Find a conversation',stories:'stories',nodes:'nodes',findings:'discoveries',terminal:'Ending',fork:'Branch',open:'Entry',continuation:'Dialogue',flag:'Flag',locked:'Requires another choice',choice:'Choose a reply',restart:'Restart conversation',completed:'Conversation complete',inspected:'INSPECTED NODE',journal:'DISCOVERY JOURNAL',nothing:'No discoveries in this playthrough yet.',flags:'Conditions met',noFlags:'None yet',link:'Related map entries',sp:'Spoiler',dramatic:'Fictional editorial dialogue; established lore, interpretive voices.',loading:'Reading dialogue graph…',error:'The dialogue graph could not be loaded.',empty:'No matching stories.',condition:'IF',grant:'SETS',inspectHint:'Select any node in the graph to examine its content.'},
 ru:{sampleDraft:'Скачать пример локального черновика',fit:'Весь граф',zoomOut:'Отдалить',zoomIn:'Приблизить',return:'К живому атласу',workshop:'НАРРАТИВНАЯ МАСТЕРСКАЯ',title:'Граф диалогов',authored:'АВТОРСКИЕ ДИАЛОГИ',library:'Библиотека историй',spoilers:'Показать сюжетные спойлеры',json:'Экспорт JSON',csv:'Экспорт CSV',provenance:'Графы в духе articy:draft. Открытый переносимый формат, не нативный проект .articy.',graph:'ГРАФ ВЕТВЛЕНИЙ',current:'Текущий узел',visited:'Посещен',conditional:'Условие',graphHint:'Выберите узел, чтобы прочитать авторский текст. Симулятор покажет путь, который действительно открывают ваши ответы.',simulator:'ИГРОВАЯ СИМУЛЯЦИЯ',footer:'ВЭНД · Авторский мир, интерпретация диалогов',search:'Найти историю',stories:'историй',nodes:'узлов',findings:'открытий',terminal:'Финал',fork:'Выбор',open:'Начало',continuation:'Диалог',flag:'Флаг',locked:'Нужен другой выбор',choice:'Выберите ответ',restart:'Начать беседу заново',completed:'Беседа завершена',inspected:'ВЫБРАННЫЙ УЗЕЛ',journal:'ЖУРНАЛ ОТКРЫТИЙ',nothing:'В этой беседе пока нет открытий.',flags:'Выполненные условия',noFlags:'Пока нет',link:'Связанные места',sp:'Спойлер',dramatic:'Вымышленные голоса проводников. Подтвержденный лор, художественная интерпретация.',loading:'Загружаем граф диалогов…',error:'Не удалось загрузить граф.',empty:'Ничего не найдено.',condition:'ЕСЛИ',grant:'УСТАНАВЛИВАЕТ',inspectHint:'Выберите любой узел на графе, чтобы увидеть его содержимое.'},
 uk:{sampleDraft:'Завантажити приклад локальної чернетки',fit:'Увесь граф',zoomOut:'Віддалити',zoomIn:'Наблизити',return:'До живого атласу',workshop:'НАРАТИВНА МАЙСТЕРНЯ',title:'Граф діалогів',authored:'АВТОРСЬКІ ДІАЛОГИ',library:'Бібліотека історій',spoilers:'Показати сюжетні спойлери',json:'Експорт JSON',csv:'Експорт CSV',provenance:'Графи в дусі articy:draft. Відкритий переносимий формат, не нативний проєкт .articy.',graph:'ГРАФ РОЗГАЛУЖЕНЬ',current:'Поточний вузол',visited:'Відвідано',conditional:'Умова',graphHint:'Оберіть вузол, щоб прочитати авторський текст. Симулятор покаже шлях, який справді відкривають ваші відповіді.',simulator:'ІГРОВА СИМУЛЯЦІЯ',footer:'ВЕНД · Авторський світ, інтерпретація діалогів',search:'Знайти історію',stories:'історій',nodes:'вузлів',findings:'відкриттів',terminal:'Фінал',fork:'Вибір',open:'Початок',continuation:'Діалог',flag:'Прапорець',locked:'Потрібен інший вибір',choice:'Оберіть відповідь',restart:'Почати розмову заново',completed:'Розмову завершено',inspected:'ОБРАНИЙ ВУЗОЛ',journal:'ЖУРНАЛ ВІДКРИТТІВ',nothing:'У цій розмові ще немає відкриттів.',flags:'Виконані умови',noFlags:'Поки немає',link:'Пов’язані місця',sp:'Спойлер',dramatic:'Вигадані голоси провідників. Підтверджений лор, художня інтерпретація.',loading:'Завантажуємо граф діалогів…',error:'Не вдалося завантажити граф.',empty:'Нічого не знайдено.',condition:'ЯКЩО',grant:'ВСТАНОВЛЮЄ',inspectHint:'Оберіть будь-який вузол на графі, щоб побачити його вміст.'}
}
const qaCopy={
 en:{matrixExport:'QA paths CSV',qaMatrix:'Playable test paths',paths:'paths',endings:'endings',qaMeaning:'Run a complete valid sequence to inspect its ending, flags and discoveries. These are derived from the authored graph.',steps:'choices',conditions:'flags',qaLimit:'An exploration limit was reached; additional loops are not shown.',trail:'Playthrough trail',undo:'Undo last choice',trailEmpty:'Make a choice to start the trail.'},
 ru:{matrixExport:'CSV тестовых путей',qaMatrix:'Проверяемые пути',paths:'путей',endings:'финалов',qaMeaning:'Запустите полный допустимый путь и проверьте его финал, флаги и открытия. Все варианты выведены из авторского графа.',steps:'выборов',conditions:'флагов',qaLimit:'Достигнут предел исследования; дополнительные циклы не показаны.',trail:'Путь прохождения',undo:'Отменить последний выбор',trailEmpty:'Сделайте выбор, чтобы начать путь.'},
 uk:{matrixExport:'CSV тестових шляхів',qaMatrix:'Шляхи для перевірки',paths:'шляхів',endings:'фіналів',qaMeaning:'Запустіть повний допустимий шлях і перевірте фінал, прапорці та відкриття. Усі варіанти виведено з авторського графа.',steps:'виборів',conditions:'прапорців',qaLimit:'Досягнуто межі дослідження; додаткові цикли не показано.',trail:'Шлях проходження',undo:'Скасувати останній вибір',trailEmpty:'Зробіть вибір, щоб почати шлях.'}
}
let lang='en';try{const chosen=localStorage.getItem('wend-atlas-language');if(copy[chosen])lang=chosen}catch{}
const query=new URLSearchParams(location.search);if(copy[query.get('lang')])lang=query.get('lang');
let graph=null,authoredGraph=null,story=null,node=null,inspection=null,visited=new Set,flags=new Set,path=new Set,discoveries=new Map
const drafts=new Map();
let graphWidth=720,graphHeight=615,graphScale=1,fitActive=matchMedia('(max-width:760px)').matches,casePanelOpen=false,history=[]
const t=k=>copy[lang][k]??qaCopy[lang][k]??k
const local=x=>x?.[lang]??x?.en??''
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const slug=s=>String(s).toLocaleLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
const safeStory=s=>!s.spoiler||q('#spoilers').checked
const draftEditor=createDraftEditor({getLang:()=>lang,getSpeakers:()=>graph.speakers,onApply:(next,selected)=>{
 drafts.set(next.id,next);graph.conversations=graph.conversations.map(s=>s.id===next.id?next:s);
 fitActive=true;resetStory(next);inspection=selected;renderStory();q('#status').textContent=draftWords[lang].applied;
}});
function renderDraftCommands(){
 const w=draftWords[lang],active=!!story&&drafts.has(story.id),bar=q('#draftCommands');
 bar.classList.toggle('is-draft',active);q('#draftStatus').textContent=active?w.active:w.inactive;
 q('#openDraft').textContent=w.edit;q('#importDraft').textContent=w.import;q('#downloadDraft').textContent=w.export;q('#discardDraft').textContent=w.reset;
 q('#downloadDraft').hidden=!active;q('#discardDraft').hidden=!active;q('#openDraft').disabled=!story;q('#importDraft').disabled=!authoredGraph;
}
function discardDraft(){
 if(!story||!drafts.has(story.id))return;
 const original=structuredClone(authoredGraph.conversations.find(s=>s.id===story.id));
 drafts.delete(story.id);graph.conversations=graph.conversations.map(s=>s.id===original.id?original:s);
 resetStory(original);q('#status').textContent=draftWords[lang].discarded;
}
function exportDraft(){
 if(!story||!drafts.has(story.id))return;const {cases,truncated}=enumerateCases(story);
 const data={format:'WEND-local-dialogue-draft',version:1,provenance:draftWords.en.draftOnly,locales:authoredGraph.locales,speakers:authoredGraph.speakers,conversation:story,qa:{cases,truncated}};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'wend-'+story.id+'-LOCAL-DRAFT.json');
}

async function importDraft(file){
 if(!file||!authoredGraph)return;
 const w=draftWords[lang];
 if(file.size>4*1024*1024){q('#status').textContent=w.importSize;return}
 try{
  const next=normalizeImportedDraft(JSON.parse(await file.text()),authoredGraph);
  if(!safeStory(next)){q('#status').textContent=w.importSpoiler;return}
  draftEditor.open(next,next.startNodeId);q('#status').textContent=w.importReady;
 }catch{q('#status').textContent=w.importInvalid}
}
q('#draftFile').addEventListener('change',e=>{const input=e.target,file=input.files?.[0];input.value='';void importDraft(file)});

const requirements=c=>[...(c.requiresFlag?[c.requiresFlag]:[]),...(c.requiresFlags??[])]
const unlocked=c=>requirements(c).every(f=>flags.has(f))
function resetStory(s){q('#graphScroll').scrollTop=0;story=s;node=s.nodes.find(n=>n.id===s.startNodeId);inspection=null;visited=new Set([node.id]);flags=new Set;path=new Set;discoveries=new Map;history=[];collect(node);renderStory()}
function collect(n){for(const d of n.discoveries??[])discoveries.set(d.id,d)}
function locale(){
 document.documentElement.lang=lang;const brand=({en:'WEND',ru:'ВЭНД',uk:'ВЕНД'})[lang];document.title=brand+' — '+t('title');q('.brand strong').textContent=brand
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t))
 document.querySelectorAll('[data-lang]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.lang===lang)))
 q('#search').placeholder=t('search');q('#search').setAttribute('aria-label',t('search'));for(const [action,key] of [['out','zoomOut'],['in','zoomIn']]){const b=q('[data-graph-zoom='+action+']');b.title=t(key);b.setAttribute('aria-label',t(key))}
 renderDraftCommands();if(graph){renderList();if(story)renderStory()}
}
function renderList(){
 const term=slug(q('#search').value.trim())
 const visible=graph.conversations.filter(s=>safeStory(s)&&(!term||slug(local(s.title)+' '+local(s.description)).includes(term)))
 const active=graph.conversations.filter(s=>safeStory(s)),count=active.reduce((n,s)=>n+s.nodes.length,0),find=active.reduce((n,s)=>n+s.nodes.reduce((k,x)=>k+(x.discoveries?.length??0),0),0)
 q('#totals').innerHTML=[[active.length,t('stories')],[count,t('nodes')],[find,t('findings')]].map(([n,label])=>'<span><strong>'+n+'</strong><small>'+esc(label)+'</small></span>').join('')
 q('#conversationList').innerHTML=visible.map(s=>'<button type="button" data-story="'+esc(s.id)+'" aria-pressed="'+String(s===story)+'"><strong>'+esc(local(s.title))+'</strong><small>'+s.nodes.length+' '+t('nodes')+(s.spoiler?' · '+t('sp'):'')+'</small></button>').join('')||'<p class="placeholder">'+t('empty')+'</p>'
}
function positionGraph(){
 const byId=new Map(story.nodes.map(n=>[n.id,n])),incoming=new Map(story.nodes.map(n=>[n.id,0]))
 for(const n of story.nodes)for(const c of n.choices)incoming.set(c.next,(incoming.get(c.next)??0)+1)
 const ranks=new Map([[story.startNodeId,0]]),queue=story.nodes.filter(n=>incoming.get(n.id)===0).map(n=>n.id)
 while(queue.length){const id=queue.shift(),n=byId.get(id),rank=ranks.get(id)??0;for(const c of n.choices){ranks.set(c.next,Math.max(ranks.get(c.next)??0,rank+1));incoming.set(c.next,incoming.get(c.next)-1);if(incoming.get(c.next)===0)queue.push(c.next)}}
 const rows=new Map
 for(const n of story.nodes){const rank=ranks.get(n.id)??0;if(!rows.has(rank))rows.set(rank,[]);rows.get(rank).push(n)}
 const coords=new Map,padding=58,interior=Math.max(660,Math.max(...[...rows.values()].map(x=>x.length))*294),width=interior+2*padding
 for(const [rank,list]of rows)list.forEach((n,i)=>{const x=padding+(interior/list.length)*(i+.5)-129,y=16+rank*152;coords.set(n.id,{x,y,rank})})
 const height=Math.max(615,16+Math.max(...ranks.values())*152+120+18)
 graphWidth=width;graphHeight=height;q('#graphCanvas').style.width=width+'px';q('#graphCanvas').style.height=height+'px';q('#wires').setAttribute('viewBox','0 0 '+width+' '+height);applyGraphScale()
 return coords
}
function applyGraphScale(){
 const canvas=q('#graphCanvas'),scroller=q('#graphScroll'),sizer=q('#graphSizer')
 if(fitActive){const maxH=parseFloat(getComputedStyle(scroller).maxHeight)||window.innerHeight*.62;graphScale=Math.max(.28,Math.min(1,(scroller.clientWidth-8)/graphWidth,(maxH-10)/graphHeight))}
 canvas.style.transform='scale('+graphScale+')';sizer.style.width=Math.ceil(graphWidth*graphScale)+'px';sizer.style.height=Math.ceil(graphHeight*graphScale)+'px';q('#graphZoom').textContent=Math.round(graphScale*100)+'%'
}
function setGraphZoom(action){if(action==='fit')fitActive=true;else{fitActive=false;graphScale=action==='reset'?1:Math.max(.35,Math.min(1.7,graphScale*(action==='in'?1.18:1/1.18)))}applyGraphScale()}
window.addEventListener('resize',()=>{if(fitActive)applyGraphScale()})
function renderGraph(){
 const coords=positionGraph()
 let edges='<defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0L6 3.5L0 7Z" fill="#a99770"/></marker></defs>'
 const incomingPorts=new Map
 for(const n of story.nodes)for(const c of n.choices){
   const ports=incomingPorts.get(c.next)??[];ports.push(n.id+':'+c.id);incomingPorts.set(c.next,ports)
 }
 let leftLane=0,rightLane=0
 for(const n of story.nodes){
   const a=coords.get(n.id)
   for(const [i,c] of n.choices.entries()){
     const b=coords.get(c.next);if(!a||!b)continue
     const key=n.id+':'+c.id,ports=incomingPorts.get(c.next)??[key],ix=ports.indexOf(key)
     const sx=a.x+129+(i-(n.choices.length-1)/2)*Math.min(38,100/Math.max(1,n.choices.length-1)),sy=a.y+120
     const tx=b.x+129+(ix-(ports.length-1)/2)*Math.min(36,96/Math.max(1,ports.length-1)),ty=b.y,mid=(sy+ty)/2
     let route,labelX,labelY
     if(b.rank-a.rank>1){
       const left=tx<=sx,lane=left?12+(leftLane++%5)*8:graphWidth-12-(rightLane++%5)*8,top=sy+14,bottom=ty-16
       // Long edges use a dedicated side lane, not the interiors of
       // intermediate story cards. Ports and rounded turns stay legible.
       route='M '+sx+' '+sy+' Q '+sx+' '+top+' '+(sx+(lane-sx)*.20)+' '+top+' L '+(left?lane+8:lane-8)+' '+top+' Q '+lane+' '+top+' '+lane+' '+(top+8)+' L '+lane+' '+(bottom-8)+' Q '+lane+' '+bottom+' '+(left?lane+8:lane-8)+' '+bottom+' L '+tx+' '+bottom+' Q '+tx+' '+bottom+' '+tx+' '+(ty-3)
       labelX=left?Math.max(7,lane-4):Math.min(graphWidth-47,lane-29);labelY=top+25
     }else{
       route='M '+sx+' '+sy+' C '+sx+' '+mid+' '+tx+' '+mid+' '+tx+' '+(ty-3)
       labelX=sx+(tx-sx)*.60+5;labelY=mid-2
     }
     edges+='<path class="edge'+(requirements(c).length?' conditional':'')+(path.has(key)?' followed':'')+'" d="'+route+'"/>'
     if(requirements(c).length||c.grantsFlag)edges+='<text class="edge-label" x="'+labelX+'" y="'+labelY+'">'+(requirements(c).length?t('condition')+(requirements(c).length>1?' '+requirements(c).length:''):t('grant'))+'</text>'
   }
 }
 q('#wires').innerHTML=edges
 q('#nodes').innerHTML=story.nodes.map(n=>{const p=coords.get(n.id);const kind=n.id===story.startNodeId?'open':n.choices.length===0?'terminal':n.choices.length>1?'fork':'continuation';const discoveries=(n.discoveries??[]).map(d=>local(d.title)).join(' · ')
 return '<button class="graph-node '+kind+(n.id===node.id?' current':visited.has(n.id)?' visited':'')+(inspection===n.id?' inspected':'')+'" type="button" data-node="'+esc(n.id)+'" style="left:'+p.x+'px;top:'+p.y+'px"><span class="node-label"><span>'+esc(t(kind))+'</span><span>'+esc(n.id)+'</span></span><strong>'+esc(local(graph.speakers[n.speaker]))+'</strong><span class="node-body">'+esc(local(n.body))+'</span>'+(discoveries?'<span class="node-discovery">◆ '+esc(discoveries)+'</span>':'')+'</button>'}).join('')
}
function renderSim(){
 const portrait='../map/narrative/portraits/'+encodeURIComponent(node.speaker)+'.webp';
 q('#simulation').innerHTML='<img class="portrait" src="'+portrait+'" alt="'+esc(local(graph.speakers[node.speaker]))+'"><div class="speaker">'+esc(local(graph.speakers[node.speaker]))+'</div><p class="dialogue-body">'+esc(local(node.body))+'</p><div class="label">'+t(node.choices.length?'choice':'completed')+'</div><div class="choice-list">'+node.choices.map((c,i)=>{const ok=unlocked(c);return '<button type="button" data-choice="'+esc(c.id)+'" '+(!ok?'disabled':'')+'><span class="flow-choice-number" aria-hidden="true">'+(i+1)+'</span><span class="flow-choice-content">'+esc(local(c.label))+(requirements(c).length?'<small>◇ '+esc(ok?t('conditional'):t('locked'))+'</small>':'')+'</span></button>'}).join('')+'</div><button class="restart" type="button" data-restart>'+t('restart')+'</button>';
 const img=q('#simulation .portrait');img.addEventListener('error',()=>img.hidden=true,{once:true});
 q('#inspected').innerHTML='<section class="sim-block"><div class="label">'+t('inspected')+'</div>'+(inspection?(()=>{
   const n=story.nodes.find(x=>x.id===inspection);return '<h3>'+esc(n.id)+' · '+esc(local(graph.speakers[n.speaker]))+'</h3><p>'+esc(local(n.body))+'</p>'+n.choices.map(c=>'<p>↳ '+esc(local(c.label))+' → <code>'+esc(c.next)+'</code>'+(requirements(c).length?' · '+esc(t('condition')+' '+requirements(c).join(' + ')):'')+(c.grantsFlag?' · '+esc(t('grant')+' '+c.grantsFlag):'')+'</p>').join('')
 })():'<p>'+t('inspectHint')+'</p>')+'</section>'
 q('#discoveries').innerHTML='<section class="sim-block"><h3>'+t('journal')+' · '+discoveries.size+'</h3>'+(discoveries.size?'<ul>'+[...discoveries.values()].map(d=>'<li>'+esc(local(d.title))+'<small>'+esc(local(d.description))+'</small></li>').join('')+'</ul>':'<p>'+t('nothing')+'</p>')+'<h3>'+t('flags')+'</h3>'+(flags.size?[...flags].map(f=>'<span class="flag">'+esc(f)+'</span>').join(''):'<p>'+t('noFlags')+'</p>')+'<p class="footnote">'+t('dramatic')+'</p></section>'
 q('#status').textContent=story.id+' · '+node.id
}
function renderStory(){q('#graphTitle').textContent=local(story.title);q('#graphSummary').textContent=local(story.description);renderList();renderGraph();renderSim();renderCases();renderDraftCommands()}
function choice(id){const c=node.choices.find(x=>x.id===id);if(!c||!unlocked(c))return;history.push({node:node.id,choice:id});path.add(node.id+':'+id);if(c.grantsFlag)flags.add(c.grantsFlag);node=story.nodes.find(n=>n.id===c.next);visited.add(node.id);collect(node);inspection=null;renderStory()}
// A real test matrix is derived from the same node/flag rules as the simulator.
// Each row is a complete, playable sequence rather than an invented edge.
function enumerateCases(s){
 const cases=[],byId=new Map(s.nodes.map(n=>[n.id,n]));let truncated=false
 function walk(id,held,steps,found,trail){
   if(steps.length>s.nodes.length*3||cases.length>=512){truncated=true;return}
   const n=byId.get(id);if(!n){truncated=true;return}
   const discoveriesForPath=new Set(found);for(const d of n.discoveries??[])discoveriesForPath.add(d.id)
   const stamp=id+'|'+[...held].sort().join(',')
   if(trail.has(stamp)){truncated=true;return}
   if(!n.choices.length){cases.push({ending:id,steps:[...steps],flags:[...held].sort(),discoveries:[...discoveriesForPath].sort()});return}
   const nextTrail=new Set(trail);nextTrail.add(stamp)
   for(const c of n.choices){
     if(!requirements(c).every(f=>held.has(f)))continue
     const nextFlags=new Set(held);if(c.grantsFlag)nextFlags.add(c.grantsFlag)
     walk(c.next,nextFlags,[...steps,{node:id,choice:c.id}],discoveriesForPath,nextTrail)
   }
 }
 walk(s.startNodeId,new Set,[],new Set,new Set)
 return {cases,truncated}
}
function restoreSequence(sequence){
 const start=story.nodes.find(n=>n.id===story.startNodeId)
 node=start;visited=new Set([node.id]);flags=new Set;path=new Set;discoveries=new Map;history=[];collect(node);inspection=null
 for(const step of sequence){
   if(node.id!==step.node)break
   const c=node.choices.find(x=>x.id===step.choice);if(!c||!unlocked(c))break
   history.push({node:node.id,choice:c.id});path.add(node.id+':'+c.id);if(c.grantsFlag)flags.add(c.grantsFlag)
   node=story.nodes.find(n=>n.id===c.next);visited.add(node.id);collect(node)
 }
 renderStory()
}
function renderCases(){
 const result=enumerateCases(story),out=q('#qaCases'),ends=new Set(result.cases.map(c=>c.ending))
 const describe=step=>{const n=story.nodes.find(n=>n.id===step.node);return local(n?.choices.find(c=>c.id===step.choice)?.label)}
 out.innerHTML='<details class="sim-block qa-cases"'+(casePanelOpen?' open':'')+'><summary><span>'+esc(t('qaMatrix'))+'</span><small>'+result.cases.length+' '+esc(t('paths'))+' · '+ends.size+' '+esc(t('endings'))+'</small></summary>'+
 '<p>'+esc(t('qaMeaning'))+'</p>'+
 '<div class="qa-path-list">'+result.cases.map((c,i)=>'<button type="button" data-test-case="'+i+'"><strong>'+String(i+1).padStart(2,'0')+' · '+esc(c.ending)+'</strong><span>'+esc(c.steps.map(describe).join(' → '))+'</span><small>'+esc(t('steps'))+': '+c.steps.length+' · '+esc(t('conditions'))+': '+c.flags.length+' · '+esc(t('findings'))+': '+c.discoveries.length+'</small></button>').join('')+'</div>'+
 (result.truncated?'<p class="qa-truncated">'+esc(t('qaLimit'))+'</p>':'')+'</details>'
 out.querySelector('details').addEventListener('toggle',e=>{casePanelOpen=e.currentTarget.open})
 const trail=q('#pathTrail')
 trail.innerHTML='<section class="sim-block path-trail"><h3>'+esc(t('trail'))+' · '+history.length+'</h3>'+
 (history.length?'<ol>'+history.map(step=>'<li>'+esc(describe(step))+'</li>').join('')+'</ol><button type="button" data-undo-choice>'+esc(t('undo'))+'</button>':'<p>'+esc(t('trailEmpty'))+'</p>')+'</section>'
}
function matrixCsv(){
 const rows=[['conversation_id','case_id','expected_ending','choice_sequence','expected_flags','expected_discoveries']]
 for(const s of authoredGraph.conversations.filter(s=>safeStory(s))){
   const {cases}=enumerateCases(s)
   for(const [i,c] of cases.entries())rows.push([s.id,String(i+1),c.ending,c.steps.map(a=>a.node+':'+a.choice).join(' > '),c.flags.join(';'),c.discoveries.join(';')])
 }
 return '\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
}

function csv(){
 const rows=[['conversation_id','node_id','speaker','body_en','body_uk','body_ru','choice_id','next_node','requires_flags_all','grants_flag','choice_en','choice_uk','choice_ru','discovery_ids','map_entry_ids','codex_ids']]
 for(const c of authoredGraph.conversations.filter(s=>safeStory(s)))for(const n of c.nodes)for(const a of n.choices.length?n.choices:[{}]){
  rows.push([c.id,n.id,n.speaker,n.body.en,n.body.uk,n.body.ru,a.id??'',a.next??'',requirements(a).join(';'),a.grantsFlag??'',a.label?.en??'',a.label?.uk??'',a.label?.ru??'',(n.discoveries??[]).map(d=>d.id).join(';'),(n.discoveries??[]).flatMap(d=>d.entryIds).join(';'),(n.discoveries??[]).flatMap(d=>d.codexIds).join(';')])
 }
 return '\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),300)}
document.addEventListener('click',ev=>{const el=ev.target.closest('button');if(!el||!graph)return
 if(el.dataset.lang){lang=el.dataset.lang;try{localStorage.setItem('wend-atlas-language',lang)}catch{}locale()}
 else if(el.dataset.graphZoom){setGraphZoom(el.dataset.graphZoom)}
 else if(el.dataset.story){const s=graph.conversations.find(x=>x.id===el.dataset.story);if(s&&safeStory(s))resetStory(s)}
 else if(el.dataset.node){inspection=el.dataset.node;renderGraph();renderSim()}
 else if(el.dataset.choice)choice(el.dataset.choice)
 else if('restart'in el.dataset)resetStory(story)
 else if('undoChoice'in el.dataset)restoreSequence(history.slice(0,-1))
 else if('testCase'in el.dataset){const c=enumerateCases(story).cases[Number(el.dataset.testCase)];if(c)restoreSequence(c.steps)}
 else if(el.id==='openDraft'){draftEditor.open(story,inspection??node.id)}
 else if(el.id==='importDraft')q('#draftFile').click()
 else if(el.id==='discardDraft')discardDraft()
 else if(el.id==='downloadDraft')exportDraft()
 else if(el.id==='downloadMatrix')download(new Blob([matrixCsv()],{type:'text/csv;charset=utf-8'}),'wend-dialogue-test-matrix.csv')
 else if(el.id==='downloadGraph'){const data={...authoredGraph,conversations:authoredGraph.conversations.filter(s=>safeStory(s))};download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'wend-dialogue-graph.json')}
 else if(el.id==='downloadCsv')download(new Blob([csv()],{type:'text/csv;charset=utf-8'}),'wend-dialogue-nodes.csv')
})
q('#spoilers').addEventListener('change',()=>{if(story&&!safeStory(story))resetStory(graph.conversations.find(s=>safeStory(s)));else renderList()})
q('#search').addEventListener('input',()=>{if(graph)renderList()})
locale();q('#status').textContent=t('loading')
try{
 const res=await fetch('graph.json');if(!res.ok)throw Error(res.status);authoredGraph=await res.json();graph=structuredClone(authoredGraph)
 if(query.get('spoilers')==='1')q('#spoilers').checked=true
 const first=graph.conversations.find(s=>s.id===query.get('story')&&safeStory(s))??graph.conversations.find(s=>safeStory(s));resetStory(first)
}catch(err){q('#status').textContent=t('error');console.error('Dialogue graph unavailable',err)}
