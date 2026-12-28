const languages=['en','uk','ru'];
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
export const draftWords={
 en:{import:'Import draft JSON',importReady:'Draft loaded into the editor. Apply it to replace the current local preview.',importInvalid:'Not a valid WEND dialogue draft. The published story is unchanged.',importSpoiler:'This draft belongs to a spoiler-gated story. Enable spoilers first.',importSize:'Draft exceeds the 4 MB import limit.',edit:'Edit a local draft',active:'LOCAL DRAFT',inactive:'Published story · read-only',reset:'Discard draft',export:'Export draft JSON',title:'Dialogue drafting desk',subtitle:'Experiment in this session. Export or import a draft to continue later; the published story and atlas stay unchanged.',node:'Node',speaker:'Speaker',body:'Dialogue text',choices:'Branches and conditions',target:'Destination',require:'Required flags (comma separated)',grant:'Sets flag',newChoice:'Add response',newEnding:'Add a connected ending',delete:'Remove response',save:'Apply draft',close:'Cancel',discarded:'Draft discarded. Published story restored.',applied:'Draft applied to this browser preview only.',empty:'Every node and choice needs all three translations.',duplicate:'Duplicate or invalid node/choice identifier.',missing:'A branch points to a missing destination or unknown speaker.',cycle:'A loop would break the acyclic preview. Choose a different destination.',flag:'Flag identifiers may contain letters, digits, hyphens, underscores and colons.',unreachable:'Unreachable nodes',noEnd:'No reachable ending with the current conditions.',newResponse:'New response',newBody:'Write this ending here.',draftOnly:'Draft export · not a published story',deleteNode:'Delete unused node',blockedDelete:'Only an unused node can be deleted.',select:'Select a node to edit',guard:'Flags are case-sensitive. All listed conditions must be met.'},
 ru:{import:'Импорт черновика JSON',importReady:'Черновик открыт в редакторе. Примените его, чтобы заменить текущую локальную версию.',importInvalid:'Некорректный черновик диалога Вэнда. Исходная история не изменена.',importSpoiler:'Этот черновик содержит сюжетные спойлеры. Сначала включите их показ.',importSize:'Размер черновика превышает ограничение 4 МБ.',edit:'Редактировать локальный черновик',active:'ЛОКАЛЬНЫЙ ЧЕРНОВИК',inactive:'Опубликованная история · только чтение',reset:'Сбросить черновик',export:'Экспорт черновика JSON',title:'Мастерская диалогов',subtitle:'Экспериментируйте в этой сессии. Экспортируйте или импортируйте черновик, чтобы вернуться к работе позже; опубликованная история и атлас не изменятся.',node:'Узел',speaker:'Говорящий',body:'Текст диалога',choices:'Ветви и условия',target:'Следующий узел',require:'Необходимые флаги (через запятую)',grant:'Устанавливает флаг',newChoice:'Добавить ответ',newEnding:'Добавить связанный финал',delete:'Удалить ответ',save:'Применить черновик',close:'Отмена',discarded:'Черновик сброшен. Исходная история восстановлена.',applied:'Черновик применен только в этом браузере.',empty:'Для каждого узла и ответа нужны все три перевода.',duplicate:'Повторяющийся или недопустимый идентификатор узла/ответа.',missing:'Ветвь ссылается на отсутствующий узел или говорящего.',cycle:'Цикл нарушил бы ациклический граф. Выберите другой узел.',flag:'Флаги могут содержать буквы, цифры, дефисы, подчеркивания и двоеточия.',unreachable:'Недоступные узлы',noEnd:'Нет достижимого финала с текущими условиями.',newResponse:'Новый ответ',newBody:'Напишите здесь текст финала.',draftOnly:'Экспорт черновика · не опубликованная история',deleteNode:'Удалить неиспользуемый узел',blockedDelete:'Можно удалить только неиспользуемый узел.',select:'Выберите узел для редактирования',guard:'Регистр флагов важен. Нужно выполнить все перечисленные условия.'},
 uk:{import:'Імпорт чернетки JSON',importReady:'Чернетку відкрито в редакторі. Застосуйте її, щоб замінити поточну локальну версію.',importInvalid:'Некоректна чернетка діалогу Венда. Початкову історію не змінено.',importSpoiler:'Ця чернетка містить сюжетні спойлери. Спочатку ввімкніть їх показ.',importSize:'Розмір чернетки перевищує обмеження 4 МБ.',edit:'Редагувати локальну чернетку',active:'ЛОКАЛЬНА ЧЕРНЕТКА',inactive:'Опублікована історія · лише читання',reset:'Скинути чернетку',export:'Експорт чернетки JSON',title:'Майстерня діалогів',subtitle:'Експериментуйте в цій сесії. Експортуйте або імпортуйте чернетку, щоб повернутися до роботи пізніше; опублікована історія й атлас не зміняться.',node:'Вузол',speaker:'Мовець',body:'Текст діалогу',choices:'Гілки й умови',target:'Наступний вузол',require:'Потрібні прапорці (через кому)',grant:'Встановлює прапорець',newChoice:'Додати відповідь',newEnding:'Додати пов’язаний фінал',delete:'Видалити відповідь',save:'Застосувати чернетку',close:'Скасувати',discarded:'Чернетку скинуто. Початкову історію відновлено.',applied:'Чернетку застосовано лише в цьому браузері.',empty:'Для кожного вузла й відповіді потрібні всі три переклади.',duplicate:'Повторюваний або неприпустимий ідентифікатор вузла/відповіді.',missing:'Гілка посилається на відсутній вузол або мовця.',cycle:'Цикл порушив би ациклічний граф. Оберіть інший вузол.',flag:'Прапорці можуть містити літери, цифри, дефіси, підкреслення й двокрапки.',unreachable:'Недоступні вузли',noEnd:'Немає досяжного фіналу за поточними умовами.',newResponse:'Нова відповідь',newBody:'Напишіть тут текст фіналу.',draftOnly:'Експорт чернетки · не опублікована історія',deleteNode:'Видалити невикористаний вузол',blockedDelete:'Можна видалити лише невикористаний вузол.',select:'Оберіть вузол для редагування',guard:'Регістр прапорців важливий. Потрібно виконати всі перелічені умови.'}
};
const blank=field=>Object.fromEntries(languages.map(l=>[l,draftWords[l][field]]));
const idOk=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
const flagOk=s=>typeof s==='string'&&/^[a-z0-9_:-]{1,120}$/i.test(s);
const req=c=>[...(c.requiresFlag?[c.requiresFlag]:[]),...(c.requiresFlags??[])];
const textOk=x=>languages.every(l=>typeof x?.[l]==='string'&&x[l].trim().length>0&&x[l].length<=8000);
export function validateDraft(s,speakers){
 const errors=[],warnings=[],by=new Map;
 if(!s?.nodes||s.nodes.length>64||s.nodes.length<1)return {errors:['duplicate'],warnings,reachable:0};
 for(const n of s.nodes){
  if(!idOk(n.id)||by.has(n.id))errors.push('duplicate');by.set(n.id,n);
  if(!Object.hasOwn(speakers,n.speaker))errors.push('missing');
  if(!textOk(n.body))errors.push('empty');
  if(!Array.isArray(n.choices)||n.choices.length>8)errors.push('duplicate');
  const ids=new Set;
  for(const c of n.choices??[]){
   if(!idOk(c.id)||ids.has(c.id))errors.push('duplicate');ids.add(c.id);
   if(!textOk(c.label))errors.push('empty');
   if(req(c).some(f=>!flagOk(f))||c.grantsFlag&&!flagOk(c.grantsFlag))errors.push('flag');
  }
 }
 if(!by.has(s.startNodeId))errors.push('missing');
 for(const n of s.nodes)for(const c of n.choices??[])if(!by.has(c.next))errors.push('missing');
 if(!errors.length){
  const state=new Map,visit=id=>{if(state.get(id)===1){errors.push('cycle');return}if(state.get(id)===2)return;state.set(id,1);for(const c of by.get(id).choices)visit(c.next);state.set(id,2)};
  for(const id of by.keys())visit(id);
  if(!errors.length){
   const reach=new Set,walk=id=>{if(reach.has(id))return;reach.add(id);for(const c of by.get(id).choices)walk(c.next)};walk(s.startNodeId);
   if(reach.size!==by.size)warnings.push({key:'unreachable',value:by.size-reach.size});
   const visited=new Set;let terminal=false,iterations=0;
   const explore=(id,flags)=>{if(terminal||++iterations>15000)return;const key=id+'|'+[...flags].sort().join(',');if(visited.has(key))return;visited.add(key);const node=by.get(id);
     if(!node.choices.length){terminal=true;return}
     for(const c of node.choices)if(req(c).every(f=>flags.has(f))){const next=new Set(flags);if(c.grantsFlag)next.add(c.grantsFlag);explore(c.next,next)}};
   explore(s.startNodeId,new Set);if(!terminal)warnings.push({key:'noEnd',value:0});
   return {errors:[...new Set(errors)],warnings,reachable:reach.size};
  }
 }
 return {errors:[...new Set(errors)],warnings,reachable:0};
}

