import {src,titleFor,kindTitle,type Entry,type Lang} from './data'
import {icon} from './ui-icons'
import './art-gallery.css'
export const artWords={
 en:{title:'Illustrated atlas',sub:'Original environment concepts',view:'View paintings',expand:'Open full illustration',interpretation:'Environment concept · artistic interpretation',map:'Open place record',previous:'Previous illustration',next:'Next illustration',close:'Close illustration',section:'Painted world'},
 ru:{title:'Иллюстрированный атлас',sub:'Авторские концепты окружения',view:'Посмотреть иллюстрации',expand:'Открыть большую иллюстрацию',interpretation:'Концепт окружения · художественная интерпретация',map:'Открыть запись места',previous:'Предыдущая иллюстрация',next:'Следующая иллюстрация',close:'Закрыть иллюстрацию',section:'Живописный мир'},
 uk:{title:'Ілюстрований атлас',sub:'Авторські концепти середовища',view:'Переглянути ілюстрації',expand:'Відкрити велику ілюстрацію',interpretation:'Концепт середовища · художня інтерпретація',map:'Відкрити запис місця',previous:'Попередня ілюстрація',next:'Наступна ілюстрація',close:'Закрити ілюстрацію',section:'Мальований світ'},
} as const
export const illustratedPlaces=(entries:Entry[],allowed:(e:Entry)=>boolean)=>{const seen=new Set<string>();return entries.filter(e=>e.art&&allowed(e)).sort((a,b)=>Number(b.kind==='country-heraldry')-Number(a.kind==='country-heraldry')||b.priority-a.priority).filter(e=>{if(seen.has(e.art!))return false;seen.add(e.art!);return true})}
export function createArtGallery({getLang,getEntries,onPlace}:{getLang:()=>Lang;getEntries:()=>Entry[];onPlace:(entry:Entry)=>void}){
 const dialog=document.createElement('dialog');dialog.className='art-lightbox';dialog.setAttribute('aria-labelledby','artLightboxTitle')
 dialog.innerHTML='<header class="art-lightbox-head"><div><small data-art-word="section"></small><h2 id="artLightboxTitle"></h2><span class="art-lightbox-kind"></span></div><button class="art-lightbox-icon" data-art-action="close" type="button">'+icon('cross')+'</button></header><figure class="art-lightbox-figure"><img alt=""><button type="button" class="art-lightbox-arrow art-prev" data-art-action="previous">'+icon('previous')+'</button><button type="button" class="art-lightbox-arrow art-next" data-art-action="next">'+icon('next')+'</button></figure><footer class="art-lightbox-foot"><div><small data-art-word="interpretation"></small><span class="art-lightbox-count"></span></div><button type="button" class="art-lightbox-map" data-art-action="map">'+icon('location')+'<span data-art-word="map"></span>'+icon('arrow')+'</button></footer>'
 document.body.append(dialog)
 const q=<T extends HTMLElement>(s:string)=>dialog.querySelector<T>(s)!
 let list:Entry[]=[],index=0,lastFocus:HTMLElement|null=null
 function update(){
  const entry=list[index];if(!entry)return;const lang=getLang(),w=artWords[lang]
  q<HTMLElement>('#artLightboxTitle').textContent=titleFor(entry,lang);q<HTMLElement>('.art-lightbox-kind').textContent=kindTitle(lang,entry)
  const img=q<HTMLImageElement>('.art-lightbox-figure img');img.src=src(entry.art??entry.image);img.alt=titleFor(entry,lang)
  dialog.querySelectorAll<HTMLElement>('[data-art-word]').forEach(e=>e.textContent=w[e.dataset.artWord as keyof typeof w])
  for(const key of ['previous','next','close'] as const){const b=q<HTMLButtonElement>('[data-art-action='+key+']');b.title=w[key];b.setAttribute('aria-label',w[key]);b.hidden=list.length<2&&key!=='close'}
  q<HTMLElement>('.art-lightbox-count').textContent=String(index+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0')
 }
 function open(e:Entry){if(!e.art)return;lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;list=getEntries();const ix=list.findIndex(x=>x.art===e.art);if(ix>=0){list[ix]=e;index=ix}else{list=[e,...list];index=0}update();if(!dialog.open)dialog.showModal();q<HTMLButtonElement>('[data-art-action=close]').focus({preventScroll:true})}
 function step(d:number){if(list.length<2)return;index=(index+d+list.length)%list.length;update()}
 dialog.addEventListener('click',e=>{const a=(e.target as HTMLElement).closest<HTMLElement>('[data-art-action]')?.dataset.artAction;if(a==='close')dialog.close();else if(a==='previous')step(-1);else if(a==='next')step(1);else if(a==='map'){const entry=list[index];lastFocus=null;dialog.close();if(entry)onPlace(entry)}})
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}})
 dialog.addEventListener('close',()=>{lastFocus?.focus({preventScroll:true});lastFocus=null})
 return {open,isOpen:()=>dialog.open,refresh:()=>{if(dialog.open)update()}}
}
