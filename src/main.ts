import './style.css';
import {createAtlasScene} from './scene';
import {createAtlasAudio} from './sound';
import {entries,places,chronicles,byId,initialLayers,langs,src,tr,titleFor,kindTitle,confidenceTitle,localizedEra,sourceTitle,normalize,isCity,isLand,type Entry,type Lang,type Layer,type Biome} from './data';
import {icon} from './ui-icons';

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const app=$('app');
const storage={get:(k:string)=>{try{return localStorage.getItem(k)}catch{return null}},set:(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{}}};
let lang:Lang=langs.includes(storage.get('wend-atlas-language') as Lang)?storage.get('wend-atlas-language') as Lang:'en';
let mode:'2d'|'3d'='3d';
let tab:'world'|'chronicles'|'index'='world';
let filter:'all'|'realms'|'cities'|'landscapes'|'history'='all';
let selected:Entry|null=null;
let view={x:.5,y:.5,zoom:1};
let layers={...initialLayers};
let soundEnabled=false; let musicEnabled=true;let natureEnabled=true;let soundError=false;let soundPending=false;
let soundVolume=Number(storage.get('wend-atlas-volume')??.55);
if(!Number.isFinite(soundVolume)||soundVolume<0||soundVolume>1)soundVolume=.55;
let region:Biome='plains';
let drawerOpen=false;
let popup:'layers'|'sound'|null=null;
let queryResults:Entry[]=[];
let activeResult=-1;
let markerSignature='';
let scene:ReturnType<typeof createAtlasScene>|null=null;
let audio:ReturnType<typeof createAtlasAudio>|null=null;
let fallback=false;let initialViewSet=false;
const t=(k:string)=>tr(lang,k);
const escapeHtml=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const e=(s:string)=>escapeHtml(s);
const title=(entry:Entry)=>titleFor(entry,lang);
const canReveal=(entry:Entry)=>entry.spoiler!=='high'||layers.spoilers;
const featured=['temple-amligelme','great-yanden-crossing','battlefield-staden'];
const groups:Record<string,Layer[]>={mapLayers:['roads','borders','occupation','labels','lore','details','spoilers'],lifeLayers:['water','ships','wildlife','birds']};
const iconFor=(entry:Entry)=>entry.type==='chronicle'?'battle':entry.kind==='country-heraldry'?'shield':isCity(entry)?'castle':['ocean','major-water','minor-water'].includes(entry.kind)?'wave':isLand(entry)?'mountain':'location';
const storageLocale=()=>{document.documentElement.lang=lang;document.title=`WEND — ${t('atlas')}`};

