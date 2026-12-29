import {src,titleFor,kindTitle,type Entry,type Lang} from './data'
import {icon} from './ui-icons'
import './art-gallery.css'
export const artWords={
 en:{title:'Illustrated atlas',sub:'Original environment concepts',view:'View paintings',expand:'Open full illustration',interpretation:'Environment concept · artistic interpretation',map:'Open place record',previous:'Previous illustration',next:'Next illustration',close:'Close illustration',section:'Painted world'},
 ru:{title:'Иллюстрированный атлас',sub:'Авторские концепты окружения',view:'Посмотреть иллюстрации',expand:'Открыть большую иллюстрацию',interpretation:'Концепт окружения · художественная интерпретация',map:'Открыть запись места',previous:'Предыдущая иллюстрация',next:'Следующая иллюстрация',close:'Закрыть иллюстрацию',section:'Живописный мир'},
 uk:{title:'Ілюстрований атлас',sub:'Авторські концепти середовища',view:'Переглянути ілюстрації',expand:'Відкрити велику ілюстрацію',interpretation:'Концепт середовища · художня інтерпретація',map:'Відкрити запис місця',previous:'Попередня ілюстрація',next:'Наступна ілюстрація',close:'Закрити ілюстрацію',section:'Мальований світ'},
} as const
export const illustratedPlaces=(entries:Entry[],allowed:(e:Entry)=>boolean)=>{const seen=new Set<string>();return entries.filter(e=>e.art&&allowed(e)).sort((a,b)=>Number(b.kind==='country-heraldry')-Number(a.kind==='country-heraldry')||Number(b.type==='place')-Number(a.type==='place')||b.priority-a.priority).filter(e=>{if(seen.has(e.art!))return false;seen.add(e.art!);return true})}
export function createArtGallery({getLang,getEntries,onPlace,setLang}:{getLang:()=>Lang;getEntries:()=>Entry[];onPlace:(entry:Entry)=>void;setLang?:(l:Lang)=>void}){
 const dialog=document.createElement('dialog');dialog.className='art-lightbox';dialog.setAttribute('aria-labelledby','artLightboxTitle')
 dialog.innerHTML='<header class="art-lightbox-head"><div><small data-art-word="section"></small><h2 id="artLightboxTitle"></h2><span class="art-lightbox-kind"></span></div><button class="art-lightbox-icon" data-art-action="close" type="button">'+icon('cross')+'</button></header><figure class="art-lightbox-figure"><img alt=""><button type="button" class="art-lightbox-arrow art-prev" data-art-action="previous">'+icon('previous')+'</button><button type="button" class="art-lightbox-arrow art-next" data-art-action="next">'+icon('next')+'</button></figure><footer class="art-lightbox-foot"><div><span class="art-lightbox-count"></span></div><button type="button" class="art-lightbox-map" data-art-action="map">'+icon('location')+'<span data-art-word="map"></span>'+icon('arrow')+'</button></footer>'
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
 function open(e:Entry,context?:Entry[]){if(!e.art)return;lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;list=[...(context??getEntries())];const ix=list.findIndex(x=>x.art===e.art);if(ix>=0){list[ix]=e;index=ix}else{list=[e,...list];index=0}update();if(!dialog.open)dialog.showModal();q<HTMLButtonElement>('[data-art-action=close]').focus({preventScroll:true})}
 function step(d:number){if(list.length<2)return;index=(index+d+list.length)%list.length;update()}
 dialog.addEventListener('click',e=>{const a=(e.target as HTMLElement).closest<HTMLElement>('[data-art-action]')?.dataset.artAction;if(a==='close')dialog.close();else if(a==='previous')step(-1);else if(a==='next')step(1);else if(a==='map'){const entry=list[index];lastFocus=null;dialog.close();if(indexDialog.open){indexFocus=null;indexDialog.close()}if(entry)onPlace(entry)}})
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}})
 dialog.addEventListener('close',()=>{lastFocus?.focus({preventScroll:true});lastFocus=null})
 const indexDialog=document.createElement('dialog');indexDialog.className='art-index-dialog';indexDialog.setAttribute('aria-labelledby','artIndexTitle')
 indexDialog.innerHTML='<header class="art-index-head"><div><small>WEND · THE LIVING ATLAS</small><h2 id="artIndexTitle"></h2><p id="artIndexSub"></p></div><div class="art-index-head-actions"><div class="art-index-langs">'+(['en','uk','ru'] as const).map(l=>'<button type="button" data-gallery-lang="'+l+'">'+l.toUpperCase()+'</button>').join('')+'</div><button type="button" class="art-lightbox-icon" data-gallery-action="close">'+icon('cross')+'</button></div></header><section class="art-index-feature" id="artIndexFeature"></section><div class="art-index-body"><div class="art-index-tools"><div class="art-index-filter"></div><label class="art-index-search">'+icon('search')+'<input type="search" id="artIndexSearch" autocomplete="off"></label><span id="artIndexCount" role="status" aria-live="polite"></span></div><div class="art-index-grid"></div></div><footer class="art-index-footer"></footer>'
 document.body.append(indexDialog)
 new ResizeObserver(entries=>{const h=entries[0]?.contentRect.height??0;if(h>0)indexDialog.style.setProperty('--gallery-head-h',indexDialog.querySelector<HTMLElement>('.art-index-head')!.offsetHeight+'px')}).observe(indexDialog.querySelector('.art-index-head')!)
 const iq=<T extends HTMLElement>(s:string)=>indexDialog.querySelector<T>(s)!
 let indexFocus:HTMLElement|null=null,galleryFilter:'all'|'realms'|'cities'|'lands'|'events'='all',visiblePaintings:Entry[]=[]
 const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
 const normalize=(s:string)=>s.toLocaleLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
 const galleryWords={
  en:{open:'Open the full gallery',title:'The painted world',sub:'An illustrated journey across the cities, kingdoms and landscapes of WEND.',feature:'FEATURED LANDSCAPE',featureText:'Every city holds a different view of the same world. Explore the original environment designs, then follow them back to the living map.',all:'All paintings',realms:'Realms',cities:'Cities',lands:'Landmarks & landscapes',events:'Historical events',search:'Find a painting',count:'paintings',empty:'No paintings match this filter.',footer:'Original environment concepts · artistic interpretations'},
  ru:{open:'Открыть большую галерею',title:'Живописный мир',sub:'Иллюстрированное путешествие по городам, державам и землям Вэнда.',feature:'ИЗБРАННЫЙ ПЕЙЗАЖ',featureText:'У каждого города свой взгляд на единый мир. Посмотрите авторские концепты окружения, а затем вернитесь к соответствующим местам живого атласа.',all:'Все иллюстрации',realms:'Державы',cities:'Города',lands:'Земли и места',events:'Исторические события',search:'Найти иллюстрацию',count:'иллюстрации',empty:'Нет иллюстраций по этому запросу.',footer:'Авторские концепты окружения · художественная интерпретация'},
  uk:{open:'Відкрити велику галерею',title:'Мальований світ',sub:'Ілюстрована подорож містами, державами й землями Венду.',feature:'ОБРАНИЙ ПЕЙЗАЖ',featureText:'Кожне місто має власний погляд на єдиний світ. Перегляньте авторські концепти середовища, а тоді поверніться до відповідних місць живого атласу.',all:'Усі ілюстрації',realms:'Держави',cities:'Міста',lands:'Землі й місця',events:'Історичні події',search:'Знайти ілюстрацію',count:'ілюстрації',empty:'Немає ілюстрацій за цим запитом.',footer:'Авторські концепти середовища · художня інтерпретація'}
 } as const
 const isCityArtwork=(e:Entry)=>['city','capital','settlement','fortress'].includes(e.kind)
 function renderIndexGrid(){
   const lang=getLang(),w=galleryWords[lang],q=normalize(iq<HTMLInputElement>('#artIndexSearch').value.trim())
   visiblePaintings=getEntries().filter(e=>{
     const group=e.type==='chronicle'||e.kind==='historic-site'?'events':e.kind==='country-heraldry'?'realms':isCityArtwork(e)?'cities':'lands'
     return(galleryFilter==='all'||galleryFilter===group)&&(!q||normalize(Object.values(e.names).join(' ')+' '+e.aliases.join(' ')).includes(q))
   })
   iq('#artIndexCount').textContent=visiblePaintings.length+' · '+w.count
   iq('.art-index-filter').innerHTML=(['all','realms','cities','lands','events'] as const).map(f=>'<button type="button" data-gallery-filter="'+f+'" aria-pressed="'+String(f===galleryFilter)+'">'+escape(w[f])+'</button>').join('')
   iq('.art-index-grid').innerHTML=visiblePaintings.length?visiblePaintings.map(e=>'<button type="button" class="gallery-full-card" data-gallery-open="'+escape(e.id)+'"><img loading="lazy" alt="" src="'+escape(src(e.art!.replace('map/illustrations/','map/illustrations/thumbs/')))+'"><span><small>'+escape(kindTitle(lang,e))+'</small><strong>'+escape(titleFor(e,lang))+'</strong></span>'+icon('maximize')+'</button>').join(''):'<p class="art-index-empty">'+escape(w.empty)+'</p>'
 }
 function renderIndex(){
   const lang=getLang(),w=galleryWords[lang],entries=getEntries(),featured=entries.find(e=>e.id==='psd-131')??entries[0]
   iq('#artIndexTitle').textContent=w.title;iq('#artIndexSub').textContent=w.sub
   const search=iq<HTMLInputElement>('#artIndexSearch');search.placeholder=w.search;search.setAttribute('aria-label',w.search)
   iq<HTMLButtonElement>('[data-gallery-action=close]').setAttribute('aria-label',artWords[lang].close)
   indexDialog.querySelectorAll<HTMLButtonElement>('[data-gallery-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.galleryLang===lang)))
   iq('#artIndexFeature').innerHTML=featured?'<button class="art-index-feature-art" type="button" data-gallery-feature="'+escape(featured.id)+'"><img alt="'+escape(titleFor(featured,lang))+'" src="'+escape(src(featured.art!))+'">'+icon('maximize')+'</button><div><small>'+escape(w.feature)+'</small><h3>'+escape(titleFor(featured,lang))+'</h3><p>'+escape(w.featureText)+'</p><div class="art-index-tally">'+entries.length+' <span>'+escape(w.count)+'</span></div></div>':''
   iq('.art-index-footer').hidden=true;renderIndexGrid()
 }
 function openIndex(){
   indexFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;galleryFilter='all';iq<HTMLInputElement>('#artIndexSearch').value='';renderIndex()
   if(!indexDialog.open)indexDialog.showModal();indexDialog.scrollTop=0;iq<HTMLButtonElement>('[data-gallery-action=close]').focus({preventScroll:true})
 }
 indexDialog.addEventListener('click',e=>{
   const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return
   if(b.dataset.galleryAction==='close')indexDialog.close()
   else if(b.dataset.galleryLang&&setLang)setLang(b.dataset.galleryLang as Lang)
   else if(b.dataset.galleryFilter){galleryFilter=b.dataset.galleryFilter as typeof galleryFilter;renderIndexGrid();iq<HTMLButtonElement>('[data-gallery-filter="'+galleryFilter+'"]').focus({preventScroll:true})}
   else if(b.dataset.galleryOpen||b.dataset.galleryFeature){const entry=getEntries().find(x=>x.id===(b.dataset.galleryOpen??b.dataset.galleryFeature));if(entry)open(entry,b.dataset.galleryOpen?visiblePaintings:undefined)}
 })
 iq<HTMLInputElement>('#artIndexSearch').addEventListener('input',renderIndexGrid)
 indexDialog.addEventListener('close',()=>{indexFocus?.focus({preventScroll:true});indexFocus=null})

 return {open,openIndex,isOpen:()=>dialog.open,refresh:()=>{if(dialog.open)update();if(indexDialog.open)renderIndex()}}
}
