import {pantheon,divineRelations,type Alignment,type DivineRelation,type RelationKind} from './pantheon'
import {src,type Lang} from './data'
import {icon} from './ui-icons'
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const groups:Alignment[]=['dark','light','neutral']
const order:Record<Alignment,string[]>={dark:['hel-naren','haavil','virvin','vetras','near-horror','amisala'],light:['iovl','laafel','idrian','harmaront','nera','safir'],neutral:['merfaviel','anie','hetvik','neil','vistr','amorph']}
const words={
 en:{tab:'Relations',intro:'Follow the recorded bonds, rivalries and allegiances of the eighteen High Ones.',hint:'Select a portrait or an allegiance to illuminate its connections. Dashed lines describe attitudes to a whole side, not personal bonds.',all:'All recorded relations',profile:'View full portrait',none:'No explicit named relationship has survived in these accounts. This does not mean the deity has no relationships.',conflict:'Conflict',restoration:'Restoration',bond:'Mutual bond',attitude:'Group attitude',dark:'Dark',light:'Light',neutral:'Neutral',back:'Return to relations',count:'attested relations',group:'Allegiance',read:'Read connections',map:'Back to graph'},
 ru:{tab:'Отношения',intro:'Проследите записанные связи, противостояния и отношения восемнадцати Высших.',hint:'Выберите портрет или сторону, чтобы подсветить связи. Пунктир означает отношение ко всей стороне, а не личную связь.',all:'Все записанные отношения',profile:'Полный портрет',none:'В этих источниках нет прямых поименных связей. Это не означает, что у Высшего отсутствуют отношения.',conflict:'Конфликт',restoration:'Восстановление',bond:'Взаимная связь',attitude:'Отношение к стороне',dark:'Темные',light:'Светлые',neutral:'Нейтральные',back:'Вернуться к отношениям',count:'записанных связей',group:'Сторона',read:'Читать связи',map:'К схеме'},
 uk:{tab:'Відносини',intro:'Простежте за зафіксованими зв’язками, протистояннями та ставленням вісімнадцяти Вищих.',hint:'Оберіть портрет або сторону, щоб підсвітити зв’язки. Пунктир означає ставлення до всієї сторони, а не особистий зв’язок.',all:'Усі зафіксовані відносини',profile:'Повний портрет',none:'У цих джерелах немає прямих зв’язків із зазначеними іменами. Це не означає, що у Вищого немає відносин.',conflict:'Конфлікт',restoration:'Відновлення',bond:'Взаємний зв’язок',attitude:'Ставлення до сторони',dark:'Темні',light:'Світлі',neutral:'Нейтральні',back:'Повернутися до відносин',count:'зафіксованих зв’язків',group:'Сторона',read:'Читати зв’язки',map:'До схеми'}
} as const
export const relationWords=(l:Lang)=>words[l]
const positions=new Map<string,[number,number]>()
for(const [i,g] of groups.entries()){
 const x=160+i*340;positions.set('group:'+g,[x,45])
 order[g].forEach((id,j)=>positions.set(id,[x,112+j*77]))
}
const byId=(id:string)=>pantheon.find(p=>p.id===id)
const endpoint=(id:string,l:Lang)=>id.startsWith('group:')?words[l][id.slice(6) as Alignment]:byId(id)?.name[l]??id
const edgePath=(r:DivineRelation)=>{
 const [x1,y1]=positions.get(r.from)!,[x2,y2]=positions.get(r.to)!
 // Same-column bonds bend around the outside of the portrait chips.
 if(x1===x2){const side=r.kind==='bond'?1:-1,edge=x1+side*110,bend=x1+side*158;return `M ${edge} ${y1} C ${bend} ${y1}, ${bend} ${y2}, ${edge} ${y2}`}
 const d=x2>x1?1:-1,from=x1+d*110,to=x2-d*(r.to.startsWith('group:')?72:110)
 const bow=r.id==='haavil-laafel-destruction'?-32:r.id==='laafel-haavil-exclusion'?31:r.id==='vistr-near-horror-rivalry'?-66:r.kind==='attitude'?-24:0
 return `M ${from} ${y1} C ${from+(to-from)*.33} ${y1+bow}, ${from+(to-from)*.67} ${y2+bow}, ${to} ${y2}`
}
export function renderRelations(lang:Lang,focus:string|null){
 const w=words[lang],active=focus?divineRelations.filter(r=>r.from===focus||r.to===focus):divineRelations
 const selected=focus?byId(focus):undefined
 const connected=new Set(active.flatMap(r=>[r.from,r.to]))
 const colors:Record<RelationKind,string>={conflict:'#cc7377',restoration:'#75c19e',bond:'#e6bb76',attitude:'#a9acda'}
 const svg='<svg viewBox="0 0 1000 555" preserveAspectRatio="none" aria-hidden="true" class="pantheon-web-lines"><defs>'+Object.entries(colors).map(([key,color])=>'<marker id="divine-arrow-'+key+'" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10 2.5 5Z" fill="'+color+'"/></marker>').join('')+'</defs>'+divineRelations.map(r=>'<path class="divine-edge '+r.kind+(focus&&!active.includes(r)?' muted':'')+(!focus&&r.kind==='attitude'?' overview-muted':'')+'" data-relation-edge="'+r.id+'" d="'+edgePath(r)+'" stroke="'+colors[r.kind]+'" marker-end="url(#divine-arrow-'+r.kind+')"'+(r.mutual?' marker-start="url(#divine-arrow-'+r.kind+')"':'')+'/>').join('')+'</svg>'
 const badges=groups.map(g=>{const id='group:'+g,[x,y]=positions.get(id)!;return '<button type="button" class="divine-group-node '+g+'" data-divine-graph-focus="'+id+'" aria-pressed="'+(focus===id)+'" style="left:'+(x/10)+'%;top:'+(y/555*100)+'%"><span>◆</span>'+esc(w[g])+'</button>'}).join('')
 const nodes=pantheon.map(d=>{const [x,y]=positions.get(d.id)!;return '<button type="button" class="divine-node '+d.alignment+(focus&&!connected.has(d.id)&&focus!==d.id?' unrelated':'')+'" data-divine-graph-focus="'+d.id+'" aria-pressed="'+(focus===d.id)+'" title="'+esc(d.name[lang]+' · '+d.ideal[lang])+'" style="left:'+(x/10)+'%;top:'+(y/555*100)+'%"><img src="'+src('map/pantheon/thumbs/'+d.id+'.webp')+'" alt=""><span><strong>'+esc(d.name[lang])+'</strong><small>'+esc(d.ideal[lang])+'</small></span></button>'}).join('')
 const legend='<div class="divine-web-legend">'+(Object.keys(colors) as RelationKind[]).map(k=>'<span><i style="--edge:'+colors[k]+'" class="'+k+'"></i>'+esc(w[k])+'</span>').join('')+'</div>'
 const title=selected?selected.name[lang]:focus?.startsWith('group:')?endpoint(focus,lang):w.all
 const focusCard=selected?'<div class="divine-focus-card '+selected.alignment+'"><img src="'+src('map/pantheon/thumbs/'+selected.id+'.webp')+'" alt=""><div><strong>'+esc(selected.ideal[lang])+'</strong><button type="button" data-divine-id="'+selected.id+'">'+esc(w.profile)+icon('chevr')+'</button></div></div>':''
 const records=active.map(r=>'<article class="divine-relation-card '+r.kind+'" data-divine-relation="'+r.id+'"><div class="relation-kind-chip">'+esc(r.label[lang])+'</div><h4>'+esc(endpoint(r.from,lang))+' <span>'+(r.mutual?'↔':'→')+'</span> '+esc(endpoint(r.to,lang))+'</h4><p>'+esc(r.description[lang])+'</p></article>').join('')
 return '<section class="divine-web"><div class="divine-web-heading"><p>'+esc(w.intro)+'</p><div class="divine-web-actions"><button type="button" class="divine-web-reset" data-divine-graph-focus="all">'+esc(w.all)+'</button>'+(focus?'<button type="button" class="divine-web-jump" data-divine-action="web-notes">'+esc(w.read)+' · '+active.length+' ↓</button>':'')+'</div></div>'+legend+'<div class="divine-web-layout"><div class="divine-web-atlas" aria-label="'+esc(w.tab)+'">'+svg+badges+nodes+'</div><aside class="divine-web-notes"><header><button type="button" class="divine-web-jump" data-divine-action="web-map">↑ '+esc(w.map)+'</button><small>'+active.length+' '+esc(w.count)+'</small><h3>'+esc(title)+'</h3></header>'+focusCard+(records||'<p class="divine-web-empty">'+esc(w.none)+'</p>')+'</aside></div><p class="divine-web-hint">'+esc(w.hint)+'</p></section>'
}