export function normalizeImportedDraft(payload,authored){
 const fail=()=>{throw Error('importInvalid')};
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const translation=x=>{if(!textOk(x))fail();return Object.fromEntries(languages.map(l=>[l,x[l]]))};
 if(!object(payload)||payload.format!=='WEND-local-dialogue-draft'||payload.version!==1||!object(payload.conversation))fail();
 const candidate=payload.conversation,original=authored?.conversations?.find(s=>s.id===candidate.id);
 if(!original||candidate.startNodeId!==original.startNodeId||!Array.isArray(candidate.nodes)||!candidate.nodes.length||candidate.nodes.length>64)fail();
 const canonicalNodes=new Map(original.nodes.map(n=>[n.id,n]));
 const nodes=candidate.nodes.map(n=>{
   if(!object(n)||!idOk(n.id)||!idOk(n.speaker)||!Object.hasOwn(authored.speakers,n.speaker)||!Array.isArray(n.choices)||n.choices.length>8)fail();
   const node={id:n.id,speaker:n.speaker,body:translation(n.body),choices:n.choices.map(c=>{
     if(!object(c)||!idOk(c.id)||!idOk(c.next))fail();
     const choice={id:c.id,label:translation(c.label),next:c.next};
     if(c.requiresFlag!==undefined){if(!flagOk(c.requiresFlag))fail();choice.requiresFlag=c.requiresFlag}
     if(c.requiresFlags!==undefined){if(!Array.isArray(c.requiresFlags)||c.requiresFlags.length>32||c.requiresFlags.some(f=>!flagOk(f)))fail();choice.requiresFlags=[...new Set(c.requiresFlags)]}
     if(c.grantsFlag!==undefined){if(!flagOk(c.grantsFlag))fail();choice.grantsFlag=c.grantsFlag}
     return choice;
   })};
   // Discovery text, external references, spoiler status and source coordinates remain canonical.
   if(canonicalNodes.get(n.id)?.discoveries)node.discoveries=structuredClone(canonicalNodes.get(n.id).discoveries);
   return node;
 });
 const result={...structuredClone(original),nodes};
 const validation=validateDraft(result,authored.speakers);
 if(validation.errors.length)fail();
 return result;
}

