import {src,titleFor,type Entry,type Lang} from './data'
import {pantheon,pantheonCopy,type Alignment,type Deity} from './pantheon'
import {icon} from './ui-icons'
import {renderRelations,relationWords} from './pantheon-relations'
import './pantheon.css'
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const groups:Alignment[]=['dark','light','neutral']
export function createPantheonUI(o:{getLang:()=>Lang;setLang:(l:Lang)=>void;getSpoilers:()=>boolean;lookup:(id:string)=>Entry|undefined;onPlace:(e:Entry)=>void}){
 const dialog=document.createElement('dialog');dialog.className='pantheon-dialog';dialog.setAttribute('aria-labelledby','pantheon-title');document.body.append(dialog)
 let current:Deity|null=null,group:Alignment='dark',last:HTMLElement|null=null,web=false,graphFocus:string|null=null
 const loc=()=>pantheonCopy[o.getLang()]
 const image=(d:Deity,thumb=false)=>src('map/pantheon/'+(thumb?'thumbs/':'')+d.id+'.webp')
 const byId=(id:string)=>pantheon.find(d=>d.id===id)
 function render(){
  const w=loc(),l=o.getLang(),rw=relationWords(l)
  const header='<header class="pantheon-head"><div><small>WEND · '+esc(w.sub)+'</small><h2 id="pantheon-title">'+esc(w.title)+'</h2></div><div class="pantheon-head-actions"><nav class="pantheon-langs" aria-label="Language">'+(['en','uk','ru'] as Lang[]).map(x=>'<button type="button" data-divine-lang="'+x+'" aria-pressed="'+(x===l)+'">'+x.toUpperCase()+'</button>').join('')+'</nav><button type="button" class="pantheon-icon" data-divine-action="close" title="'+esc(w.close)+'" aria-label="'+esc(w.close)+'">'+icon('cross')+'</button></div></header>'
  const tab='<nav class="pantheon-tabs" aria-label="'+esc(w.all)+'">'+groups.map(g=>'<button type="button" class="pantheon-tab '+g+'" data-divine-group="'+g+'" aria-pressed="'+(!web&&group===g)+'"><span>◆</span>'+esc(w[g])+'<small>6</small></button>').join('')+'<button type="button" class="pantheon-tab web" data-divine-action="web" aria-pressed="'+web+'">'+icon('route')+esc(rw.tab)+'</button></nav>'
  let body=''
  if(current){
    const d=current,links=(d.links??[]).map(link=>{const other=byId(link.id);return other?'<button type="button" class="divine-link" data-divine-id="'+other.id+'"><img src="'+esc(image(other,true))+'" alt=""><span><strong>'+esc(other.name[l])+'</strong><small>'+esc(link.label[l])+'</small></span>'+icon('chevr')+'</button>':''}).join('')
    const places=(d.places??[]).map(id=>{const e=o.lookup(id);return e?'<button type="button" class="divine-link" data-divine-place="'+id+'">'+icon('location')+'<span>'+esc(titleFor(e,l))+'</span>'+icon('chevr')+'</button>':''}).join('')
    body='<section class="pantheon-detail '+d.alignment+'"><figure class="divine-portrait"><img src="'+esc(image(d))+'" alt="'+esc(d.name[l])+'"><figcaption>'+esc(w.portrait)+'</figcaption></figure><div class="divine-text"><button type="button" class="divine-back" data-divine-action="back">'+icon('previous')+esc(web?rw.back:w.back)+'</button><div class="divine-side">◆ '+esc(w[d.alignment])+'</div><h3>'+esc(d.name[l])+'</h3><div class="divine-ideal"><small>'+esc(w.domain)+'</small><strong>'+esc(d.ideal[l])+'</strong></div><p>'+esc(d.body[l])+'</p>'+(d.spoiler?'<p class="divine-spoiler">'+esc(o.getSpoilers()?d.spoiler[l]:w.spoiler)+'</p>':'')+(links?'<div class="divine-links"><h4>'+esc(w.relations)+'</h4>'+links+'</div>':'')+(places?'<div class="divine-links"><h4>'+esc(w.places)+'</h4>'+places+'</div>':'')+'</div></section>'
  }else if(web){body=renderRelations(l,graphFocus)}else{
    body='<p class="pantheon-intro">'+esc(w.overview)+'</p><p class="pantheon-intro divine-sacrifice">'+esc(w.sacrifice)+'</p><div class="pantheon-grid '+group+'">'+pantheon.filter(d=>d.alignment===group).map(d=>'<button type="button" class="divine-card" data-divine-id="'+d.id+'"><img loading="lazy" src="'+esc(image(d,true))+'" alt=""><span><strong>'+esc(d.name[l])+'</strong><small>'+esc(d.ideal[l])+'</small></span>'+icon('chevr')+'</button>').join('')+'</div>'
  }
  dialog.innerHTML=header+tab+'<div class="pantheon-content">'+body+'</div><footer class="pantheon-footer">'+esc(w.source)+'</footer>'
 }
 function open(id?:string){if(!dialog.open){last=document.activeElement instanceof HTMLElement?document.activeElement:null;if(last?.closest("#searchResults"))last=document.getElementById("searchInput")}web=false;graphFocus=null;current=id?byId(id)??null:null;if(current)group=current.alignment;render();if(!dialog.open)dialog.showModal();dialog.querySelector<HTMLButtonElement>('[data-divine-action=close]')?.focus({preventScroll:true})}
 dialog.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest<HTMLElement>('button');if(!b)return
  if(b.dataset.divineLang){o.setLang(b.dataset.divineLang as Lang);return}
  if(b.dataset.divineGroup){group=b.dataset.divineGroup as Alignment;current=null;web=false;graphFocus=null;render();dialog.querySelector<HTMLButtonElement>('[data-divine-group='+group+']')?.focus({preventScroll:true});return}
  if(b.dataset.divineGraphFocus){graphFocus=b.dataset.divineGraphFocus==='all'?null:b.dataset.divineGraphFocus;current=null;web=true;render();dialog.querySelector<HTMLButtonElement>('[data-divine-graph-focus="'+(graphFocus??'all')+'"]')?.focus({preventScroll:true});return}
  if(b.dataset.divineAction==='web-notes'){dialog.querySelector('.divine-web-notes')?.scrollIntoView({block:'start',behavior:'smooth'});return}
  if(b.dataset.divineAction==='web-map'){dialog.querySelector('.divine-web-atlas')?.scrollIntoView({block:'start',behavior:'smooth'});return}
  if(b.dataset.divineAction==='web'){current=null;web=true;render();dialog.querySelector<HTMLButtonElement>('[data-divine-action=web]')?.focus({preventScroll:true});return}
  if(b.dataset.divineId){current=byId(b.dataset.divineId)??null;if(current)group=current.alignment;render();dialog.querySelector<HTMLButtonElement>('[data-divine-action=back]')?.focus({preventScroll:true});return}
  if(b.dataset.divinePlace){const e=o.lookup(b.dataset.divinePlace);last=null;dialog.close();if(e)o.onPlace(e);return}
  if(b.dataset.divineAction==='back'){const id=current?.id;current=null;render();if(web)dialog.querySelector<HTMLButtonElement>('[data-divine-graph-focus="'+(graphFocus??id??'all')+'"]')?.focus({preventScroll:true});else dialog.querySelector<HTMLButtonElement>('[data-divine-id='+id+']')?.focus({preventScroll:true})}
  else if(b.dataset.divineAction==='close')dialog.close()
 })
 dialog.addEventListener('close',()=>{last?.focus({preventScroll:true});last=null})
 return {open,refresh(){if(dialog.open)render()},isOpen:()=>dialog.open}
}
