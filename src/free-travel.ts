import {type Entry,type Lang,titleFor} from './data'
import {icon} from './ui-icons'
import {findTravelPlan,travelPlaceIds,type TravelLeg,type TravelMode,type TravelPlan} from './free-travel-network'
import './free-travel.css'
export {findTravelPlan,travelPlaceIds,type TravelLeg,type TravelMode,type TravelPlan} from './free-travel-network'

const en={
 title:'Free travel',sub:'Trace your own route across WEND',origin:'Starting place',destination:'Destination',choose:'Choose a mapped place',mode:'Method of travel',
 mixed:'Land & sea',land:'Roads',sea:'Sea',calculate:'Plan journey',swap:'Reverse direction',reset:'Clear route',close:'Close route planner',
 empty:'Choose two different places to calculate an exploratory route.',same:'Choose a different destination.',noRoute:'No connected route is charted for these places in this mode. Try another mode or destination.',
 route:'Your itinerary',distance:'Map distance',unit:'chart units',stops:'Stops',show:'Show this leg on the map',showAll:'Show route on the map',
 note:'Distances are chart units (1 unit = 1% of the map width), not kilometres or travel time. Roads and sea courses are guides.',
 routeNotice:'Local harbour passages and access may vary by era.',
 from:'From',to:'To',clearPreview:'Remove route from map'
}
const uk:typeof en={
 title:'Вільна подорож',sub:'Прокладіть власний маршрут Вендом',origin:'Початкове місце',destination:'Місце призначення',choose:'Оберіть місце на мапі',mode:'Спосіб подорожі',
 mixed:'Сушею й морем',land:'Дорогами',sea:'Морем',calculate:'Прокласти маршрут',swap:'Поміняти місцями',reset:'Очистити маршрут',close:'Закрити планувальник',
 empty:'Оберіть два різні місця, щоб прокласти дослідницький маршрут.',same:'Оберіть інше місце призначення.',noRoute:'У цьому режимі на мапі немає сполучення між цими місцями. Спробуйте інший спосіб подорожі або місце.',
 route:'Ваш маршрут',distance:'Відстань на мапі',unit:'од. мапи',stops:'Зупинки',show:'Показати цю ділянку на мапі',showAll:'Показати маршрут на мапі',
 note:'Відстані вказано в одиницях мапи (1 одиниця = 1% її ширини), а не в кілометрах чи часі подорожі. Дороги й морські курси є орієнтовними.',
 routeNotice:'Місцеві переходи до гаваней та доступність можуть залежати від епохи.',
 from:'Звідки',to:'Куди',clearPreview:'Прибрати маршрут з мапи'
}
const ru:typeof en={
 title:'Свободное путешествие',sub:'Проложите собственный маршрут по Венду',origin:'Начальная точка',destination:'Место назначения',choose:'Выберите место на карте',mode:'Способ путешествия',
 mixed:'По суше и морю',land:'По дорогам',sea:'По морю',calculate:'Проложить маршрут',swap:'Поменять местами',reset:'Очистить маршрут',close:'Закрыть планировщик',
 empty:'Выберите два разных места, чтобы проложить исследовательский маршрут.',same:'Выберите другое место назначения.',noRoute:'В этом режиме на карте нет соединения между этими местами. Попробуйте другой способ путешествия или место.',
 route:'Ваш маршрут',distance:'Расстояние на карте',unit:'ед. карты',stops:'Остановки',show:'Показать этот отрезок на карте',showAll:'Показать маршрут на карте',
 note:'Расстояния указаны в единицах карты (1 единица = 1% ее ширины), а не в километрах или времени путешествия. Дороги и морские курсы ориентировочны.',
 routeNotice:'Переходы к гаваням и доступность могут зависеть от эпохи.',
 from:'Откуда',to:'Куда',clearPreview:'Убрать маршрут с карты'
}
export const freeTravelWords={en,uk,ru}
type Options={
 getLang:()=>Lang
 lookup:(id:string)=>Entry|undefined
 canReveal:(entry:Entry)=>boolean
 onShowLeg:(leg:TravelLeg,plan:TravelPlan)=>void
 onShowRoute?:(plan:TravelPlan)=>void
 onClearMap:()=>void
}
const esc=(s:string)=>s.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!))
export function createFreeTravelUI(o:Options){
 const dialog=document.createElement('dialog');dialog.className='free-travel-dialog';dialog.setAttribute('aria-labelledby','freeTravelTitle');document.body.append(dialog)
 let from='',to='',mode:TravelMode='mixed',plan:TravelPlan|null=null,calculated=false,preview=false
 const allow=(id:string)=>{const entry=o.lookup(id);return !!entry&&o.canReveal(entry)}
 const name=(id:string)=>{const item=o.lookup(id);return item&&allow(id)?titleFor(item,o.getLang()):''}
 const number=(value:number)=>new Intl.NumberFormat(o.getLang(),{maximumFractionDigits:2,minimumFractionDigits:0}).format(value)
 const clearPreview=()=>{if(preview){preview=false;o.onClearMap()}}
 function refresh(){
  const lang=o.getLang(),w=freeTravelWords[lang]
  if((from&&!allow(from))||(to&&!allow(to))){if(!allow(from))from='';if(!allow(to))to='';calculated=false;plan=null;clearPreview()}
  if(plan&&plan.stops.some(id=>!allow(id))){plan=null;calculated=false;clearPreview()}
  const choices=travelPlaceIds.filter(allow).sort((a,b)=>name(a).localeCompare(name(b),lang))
  const select=(id:string,value:string,label:string)=>'<label class="free-travel-field"><span>'+esc(label)+'</span><select name="'+id+'" data-free-travel-field="'+id+'"><option value="">'+esc(w.choose)+'</option>'+choices.map(k=>'<option value="'+esc(k)+'"'+(value===k?' selected':'')+'>'+esc(name(k))+'</option>').join('')+'</select></label>'
  const metric=plan?'<div class="free-travel-metrics"><div><small>'+esc(w.distance)+'</small><strong>'+number(plan.units)+' <span>'+esc(w.unit)+'</span></strong></div><div><small>'+esc(w.stops)+'</small><strong>'+plan.stops.length+'</strong></div></div>':''
  const status=plan?'<section class="free-travel-result"><header><h3>'+esc(w.route)+'</h3>'+metric+'</header><p class="free-travel-breakdown">'+esc(w.land)+': '+number(plan.landUnits)+' · '+esc(w.sea)+': '+number(plan.seaUnits)+' '+esc(w.unit)+'</p><ol>'+plan.legs.map((leg,i)=>'<li><div class="free-travel-leg-number">'+String(i+1).padStart(2,'0')+'</div><div class="free-travel-leg"><div class="free-travel-leg-type">'+icon(leg.mode==='sea'?'wave':'route')+'<span>'+esc(w[leg.mode])+' · '+number(leg.units)+' '+esc(w.unit)+'</span></div><strong>'+esc(name(leg.from))+' <span aria-hidden="true">→</span> '+esc(name(leg.to))+'</strong></div><button type="button" class="free-travel-view-leg" data-free-travel-leg="'+i+'" aria-label="'+esc(w.show+': '+name(leg.from)+' → '+name(leg.to))+'">'+icon('location')+'<span>'+esc(w.show)+'</span></button></li>').join('')+'</ol>'+(o.onShowRoute&&plan.legs.length>1?'<button class="free-travel-show-all" type="button" data-free-travel-action="show-all">'+icon('route')+esc(w.showAll)+'</button>':'')+'</section>':'<p class="free-travel-empty" role="status">'+esc(from===to&&from?w.same:calculated?w.noRoute:w.empty)+'</p>'
  dialog.innerHTML='<header class="free-travel-head"><div><small>'+esc(w.sub)+'</small><h2 id="freeTravelTitle">'+esc(w.title)+'</h2></div><button type="button" data-free-travel-action="close" class="free-travel-close" aria-label="'+esc(w.close)+'">'+icon('cross')+'</button></header><div class="free-travel-content"><form class="free-travel-form"><div class="free-travel-endpoints">'+select('from',from,w.origin)+'<button type="button" data-free-travel-action="swap" class="free-travel-swap" aria-label="'+esc(w.swap)+'" title="'+esc(w.swap)+'">⇄</button>'+select('to',to,w.destination)+'</div><fieldset><legend>'+esc(w.mode)+'</legend><div class="free-travel-modes">'+(['mixed','land','sea'] as const).map(m=>'<label><input type="radio" name="mode" value="'+m+'"'+(m===mode?' checked':'')+'><span>'+esc(w[m])+'</span></label>').join('')+'</div></fieldset><div class="free-travel-actions"><button type="submit"'+(!from||!to||from===to?' disabled':'')+'>'+icon('route')+esc(w.calculate)+'</button><button type="button" class="free-travel-secondary" data-free-travel-action="reset">'+esc(w.reset)+'</button>'+(preview?'<button type="button" class="free-travel-secondary" data-free-travel-action="clear-preview">'+esc(w.clearPreview)+'</button>':'')+'</div></form><div aria-live="polite">'+status+'</div><footer class="free-travel-note"><p>'+esc(w.note)+'</p><p>'+esc(w.routeNotice)+'</p></footer></div>'
 }
 function invalidate(){plan=null;calculated=false;clearPreview();refresh()}
 dialog.addEventListener('change',ev=>{
  const el=ev.target
  if(el instanceof HTMLSelectElement){if(el.name==='from')from=el.value;else if(el.name==='to')to=el.value;else return}
  else if(el instanceof HTMLInputElement&&el.name==='mode'&&['land','sea','mixed'].includes(el.value)){mode=el.value as TravelMode}
  else return
  invalidate()
  // Preserve keyboard position after replacing translated/derived controls.
  if(el instanceof HTMLSelectElement)dialog.querySelector<HTMLElement>('[name="'+el.name+'"]')?.focus({preventScroll:true})
  else dialog.querySelector<HTMLElement>('input[name="mode"][value="'+mode+'"]')?.focus({preventScroll:true})
 })
 dialog.addEventListener('submit',ev=>{ev.preventDefault();if(!from||!to||from===to)return;clearPreview();plan=findTravelPlan(from,to,mode,allow);calculated=true;refresh()})
 dialog.addEventListener('click',ev=>{
  if(!(ev.target instanceof Element))return
  const button=ev.target.closest<HTMLButtonElement>('button');if(!button)return
  const action=button.dataset.freeTravelAction
  if(action==='close'){dialog.close();return}
  if(action==='swap'){[from,to]=[to,from];invalidate();return}
  if(action==='reset'){from='';to='';mode='mixed';invalidate();return}
  if(action==='clear-preview'){clearPreview();refresh();return}
  if(!plan)return
  if(action==='show-all'&&o.onShowRoute){preview=true;dialog.close();o.onShowRoute(plan);return}
  const index=button.dataset.freeTravelLeg!==undefined?Number(button.dataset.freeTravelLeg):-1
  const leg=plan.legs[index];if(leg&&plan.stops.every(allow)){preview=true;dialog.close();o.onShowLeg(leg,plan)}
 })
 return {open(origin?:string){if(origin&&travelPlaceIds.includes(origin)&&allow(origin)&&origin!==from){from=origin;plan=null;calculated=false;clearPreview()}refresh();if(!dialog.open)dialog.showModal();dialog.querySelector<HTMLElement>('[name="from"]')?.focus({preventScroll:true})},refresh,clearPreview,getPlan:()=>plan}
}