app.innerHTML=`
  <header class="masthead">
    <a href="#" class="wordmark" id="brand" aria-label="WEND · The Living Atlas">
      <span class="brand-mark">${icon('compass')}</span>
      <span class="brand-text"><strong>WEND</strong><small data-t="atlas"></small></span>
    </a>
    <div class="masthead-title"><div data-t="banner" class="small-label"></div><div class="heading-diamond"><span></span><b>◆</b><span></span></div></div>
    <div class="masthead-tools">
      <div class="search-container">
        <div class="search-box">${icon('search')}<label for="searchInput" class="sr-only" data-t="search"></label><input id="searchInput" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-controls="searchResults" aria-expanded="false"/><button class="clear-control" id="clearSearch" type="button" hidden>${icon('cross')}</button></div>
        <div id="searchResults" class="search-results decorative-panel" role="listbox" hidden></div>
      </div>
      <div class="language-picker" role="group" aria-label="Language">${langs.map(l=>`<button type="button" data-lang="${l}" aria-pressed="false">${l.toUpperCase()}</button>`).join('')}</div>
      <button id="about" class="tool-button about-button" type="button" data-title="openGuide">${icon('help')}</button>
    </div>
  </header>
  <section class="workspace" aria-label="Atlas">
    <section class="map-section" id="mapSection">
      <div class="map-border-top"></div>
      <div class="map-window" id="mapFrame">
        <div id="atlasScene" class="scene-root" aria-label="Interactive world map" tabindex="0"></div>
        <div class="scene-loading" id="sceneLoading" role="status"><div class="loading-compass">${icon('compass')}</div><span data-t="loading"></span><small data-t="loadingNote"></small></div>
        <div class="stage-top">
          <div class="small-map-title"><span class="map-kicker">WEND</span><span class="map-local-title" data-t="atlas"></span><i></i></div>
          <div class="view-switch" role="group" aria-label="Map mode">
            <button id="mode3d" class="view-button" data-title="relief" type="button" aria-pressed="true">${icon('shape')}<span data-t="relief"></span></button>
            <button id="mode2d" class="view-button" data-title="flat" type="button" aria-pressed="false">${icon('map')}<span data-t="flat"></span></button>
          </div>
        </div>
        <div class="stage-controls" role="group" aria-label="Map controls">
          <button type="button" id="openLayers" class="tool-button" data-title="layerTitle" aria-expanded="false">${icon('layers')}</button>
          <button type="button" id="zoomIn" class="tool-button" data-title="zoomIn">${icon('plus')}</button>
          <button type="button" id="zoomOut" class="tool-button" data-title="zoomOut">${icon('minus')}</button>
          <button type="button" id="resetMap" class="tool-button" data-title="reset">${icon('home')}</button>
          <span class="rail-divider"></span>
          <button type="button" id="openSound" class="tool-button" data-title="audio" aria-expanded="false">${icon('muted')}</button>
          <button type="button" id="fullscreen" class="tool-button fullscreen-control" data-title="fullScreen">${icon('maximize')}</button>
        </div>
        <div class="stage-bottom">
          <div class="region-indicator"><span class="region-pulse"></span><span class="small-label" data-t="scene"></span><span class="region-name" id="regionText"></span></div>
          <div class="zoom-readout"><span id="coordsText"></span><span class="zoom-divider"></span><span id="zoomText">100%</span></div>
        </div>
        <aside id="layersPanel" class="map-popover decorative-panel" hidden>
          <div class="popover-head"><div><small class="small-label">ATLAS</small><h2 data-t="layerTitle"></h2></div><button id="closeLayers" class="icon-control" data-title="close">${icon('cross')}</button></div>
          <div id="layerOptions"></div>
          <p class="layer-caption" data-t="layerInfo"></p>
          <button id="resetLayers" class="text-control" data-t="resetLayers"></button>
        </aside>
        <aside id="soundPanel" class="map-popover decorative-panel sound-popover" hidden>
          <div class="popover-head"><div><small class="small-label" data-t="scene"></small><h2 data-t="ambient"></h2></div><button id="closeSound" class="icon-control" data-title="close">${icon('cross')}</button></div>
          <button id="soundToggle" type="button" class="layer-row" role="switch" aria-checked="false"><span data-t="audio"></span><span class="art-toggle"></span></button>
          <button id="musicToggle" type="button" class="layer-row" role="switch" aria-checked="true"><span data-t="music"></span><span class="art-toggle"></span></button>
          <button id="natureToggle" type="button" class="layer-row" role="switch" aria-checked="true"><span data-t="nature"></span><span class="art-toggle"></span></button>
          <p id="soundError" class="note" role="alert" data-t="audioError" hidden></p>
          <label class="volume-control" for="volume"><span data-t="volume"></span><output id="volumeLabel"></output></label><input type="range" id="volume" min="0" max="1" value="0.55" step=".01"/>
          <div class="biome-card"><span id="soundBiomeIcon">${icon('mountain')}</span><span id="soundBiomeText"></span></div>
          <p class="layer-caption" data-t="soundHint"></p>
        </aside>
      </div>
      <div class="map-foot"><span class="foot-dot"></span><span id="statusLine" data-t="over"></span><span class="foot-hint" id="gestureHint"></span><button id="mobileOpen" class="mobile-explore" type="button">${icon('book')} <span data-t="index"></span></button></div>
    </section>
    <aside class="inspector decorative-panel" id="inspector" aria-label="Atlas entries">
      <div class="mobile-grab"></div>
      <nav class="inspector-nav" aria-label="Atlas sections">
        <button data-tab="world" type="button" aria-pressed="true">${icon('map')}<span data-t="world"></span></button>
        <button data-tab="chronicles" type="button" aria-pressed="false">${icon('book')}<span data-t="chronicles"></span></button>
        <button data-tab="index" type="button" aria-pressed="false">${icon('index')}<span data-t="index"></span></button>
        <button id="mobileClose" class="mobile-close icon-control" type="button" data-title="close">${icon('cross')}</button>
      </nav>
      <div id="panelContent" class="inspector-content" aria-live="polite"></div>
      <div class="inspector-footer"><span></span><i>◆</i><small data-t="reading"></small><i>◆</i><span></span></div>
    </aside>
  </section>
  <dialog id="guideDialog" class="guide-dialog decorative-panel">
    <div class="popover-head"><div><small class="small-label" data-t="openGuide"></small><h2 data-t="guideTitle"></h2></div><button class="icon-control" id="guideClose" data-title="close">${icon('cross')}</button></div>
    <img class="guide-image" alt="" src="${src('map/overview.webp')}">
    <p data-t="guideBody"></p><h3 data-t="reading"></h3><p data-t="guideCanon"></p><p data-t="guideControls"></p><p class="guide-credit" data-t="guideCredit"></p>
  </dialog>
  <span class="sr-only" role="status" id="announce"></span>
`;
function applyLocale(){
  storageLocale();
  scene?.setLocale?.(lang);
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(el=>el.textContent=t(el.dataset.t!));
  document.querySelectorAll<HTMLElement>('[data-title]').forEach(el=>{el.title=t(el.dataset.title!);el.setAttribute('aria-label',t(el.dataset.title!))});
  $('searchInput').setAttribute('placeholder',t('searchPlaceholder'));
  $('clearSearch').setAttribute('aria-label',t('clear'));
  document.querySelectorAll<HTMLElement>('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  $('gestureHint').textContent=t(mode==='3d'?'angle3d':'angle2d');
  if(fallback)$('mode3d').title=t('viewUnavailable');
  const fallbackNote=$('atlasScene').querySelector<HTMLElement>('.wend-map-render-note');if(fallbackNote&&fallback)fallbackNote.textContent=t('viewUnavailable');
  updateAudioUI();
  updateRegionLabel();
  renderLayers();
  renderPanel();
  renderSearch();
  refreshMarkers(true);
  updateStatus();
}
function updateStatus(){
  $('statusLine').textContent=selected?`${t('locationSelected')} · ${title(selected)}`:t('over');
  $('coordsText').textContent=`X ${(view.x*100).toFixed(1)} · Y ${(view.y*100).toFixed(1)}`;
  $('zoomText').textContent=`${Math.round(view.zoom*100)}%`;
  $('zoomIn').toggleAttribute('disabled',view.zoom>=12);
  $('zoomOut').toggleAttribute('disabled',view.zoom<=1.01);
}
function updateRegionLabel(){
  const key=region==='city'?'cityBiome':region;
  $('regionText').textContent=t(key);
  $('soundBiomeText').textContent=t(key);
  $('soundBiomeIcon').innerHTML=icon(region==='sea'?'wave':region==='city'?'castle':'mountain');
}
function renderLayers(){
  $('layerOptions').innerHTML=Object.entries(groups).map(([key,items])=>`<section class="layer-list"><h3>${t(key)}</h3>${items.map(id=>`<button type="button" class="layer-row" role="switch" aria-checked="${layers[id]}" data-layer="${id}"><span>${t(id)}</span><span class="art-toggle" aria-hidden="true"></span></button>`).join('')}</section>`).join('');
}
function renderCard(entry:Entry,compact=false) {
  return `<button type="button" data-entry="${e(entry.id)}" class="list-card ${compact?'compact':''} ${selected?.id===entry.id?'is-selected':''}"><img loading="lazy" src="${e(src(entry.art??entry.image))}" alt=""><span class="list-card-info"><span class="list-card-tag">${icon(iconFor(entry))}${e(kindTitle(lang,entry))}</span><strong>${e(title(entry))}</strong></span>${icon('chevr','list-chevron')}</button>`;
}
const matchingChronicles=(entry:Entry)=>chronicles.filter(c=>c.id!==entry.id && canReveal(c) && Math.hypot(c.xy[0]-entry.xy[0],c.xy[1]-entry.xy[1])<.038).sort((a,b)=>Math.hypot(a.xy[0]-entry.xy[0],a.xy[1]-entry.xy[1])-Math.hypot(b.xy[0]-entry.xy[0],b.xy[1]-entry.xy[1])).slice(0,3);
function renderWelcome(){
  return `<div class="welcome-head"><div class="small-label accent"><b>◆</b> ${t('overviewLabel')}</div><h1>${t('introTitle')}</h1><p>${t('intro')}</p></div>
    <div class="overview-art"><img src="${src('map/illustrations/union.webp')}" alt=""/><span class="overview-art-caption">${icon('compass')} <span>WEND · ${t('atlas')}</span></span></div>
    <div class="atlas-numbers"><div><strong>${places.length}</strong><small>${t('places')}</small></div><div><strong>${chronicles.length}</strong><small>${t('stories')}</small></div></div>
    <div class="section-heading"><span>${t('discover')}</span><b>◆</b></div>
    <div class="entry-list featured-list">${featured.map(id=>byId.get(id)).filter((x):x is Entry=>!!x).map(x=>renderCard(x,true)).join('')}</div>
    <button type="button" class="primary-button browse-button" data-action="index">${t('browse')}${icon('arrow')}</button>`;
}
function renderDetail(entry:Entry){
  const hidden=!canReveal(entry), chronicle=entry.type==='chronicle';
  const related=matchingChronicles(entry);
  return `<div class="detail-head"><button class="back-link" type="button" data-action="clear">${icon('chevr')} ${t('back')}</button><div class="small-label accent">${icon(iconFor(entry))} ${t(chronicle?'chapter':'detailsTitle')}</div><h1>${e(title(entry))}</h1><div class="record-kind">${e(kindTitle(lang,entry))}</div></div>
  <figure class="record-figure"><img src="${e(src(entry.art??entry.image))}" alt="${e(title(entry))}"><figcaption>${t(entry.art?'interpretiveArt':'mapIllustration')}</figcaption></figure>
  <div class="record-text">${hidden?`<p class="spoiler-warning">${t('spoilerWarning')}</p><button data-action="reveal" type="button" class="primary-button">${t('showDetails')}</button>`:`<p>${e(entry.description?.[lang]??t('mapDescription'))}</p>`}</div>
  <button type="button" class="primary-button focus-button" data-action="focus">${icon('location')}${t('focus')}${icon('arrow')}</button>
  <dl class="detail-facts">
    <div><dt>${t('location')}</dt><dd>${e(confidenceTitle(lang,entry))}</dd></div>
    ${chronicle?`<div><dt>${t('era')}</dt><dd>${e(localizedEra(lang,entry.era))}</dd></div>`:''}
    <div><dt>${t('coordinates')}</dt><dd>${(entry.xy[0]*100).toFixed(2)} · ${(entry.xy[1]*100).toFixed(2)}</dd></div>
  </dl>
  ${entry.mapVariant?`<div class="note"><span>◇</span>${t('mapVariant')}</div>`:entry.confidence!=='map-visible'?`<div class="note"><span>◇</span>${t('approximate')}</div>`:''}
  ${!hidden&&entry.spoiler==='low'?`<div class="note"><span>◇</span>${t('lowSpoiler')}</div>`:''}
  ${entry.art?`<details class="source-section map-detail-section"><summary>${icon('map')}${t('mapDetail')}</summary><figure class="record-figure map-original-detail"><img loading="lazy" src="${e(src(entry.image))}" alt="${e(title(entry))}"><figcaption>${t('mapIllustration')}</figcaption></figure></details>`:''}
  <details class="source-section"><summary>${icon('book')}${t('sources')}</summary><ul>${entry.sources.map(s=>`<li>${e(sourceTitle(lang,s))}</li>`).join('')}</ul></details>
  ${related.length?`<div class="section-heading"><span>${t('related')}</span><b>◆</b></div><div class="entry-list">${related.map(x=>renderCard(x,true)).join('')}</div>`:''}`;
}
function renderChronicles(){
  return `<div class="index-head"><div class="small-label accent"><b>◆</b> WEND</div><h1>${t('chronicles')}</h1><p>${t('historyEntries')} · ${chronicles.length}</p></div>
  <div class="history-switches"><button type="button" role="switch" aria-checked="${layers.spoilers}" data-layer="spoilers">${t('spoilers')}<span class="art-toggle"></span></button></div>
  <div class="entry-list history-list">${chronicles.filter(canReveal).map(item=>renderCard(item)).join('')}</div>`;
}
function renderIndex(){
  const list=(filter==='history'?chronicles.filter(canReveal):places.filter(x=>filter==='all'||filter==='realms'&&x.kind==='country-heraldry'||filter==='cities'&&isCity(x)||filter==='landscapes'&&isLand(x))).slice().sort((a,b)=>title(a).localeCompare(title(b),lang));
  return `<div class="index-head"><div class="small-label accent"><b>◆</b> WEND</div><h1>${t('index')}</h1><p>${t(filter==='history'?'historyEntries':'worldEntries')} · ${list.length}</p></div>
  <div class="filter-row">${(['all','realms','cities','landscapes','history'] as const).map(f=>`<button type="button" data-filter="${f}" aria-pressed="${filter===f}">${t(f)}</button>`).join('')}</div>
  <div class="entry-list index-list">${list.map(item=>renderCard(item,true)).join('')}</div>`;
}
function renderPanel(){
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===tab)));
  $('panelContent').innerHTML=selected?renderDetail(selected):tab==='chronicles'?renderChronicles():tab==='index'?renderIndex():renderWelcome();
}
function openDrawer(){drawerOpen=true;$('inspector').classList.add('is-open');app.classList.add('drawer-open')}
function closeDrawer(){drawerOpen=false;$('inspector').classList.remove('is-open');app.classList.remove('drawer-open')}
function selectEntry(entry:Entry,focus=true){
  selected=entry;tab=entry.type==='chronicle'?'chronicles':'world';
  if(entry.type==='chronicle'&&!entry.visible){layers.details=true;layers.lore=true;}
  if(entry.type==='chronicle'&&entry.spoiler==='high'&&!layers.spoilers){selected=entry;}
  if(entry.type==='chronicle')layers.lore=true;
  if(focus)scene?.focus(entry.xy[0],entry.xy[1],entry.kind==='country-heraldry'?2.3:3.35);
  renderLayers();renderPanel();$('panelContent').scrollTop=0;
  refreshMarkers(true);openDrawer();updateStatus();
  $('announce').textContent=`${t('locationSelected')} ${title(entry)}`;
}
function setTab(next:typeof tab){
  selected=null;tab=next;openDrawer();renderPanel();$('panelContent').scrollTop=0;updateStatus();refreshMarkers(true);
}
function clearSelection(){selected=null;renderPanel();updateStatus();refreshMarkers(true);}
function resetMap(){selected=null;tab='world';scene?.reset();renderPanel();$('panelContent').scrollTop=0;refreshMarkers(true);updateStatus();}
function refreshMarkers(force=false){
  if(!scene)return;
  const zoomLevel=view.zoom>=5?4:view.zoom>=3?3:view.zoom>=1.9?2:view.zoom>=1.35?1:0;
  const visible=entries.filter(entry=>{
    if(selected?.id===entry.id)return canReveal(entry);
    if(entry.type==='chronicle')return layers.lore&&canReveal(entry)&&(entry.visible||layers.details)&&(entry.zoom<=zoomLevel+1||entry.visible);
    if(entry.kind==='world-title')return false;
    if(entry.kind==='capital')return true;
    if(entry.kind==='country-heraldry')return zoomLevel<4;
    if(zoomLevel===0)return false;
    return entry.zoom<=zoomLevel+1;
  }).sort((a,b)=>b.priority-a.priority);
  const sig=lang+':'+visible.map(v=>v.id).join(',');
  if(sig===markerSignature&&!force)return;
  markerSignature=sig;
  scene?.setMarkers(visible.map(entry=>({id:entry.id,x:entry.xy[0],y:entry.xy[1],label:title(entry),kind:entry.type==='chronicle'?(entry.kind==='lore'?'historic-site':entry.kind):entry.kind})));
  $('atlasScene').querySelectorAll<HTMLElement>('.wend-map-marker,[data-marker]').forEach(button=>{button.dataset.selected=String((button.dataset.id??button.dataset.marker)===selected?.id);});
}
function toggleLayer(id:Layer,value=!layers[id]){
  layers[id]=value;scene?.setLayer(id,value);
  if(id==='lore'&&!value&&selected?.type==='chronicle')selected=null;
  if(id==='spoilers'&&!value&&selected?.spoiler==='high')selected=null;
  renderLayers();renderPanel();refreshMarkers(true);renderSearch();updateStatus();
}
function updateAudioUI(){
  $('openSound').innerHTML=icon(soundEnabled?'audio':'muted');
  $('openSound').setAttribute('aria-label',t(soundEnabled?'soundOn':'soundOff'));
  $('openSound').title=t(soundError?'audioError':soundEnabled?'soundOn':'soundOff');
  $('openSound').classList.toggle('active',soundEnabled);$('openSound').classList.toggle('sound-error',soundError);
  $('soundToggle').setAttribute('aria-checked',String(soundEnabled));
  $('musicToggle').setAttribute('aria-checked',String(musicEnabled));$('natureToggle').setAttribute('aria-checked',String(natureEnabled));
  $('soundToggle').toggleAttribute('disabled',soundPending);$('soundError').hidden=!soundError;
  $('volumeLabel').textContent=`${Math.round(soundVolume*100)}%`;
  ($<HTMLInputElement>('volume')).value=String(soundVolume);
}
async function toggleSound(){
  if(soundPending)return; soundPending=true;soundError=false;updateAudioUI();
  try{
    if(!audio)audio=createAtlasAudio(err=>{soundError=true;updateAudioUI();$('announce').textContent=t('audioError');console.warn('Atlas soundscape unavailable',err)});
    audio.setVolume(soundVolume);audio.setMusicEnabled(musicEnabled);audio.setNatureEnabled(natureEnabled);
    soundEnabled=!soundEnabled;await audio.setEnabled(soundEnabled);audio.setRegion(region,Math.min(1,view.zoom/3));
  }catch(err){soundEnabled=false;soundError=true;console.warn('Audio unavailable',err)}
  finally{soundPending=false;updateAudioUI()}
}
function showPopup(next:typeof popup){
  popup=popup===next?null:next;
  $('layersPanel').hidden=popup!=='layers';$('soundPanel').hidden=popup!=='sound';
  $('openLayers').setAttribute('aria-expanded',String(popup==='layers'));$('openSound').setAttribute('aria-expanded',String(popup==='sound'));
}
function nearestBiome(exactRegion?:Biome):Biome{
  const nearest=places.slice().sort((a,b)=>Math.hypot(a.xy[0]-view.x,a.xy[1]-view.y)-Math.hypot(b.xy[0]-view.x,b.xy[1]-view.y))[0];
  const d=nearest?Math.hypot(nearest.xy[0]-view.x,nearest.xy[1]-view.y):1;
  if(nearest&&d<.035&&isCity(nearest))return 'city';
  if(exactRegion)return exactRegion;
  if(nearest&&/Ocean|Sea|Harbor|Ponds|Lake|Crossing/i.test(nearest.names.en)&&d<.075)return 'sea';
  if(nearest&&/Mount|Peak|Ice|Pass/i.test(nearest.names.en)&&d<.1)return 'mountain';
  if(nearest&&/Forest|Groves|Osgrove/i.test(nearest.names.en)&&d<.11)return 'forest';
  if(d>.14)return 'sea';
  return 'plains';
}
function onView(next:{x:number,y:number,zoom:number,region?:Biome}){
  syncSceneMode();view=next;const r=nearestBiome(next.region??scene?.getRegionAt?.(next.x,next.y));
  if(region!==r){region=r;updateRegionLabel();}
  try{audio?.setRegion(region,Math.max(.1,Math.min(1,view.zoom/3)))}catch{}
  refreshMarkers();updateStatus();
}
function renderSearch(){
  const input=$<HTMLInputElement>('searchInput');const q=normalize(input.value);$('clearSearch').hidden=input.value.length===0;
  const box=$('searchResults');
  if(!q){box.hidden=true;input.setAttribute('aria-expanded','false');queryResults=[];activeResult=-1;return;}
  const score=(x:Entry)=>{const names=Object.values(x.names).concat(x.aliases).map(normalize);return names.some(n=>n===q)?200:names.some(n=>n.startsWith(q))?120:names.some(n=>n.includes(q))?70:0;};
  queryResults=entries.filter(canReveal).map(x=>({x,n:score(x)})).filter(x=>x.n).sort((a,b)=>b.n-a.n||b.x.priority-a.x.priority).slice(0,16).map(x=>x.x);
  activeResult=-1;box.hidden=false;input.setAttribute('aria-expanded','true');
  box.innerHTML=`<div class="result-caption small-label">${t('searchResults')} · ${queryResults.length}</div>${queryResults.length?queryResults.map((entry,i)=>`<button class="search-result" id="sr-${i}" type="button" role="option" aria-selected="false" data-search-index="${i}">${icon(iconFor(entry))}<span><strong>${e(title(entry))}</strong><small>${e(kindTitle(lang,entry))}${entry.names.en!==title(entry)?' · '+e(entry.names.en):''}</small></span>${icon('chevr')}</button>`).join(''):`<p class="empty-results">${t('noMatches')}</p>`}`;
}
function chooseResult(i:number){
  const entry=queryResults[i];if(!entry)return;selectEntry(entry);$<HTMLInputElement>('searchInput').value=title(entry);$('searchResults').hidden=true;$('clearSearch').hidden=false;$('searchInput').setAttribute('aria-expanded','false');
}
function searchKeyboard(event:KeyboardEvent){
  if(event.key==='Escape'){$('searchResults').hidden=true;$('searchInput').setAttribute('aria-expanded','false');return;}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    if(!queryResults.length)return;event.preventDefault();
    if(activeResult<0)activeResult=event.key==='ArrowDown'?0:queryResults.length-1;else activeResult=(activeResult+(event.key==='ArrowDown'?1:-1)+queryResults.length)%queryResults.length;
    document.querySelectorAll<HTMLElement>('[data-search-index]').forEach(b=>b.setAttribute('aria-selected',String(Number(b.dataset.searchIndex)===activeResult)));$('searchInput').setAttribute('aria-activedescendant',`sr-${activeResult}`);$('sr-'+activeResult)?.scrollIntoView({block:'nearest'});
  }else if(event.key==='Enter'&&queryResults.length){event.preventDefault();chooseResult(Math.max(activeResult,0))}
}
function syncSceneMode(){
  const notSupported=scene?.is3dSupported?.()===false||!!$('atlasScene').querySelector('[data-scene-mode="fallback"]');
  if(notSupported&&!fallback){fallback=true;mode='2d';$('mode3d').setAttribute('disabled','');$('mode3d').setAttribute('aria-pressed','false');$('mode3d').setAttribute('title',t('viewUnavailable'));$('mode2d').setAttribute('aria-pressed','true');$('mapFrame').dataset.mode='2d';$('gestureHint').textContent=t('angle2d');$('announce').textContent=t('viewUnavailable');const n=$('atlasScene').querySelector<HTMLElement>('.wend-map-render-note');if(n)n.textContent=t('viewUnavailable');}
}
function initialMobileView(){if(initialViewSet)return;initialViewSet=true;if(matchMedia('(max-width: 800px)').matches)requestAnimationFrame(()=>scene?.focus(.66,.52,2.6));}
function setMode(next:'2d'|'3d'){
  syncSceneMode();if(fallback&&next==='3d')return;
  mode=next;$('mapFrame').dataset.mode=mode;scene?.setMode(mode);$('mode3d').setAttribute('aria-pressed',String(next==='3d'));$('mode2d').setAttribute('aria-pressed',String(next==='2d'));$('gestureHint').textContent=t(next==='3d'?'angle3d':'angle2d');refreshMarkers(true);
}
function installFallback(){
  fallback=true;mode='2d';$('mapFrame').dataset.mode='2d';$('mode3d').setAttribute('disabled','');$('mode3d').setAttribute('title',t('viewUnavailable'));$('mode3d').setAttribute('aria-pressed','false');$('mode2d').setAttribute('aria-pressed','true');
  const host=$('atlasScene');
  host.innerHTML=`<div class="fallback-scroll" id="fallbackScroll"><div class="fallback-map" id="fallbackMap"><img draggable="false" src="${src('map/original.webp')}" alt="WEND world map"><div id="fallbackMarkers"></div></div></div><div class="fallback-notice">${t('viewUnavailable')}</div>`;
  let z=1;const map=$('fallbackMap'),scroll=$('fallbackScroll');
  const update=()=>{map.style.width=(z*100)+'%';map.style.minWidth=(z*520)+'px';map.style.maxWidth='none';};
  const fallbackScene={
    setMarkers:(markers:{id:string,x:number,y:number,label:string,kind?:string}[])=>{$('fallbackMarkers').innerHTML=markers.map(m=>`<button type="button" class="fallback-marker" data-marker="${e(m.id)}" title="${e(m.label)}" style="left:${m.x*100}%;top:${m.y*100}%">◆</button>`).join('')},
    focus:(x:number,y:number,zoom=3)=>{z=zoom;update();scroll.scrollTo({left:x*map.clientWidth-scroll.clientWidth/2,top:y*map.clientHeight-scroll.clientHeight/2,behavior:'smooth'});onView({x,y,zoom:z});},
    setLayer:()=>{},setMode:()=>{},reset:()=>{z=1;update();scroll.scrollTo(0,0);onView({x:.5,y:.5,zoom:z});},dispose:()=>{},zoomBy:(factor:number)=>{z=Math.max(1,Math.min(7,z*factor));update();onView({...view,zoom:z})},panBy:(dx:number,dy:number)=>scroll.scrollBy(dx*map.clientWidth,dy*map.clientHeight),
  };
  scene=fallbackScene as ReturnType<typeof createAtlasScene>;update();refreshMarkers(true);$('sceneLoading').hidden=true;initialMobileView();
  scroll.addEventListener('wheel',ev=>{ev.preventDefault();fallbackScene.zoomBy(ev.deltaY<0?1.2:1/1.2)},{passive:false});
  scroll.addEventListener('click',ev=>{const button=(ev.target as HTMLElement).closest<HTMLElement>('[data-marker]');if(!button)return;const item=byId.get(button.dataset.marker!);if(item)selectEntry(item)});
}
function bind(){
  $('brand').addEventListener('click',ev=>{ev.preventDefault();resetMap()});
  $('about').addEventListener('click',()=>$<HTMLDialogElement>('guideDialog').showModal());
  $('guideClose').addEventListener('click',()=>$<HTMLDialogElement>('guideDialog').close());
  $('guideDialog').addEventListener('click',ev=>{if(ev.target===$('guideDialog'))$<HTMLDialogElement>('guideDialog').close()});
  $('openLayers').addEventListener('click',()=>showPopup('layers'));$('closeLayers').addEventListener('click',()=>showPopup(null));
  $('openSound').addEventListener('click',()=>showPopup('sound'));$('closeSound').addEventListener('click',()=>showPopup(null));
  $('soundToggle').addEventListener('click',()=>void toggleSound());
  $('musicToggle').addEventListener('click',()=>{musicEnabled=!musicEnabled;audio?.setMusicEnabled(musicEnabled);updateAudioUI()});
  $('natureToggle').addEventListener('click',()=>{natureEnabled=!natureEnabled;audio?.setNatureEnabled(natureEnabled);updateAudioUI()});
  $('volume').addEventListener('input',()=>{soundVolume=Number($<HTMLInputElement>('volume').value);storage.set('wend-atlas-volume',String(soundVolume));audio?.setVolume(soundVolume);updateAudioUI()});
  $('resetLayers').addEventListener('click',()=>{layers={...initialLayers};for(const [k,v] of Object.entries(layers))scene?.setLayer(k,v);renderLayers();renderPanel();refreshMarkers(true)});
  $('searchInput').addEventListener('input',renderSearch);
  $('searchInput').addEventListener('focus',renderSearch);
  $('searchInput').addEventListener('keydown',searchKeyboard);
  $('clearSearch').addEventListener('click',()=>{$<HTMLInputElement>('searchInput').value='';renderSearch();$('searchInput').focus()});
  $('searchResults').addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLElement>('[data-search-index]');if(b)chooseResult(Number(b.dataset.searchIndex))});
  $('mode3d').addEventListener('click',()=>setMode('3d'));$('mode2d').addEventListener('click',()=>setMode('2d'));
  $('zoomIn').addEventListener('click',()=>scene?.zoomBy(1.35));$('zoomOut').addEventListener('click',()=>scene?.zoomBy(1/1.35));$('resetMap').addEventListener('click',resetMap);
  $('fullscreen').addEventListener('click',()=>{if(document.fullscreenElement)void document.exitFullscreen();else void $('mapSection').requestFullscreen().catch(()=>{})});
  $('mobileOpen').addEventListener('click',()=>{if(drawerOpen)closeDrawer();else openDrawer()});$('mobileClose').addEventListener('click',closeDrawer);
  app.addEventListener('click',ev=>{
    const el=(ev.target as HTMLElement).closest<HTMLElement>('[data-lang],[data-tab],[data-layer],[data-entry],[data-filter],[data-action]');
    if(!el)return;
    if(el.dataset.lang){lang=el.dataset.lang as Lang;storage.set('wend-atlas-language',lang);applyLocale();}
    else if(el.dataset.tab)setTab(el.dataset.tab as typeof tab);
    else if(el.dataset.layer)toggleLayer(el.dataset.layer as Layer);
    else if(el.dataset.entry){const item=byId.get(el.dataset.entry);if(item)selectEntry(item);}
    else if(el.dataset.filter){filter=el.dataset.filter as typeof filter;renderPanel();}
    else if(el.dataset.action==='clear')clearSelection();
    else if(el.dataset.action==='index')setTab('index');
    else if(el.dataset.action==='focus'&&selected){scene?.focus(selected.xy[0],selected.xy[1],3.5);if(matchMedia('(max-width: 800px)').matches)closeDrawer();}
    else if(el.dataset.action==='reveal'&&selected){layers.spoilers=true;renderLayers();renderPanel();refreshMarkers(true)}
  });
  document.addEventListener('click',ev=>{const path=ev.composedPath();const inSelector=(selector:string)=>path.some(node=>node instanceof Element&&node.matches(selector));if(!inSelector('.search-container')){$('searchResults').hidden=true;$('searchInput').setAttribute('aria-expanded','false')}if(popup&&!inSelector('.map-popover,#openLayers,#openSound'))showPopup(null)});
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){showPopup(null);$('searchResults').hidden=true;closeDrawer();return;}
    if((ev.target as HTMLElement)?.closest('input,select,textarea,button,dialog'))return;
    if(ev.key==='+'||ev.key==='='){ev.preventDefault();scene?.zoomBy(1.35)}
    if(ev.key==='-'){ev.preventDefault();scene?.zoomBy(1/1.35)}
    if(ev.key==='Home'){ev.preventDefault();resetMap()}
    const offsets:Record<string,[number,number]>={ArrowLeft:[-.06,0],ArrowRight:[.06,0],ArrowUp:[0,-.06],ArrowDown:[0,.06]};
    if(offsets[ev.key]){ev.preventDefault();scene?.panBy(...offsets[ev.key])}
  });
}
bind();
applyLocale();
try{
  scene=createAtlasScene($('atlasScene'),{onSelect:id=>{const item=byId.get(id);if(item)selectEntry(item)},onView,onReady:()=>{$('sceneLoading').hidden=true;syncSceneMode();initialMobileView();$('announce').textContent=fallback?t('viewUnavailable'):t('ready');}});
  scene.setLocale?.(lang);
  syncSceneMode();refreshMarkers(true);for(const [k,v] of Object.entries(layers))scene.setLayer(k,v);
  setMode(fallback?'2d':'3d');
  window.setTimeout(()=>{$('sceneLoading').hidden=true;initialMobileView()},6500);
}catch(err){console.warn('Relief unavailable, using original map',err);installFallback()}
window.addEventListener('pagehide',()=>{scene?.dispose();audio?.dispose()});
