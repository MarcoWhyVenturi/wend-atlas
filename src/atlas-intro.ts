import {src,type Lang} from './data'
import './atlas-intro.css'

const copy={
 en:{eyebrow:'FIRST JOURNEY',title:'Your first steps in WEND',summary:'Take a short journey through the heartlands, from coast to city, and discover how to explore the living atlas.',start:'Begin the Heartlands journey',skip:'Explore on my own',guide:'Show the introduction',intro:'A world to discover',note:'A six-stop geographic introduction. Pause or leave at any time.',step1:'Drag to explore; zoom with the wheel, pinch or map controls.',step2:'Select a place to read its painted chronicle. Switch between flat map and living relief.',step3:'Use the layers to explore politics, nature or historical eras. Spoilers stay hidden unless enabled.',close:'Close',guideHelp:'Take the introductory route again whenever you wish.'},
 ru:{eyebrow:'ПЕРВОЕ ПУТЕШЕСТВИЕ',title:'Первые шаги в ВЭНДЕ',summary:'Отправьтесь в короткое путешествие по сердцу материка, от побережья до города, и познакомьтесь с живым атласом.',start:'Начать путешествие по материку',skip:'Исследовать самостоятельно',guide:'Показать вступление',intro:'Мир, который стоит открыть',note:'Обзорное путешествие из шести остановок. Его можно поставить на паузу или покинуть в любой момент.',step1:'Перетаскивайте карту; меняйте масштаб колесом, двумя пальцами или кнопками карты.',step2:'Выберите место, чтобы прочитать его иллюстрированную хронику. Переключайтесь между плоской картой и живым рельефом.',step3:'Используйте слои для изучения политики, природы и исторических эпох. Спойлеры скрыты, пока вы их не включите.',close:'Закрыть',guideHelp:'Вступительное путешествие можно повторить в любой момент.'},
 uk:{eyebrow:'ПЕРША ПОДОРОЖ',title:'Перші кроки у ВЕНДІ',summary:'Вирушайте в коротку подорож серцем материка, від узбережжя до міста, і познайомтеся з живим атласом.',start:'Почати подорож материком',skip:'Досліджувати самостійно',guide:'Показати вступ',intro:'Світ, який варто відкрити',note:'Оглядова подорож із шести зупинок. Її можна призупинити або залишити будь-коли.',step1:'Перетягуйте мапу; змінюйте масштаб коліщатком, двома пальцями або кнопками мапи.',step2:'Оберіть місце, щоб прочитати його ілюстровану хроніку. Перемикайтеся між пласкою мапою і живим рельєфом.',step3:'Використовуйте шари для вивчення політики, природи й історичних епох. Спойлери приховано, доки ви їх не ввімкнете.',close:'Закрити',guideHelp:'Вступну подорож можна повторити будь-коли.'}
} as const
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const VISITED='wend-atlas-intro-v1'
export const introStorageKey=VISITED
export function introDismissed(storage:Pick<Storage,'getItem'>){try{return storage.getItem(VISITED)==='done'}catch{return false}}
export function saveIntroDismissed(storage:Pick<Storage,'setItem'>){try{storage.setItem(VISITED,'done')}catch{/* storage disabled: retain in session */}}

export function createAtlasIntro(p:{panel:HTMLElement;guide:HTMLDialogElement;getLang:()=>Lang;onStart:()=>void}){
 let dismissed=false
 try{dismissed=introDismissed(localStorage)}catch{/* private browsing */}
 const intro=document.createElement('dialog')
 intro.className='atlas-intro-dialog';intro.setAttribute('aria-labelledby','atlasIntroTitle')
 document.body.append(intro)
 const c=()=>copy[p.getLang()]
 let returnFocus:HTMLElement|null=null
 const firstVisit=()=>!dismissed
 function dismiss(){
  dismissed=true
  try{saveIntroDismissed(localStorage)}catch{}
  p.panel.querySelector('.atlas-intro-card')?.remove()
 }
 function start(){
  dismiss();if(intro.open)intro.close();if(p.guide.open)p.guide.close();returnFocus=null;p.onStart()
 }
 function renderDialog(){
  const t=c()
  intro.innerHTML='<header class="atlas-intro-head"><div><small>'+esc(t.eyebrow)+'</small><h2 id="atlasIntroTitle">'+esc(t.intro)+'</h2></div><button type="button" data-intro-close aria-label="'+esc(t.close)+'" title="'+esc(t.close)+'">×</button></header><img class="atlas-intro-art" alt="" src="'+esc(src('map/illustrations/union.webp'))+'"><div class="atlas-intro-body"><p>'+esc(t.summary)+'</p><ol>'+[t.step1,t.step2,t.step3].map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol><small>'+esc(t.note)+'</small><div class="atlas-intro-actions"><button type="button" data-intro-start>'+esc(t.start)+' <span aria-hidden="true">↗</span></button><button type="button" data-intro-skip>'+esc(t.skip)+'</button></div></div>'
 }
 function open(){
  returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;renderDialog();if(!intro.open)intro.showModal()
 }
 function skip(){
  dismiss();if(intro.open)intro.close()
  // Escape/cancel is not a repeated forced modal; only the optional card
  // appears on a welcome screen until consciously dismissed or started.
  if(!intro.open&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true})
 }
 intro.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest('button')
  if(b?.hasAttribute('data-intro-start'))start()
  else if(b?.hasAttribute('data-intro-skip'))skip()
  else if(b?.hasAttribute('data-intro-close')||ev.target===intro)intro.close()
 })
 intro.addEventListener('close',()=>{if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null})
 p.panel.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest('button')
  if(b?.hasAttribute('data-intro-open'))open()
  else if(b?.hasAttribute('data-intro-dismiss')){dismiss();p.panel.querySelector<HTMLElement>('.atlas-destination')?.focus({preventScroll:true})}
 })
 p.guide.addEventListener('click',ev=>{
  if((ev.target as HTMLElement).closest('[data-intro-guide]'))open()
 })
 function render(){
  const t=c(),hero=p.panel.querySelector('.welcome-hero')
  // Non-blocking and no camera/scene change until the visitor explicitly starts.
  p.panel.querySelector('.atlas-intro-card')?.remove()
  if(firstVisit()&&hero){
   const card=document.createElement('section');card.className='atlas-intro-card';card.setAttribute('aria-label',t.title)
   card.innerHTML='<div class="atlas-intro-card-copy"><small>'+esc(t.eyebrow)+'</small><h2>'+esc(t.title)+'</h2><p>'+esc(t.summary)+'</p></div><div class="atlas-intro-actions"><button type="button" data-intro-open>'+esc(t.guide)+' <span aria-hidden="true">›</span></button><button type="button" data-intro-dismiss>'+esc(t.skip)+'</button></div>'
   const target=p.panel.querySelector('.atlas-numbers')??hero;target.after(card)
  }
  let replay=p.guide.querySelector<HTMLElement>('.atlas-intro-replay')
  if(!replay){
   replay=document.createElement('section');replay.className='atlas-intro-replay';p.guide.append(replay)
  }
  replay.innerHTML='<p>'+esc(t.guideHelp)+'</p><button type="button" data-intro-guide>'+esc(t.guide)+' <span aria-hidden="true">›</span></button>'
  if(intro.open)renderDialog()
 }
 return {render,open,firstVisit}
}
