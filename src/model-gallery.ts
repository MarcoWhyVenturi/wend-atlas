import {collectionEntries,collectionWords,type CollectionEntry} from './model-collection'
import {type Entry,type Lang,titleFor,kindTitle,src} from './data'
import {icon} from './ui-icons'
import './model-gallery.css'
export const signatureLandmarkIds=['psd-131','psd-137','psd-141','psd-145','psd-146','psd-147','psd-162','psd-168','psd-173','psd-181','psd-183','psd-144','psd-151','psd-177','psd-179','psd-180','psd-182','psd-142','psd-152','psd-156','psd-166','psd-143','psd-150','psd-149','psd-167','psd-171','psd-176','psd-178','supp-irvainen-north-city','supp-irvainen-east-village','supp-irvainen-innereast-village','supp-irvainen-west-village','supp-irvainen-south-village'] as const
type Category='all'|'life'|'landmarks'|'heraldry'
type Exhibit={id:string;group:Exclude<Category,'all'>;image:string;entry?:Entry;life?:CollectionEntry;name:string;kind:string}
const words={
 en:{title:'The cartographer’s model gallery',sub:'Explore the real geometry behind the living atlas. Rotate every study, preview its motion and export a portable GLB for Blender.',all:'All studies',life:'Living studies',landmarks:'Landmark models',heraldry:'Heraldic shields',inspect:'Inspect model',map:'Open on map',search:'Find a model',empty:'No models match this search.',count:'studies',close:'Close model gallery',hero:'Signature landmark',caption:'Live model render',crest:'Original heraldic symbol · inspect its relief',note:'All visual models interpret the existing world; no new canonical geography is implied.'},
 ru:{title:'Галерея моделей картографа',sub:'Исследуйте настоящую геометрию живого атласа. Вращайте модели, изучайте анимацию и экспортируйте GLB для Blender.',all:'Все модели',life:'Живые модели',landmarks:'Знаковые места',heraldry:'Геральдические щиты',inspect:'Рассмотреть модель',map:'Открыть на карте',search:'Найти модель',empty:'Нет моделей по этому запросу.',count:'модели',close:'Закрыть галерею моделей',hero:'Уникальная достопримечательность',caption:'Рендер настоящей модели',crest:'Оригинальный герб · откройте его объем',note:'Модели художественно интерпретируют существующий мир, не меняя каноническую географию.'},
 uk:{title:'Галерея моделей картографа',sub:'Досліджуйте справжню геометрію живого атласу. Обертайте моделі, переглядайте анімацію та експортуйте GLB для Blender.',all:'Усі моделі',life:'Живі моделі',landmarks:'Знакові місця',heraldry:'Геральдичні щити',inspect:'Роздивитися модель',map:'Відкрити на мапі',search:'Знайти модель',empty:'Немає моделей за цим запитом.',count:'моделі',close:'Закрити галерею моделей',hero:'Унікальна пам’ятка',caption:'Рендер справжньої моделі',crest:'Оригінальний герб · відкрийте його об’єм',note:'Моделі художньо інтерпретують наявний світ, не змінюючи канонічну географію.'}
} as const
const slug=(s:string)=>s.toLocaleLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
export function createModelGallery(o:{getLang:()=>Lang;setLang:(lang:Lang)=>void;lookup:(id:string)=>Entry|undefined;getRealms:()=>Entry[];inspectPlace:(e:Entry)=>void;inspectLife:(id:string)=>void;onPlace:(e:Entry)=>void}){
 const d=document.createElement('dialog');d.className='model-index-dialog';d.setAttribute('aria-labelledby','modelIndexTitle')
 d.innerHTML='<header class="model-index-head"><div><small>WEND · THE LIVING ATLAS</small><h2 id="modelIndexTitle"></h2><p id="modelIndexSub"></p></div><div class="model-index-head-actions"><nav class="model-index-langs" aria-label="Language">'+(['en','uk','ru'] as Lang[]).map(l=>'<button type="button" data-model-index-lang="'+l+'" aria-label="'+({en:'English',uk:'Українська',ru:'Русский'})[l]+'" aria-pressed="false">'+l.toUpperCase()+'</button>').join('')+'</nav><button class="model-index-close" type="button" data-model-index-action="close">'+icon('cross')+'</button></div></header><div class="model-index-hero"></div><div class="model-index-tools"><div class="model-index-filters"></div><label class="model-index-search">'+icon('search')+'<input id="modelIndexSearch" type="search" autocomplete="off"></label><span id="modelIndexCount" role="status" aria-live="polite"></span></div><div class="model-index-grid"></div><footer class="model-index-footer"></footer>'
 document.body.append(d);new ResizeObserver(entries=>{if(entries[0]?.contentRect.height)d.style.setProperty('--model-head-h',d.querySelector<HTMLElement>('.model-index-head')!.offsetHeight+'px')}).observe(d.querySelector('.model-index-head')!);const q=<T extends HTMLElement>(s:string)=>d.querySelector<T>(s)!
 let filter:Category='all',focus:HTMLElement|null=null,exhibits:Exhibit[]=[]
 function getExhibits(){
   const l=o.getLang(),w=words[l],c=collectionWords[l]
   const life=collectionEntries.map(x=>({id:x.id,group:'life' as const,image:'map/3d/collection/'+x.id+'.webp',life:x,name:x.title[l],kind:c[x.category]}))
   const landmarks=signatureLandmarkIds.map(id=>o.lookup(id)).filter((e):e is Entry=>!!e).map(e=>({id:e.id,group:'landmarks' as const,image:'map/3d/landmarks/'+e.id+'.webp',entry:e,name:titleFor(e,l),kind:kindTitle(l,e)}))
   const heraldry=o.getRealms().map(e=>({id:e.id,group:'heraldry' as const,image:'map/3d/crest-preview/'+e.id+'.webp',entry:e,name:titleFor(e,l),kind:w.crest}))
   return [...landmarks,...life,...heraldry] as Exhibit[]
 }
 function renderGrid(){
   const l=o.getLang(),w=words[l],term=slug(q<HTMLInputElement>('#modelIndexSearch').value.trim())
   exhibits=getExhibits().filter(x=>(filter==='all'||x.group===filter)&&(!term||slug(x.name+' '+x.kind+' '+(x.entry?Object.values(x.entry.names).join(' '):Object.values(x.life!.title).join(' '))).includes(term)))
   q('#modelIndexCount').textContent=exhibits.length+' · '+w.count
   q('.model-index-filters').innerHTML=(['all','landmarks','life','heraldry'] as const).map(k=>'<button type="button" data-model-index-filter="'+k+'" aria-pressed="'+String(k===filter)+'">'+esc(w[k])+'</button>').join('')
   q('.model-index-grid').innerHTML=exhibits.length?exhibits.map(x=>'<article class="model-index-card '+x.group+'"><button type="button" class="model-index-open" data-model-index-id="'+esc(x.id)+'"><img loading="lazy" alt="" src="'+esc(src(x.image))+'"><span class="model-index-card-text"><small>'+esc(x.kind)+'</small><strong>'+esc(x.name)+'</strong><span>'+icon('shape')+esc(w.inspect)+'</span></span></button>'+(x.entry?'<button class="model-index-map" type="button" data-model-index-place="'+esc(x.id)+'">'+icon('location')+'<span>'+esc(w.map)+'</span></button>':'')+'</article>').join(''):'<p class="model-index-empty">'+esc(w.empty)+'</p>'
 }
 function render(){
   const l=o.getLang(),w=words[l],v=o.lookup('psd-131')
   q('#modelIndexTitle').textContent=w.title;q('#modelIndexSub').textContent=w.sub;q('.model-index-head small').textContent=({en:'WEND · THE LIVING ATLAS',ru:'ВЭНД · ЖИВОЙ АТЛАС',uk:'ВЕНД · ЖИВИЙ АТЛАС'})[l]
   q('.model-index-close').setAttribute('aria-label',w.close);d.querySelectorAll<HTMLButtonElement>('[data-model-index-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modelIndexLang===l)))
   const search=q<HTMLInputElement>('#modelIndexSearch');search.placeholder=w.search;search.setAttribute('aria-label',w.search)
   q('.model-index-footer').hidden=true
   q('.model-index-hero').innerHTML=v?'<button type="button" data-model-index-id="psd-131"><img src="'+esc(src('map/3d/landmarks/psd-131-hero.webp'))+'" alt="'+esc(titleFor(v,l))+'"></button><div><small>'+esc(w.hero)+'</small><h3>'+esc(titleFor(v,l))+'</h3><p>'+esc(w.caption)+'</p><button class="model-hero-open" type="button" data-model-index-id="psd-131">'+icon('shape')+esc(w.inspect)+'</button></div>':''
   renderGrid()
 }
 function open(){focus=document.activeElement instanceof HTMLElement?document.activeElement:null;filter='all';q<HTMLInputElement>('#modelIndexSearch').value='';render();if(!d.open)d.showModal();d.scrollTop=0;q<HTMLButtonElement>('.model-index-close').focus({preventScroll:true})}
 function inspect(id:string){const x=getExhibits().find(e=>e.id===id);if(x?.entry)o.inspectPlace(x.entry);else if(x?.life)o.inspectLife(x.life.id)}
 d.addEventListener('click',e=>{
   const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return;
   if(b.dataset.modelIndexLang){o.setLang(b.dataset.modelIndexLang as Lang);return}
   if(b.dataset.modelIndexAction==='close')d.close()
   else if(b.dataset.modelIndexFilter){filter=b.dataset.modelIndexFilter as Category;renderGrid();q<HTMLButtonElement>('[data-model-index-filter="'+filter+'"]').focus({preventScroll:true})}
   else if(b.dataset.modelIndexId)inspect(b.dataset.modelIndexId)
   else if(b.dataset.modelIndexPlace){const entry=o.lookup(b.dataset.modelIndexPlace);if(entry){focus=null;d.close();o.onPlace(entry)}}
 })
 q<HTMLInputElement>('#modelIndexSearch').addEventListener('input',renderGrid)
 d.addEventListener('close',()=>{focus?.focus({preventScroll:true});focus=null})
 return {open,refresh(){if(d.open)render()}}
}