export function createDraftEditor(o){
 const d=document.createElement('dialog');d.className='draft-dialog';d.setAttribute('aria-labelledby','draftTitle');
 d.innerHTML='<header class="draft-head"><div><small>WEND · NARRATIVE WORKSHOP</small><h2 id="draftTitle"></h2><p class="draft-sub"></p></div><button type="button" data-draft-action="cancel" class="draft-cross">×</button></header><form class="draft-form"><div class="draft-select-row"><label><span data-draft-label="select"></span><select id="draftNode"></select></label><label><span data-draft-label="speaker"></span><select id="draftSpeaker"></select></label></div><section class="draft-section"><h3 data-draft-label="body"></h3><div class="draft-text-grid" id="draftBody"></div></section><section class="draft-section"><h3 data-draft-label="choices"></h3><p class="draft-help" data-draft-label="guard"></p><div id="draftBranches"></div><div class="draft-actions"><button type="button" data-draft-action="add" data-draft-label="newChoice"></button><button type="button" data-draft-action="ending" data-draft-label="newEnding"></button><button type="button" data-draft-action="deleteNode" data-draft-label="deleteNode"></button></div></section><div id="draftErrors" role="status" aria-live="polite"></div><footer class="draft-footer"><button type="button" data-draft-action="cancel" data-draft-label="close"></button><button type="submit" id="applyDraft" data-draft-label="save"></button></footer></form>';
 document.body.append(d);
 const q=s=>d.querySelector(s);let working=null,selected=null,oldFocus=null;
 const w=()=>draftWords[o.getLang()],current=()=>working.nodes.find(n=>n.id===selected);
 const field=(id,label,value,rows=3)=>'<label class="draft-field"><span>'+esc(label)+'</span><textarea rows="'+rows+'" maxlength="8000" data-draft-field="'+esc(id)+'">'+esc(value)+'</textarea></label>';
 function sync(){
   const n=current();if(!n)return;
   n.speaker=q('#draftSpeaker').value;
   for(const l of languages)n.body[l]=q('[data-draft-field=body-'+l+']').value;
   for(const [i,c] of n.choices.entries()){
     for(const l of languages)c.label[l]=q('[data-draft-field=choice-'+i+'-'+l+']').value;
     c.next=q('[data-draft-target="'+i+'"]').value;
     const flags=q('[data-draft-require="'+i+'"]').value.split(',').map(s=>s.trim()).filter(Boolean);delete c.requiresFlag;delete c.requiresFlags;if(flags.length)c.requiresFlags=[...new Set(flags)];
     const grant=q('[data-draft-grant="'+i+'"]').value.trim();if(grant)c.grantsFlag=grant;else delete c.grantsFlag;
   }
 }
 function check(){
   const result=validateDraft(working,o.getSpeakers()),s=w();
   q('#draftErrors').innerHTML=result.errors.map(e=>'<p class="draft-error">'+esc(s[e])+'</p>').join('')+result.warnings.map(e=>'<p class="draft-warning">'+esc(s[e.key])+(e.value?' · '+e.value:'')+'</p>').join('');
   q('#applyDraft').disabled=result.errors.length>0;
   return result;
 }
 function render(){
  const n=current(),s=w(),speakers=o.getSpeakers(),l=o.getLang();
  q('#draftTitle').textContent=s.title;q('.draft-sub').textContent=s.subtitle;q('.draft-head small').textContent=({en:'WEND · NARRATIVE WORKSHOP',ru:'ВЭНД · НАРРАТИВНАЯ МАСТЕРСКАЯ',uk:'ВЕНД · НАРАТИВНА МАЙСТЕРНЯ'})[l];
  d.querySelectorAll('[data-draft-label]').forEach(a=>a.textContent=s[a.dataset.draftLabel]);q('.draft-cross').setAttribute('aria-label',s.close);
  q('#draftNode').innerHTML=working.nodes.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.id)+'</option>').join('');
  q('#draftSpeaker').innerHTML=Object.keys(speakers).map(k=>'<option value="'+esc(k)+'" '+(k===n.speaker?'selected':'')+'>'+esc(speakers[k][l]??k)+'</option>').join('');
  q('#draftBody').innerHTML=languages.map(l=>field('body-'+l,l.toUpperCase(),n.body[l],5)).join('');
  q('#draftBranches').innerHTML=n.choices.map((c,i)=>'<article class="draft-branch"><header><strong>'+esc(c.id)+'</strong><button type="button" data-draft-remove="'+i+'">'+esc(s.delete)+'</button></header><div class="draft-text-grid">'+languages.map(l=>field('choice-'+i+'-'+l,l.toUpperCase(),c.label[l],2)).join('')+'</div><div class="draft-conditions"><label><span>'+esc(s.target)+'</span><select data-draft-target="'+i+'">'+working.nodes.filter(x=>x.id!==n.id).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===c.next?'selected':'')+'>'+esc(x.id)+'</option>').join('')+'</select></label><label><span>'+esc(s.require)+'</span><input data-draft-require="'+i+'" value="'+esc(req(c).join(', '))+'"></label><label><span>'+esc(s.grant)+'</span><input data-draft-grant="'+i+'" value="'+esc(c.grantsFlag??'')+'"></label></div></article>').join('');
  q('[data-draft-action=add]').disabled=n.choices.length>=8||working.nodes.length<2;
  q('[data-draft-action=ending]').disabled=n.choices.length>=8||working.nodes.length>=64;
  q('[data-draft-action=deleteNode]').disabled=selected===working.startNodeId||working.nodes.some(x=>x.choices.some(c=>c.next===selected));
  check();
 }
 function unique(prefix,ids){for(let k=1;k<10000;k++){const id=prefix+'-'+k;if(!ids.includes(id))return id}throw Error('id limit')}
 function open(s,nodeId){working=structuredClone(s);selected=working.nodes.some(n=>n.id===nodeId)?nodeId:working.startNodeId;oldFocus=document.activeElement;render();d.showModal();q('#draftNode').focus()}
 d.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;const action=b.dataset.draftAction;
   if(action==='cancel'){d.close();return}
   if(b.dataset.draftRemove!==undefined){sync();current().choices.splice(Number(b.dataset.draftRemove),1);render();return}
   if(action==='add'||action==='ending'){
     sync();const n=current(),id=unique('draft-choice',n.choices.map(c=>c.id));let destination;
     if(action==='ending'){destination=unique('draft-ending',working.nodes.map(x=>x.id));working.nodes.push({id:destination,speaker:n.speaker,body:blank('newBody'),choices:[]})}
     else destination=working.nodes.find(x=>x.id!==n.id&&x.choices.length===0)?.id??working.nodes.find(x=>x.id!==n.id)?.id;
     if(destination)n.choices.push({id,label:blank('newResponse'),next:destination});render();return
   }
   if(action==='deleteNode'){sync();if(selected!==working.startNodeId&&!working.nodes.some(x=>x.choices.some(c=>c.next===selected))){working.nodes=working.nodes.filter(x=>x.id!==selected);selected=working.startNodeId;render()}}
 });
 q('#draftNode').addEventListener('change',e=>{sync();selected=e.target.value;render()});
 q('.draft-form').addEventListener('input',()=>{sync();check()});
 q('.draft-form').addEventListener('submit',e=>{e.preventDefault();sync();if(check().errors.length)return;o.onApply(working,selected);d.close()});
 d.addEventListener('close',()=>{working=null;selected=null;oldFocus?.focus?.({preventScroll:true});oldFocus=null});
 return {open};
}
