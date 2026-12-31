import {places,src,tr,type Entry,type Lang} from './data'
import './realm-catalogue.css'

const copy={
 en:{browse:'Explore the realms',heading:'Realms & lands',intro:'From the seas of Vargen to the distant shores of Irvainen. Choose a crest to explore its land and history.',open:'Discover the land'},
 uk:{browse:'Дослідити держави й землі',heading:'Держави та землі',intro:'Від морів Варгену до далеких берегів Ірвайнену. Оберіть герб, щоб відкрити землю та її історію.',open:'Дослідити землю'},
 ru:{browse:'Исследовать государства и земли',heading:'Государства и земли',intro:'От морей Варгена до далеких берегов Ирвайнена. Выберите герб, чтобы открыть землю и ее историю.',open:'Исследовать землю'}
} as const
const esc=(s:string)=>s.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]!))
const crest=(e:Entry)=>src('map/3d/crests/'+e.id+'.png')
export const realmIds=places.filter(e=>e.kind==='country-heraldry').map(e=>e.id)

/** Exact heraldic source records only; no implied borders or political status. */
export function createRealmCatalogue(getLang:()=>Lang,lookup:(id:string)=>Entry|undefined,onTravel:(e:Entry)=>void){
 const dialog=document.createElement('dialog')
 dialog.className='realm-catalogue-dialog';dialog.setAttribute('aria-labelledby','realmCatalogueHeading')
 document.body.append(dialog)
 let restore:HTMLElement|null=null
 let travelling=false
 const items=()=>realmIds.map(lookup).filter((e):e is Entry=>!!e).sort((a,b)=>a.names[getLang()].localeCompare(b.names[getLang()],getLang()))
 function button(){const all=items(),w=copy[getLang()];return '<button type="button" class="realm-catalogue-launch" data-realm-catalogue><span class="realm-catalogue-crests" aria-hidden="true">'+['psd-76','psd-65','psd-73'].map(id=>all.find(e=>e.id===id)).filter((e):e is Entry=>!!e).map(e=>'<img src="'+esc(crest(e))+'" alt="">').join('')+'</span><span><strong>'+esc(w.browse)+'</strong><small>'+all.length+' · '+esc(tr(getLang(),'countries'))+'</small></span><span aria-hidden="true">›</span></button>'}
 function render(){
  if(!dialog.open)return
  const lang=getLang(),w=copy[lang],all=items()
  dialog.innerHTML='<header class="realm-catalogue-header"><div><span class="realm-catalogue-kicker">WEND · '+esc(tr(lang,'atlas'))+'</span><h2 id="realmCatalogueHeading">'+esc(w.heading)+'</h2><p>'+esc(w.intro)+'</p></div><button type="button" data-realm-close aria-label="'+esc(tr(lang,'close'))+'">×</button></header><div class="realm-catalogue-grid">'+all.map(e=>{
   const description=e.description?.[lang]??''
   return '<button type="button" class="realm-catalogue-card" data-realm-id="'+esc(e.id)+'"><span class="realm-catalogue-picture"><img class="realm-catalogue-art" src="'+esc(src(e.art??e.image))+'" alt="" loading="lazy"><span class="realm-catalogue-title"><img class="realm-catalogue-crest" src="'+esc(crest(e))+'" alt="" loading="lazy"><strong>'+esc(e.names[lang])+'</strong></span></span><span class="realm-catalogue-description">'+esc(description)+'</span><span class="realm-catalogue-open">'+esc(w.open)+' <span aria-hidden="true">→</span></span></button>'
  }).join('')+'</div>'
 }
 function open(){if(dialog.open)return;restore=document.activeElement as HTMLElement;travelling=false;dialog.showModal();render();dialog.scrollTop=0;dialog.querySelector<HTMLButtonElement>('[data-realm-close]')?.focus({preventScroll:true})}
 dialog.addEventListener('click',event=>{const b=(event.target as HTMLElement).closest<HTMLButtonElement>('button');if(event.target===dialog||b?.hasAttribute('data-realm-close')){dialog.close();return}const id=b?.dataset.realmId;if(id&&realmIds.includes(id)){const entry=lookup(id);if(entry){travelling=true;dialog.close();onTravel(entry)}}})
 dialog.addEventListener('close',()=>{if(!travelling&&restore?.isConnected)restore.focus({preventScroll:true});restore=null})
 return {button,open,render,close:()=>{if(dialog.open)dialog.close()}}
}
