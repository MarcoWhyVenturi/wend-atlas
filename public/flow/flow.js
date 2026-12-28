const q=s=>document.querySelector(s);
const copy={
 en:{fit:'Fit graph',zoomOut:'Zoom out',zoomIn:'Zoom in',return:'Back to the living atlas',workshop:'NARRATIVE WORKSHOP',title:'Dialogue Flow Explorer',authored:'AUTHORED CONVERSATIONS',library:'Story library',spoilers:'Reveal story spoilers',json:'Export JSON',csv:'Export CSV',provenance:'Articy:draft-inspired flow design. Neutral, portable data, not a native .articy project.',graph:'BRANCHING GRAPH',current:'Current',visited:'Visited',conditional:'Condition',graphHint:'Select a node to inspect authored text; play through choices in the simulator to see the actual reachable path.',simulator:'PLAYABLE PREVIEW',footer:'WEND · Authored world, interpretive dialogue',search:'Find a conversation',stories:'stories',nodes:'nodes',findings:'discoveries',terminal:'Ending',fork:'Branch',open:'Entry',continuation:'Dialogue',flag:'Flag',locked:'Requires another choice',choice:'Choose a reply',restart:'Restart conversation',completed:'Conversation complete',inspected:'INSPECTED NODE',journal:'DISCOVERY JOURNAL',nothing:'No discoveries in this playthrough yet.',flags:'Conditions met',noFlags:'None yet',link:'Related map entries',sp:'Spoiler',dramatic:'Fictional editorial dialogue; established lore, interpretive voices.',loading:'Reading dialogue graph…',error:'The dialogue graph could not be loaded.',empty:'No matching stories.',condition:'IF',grant:'SETS',inspectHint:'Select any node in the graph to examine its content.'},
 ru:{fit:'Весь граф',zoomOut:'Отдалить',zoomIn:'Приблизить',return:'К живому атласу',workshop:'НАРРАТИВНАЯ МАСТЕРСКАЯ',title:'Граф диалогов',authored:'АВТОРСКИЕ ДИАЛОГИ',library:'Библиотека историй',spoilers:'Показать сюжетные спойлеры',json:'Экспорт JSON',csv:'Экспорт CSV',provenance:'Графы в духе articy:draft. Открытый переносимый формат, не нативный проект .articy.',graph:'ГРАФ ВЕТВЛЕНИЙ',current:'Текущий узел',visited:'Посещен',conditional:'Условие',graphHint:'Выберите узел, чтобы прочитать авторский текст. Симулятор покажет путь, который действительно открывают ваши ответы.',simulator:'ИГРОВАЯ СИМУЛЯЦИЯ',footer:'ВЭНД · Авторский мир, интерпретация диалогов',search:'Найти историю',stories:'историй',nodes:'узлов',findings:'открытий',terminal:'Финал',fork:'Выбор',open:'Начало',continuation:'Диалог',flag:'Флаг',locked:'Нужен другой выбор',choice:'Выберите ответ',restart:'Начать беседу заново',completed:'Беседа завершена',inspected:'ВЫБРАННЫЙ УЗЕЛ',journal:'ЖУРНАЛ ОТКРЫТИЙ',nothing:'В этой беседе пока нет открытий.',flags:'Выполненные условия',noFlags:'Пока нет',link:'Связанные места',sp:'Спойлер',dramatic:'Вымышленные голоса проводников. Подтвержденный лор, художественная интерпретация.',loading:'Загружаем граф диалогов…',error:'Не удалось загрузить граф.',empty:'Ничего не найдено.',condition:'ЕСЛИ',grant:'УСТАНАВЛИВАЕТ',inspectHint:'Выберите любой узел на графе, чтобы увидеть его содержимое.'},
 uk:{fit:'Увесь граф',zoomOut:'Віддалити',zoomIn:'Наблизити',return:'До живого атласу',workshop:'НАРАТИВНА МАЙСТЕРНЯ',title:'Граф діалогів',authored:'АВТОРСЬКІ ДІАЛОГИ',library:'Бібліотека історій',spoilers:'Показати сюжетні спойлери',json:'Експорт JSON',csv:'Експорт CSV',provenance:'Графи в дусі articy:draft. Відкритий переносимий формат, не нативний проєкт .articy.',graph:'ГРАФ РОЗГАЛУЖЕНЬ',current:'Поточний вузол',visited:'Відвідано',conditional:'Умова',graphHint:'Оберіть вузол, щоб прочитати авторський текст. Симулятор покаже шлях, який справді відкривають ваші відповіді.',simulator:'ІГРОВА СИМУЛЯЦІЯ',footer:'ВЕНД · Авторський світ, інтерпретація діалогів',search:'Знайти історію',stories:'історій',nodes:'вузлів',findings:'відкриттів',terminal:'Фінал',fork:'Вибір',open:'Початок',continuation:'Діалог',flag:'Прапорець',locked:'Потрібен інший вибір',choice:'Оберіть відповідь',restart:'Почати розмову заново',completed:'Розмову завершено',inspected:'ОБРАНИЙ ВУЗОЛ',journal:'ЖУРНАЛ ВІДКРИТТІВ',nothing:'У цій розмові ще немає відкриттів.',flags:'Виконані умови',noFlags:'Поки немає',link:'Пов’язані місця',sp:'Спойлер',dramatic:'Вигадані голоси провідників. Підтверджений лор, художня інтерпретація.',loading:'Завантажуємо граф діалогів…',error:'Не вдалося завантажити граф.',empty:'Нічого не знайдено.',condition:'ЯКЩО',grant:'ВСТАНОВЛЮЄ',inspectHint:'Оберіть будь-який вузол на графі, щоб побачити його вміст.'}
}
let lang='en';try{const chosen=localStorage.getItem('wend-atlas-language');if(copy[chosen])lang=chosen}catch{}
const query=new URLSearchParams(location.search);if(copy[query.get('lang')])lang=query.get('lang');
let graph=null,story=null,node=null,inspection=null,visited=new Set,flags=new Set,path=new Set,discoveries=new Map
let graphWidth=720,graphHeight=615,graphScale=1,fitActive=false
const t=k=>copy[lang][k]??k
const local=x=>x?.[lang]??x?.en??''
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const slug=s=>String(s).toLocaleLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
const safeStory=s=>!s.spoiler||q('#spoilers').checked
const requirements=c=>[...(c.requiresFlag?[c.requiresFlag]:[]),...(c.requiresFlags??[])]
const unlocked=c=>requirements(c).every(f=>flags.has(f))
function resetStory(s){q('#graphScroll').scrollTop=0;story=s;node=s.nodes.find(n=>n.id===s.startNodeId);inspection=null;visited=new Set([node.id]);flags=new Set;path=new Set;discoveries=new Map;collect(node);renderStory()}
function collect(n){for(const d of n.discoveries??[])discoveries.set(d.id,d)}
function locale(){
 document.documentElement.lang=lang;document.title='WEND — '+t('title')
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t))
 document.querySelectorAll('[data-lang]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.lang===lang)))
 q('#search').placeholder=t('search');for(const [action,key] of [['out','zoomOut'],['in','zoomIn']]){const b=q('[data-graph-zoom='+action+']');b.title=t(key);b.setAttribute('aria-label',t(key))}
 if(graph){renderList();if(story)renderStory()}
}
function renderList(){
 const term=slug(q('#search').value.trim())
 const visible=graph.conversations.filter(s=>safeStory(s)&&(!term||slug(local(s.title)+' '+local(s.description)).includes(term)))
 const active=graph.conversations.filter(s=>safeStory(s)),count=active.reduce((n,s)=>n+s.nodes.length,0),find=active.reduce((n,s)=>n+s.nodes.reduce((k,x)=>k+(x.discoveries?.length??0),0),0)
 q('#totals').innerHTML='<span>'+active.length+' '+t('stories')+'</span><span>'+count+' '+t('nodes')+'</span><span>'+find+' '+t('findings')+'</span>'
 q('#conversationList').innerHTML=visible.map(s=>'<button type="button" data-story="'+esc(s.id)+'" aria-pressed="'+String(s===story)+'"><strong>'+esc(local(s.title))+'</strong><small>'+s.nodes.length+' '+t('nodes')+(s.spoiler?' · '+t('sp'):'')+'</small></button>').join('')||'<p class="placeholder">'+t('empty')+'</p>'
}
function positionGraph(){
 const byId=new Map(story.nodes.map(n=>[n.id,n])),incoming=new Map(story.nodes.map(n=>[n.id,0]))
 for(const n of story.nodes)for(const c of n.choices)incoming.set(c.next,(incoming.get(c.next)??0)+1)
 const ranks=new Map([[story.startNodeId,0]]),queue=story.nodes.filter(n=>incoming.get(n.id)===0).map(n=>n.id)
 while(queue.length){const id=queue.shift(),n=byId.get(id),rank=ranks.get(id)??0;for(const c of n.choices){ranks.set(c.next,Math.max(ranks.get(c.next)??0,rank+1));incoming.set(c.next,incoming.get(c.next)-1);if(incoming.get(c.next)===0)queue.push(c.next)}}
 const rows=new Map
 for(const n of story.nodes){const rank=ranks.get(n.id)??0;if(!rows.has(rank))rows.set(rank,[]);rows.get(rank).push(n)}
 const coords=new Map,width=Math.max(720,Math.max(...[...rows.values()].map(x=>x.length))*294)
 for(const [rank,list]of rows)list.forEach((n,i)=>{const x=(width/list.length)*(i+.5)-129,y=16+rank*152;coords.set(n.id,{x,y})})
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
 for(const n of story.nodes){const a=coords.get(n.id);for(const c of n.choices){const b=coords.get(c.next);if(!a||!b)continue;const sx=a.x+129,sy=a.y+120,tx=b.x+129,ty=b.y,mid=(sy+ty)/2,key=n.id+':'+c.id
 edges+='<path class="edge'+(requirements(c).length?' conditional':'')+(path.has(key)?' followed':'')+'" d="M '+sx+' '+sy+' C '+sx+' '+mid+' '+tx+' '+mid+' '+tx+' '+(ty-3)+'"/>'
 if(requirements(c).length)edges+='<text class="edge-label" x="'+(sx+(tx-sx)*.66+4)+'" y="'+(mid-3)+'">'+t('condition')+(requirements(c).length>1?' '+requirements(c).length:'')+'</text>'
 else if(c.grantsFlag)edges+='<text class="edge-label" x="'+(sx+(tx-sx)*.66+4)+'" y="'+(mid-3)+'">'+t('grant')+'</text>'
 }}
 q('#wires').innerHTML=edges
 q('#nodes').innerHTML=story.nodes.map(n=>{const p=coords.get(n.id);const kind=n.id===story.startNodeId?'open':n.choices.length===0?'terminal':n.choices.length>1?'fork':'continuation';const discoveries=(n.discoveries??[]).map(d=>local(d.title)).join(' · ')
 return '<button class="graph-node '+kind+(n.id===node.id?' current':visited.has(n.id)?' visited':'')+(inspection===n.id?' inspected':'')+'" type="button" data-node="'+esc(n.id)+'" style="left:'+p.x+'px;top:'+p.y+'px"><span class="node-label"><span>'+esc(t(kind))+'</span><span>'+esc(n.id)+'</span></span><strong>'+esc(local(graph.speakers[n.speaker]))+'</strong><span class="node-body">'+esc(local(n.body))+'</span>'+(discoveries?'<span class="node-discovery">◆ '+esc(discoveries)+'</span>':'')+'</button>'}).join('')
}
function renderSim(){
 const portrait='../map/narrative/portraits/'+encodeURIComponent(node.speaker)+'.webp';
 q('#simulation').innerHTML='<img class="portrait" src="'+portrait+'" alt="'+esc(local(graph.speakers[node.speaker]))+'"><div class="speaker">'+esc(local(graph.speakers[node.speaker]))+'</div><p class="dialogue-body">'+esc(local(node.body))+'</p><div class="label">'+t(node.choices.length?'choice':'completed')+'</div><div class="choice-list">'+node.choices.map(c=>{const ok=unlocked(c);return '<button type="button" data-choice="'+esc(c.id)+'" '+(!ok?'disabled':'')+'>'+esc(local(c.label))+(requirements(c).length?'<small>◇ '+esc(ok?t('conditional'):t('locked'))+'</small>':'')+'</button>'}).join('')+'</div><button class="restart" type="button" data-restart>'+t('restart')+'</button>';
 const img=q('#simulation .portrait');img.addEventListener('error',()=>img.hidden=true,{once:true});
 q('#inspected').innerHTML='<section class="sim-block"><div class="label">'+t('inspected')+'</div>'+(inspection?(()=>{
   const n=story.nodes.find(x=>x.id===inspection);return '<h3>'+esc(n.id)+' · '+esc(local(graph.speakers[n.speaker]))+'</h3><p>'+esc(local(n.body))+'</p>'+n.choices.map(c=>'<p>↳ '+esc(local(c.label))+' → <code>'+esc(c.next)+'</code>'+(requirements(c).length?' · '+esc(t('condition')+' '+requirements(c).join(' + ')):'')+(c.grantsFlag?' · '+esc(t('grant')+' '+c.grantsFlag):'')+'</p>').join('')
 })():'<p>'+t('inspectHint')+'</p>')+'</section>'
 q('#discoveries').innerHTML='<section class="sim-block"><h3>'+t('journal')+' · '+discoveries.size+'</h3>'+(discoveries.size?'<ul>'+[...discoveries.values()].map(d=>'<li>'+esc(local(d.title))+'<small>'+esc(local(d.description))+'</small></li>').join('')+'</ul>':'<p>'+t('nothing')+'</p>')+'<h3>'+t('flags')+'</h3>'+(flags.size?[...flags].map(f=>'<span class="flag">'+esc(f)+'</span>').join(''):'<p>'+t('noFlags')+'</p>')+'<p class="footnote">'+t('dramatic')+'</p></section>'
 q('#status').textContent=story.id+' · '+node.id
}
function renderStory(){q('#graphTitle').textContent=local(story.title);q('#graphSummary').textContent=local(story.description);renderList();renderGraph();renderSim()}
function choice(id){const c=node.choices.find(x=>x.id===id);if(!c||!unlocked(c))return;path.add(node.id+':'+id);if(c.grantsFlag)flags.add(c.grantsFlag);node=story.nodes.find(n=>n.id===c.next);visited.add(node.id);collect(node);inspection=null;renderStory()}
function csv(){
 const rows=[['conversation_id','node_id','speaker','body_en','body_uk','body_ru','choice_id','next_node','requires_flags_all','grants_flag','choice_en','choice_uk','choice_ru','discovery_ids','map_entry_ids','codex_ids']]
 for(const c of graph.conversations.filter(s=>safeStory(s)))for(const n of c.nodes)for(const a of n.choices.length?n.choices:[{}]){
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
 else if(el.id==='downloadGraph'){const data={...graph,conversations:graph.conversations.filter(s=>safeStory(s))};download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'wend-dialogue-graph.json')}
 else if(el.id==='downloadCsv')download(new Blob([csv()],{type:'text/csv;charset=utf-8'}),'wend-dialogue-nodes.csv')
})
q('#spoilers').addEventListener('change',()=>{if(story&&!safeStory(story))resetStory(graph.conversations.find(s=>safeStory(s)));else renderList()})
q('#search').addEventListener('input',()=>{if(graph)renderList()})
locale();q('#status').textContent=t('loading')
try{
 const res=await fetch('graph.json');if(!res.ok)throw Error(res.status);graph=await res.json()
 if(query.get('spoilers')==='1')q('#spoilers').checked=true
 const first=graph.conversations.find(s=>s.id===query.get('story')&&safeStory(s))??graph.conversations.find(s=>safeStory(s));resetStory(first)
}catch(err){q('#status').textContent=t('error');console.error('Dialogue graph unavailable',err)}
