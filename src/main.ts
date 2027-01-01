import {isSilentRuin} from './ruin-sites'
import './style.css';
import './navigator.css';
import './atlas-refinement.css';
import {createNavigator} from './navigator';
import {FLAT_MAP_WIDTH,flatZoomLimit,flatDetailZoom,flatMinZoom} from './map-pixel-limit';
import {createAtlasScene,createFlatAtlasScene,graphicsModes,MAX_3D_ZOOM,type AtlasGraphics,type AtlasLoadingPhase,type AtlasView,type AtlasRoutePoint} from './scene';
import {lightingModes,type AtlasLight} from './scene-lighting';
import {hasSettlementModel} from './scene-architecture';
import {createAtlasAudio} from './sound';
import {entries,places,chronicles,byId,initialLayers,langs,src,tr,titleFor,kindTitle,localizedEra,sourceTitle,normalize,isCity,isLand,type Entry,type Lang,type Layer,type Biome} from './data';
import {icon,metalIcon} from './ui-icons';
import {lensKinds,lensWords,lensIcons,lensLayers,lensVisible,labelLensKinds,labelLensVisible,type Lens} from './map-lenses';
import {routes,allRoutes,historicalRoutes,historicalRouteFor,routesById,availableRouteEntries,journeyStopMs,journeyPhrase,type JourneyRoute} from './journeys';
import {historySourceTitle} from './history-journeys';
import './history-journeys.css';
import {codexEntries} from './codex';
import {createNarrativeUI,narrativePhrase} from './narrative-ui';
import {narrativeConversations,type NarrativeConversation} from './narrative-data';
import {createModelInspector} from './scene-inspector';
import {createModelGallery,signatureLandmarkIds} from './model-gallery';
import {collectionWords,collectionEntries} from './model-collection';
import {createArtGallery,artWords,illustratedPlaces} from './art-gallery';
import {historicalPeople,type HistoricalPerson} from './historical-people';
import {createChronologyUI,archiveWords,personWords} from './chronology-ui';
import {createWorldEvidenceUI} from './world-evidence-ui';
import {createEpochComparison} from './epoch-comparison';
import {createAtlasIntro} from './atlas-intro';
import {createTravelerJournal,type JournalRecord,type JournalRoute} from './traveler-journal';
import {createFreeTravelUI,freeTravelWords} from './free-travel';
import {travelPlaceIds} from './free-travel-network';
import {createBestiaryUI,bestiaryWords} from './bestiary-ui';
import {createPantheonUI} from './pantheon-ui';
import {pantheon,pantheonCopy,type Deity} from './pantheon';
import './ui-edition.css';
import './ui-edition-dialogs.css';
import './ui-edition-journeys.css';

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const app=$('app');
const storage={get:(k:string)=>{try{return localStorage.getItem(k)}catch{return null}},set:(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{}}};
const sharedParams=new URLSearchParams(location.search);const sharedLang=sharedParams.get('lang') as Lang;const sharedLight=sharedParams.get('light') as AtlasLight;
let lang:Lang=langs.includes(sharedLang)?sharedLang:langs.includes(storage.get('wend-atlas-language') as Lang)?storage.get('wend-atlas-language') as Lang:'en';
let mode:'2d'|'3d'='3d';
let orbitEnabled=false;let scenicFrom:{view:{x:number;y:number;zoom:number};angle:{phi:number;theta:number};orbit:boolean}|null=null;
let atlasGraphics:AtlasGraphics=graphicsModes.includes(storage.get('wend-atlas-graphics') as AtlasGraphics)?storage.get('wend-atlas-graphics') as AtlasGraphics:matchMedia('(max-width: 800px)').matches?'balanced':'high';
let atlasLight:AtlasLight=lightingModes.includes(sharedLight)?sharedLight:lightingModes.includes(storage.get('wend-atlas-light') as AtlasLight)?storage.get('wend-atlas-light') as AtlasLight:'day';
let tab:'world'|'chronicles'|'index'|'journeys'|'journal'='world';
let journeyGroup:'geographic'|'hero'|'event'='geographic';
let chronicleView:'events'|'codex'|'stories'='events';
type CodexEntry=(typeof codexEntries)[number];
let activeCodex:CodexEntry|null=null;
type JourneyState={route:JourneyRoute;stops:Entry[];index:number;playing:boolean;elapsed:number;lastTick:number;complete:boolean};
let journeyCinematic=!matchMedia('(prefers-reduced-motion: reduce)').matches;let journey:JourneyState|null=null;let journeyTimer:number|undefined;let journeyHUDSignature='';
let filter:'all'|'realms'|'cities'|'landscapes'|'history'|'illustrated'='all';
let selected:Entry|null=null;
let view:AtlasView={x:.5,y:.5,zoom:1};
let layers={...initialLayers};let mapLens:Lens='living';
// The browser must receive a trusted gesture before playback. Preserve explicit
// mute across visits; a new visitor can hear the atlas on the first map gesture.
let soundEnabled=false;let soundWanted=storage.get('wend-atlas-sound-enabled')!=='false';
let musicEnabled=storage.get('wend-atlas-music-enabled')!=='false',natureEnabled=storage.get('wend-atlas-nature-enabled')!=='false';
let soundError=false,soundPending=false,soundAutoAttempted=false,soundResumePending=false;
let soundVolume=Number(storage.get('wend-atlas-volume')??.55);
if(!Number.isFinite(soundVolume)||soundVolume<0||soundVolume>1)soundVolume=.55;
const readMixLevel=(key:string)=>{const n=Number(storage.get(key)??1);return Number.isFinite(n)&&n>=0&&n<=1?n:1}
let musicVolume=readMixLevel('wend-atlas-music-volume'),natureVolume=readMixLevel('wend-atlas-nature-volume');
const soundStatusCopy={
 en:{waiting:'Sound starts on the first map interaction.',starting:'Starting the soundscape…',playing:'Sound is playing. Adjust music and nature independently.',silent:'Sound is enabled, but the mix is silent. Raise the volume or enable a channel.',muted:'Sound is muted. Enable it with the Sound switch.'},
 ru:{waiting:'Звук начнется при первом взаимодействии с картой.',starting:'Запускаем звуки мира…',playing:'Звук играет. Настройте музыку и природу отдельно.',silent:'Звук включен, но микс заглушен. Увеличьте громкость или включите канал.',muted:'Звук выключен. Включите его переключателем «Звук».'},
 uk:{waiting:'Звук почнеться після першої взаємодії з мапою.',starting:'Запускаємо звуки світу…',playing:'Звук відтворюється. Налаштуйте музику й природу окремо.',silent:'Звук увімкнено, але мікс вимкнено. Збільште гучність або увімкніть канал.',muted:'Звук вимкнено. Увімкніть його перемикачем «Звук».'}
} as const;
let region:Biome='plains';
let drawerOpen=false;let photoOpen=false,photoFrame=true,photoOldLabels=true,photoOldOrbit=false,photoBusy=false;
let popup:'layers'|'sound'|null=null;
type SearchHit={type:'entry';entry:Entry}|{type:'codex';entry:CodexEntry}|{type:'story';entry:NarrativeConversation}|{type:'deity';entry:Deity}|{type:'person';entry:HistoricalPerson};
let queryResults:SearchHit[]=[];
let activeResult=-1;
let markerSignature='';
let scene:ReturnType<typeof createAtlasScene>|null=null;
let audio:ReturnType<typeof createAtlasAudio>|null=null;
let fallback=false;let initialViewSet=false;let loadingPhase:AtlasLoadingPhase='source';
let narrative:ReturnType<typeof createNarrativeUI>|null=null;
const t=(k:string)=>journeyPhrase(lang,k)??tr(lang,k);
const escapeHtml=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const e=(s:string)=>escapeHtml(s);
const title=(entry:Entry)=>titleFor(entry,lang);
const canReveal=(entry:Entry)=>entry.spoiler!=='high'||layers.spoilers;
const canRevealCodex=(entry:CodexEntry)=>!entry.spoiler||layers.spoilers;
const featured=['temple-amligelme','great-yanden-crossing','battlefield-staden'];
const groups:Record<string,Layer[]>={mapLayers:['roads','borders','occupation','labels','lore','details','spoilers'],lifeLayers:['water','ships','caravans','wildlife','birds','vegetation','mist','weather']};
const iconFor=(entry:Entry)=>entry.type==='chronicle'?'battle':entry.kind==='country-heraldry'?'shield':isCity(entry)?'castle':['ocean','major-water','minor-water'].includes(entry.kind)?'wave':isLand(entry)?'mountain':'location';
const storageLocale=()=>{document.documentElement.lang=lang;document.title=`${t('worldName')} — ${t('atlas')}`};

app.innerHTML=`
  <header class="masthead">
    <a href="#" class="wordmark" id="brand" aria-label="WEND · The Living Atlas">
      <span class="brand-mark">${metalIcon('compass')}</span>
      <span class="brand-text"><strong data-t="worldName">WEND</strong><small data-t="atlas"></small></span>
    </a>
    <div class="masthead-title"><div data-t="banner" class="small-label"></div><div class="heading-diamond"><span></span><b>◆</b><span></span></div></div>
    <div class="masthead-tools">
      <div class="search-container">
        <div class="search-box">${icon('search')}<label for="searchInput" class="sr-only" data-t="search"></label><input id="searchInput" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-controls="searchResults" aria-expanded="false"/><button class="clear-control" id="clearSearch" type="button" hidden>${icon('cross')}</button></div>
        <div id="searchResults" class="search-results decorative-panel" role="listbox" hidden></div>
      </div>
      <div class="language-picker" role="group" aria-label="Language">${langs.map(l=>`<button type="button" data-lang="${l}" aria-pressed="false" title="${{en:'English',uk:'Українська',ru:'Русский'}[l]}" aria-label="${{en:'English',uk:'Українська',ru:'Русский'}[l]}">${l.toUpperCase()}</button>`).join('')}</div>
      <button id="about" class="tool-button about-button" type="button" data-title="openGuide">${icon('help')}</button>
    </div>
  </header>
  <section class="workspace" aria-label="Atlas">
    <section class="map-section" id="mapSection">
      <div class="map-border-top"></div>
      <div class="map-window" id="mapFrame">
        <div id="atlasScene" class="scene-root" aria-label="Interactive world map" tabindex="0"></div>
        <div class="scene-loading" id="sceneLoading" role="status"><div class="loading-compass">${metalIcon('compass')}</div><span data-t="loading"></span><small data-t="loadingNote"></small><div class="loading-steps" id="loadingSteps" role="progressbar" aria-valuemin="0" aria-valuemax="4" aria-valuenow="0"><span></span><span></span><span></span><span></span></div><button type="button" id="loadingFlat" hidden data-t="loadingFlat"></button></div>
        <div class="stage-top">
          <div class="small-map-title"><span class="map-title-emblem">${metalIcon('compass')}</span><span class="map-title-text"><span class="map-kicker" data-t="world"></span><span class="map-local-title" data-t="atlas"></span></span><i></i></div>
          <div class="view-tools"><div class="view-switch" role="group" aria-label="Map mode">
            <button id="mode3d" class="view-button" data-title="relief" type="button" aria-pressed="true">${metalIcon('mountain')}<span><small>3D</small><b data-t="relief"></b></span></button>
            <button id="mode2d" class="view-button" data-title="flat" type="button" aria-pressed="false">${metalIcon('map')}<span><small>2D</small><b data-t="flat"></b></span></button>
          </div><div class="camera-row"><button id="orbitToggle" type="button" class="camera-control" aria-pressed="true">${metalIcon('lock')}<span data-t="cameraLocked"></span></button><button id="scenicToggle" type="button" class="camera-control scenic-control" aria-pressed="false">${metalIcon('mountain')}<span>Scenic view</span></button></div><div class="light-switch" id="lightSwitch" role="group" aria-label="Scene lighting">${lightingModes.map(k=>`<button type="button" class="light-option" data-light="${k}" aria-pressed="false" data-title="light-${k}">${metalIcon(k)}<span data-t="light-${k}"></span></button>`).join('')}</div></div>
        </div>
        <div class="stage-controls" role="group" aria-label="Map controls">
          <button type="button" id="openLayers" class="tool-button" data-title="layerTitle" aria-expanded="false">${metalIcon('layers')}</button>
          <button type="button" id="zoomIn" class="tool-button" data-title="zoomIn">${metalIcon('plus')}</button>
          <button type="button" id="zoomOut" class="tool-button" data-title="zoomOut">${metalIcon('minus')}</button>
          <button type="button" id="resetMap" class="tool-button" data-title="reset">${metalIcon('home')}</button>
          <span class="rail-divider"></span>
          <button type="button" id="openSound" class="tool-button" data-title="audio" aria-expanded="false">${metalIcon('muted')}</button>
          <button type="button" id="openPhoto" class="tool-button" data-title="photoMode">${metalIcon('camera')}</button>
          <button type="button" id="fullscreen" class="tool-button fullscreen-control" data-title="fullScreen">${metalIcon('maximize')}</button>
        </div>
        <aside id="photoBar" class="photo-bar decorative-panel" hidden aria-label="Atlas studio">
          <div class="photo-heading"><span>${metalIcon('camera')}</span><div><small data-t="photoKicker"></small><strong data-t="photoMode"></strong></div></div>
          <div class="photo-actions">
            <button id="photoLabels" type="button" class="photo-option" aria-pressed="true"><span data-t="photoLabels"></span></button>
            <button id="photoFrame" type="button" class="photo-option" aria-pressed="true"><span data-t="photoFrame"></span></button>
            <button id="photoShare" type="button" class="photo-option">${icon('link')}<span data-t="shareView"></span></button>
            <button id="photoSave" type="button" class="photo-option photo-primary">${icon('download')}<span data-t="savePng"></span></button>
            <button id="photoClose" type="button" class="photo-option" data-title="close">${icon('cross')}<span data-t="close"></span></button>
          </div>
          <p class="photo-hint" id="photoHint" role="status" data-t="photoHint"></p>
          <input id="photoLink" type="text" readonly hidden aria-label="Shareable map link">
        </aside>
        <div id="photoPreviewFrame" class="photo-preview-frame" hidden aria-hidden="true"><div><b data-t="worldName">WEND</b><span data-t="atlas"></span></div></div>
        <div id="journeyHud" class="journey-hud decorative-panel" hidden aria-label="Guided journey"></div>
        <div class="stage-bottom">
          <div class="region-indicator"><span class="region-pulse"></span><span class="small-label" data-t="scene"></span><span class="region-name" id="regionText"></span></div>
          <div class="zoom-readout"><span id="coordsText"></span><span class="zoom-divider"></span><span id="zoomText">100%</span></div>
        </div>
        <aside id="layersPanel" class="map-popover decorative-panel" hidden>
          <div class="popover-head"><div><small class="small-label" data-t="atlas"></small><h2 data-t="layerTitle"></h2></div><button id="closeLayers" class="icon-control" data-title="close">${icon('cross')}</button></div>
          <section id="lensOptions" class="layer-list lens-options"></section><section id="worldEvidenceOptions" class="layer-list world-evidence-options" hidden></section><section id="epochComparisonOptions" class="layer-list epoch-compare-panel" hidden></section><section id="graphicsOptions" class="layer-list graphics-options"><h3 data-t="graphicsTitle"></h3><div class="graphics-switch" role="group" aria-label="Graphics quality">${graphicsModes.map(k=>`<button type="button" data-graphics="${k}" aria-pressed="false" data-t="graphics-${k}"></button>`).join('')}</div><p class="layer-caption" id="graphicsHint"></p></section><div id="layerOptions"></div>
          <p class="layer-caption relief-only-note" id="reliefNote" data-t="reliefEffects" hidden></p>
          <p class="layer-caption" data-t="layerInfo"></p>
          <button id="resetLayers" class="text-control" data-t="resetLayers"></button>
        </aside>
        <aside id="soundPanel" class="map-popover decorative-panel sound-popover" hidden>
          <div class="popover-head"><div><small class="small-label" data-t="scene"></small><h2 data-t="ambient"></h2></div><button id="closeSound" class="icon-control" data-title="close">${icon('cross')}</button></div>
          <button id="soundToggle" type="button" class="layer-row" role="switch" aria-checked="false"><span data-t="audio"></span><span class="art-toggle"></span></button>
          <div class="sound-mix-channel">
            <button id="musicToggle" type="button" class="layer-row" role="switch" aria-checked="true"><span data-t="music"></span><span class="art-toggle"></span></button>
            <label class="volume-control" for="musicVolume"><span data-t="musicLevel"></span><output id="musicVolumeLabel"></output></label><input type="range" id="musicVolume" min="0" max="1" value="1" step=".01"/>
          </div>
          <div class="sound-mix-channel">
            <button id="natureToggle" type="button" class="layer-row" role="switch" aria-checked="true"><span data-t="nature"></span><span class="art-toggle"></span></button>
            <label class="volume-control" for="natureVolume"><span data-t="natureLevel"></span><output id="natureVolumeLabel"></output></label><input type="range" id="natureVolume" min="0" max="1" value="1" step=".01"/>
          </div>
          <p id="soundError" class="note" role="alert" data-t="audioError" hidden></p>
          <div class="sound-mix-master"><label class="volume-control" for="volume"><span data-t="masterVolume"></span><output id="volumeLabel"></output></label><input type="range" id="volume" min="0" max="1" value="0.55" step=".01"/></div>
          <div class="biome-card"><span id="soundBiomeIcon">${metalIcon('mountain')}</span><span id="soundBiomeText"></span></div>
          <p id="soundHint" class="layer-caption" role="status" aria-live="polite"></p>
        </aside>
      </div>
      <div class="map-foot"><span class="foot-dot"></span><span id="statusLine" data-t="over"></span><span class="foot-hint" id="gestureHint"></span><button id="mobileOpen" class="mobile-explore" type="button" aria-controls="inspector" aria-expanded="false">${metalIcon('book')} <span data-t="index"></span></button></div>
    </section>
    <aside class="inspector decorative-panel" id="inspector" aria-label="Atlas entries">
      <div class="mobile-grab"></div>
      <nav class="inspector-nav" aria-label="Atlas sections">
        <button data-tab="world" type="button" aria-pressed="true">${metalIcon('map')}<span data-t="world"></span></button>
        <button data-tab="chronicles" type="button" aria-pressed="false">${metalIcon('book')}<span data-t="chronicles"></span></button>
        <button data-tab="index" type="button" aria-pressed="false">${metalIcon('index')}<span data-t="index"></span></button>
        <button data-tab="journeys" type="button" aria-pressed="false">${metalIcon('route')}<span data-t="journeys"></span></button>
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
const modelInspector=createModelInspector({getLang:()=>lang,setLang:next=>{lang=next;storage.set('wend-atlas-language',lang);applyLocale()},localizedTitle:id=>{const value=byId.get(id);return value?title(value):undefined}});
const modelGallery=createModelGallery({getLang:()=>lang,setLang:next=>{lang=next;storage.set('wend-atlas-language',lang);applyLocale()},lookup:id=>{const entry=byId.get(id);return entry&&canReveal(entry)?entry:undefined},getRealms:()=>places.filter(e=>e.kind==='country-heraldry'&&canReveal(e)),inspectPlace:entry=>{if(canReveal(entry))modelInspector.open({id:entry.id,recordId:entry.id,kind:entry.kind,title:title(entry),art:entry.art??entry.image,description:entry.description,xy:entry.xy})},inspectLife:id=>modelInspector.openCollection(id),onPlace:entry=>selectEntry(entry)});
const divineUI=createPantheonUI({getLang:()=>lang,setLang:next=>{lang=next;storage.set('wend-atlas-language',lang);applyLocale()},getSpoilers:()=>layers.spoilers,lookup:id=>byId.get(id),onPlace:entry=>selectEntry(entry)});
const worldNavigator=createNavigator({host:$('mapFrame'),getLang:()=>lang,getView:()=>view,getFootprint:()=>scene?.getFootprint?.()??[],initial:storage.get('atlas-navigator')==='open'||(storage.get('atlas-navigator')===null&&matchMedia('(min-width: 1200px)').matches),onOpen:open=>storage.set('atlas-navigator',open?'open':'closed'),onTravel:(x,y)=>{if(journey?.playing)setJourneyPlaying(false);scene?.focus(x,y,Math.max(2.2,view.zoom));}});
const worldEvidence=createWorldEvidenceUI({container:$('worldEvidenceOptions'),getLang:()=>lang,getLens:()=>mapLens,getSpoilers:()=>layers.spoilers,lookup:id=>{const x=byId.get(id);return x&&canReveal(x)?x:undefined},onChange:()=>setLens(mapLens),onTravel:entry=>{showPopup(null);selectEntry(entry)}});
const epochComparison=createEpochComparison({container:$('epochComparisonOptions'),getLang:()=>lang,getLens:()=>mapLens,getSpoilers:()=>layers.spoilers,lookup:id=>{const x=byId.get(id);return x&&canReveal(x)?x:undefined},onChange:()=>setLens('history'),onTravel:entry=>{showPopup(null);selectEntry(entry)}});
const atlasIntro=createAtlasIntro({panel:$('panelContent'),guide:$<HTMLDialogElement>('guideDialog'),getLang:()=>lang,onStart:()=>{const r=allRoutes.find(x=>x.id==='heartlands');if(r)beginJourney(r)}});
const journal=createTravelerJournal();
const journalImage=(path:string)=>src(path.startsWith('map/illustrations/')&&!path.includes('/thumbs/')?path.replace('map/illustrations/','map/illustrations/thumbs/'):path);
const journalRecords=():JournalRecord[]=>[...entries.filter(x=>x.kind!=='world-title'&&canReveal(x)).map(x=>({key:'entry:'+x.id,title:title(x),kind:x.type,subtitle:kindTitle(lang,x),image:journalImage(x.art??x.image)})),...codexEntries.filter(canRevealCodex).map(x=>({key:'codex:'+x.id,title:x.title[lang],kind:'codex' as const,image:journalImage(x.art)}))];
const journalRoutes=():JournalRoute[]=>allRoutes.map(r=>({id:r.id,title:r.title[lang],stops:journeyEntries(r).map(x=>({id:x.id,title:title(x)}))})).filter(r=>r.stops.length);
function showFreePath(points:AtlasRoutePoint[],markers:number[],breaks:number[]=[]){
  if(points.length<2)return;clearJourneyState();selected=null;activeCodex=null;tab='journeys';showPopup(null);renderPanel();refreshMarkers(true);updateStatus();
  scene?.setRoute?.(points,0,markers,breaks);const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  let x=(x0+x1)/2,y=(y0+y1)/2,z=Math.min(7,Math.max(.9,.55/Math.max(x1-x0,(y1-y0)*1.45,.04)));
  if(mode==='2d'){const frame=$('atlasScene').getBoundingClientRect(),fit=Math.min(frame.width/4608,frame.height/2411),spanX=Math.max(.04,x1-x0),spanY=Math.max(.04,y1-y0);if(fit>0){z=Math.min(view.maxZoom??14,7,Math.max(flatMinZoom(view.maxZoom??14,fallback?.8:.72),.76*Math.min(frame.width/(4608*fit*spanX),frame.height/(2411*fit*spanY))));const hx=frame.width/(4608*fit*z)*.5,hy=frame.height/(2411*fit*z)*.5;x=hx>=.5?.5:Math.min(1-hx,Math.max(hx,x));y=hy>=.5?.5:Math.min(1-hy,Math.max(hy,y));}}
  scene?.focus(x,y,z,matchMedia('(prefers-reduced-motion: reduce)').matches?0:900);if(matchMedia('(max-width: 800px)').matches)closeDrawer();
}
const freeTravel=createFreeTravelUI({getLang:()=>lang,lookup:id=>byId.get(id),canReveal,onShowLeg:leg=>showFreePath(leg.points,[0,leg.points.length-1]),onShowRoute:plan=>{const points:AtlasRoutePoint[]=[],markers:number[]=[],breaks:number[]=[];for(const leg of plan.legs){if(points.length)breaks.push(points.length);markers.push(points.length);points.push(...leg.points);markers.push(points.length-1)}showFreePath(points,markers,breaks)},onClearMap:()=>{if(!journey)scene?.setRoute?.([])}});
const bestiary=createBestiaryUI({getLang:()=>lang,setLang:next=>{lang=next;storage.set('wend-atlas-language',lang);applyLocale()},lookup:id=>byId.get(id),canReveal,onPlace:entry=>selectEntry(entry),inspectLife:id=>modelInspector.openCollection(id),canInspect:()=>!fallback,onHabitat:(x,y)=>{clearJourneyState();selected=null;activeCodex=null;tab='world';if(!layers.wildlife)toggleLayer('wildlife',true);if(!layers.birds)toggleLayer('birds',true);renderPanel();refreshMarkers(true);updateStatus();scene?.focus(x,y,mode==='3d'&&!fallback?17:Math.min(view.maxZoom??14,9),900);if(matchMedia('(max-width: 800px)').matches)closeDrawer()}});
const chronologyUI=createChronologyUI({getLang:()=>lang,setLang:next=>{lang=next;storage.set('wend-atlas-language',lang);applyLocale()},lookup:id=>byId.get(id),canReveal,getSpoilers:()=>layers.spoilers,setSpoilers:v=>toggleLayer('spoilers',v),onPlace:entry=>selectEntry(entry),hasJourney:id=>!!historicalRouteFor('hero',id),onJourney:id=>{const r=historicalRouteFor('hero',id);if(r)beginJourney(r)}});
const artGallery=createArtGallery({getLang:()=>lang,setLang:next=>{lang=next;storage.set('wend-atlas-language',lang);applyLocale()},getEntries:()=>illustratedPlaces(entries,canReveal).sort((a,b)=>title(a).localeCompare(title(b),lang)),onPlace:entry=>selectEntry(entry)});
narrative=createNarrativeUI({
  getLang:()=>lang,getSpoilers:()=>layers.spoilers,
  setLanguage:next=>{lang=next;storage.set('wend-atlas-language',lang);applyLocale()},
  revealSpoilers:()=>{layers.spoilers=true;scene?.setLayer('spoilers',true);renderLayers();renderPanel();refreshMarkers(true)},
  navigatePlace:id=>{const entry=byId.get(id);if(entry&&canReveal(entry))selectEntry(entry)},
  navigateCodex:id=>{const entry=codexEntries.find(x=>x.id===id);if(entry&&canRevealCodex(entry))selectCodex(entry)},
  onOpen:()=>{if(journey?.playing)setJourneyPlaying(false);showPopup(null)},
  onChange:()=>{if(!narrative?.isOpen())renderPanel()}
});
function applyLocale(){
  storageLocale();
  scene?.setLocale?.(lang);
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(el=>el.textContent=t(el.dataset.t!));
  document.querySelectorAll<HTMLElement>('[data-title]').forEach(el=>{el.title=t(el.dataset.title!);el.setAttribute('aria-label',t(el.dataset.title!))});
  $('searchInput').setAttribute('placeholder',t('searchPlaceholder'));
  $('clearSearch').setAttribute('aria-label',t('clear'));
  document.querySelectorAll<HTMLElement>('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  updateCameraUI();updateLightingUI();updatePhotoUI();
  if(fallback)$('mode3d').title=t('viewUnavailable');
  const fallbackNote=$('atlasScene').querySelector<HTMLElement>('.wend-map-render-note');if(fallbackNote&&fallback)fallbackNote.textContent=t('viewUnavailable');
  updateAudioUI();
  updateRegionLabel();
  renderLayers();
  renderPanel();
  renderSearch();
  refreshMarkers(true);
  updateStatus();renderJourneyHUD(true);narrative?.refresh();modelInspector.updateLocale();modelGallery.refresh();artGallery.refresh();divineUI.refresh();chronologyUI.refresh();worldNavigator.refresh();freeTravel.refresh();bestiary.refresh();
}
function updateStatus(){
  $('statusLine').textContent=journey?`${journey.route.title[lang]} · ${journey.index+1}/${journey.stops.length}`:activeCodex?`${t('codexSelect')} · ${activeCodex.title[lang]}`:selected?`${t('locationSelected')} · ${title(selected)}`:(epochComparison.status()??worldEvidence.status()??t('over'));
  updateMobileDrawerUI();
  $('coordsText').textContent=`X ${(view.x*100).toFixed(1)} · Y ${(view.y*100).toFixed(1)}`;
  $('zoomText').textContent=`${Math.round(view.zoom*100)}%`;
  $('zoomIn').toggleAttribute('disabled',view.zoom>=(mode==='3d'&&!fallback?MAX_3D_ZOOM:(view.maxZoom??14))-.005);
  $('zoomOut').toggleAttribute('disabled',view.zoom<=(mode==='2d'?flatMinZoom(view.maxZoom??14,fallback?.8:.72)+.001:.721));
}
function updateRegionLabel(){
  const key=region==='city'?'cityBiome':region;
  $('regionText').textContent=t(key);
  $('soundBiomeText').textContent=t(key);
  $('soundBiomeIcon').innerHTML=icon(region==='sea'?'wave':region==='city'?'castle':'mountain');
}
function renderLayers(){
  const w=lensWords[lang];$('lensOptions').innerHTML='<h3>'+w.title+'<small>'+w[mapLens]+'</small></h3><div class="lens-grid">'+lensKinds.map(k=>'<button type="button" data-lens="'+k+'" aria-pressed="'+String(mapLens===k)+'">'+icon(lensIcons[k])+'<span><strong>'+w[k]+'</strong><small>'+w[k+'Sub' as keyof typeof w]+'</small></span></button>').join('')+'</div>';
  worldEvidence.render();epochComparison.render();
  $('reliefNote').hidden=mode==='3d'&&!fallback;
  $('graphicsOptions').hidden=mode!=='3d'||fallback;
  $('graphicsOptions').querySelector('.graphics-switch')?.setAttribute('aria-label',t('graphicsTitle'));
  $('graphicsOptions').querySelectorAll<HTMLButtonElement>('[data-graphics]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.graphics===atlasGraphics)));
  $('graphicsHint').textContent=t('graphicsHint-'+atlasGraphics);
  $('layerOptions').innerHTML=Object.entries(groups).map(([key,items])=>`<section class="layer-list"><h3>${t(key)}</h3>${items.map(id=>`<button type="button" class="layer-row" role="switch" aria-checked="${layers[id]}" data-layer="${id}"><span>${t(id)}</span><span class="art-toggle" aria-hidden="true"></span></button>`).join('')}</section>`).join('');
}
function renderCard(entry:Entry,compact=false) {
  return `<button type="button" data-entry="${e(entry.id)}" class="list-card ${compact?'compact':''} ${selected?.id===entry.id?'is-selected':''}">${entry.art?`<img loading="lazy" decoding="async" src="${e(src(entry.art.replace('map/illustrations/','map/illustrations/thumbs/')))}" alt="">`:''}<span class="list-card-info"><span class="list-card-tag">${icon(iconFor(entry))}${e(kindTitle(lang,entry))}</span><strong>${e(title(entry))}</strong></span>${icon('chevr','list-chevron')}</button>`;
}
const matchingChronicles=(entry:Entry)=>chronicles.filter(c=>c.id!==entry.id && canReveal(c) && Math.hypot(c.xy[0]-entry.xy[0],c.xy[1]-entry.xy[1])<.038).sort((a,b)=>Math.hypot(a.xy[0]-entry.xy[0],a.xy[1]-entry.xy[1])-Math.hypot(b.xy[0]-entry.xy[0],b.xy[1]-entry.xy[1])).slice(0,3);
function destinationCard(action:string, art:string, heading:string, subtitle:string, glyph:string, wide=false){
  return `<button type="button" class="atlas-destination ${wide?'destination-wide':''}" data-action="${e(action)}"><img src="${e(src(art))}" alt="" loading="lazy"><span class="destination-content"><span class="destination-icon">${icon(glyph)}</span><strong>${e(heading)}</strong><small>${e(subtitle)}</small></span>${icon('chevr','destination-arrow')}</button>`;
}
function renderWelcome(){
  return `<div class="welcome-hero">
      <div class="overview-art"><img src="${src('map/illustrations/union.webp')}" alt="" fetchpriority="high"/><span class="overview-art-caption">${metalIcon('compass')} <span>${({en:'WEND',ru:'ВЭНД',uk:'ВЕНД'})[lang]} · ${t('atlas')}</span></span></div>
      <div class="welcome-head"><div class="small-label accent"><b>◆</b> ${t('overviewLabel')}</div><h1>${t('introTitle')}</h1></div>
    </div>
    <div class="welcome-introduction"><p>${t('intro')}</p></div>
    <div class="atlas-numbers"><div>${metalIcon('location')}<span><strong>${places.length}</strong><small>${t('places')}</small></span></div><div>${metalIcon('book')}<span><strong>${chronicles.length}</strong><small>${t('stories')}</small></span></div></div>
    <div class="section-heading"><span>${({en:'Discover the atlas',ru:'Исследуйте атлас',uk:'Дослідіть атлас'})[lang]}</span><b>◆</b></div>
    ${journal.renderShortcut(lang,journalRecords())}
    <div class="atlas-destinations">
    ${destinationCard('free-travel','map/illustrations/thumbs/yanden-crossing.webp',freeTravelWords[lang].title,freeTravelWords[lang].sub,'route',true)}
    ${destinationCard('bestiary','map/illustrations/thumbs/dense-idle-forest.webp',bestiaryWords[lang].title,bestiaryWords[lang].subtitle,'book')}
    ${destinationCard('journeys','map/illustrations/thumbs/eskop.webp',t('tourTitle'),allRoutes.filter(r=>journeyEntries(r).length).length+' · '+t('journeys'),'route',true)}
    ${narrative?destinationCard('stories','map/illustrations/thumbs/shtirn.webp',({en:'Voices of Wend',ru:'Голоса Вэнда',uk:'Голоси Венда'})[lang],({en:'18 branching dialogues',ru:'18 разветвленных диалогов',uk:'18 розгалужених діалогів'})[lang],'book',true):''}
    ${destinationCard('illustrated','map/illustrations/thumbs/helziver.webp',artWords[lang].title,illustratedPlaces(entries,canReveal).length+' · '+({en:'Paintings',ru:'Иллюстрации',uk:'Ілюстрації'})[lang],'maximize')}
    ${destinationCard('pantheon','map/pantheon/safir.webp',pantheonCopy[lang].title,({en:'18 High Ones',ru:'18 Высших',uk:'18 Вищих'})[lang],'compass')}
    ${!fallback?destinationCard('model-gallery','map/3d/landmarks/psd-131.webp',({en:'3D model gallery',ru:'Галерея 3D-моделей',uk:'Галерея 3D-моделей'})[lang],(collectionEntries.length+signatureLandmarkIds.length+places.filter(p=>p.kind==='country-heraldry').length)+' · '+({en:'Exhibits',ru:'Экспонаты',uk:'Експонати'})[lang],'shape'):''}
    ${destinationCard('chronology','map/illustrations/thumbs/kerrot.webp',archiveWords[lang].open,({en:'History & lore',ru:'История и лор',uk:'Історія та лор'})[lang],'book')}
    </div>
    ${!fallback?`<button type="button" class="journey-invite collection-invite" data-action="collection"><span class="journey-invite-icon">${icon('shape')}</span><span><strong>${collectionWords[lang].title}</strong><small>${collectionWords[lang].sub}</small></span>${icon('chevr')}</button>`:''}
    <div class="section-heading"><span>${t('discover')}</span><b>◆</b></div>
    <div class="entry-list featured-list">${featured.map(id=>byId.get(id)).filter((x):x is Entry=>!!x).map(x=>renderCard(x,true)).join('')}</div>
    <button type="button" class="primary-button browse-button" data-action="index">${t('browse')}${icon('arrow')}</button>`;
}
const journeyEntries=(route:JourneyRoute)=>availableRouteEntries(route,canReveal,layers.spoilers);
function renderJourneyCard(route:JourneyRoute){
  const cover=byId.get(route.cover),stops=journeyEntries(route);
  const visibleCover=route.history?(cover&&stops.some(s=>s.id===cover.id)&&canReveal(cover)?cover:stops[0]):cover;
  const image=route.history?.coverArt??visibleCover?.art??visibleCover?.image??'map/overview.webp';
  return `<button type="button" class="journey-card${route.history?' historical-journey-card':''}" data-journey-start="${e(route.id)}" ${stops.length?'':'disabled'}>
    <span class="journey-cover"><img loading="${route.history?'lazy':'eager'}" src="${e(src(image))}" alt=""/><span class="journey-cover-chip">${icon('route')}${stops.length} ${t(route.history?'historyJourneyStops':'tourStops')} · ~${Math.ceil(stops.length*journeyStopMs/60000)} ${t('tourTime')}</span></span>
    <span class="journey-card-content"><span class="journey-mood">${e(route.mood[lang])}</span><strong>${e(route.title[lang])}</strong><span class="journey-summary">${e(route.summary[lang])}</span><span class="journey-card-cta">${t(route.history?'historyJourneyBegin':'tourStart')}${icon('arrow')}</span></span>
  </button>`;
}
function renderJourneyList(){
  const groupRoutes=journeyGroup==='geographic'?routes:historicalRoutes.filter(r=>r.history?.subject.kind===journeyGroup);
  const visible=groupRoutes.filter(r=>journeyEntries(r).length);
  const isHistory=journeyGroup!=='geographic';
  const groups=[['geographic','journeyGeographic'],['hero','journeyHeroes'],['event','journeyEvents']] as const;
  return `<div class="index-head journey-index-head"><div class="small-label accent">${icon('route')} ${t(isHistory?'historicalJourney':'tourLabel')}</div><h1>${t('tourTitle')}</h1><p>${t(isHistory?'historyJourneyIntro':'tourIntro')}</p></div>
    <div class="journey-kind-tabs" role="group" aria-label="${e(t('journeys'))}">${groups.map(([id,key])=>`<button type="button" data-journey-group="${id}" aria-pressed="${journeyGroup===id}">${e(t(key))}</button>`).join('')}</div>
    ${isHistory?renderSpoilerControl():destinationCard('free-travel','map/illustrations/thumbs/yanden-crossing.webp',freeTravelWords[lang].title,freeTravelWords[lang].sub,'route',true)}
    <div class="journey-cards">${visible.length?visible.map(renderJourneyCard).join(''):`<p class="empty-results">${e(t('historyJourneyEmpty'))}</p>`}</div>
    ${isHistory?'':`<p class="journey-note">${icon('compass')}${t('tourNotice')}</p>`}`;
}
function journeyProgress(state:JourneyState){
  return `<div class="journey-progress" role="progressbar" aria-label="${e(t('tourProgress'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-journey-progress><div class="journey-progress-fill"></div></div>`;
}
function journeyControls(state:JourneyState,hud=false){
  const last=state.index===state.stops.length-1;
  const playTitle=state.complete?t('tourReplay'):state.playing?t('tourPause'):t('tourPlay');const compactPlay=({en:state.complete?'Replay':state.playing?'Pause':'Play',ru:state.complete?'Повтор':state.playing?'Пауза':'Пуск',uk:state.complete?'Повтор':state.playing?'Пауза':'Пуск'})[lang];
  return `<div class="journey-controls ${hud?'journey-controls-hud':''}" role="group" aria-label="${t('tourLabel')}">
    <button type="button" data-tour-action="prev" title="${e(t('tourPrev'))}" aria-label="${e(t('tourPrev'))}" ${state.index===0?'disabled':''}>${icon('previous')}</button>
    <button type="button" class="journey-play" data-tour-action="play" title="${e(playTitle)}" aria-label="${e(playTitle)}">${icon(state.complete?'replay':state.playing?'pause':'play')}<span>${hud?compactPlay:playTitle}</span></button>
    <button type="button" data-tour-action="next" title="${e(t(last?'tourEnd':'tourNext'))}" aria-label="${e(t(last?'tourEnd':'tourNext'))}">${icon(last?'stop':'next')}</button>
    ${hud?`<button type="button" data-tour-action="exit" class="journey-exit-button" title="${e(t('tourExit'))}" aria-label="${e(t('tourExit'))}">${icon('cross')}</button>`:''}
  </div>`;
}
function journeyStatus(state:JourneyState){return t(state.complete?'tourFinished':state.playing?'tourPlaying':'tourPaused')}
function renderActiveJourney(state:JourneyState){
  const current=state.stops[state.index];
  const image=current.art??current.image;
  const historical=state.route.history;
  const chapter=historical?.stops.find(s=>s.entryId===current.id);
  return `<div class="journey-active-head"><button class="back-link" type="button" data-tour-action="all">${icon('chevr')} ${t('tourAll')}</button>
    <div class="small-label accent">${icon('route')}${e(state.route.title[lang])}</div>
    <div class="journey-now"><span>${t('tourSelected')}</span><strong>${String(state.index+1).padStart(2,'0')} / ${String(state.stops.length).padStart(2,'0')}</strong></div>
    <h1>${e(title(current))}</h1><div class="record-kind">${e(kindTitle(lang,current))}</div></div>
    <div class="journey-panel-controls"><div class="journey-state-line"><span class="journey-status-dot" data-journey-dot></span><span data-journey-status>${journeyStatus(state)}</span><span class="journey-timer" data-journey-time></span></div>
      ${journeyProgress(state)}${journeyControls(state)}${mode==='3d'&&!fallback?`<button class="journey-camera-choice" type="button" data-tour-action="cinematic" aria-pressed="${journeyCinematic}">${metalIcon('mountain')}<span>${({en:'Scenic camera',ru:'Пейзажная камера',uk:'Пейзажна камера'})[lang]}</span><i></i></button>`:''}</div>
    <figure class="record-figure journey-art"><img src="${e(src(image))}" alt="${e(title(current))}"></figure>
    ${historical&&chapter?`<section class="record-text historical-episode"><div class="small-label accent">${icon('book')} ${e(t('historyEpisode'))}</div><p>${e(chapter.episode[lang])}</p><details class="source-section"><summary>${icon('book')}${e(t('historyJourneyRead'))}</summary><ul>${historical.sourceRefs.map(s=>`<li>${e(historySourceTitle(lang,s))}</li>`).join('')}</ul><p>${e(t('historyJourneyNotice'))}</p></details></section>`:`<div class="record-text"><p>${e(current.description?.[lang]??t('mapDescription'))}</p></div>`}
    <button type="button" data-tour-action="detail" class="primary-button journey-detail-button">${icon('book')}${t('tourDetails')}${icon('arrow')}</button>
    <div class="section-heading"><span>${t('tourItinerary')}</span><b>◆</b></div>
    <ol class="journey-stop-list">${state.stops.map((stop,index)=>`<li><button type="button" data-tour-stop="${index}" ${state.index===index?'aria-current="step"':''} class="${index===state.index?'current':index<state.index?'visited':''}"><span class="journey-stop-number">${String(index+1).padStart(2,'0')}</span><span><strong>${e(title(stop))}</strong><small>${e(kindTitle(lang,stop))}</small></span>${icon(index===state.index?'location':'chevr')}</button></li>`).join('')}</ol>
    ${historical?'':`<p class="journey-note">${icon('compass')}${t('tourNotice')}</p>`}`;
}
function renderJourneyHUD(force=false){
  const hud=$('journeyHud');const state=journey;
  app.classList.toggle('journey-active',!!state);
  if(!state){hud.hidden=true;journeyHUDSignature='';return;}
  hud.hidden=false;hud.setAttribute('aria-label',t('tourLabel'));
  const signature=[state.route.id,state.index,lang,state.playing,state.complete].join(':');
  if(signature!==journeyHUDSignature||force){
    const active=(document.activeElement instanceof HTMLElement&&hud.contains(document.activeElement))?document.activeElement.dataset.tourAction:null;
    hud.innerHTML=`<div class="journey-hud-top"><span class="journey-hud-icon">${icon('route')}</span><span class="journey-hud-heading"><small>${e(state.route.title[lang])}</small><button type="button" data-tour-action="drawer" class="journey-hud-place" title="${e(t('tourDetails'))}">${e(title(state.stops[state.index]))}</button></span><span class="journey-hud-count">${String(state.index+1).padStart(2,'0')}<i>/</i>${String(state.stops.length).padStart(2,'0')}</span><span class="journey-hud-status" data-journey-status>${journeyStatus(state)}</span></div>
      <div class="journey-hud-bottom">${journeyProgress(state)}${journeyControls(state,true)}</div>`;
    journeyHUDSignature=signature;if(active)hud.querySelector<HTMLElement>('[data-tour-action="'+active+'"]')?.focus({preventScroll:true});
  }
  updateJourneyProgress();
}
function renderCodexCard(entry:CodexEntry,compact=false,eager=false){
  return `<button type="button" data-codex="${e(entry.id)}" class="codex-card ${compact?'compact':''}">
    <span class="codex-art"><img loading="${eager?'eager':'lazy'}" src="${e(src(entry.art))}" alt=""/>${entry.spoiler?`<span>${e(t('codexSpoiler'))}</span>`:''}</span>
    <span class="codex-card-content"><small>${e(t('codexLabel'))}</small><strong>${e(entry.title[lang])}</strong><span>${e(entry.subtitle[lang])}</span><span class="codex-cta">${t('codexOpen')}${icon('chevr')}</span></span></button>`;
}
function renderCodexLinks(entry:Entry){
  const related=codexEntries.filter(c=>canRevealCodex(c)&&c.places.includes(entry.id));
  return related.length?`<div class="section-heading"><span>${t('codexRelated')}</span><b>◆</b></div><div class="codex-cards">${related.slice(0,3).map(c=>renderCodexCard(c,true)).join('')}</div>`:'';
}
function renderChronicleTabs(){
  return `<div class="chronicle-tabs" role="group" aria-label="${t('chronicles')}"><button type="button" data-chronicle-view="events" aria-pressed="${chronicleView==='events'}">${icon('battle')}${t('events')}</button><button type="button" data-chronicle-view="codex" aria-pressed="${chronicleView==='codex'}">${icon('scroll')}${t('codex')}</button><button type="button" data-chronicle-view="stories" aria-pressed="${chronicleView==='stories'}">${icon('book')}${narrativePhrase(lang,'stories')}</button></div>`;
}
function renderSpoilerControl(){
  return `<div class="history-switches"><button type="button" role="switch" aria-checked="${layers.spoilers}" data-layer="spoilers">${t('spoilers')}<span class="art-toggle"></span></button></div>`;
}
function renderCodexList(){
  const list=codexEntries.filter(canRevealCodex);
  return `<div class="index-head"><div class="small-label accent">${icon('scroll')} ${t('codexLabel')}</div><h1>${t('codexTitle')}</h1><p>${t('codexIntro')}</p></div>
    ${renderChronicleTabs()}${renderSpoilerControl()}
<button type="button" class="journey-invite divine-invite" data-action="pantheon"><span class="journey-invite-icon">${icon('compass')}</span><span><strong>${pantheonCopy[lang].title}</strong><small>${pantheonCopy[lang].sub}</small></span>${icon('chevr')}</button>
    <div class="codex-cards">${list.length?list.map((entry,index)=>renderCodexCard(entry,false,index<3)).join(''):`<p class="empty-results">${t('codexNoResults')}</p>`}</div>`;
}
function renderCodexDetail(entry:CodexEntry){
  const related=entry.places.map(id=>byId.get(id)).filter((x):x is Entry=>!!x&&canReveal(x));
  const hidden=!canRevealCodex(entry);
  return `<div class="detail-head"><button type="button" class="back-link" data-action="codexBack">${icon('chevr')} ${t('codexBack')}</button>
    <div class="small-label accent">${icon('scroll')} ${t('codexLabel')}</div><h1>${e(entry.title[lang])}</h1><p class="codex-subtitle">${e(entry.subtitle[lang])}</p>${!hidden&&related.length?`<button type="button" class="codex-linked" data-action="codexPlaces" title="${e(t('codexMapHint'))}">${icon('location')}${t('codexPlaces')} · ${related.length}${icon('chevr')}</button>`:''}</div>
    <figure class="record-figure"><img src="${e(src(entry.art))}" alt="${e(entry.title[lang])}"></figure>
    ${hidden?`<p class="spoiler-warning">${t('spoilerWarning')}</p><button data-action="revealCodex" type="button" class="primary-button">${t('showDetails')}</button>`:
      `<div class="record-text codex-text">${entry.body[lang].trim().split(/\n+/).filter(Boolean).map(p=>`<p>${e(p)}</p>`).join('')}</div>`}
    ${!hidden?journal.renderTools(lang,'codex:'+entry.id):''}
    ${!hidden&&related.length?`<div class="section-heading" id="codex-map-links"><span>${t('codexPlaces')}</span><b>◆</b></div><div class="entry-list">${related.map(item=>renderCard(item,true)).join('')}</div>`:''}
    ${!hidden?narrative?.renderCodexLinks(entry.id)??'':''}`;
}

function renderDetail(entry:Entry){
  const hidden=!canReveal(entry), chronicle=entry.type==='chronicle';
  const historyRoute=chronicle&&!hidden?historicalRouteFor('event',entry.id):undefined;
  const related=matchingChronicles(entry);
  return `<div class="detail-head"><button class="back-link" type="button" data-action="clear">${icon('chevr')} ${t('back')}</button><div class="small-label accent">${icon(iconFor(entry))} ${t(chronicle?'chapter':'detailsTitle')}</div><h1>${e(title(entry))}</h1><div class="record-kind">${e(kindTitle(lang,entry))}</div></div>
  <figure class="record-figure">${entry.art&&!hidden?`<button class="record-art-button" type="button" data-art-open="${e(entry.id)}" aria-label="${e(artWords[lang].expand)}"><img src="${e(src(entry.art))}" alt="${e(title(entry))}"><span class="record-art-expand">${icon('maximize')}</span></button>`:`<img src="${e(src(hidden?entry.image:entry.art??entry.image))}" alt="${e(title(entry))}">`}</figure>
  <div class="record-text">${hidden?`<p class="spoiler-warning">${t('spoilerWarning')}</p><button data-action="reveal" type="button" class="primary-button">${t('showDetails')}</button>`:(entry.description?.[lang]??t('mapDescription')).split(/\n\s*\n/).map(paragraph=>`<p>${e(paragraph)}</p>`).join('')}</div>
  ${!hidden?journal.renderTools(lang,'entry:'+entry.id):''}
  ${!hidden&&travelPlaceIds.includes(entry.id)?`<button type="button" class="model-inspect focus-button" data-action="free-travel">${icon('route')}${e(freeTravelWords[lang].title)}${icon('arrow')}</button>`:''}
  <button type="button" class="primary-button focus-button" data-action="focus">${icon('location')}${t('focus')}${icon('arrow')}</button>
  ${historyRoute&&journeyEntries(historyRoute).length?`<button class="archive-history-launch" type="button" data-journey-start="${e(historyRoute.id)}">${icon('route')}${e(t('historyJourneyBegin'))}${icon('arrow')}</button>`:''}
  ${!hidden&&mode==='3d'&&!fallback&&(entry.kind==='country-heraldry'||hasSettlementModel(entry.kind,entry.id==="great-yanden-crossing"?"author-export-36":entry.id))?`<button type="button" class="model-inspect focus-button" data-action="model-focus">${icon('shape')}${t('inspectModel')}${icon('plus')}</button>`: ''}
  <dl class="detail-facts">
    ${chronicle?`<div><dt>${t('era')}</dt><dd>${e(localizedEra(lang,entry.era))}</dd></div>`:''}
    <div><dt>${t('coordinates')}</dt><dd>${(entry.xy[0]*100).toFixed(2)} · ${(entry.xy[1]*100).toFixed(2)}</dd></div>
  </dl>
  ${entry.mapVariant?`<div class="note"><span>◇</span>${t('mapVariant')}</div>`:entry.confidence!=='map-visible'?`<div class="note"><span>◇</span>${t('approximate')}</div>`:''}
  ${!hidden&&entry.spoiler==='low'?`<div class="note"><span>◇</span>${t('lowSpoiler')}</div>`:''}
  ${entry.art?`<details class="source-section map-detail-section"><summary>${icon('map')}${t('mapDetail')}</summary><figure class="record-figure map-original-detail"><img loading="lazy" src="${e(src(entry.image))}" alt="${e(title(entry))}"></figure></details>`:''}
  <details class="source-section"><summary>${icon('book')}${t('sources')}</summary><ul>${entry.sources.map(s=>`<li>${e(sourceTitle(lang,s))}</li>`).join('')}</ul></details>
  ${related.length?`<div class="section-heading"><span>${t('related')}</span><b>◆</b></div><div class="entry-list">${related.map(x=>renderCard(x,true)).join('')}</div>`:''}
  ${!hidden?renderHistoricalPeople(entry):''}  ${!hidden?renderCodexLinks(entry):''}${!hidden?narrative?.renderPlaceLinks(entry.id)??'':''}`;
}
function renderHistoricalPeople(entry:Entry){const figures=historicalPeople.filter(p=>p.placeIds.includes(entry.id));return figures.length?`<div class="section-heading"><span>${personWords[lang].title}</span><b>◆</b></div><div class="entry-list">${figures.map(p=>`<button class="list-card compact" type="button" data-person="${e(p.id)}"><img loading="lazy" alt="" src="${e(src(p.art))}"><span class="list-card-info"><small>${e(personWords[lang].associated)}</small><strong>${e(p.name[lang])}</strong><span class="list-card-tag">${e(p.role[lang])}</span></span>${icon('chevr')}</button>`).join('')}</div>`:''}
function renderChronicles(){
  if(chronicleView==='codex')return renderCodexList();
  if(chronicleView==='stories')return renderChronicleTabs()+renderSpoilerControl()+(narrative?.renderIndex()??'');
  return `<div class="index-head"><div class="small-label accent"><b>◆</b> WEND</div><h1>${t('chronicles')}</h1><p>${t('historyEntries')} · ${chronicles.length}</p></div>
  ${renderChronicleTabs()}${renderSpoilerControl()}
  <button type="button" class="journey-invite" data-action="chronology"><span class="journey-invite-icon">${icon('book')}</span><span><strong>${archiveWords[lang].open}</strong><small>${archiveWords[lang].sub}</small></span>${icon('chevr')}</button>
  <div class="entry-list history-list">${chronicles.filter(canReveal).map(item=>renderCard(item)).join('')}</div>`;
}
function renderIndex(){
  const list=(filter==='illustrated'?illustratedPlaces(entries,canReveal):filter==='history'?chronicles.filter(canReveal):places.filter(x=>filter==='all'||filter==='realms'&&x.kind==='country-heraldry'||filter==='cities'&&isCity(x)||filter==='landscapes'&&isLand(x))).slice().sort((a,b)=>title(a).localeCompare(title(b),lang));
  return `<div class="index-head"><div class="small-label accent"><b>◆</b> WEND</div><h1>${filter==='illustrated'?artWords[lang].title:t('index')}</h1><p>${filter==='illustrated'?artWords[lang].sub:t(filter==='history'?'historyEntries':'worldEntries')} · ${list.length}</p></div>
  <div class="filter-row">${(['all','realms','cities','landscapes','history','illustrated'] as const).map(f=>`<button type="button" data-filter="${f}" aria-pressed="${filter===f}">${f==='illustrated'?artWords[lang].title:t(f)}</button>`).join('')}</div>
  ${filter==='illustrated'?`<button type="button" class="art-index-open-btn" data-action="art-index">${icon('maximize')} ${({en:"Open full gallery",ru:"Открыть большую галерею",uk:"Відкрити велику галерею"})[lang]}</button><div class="gallery-list">${list.map(item=>`<button type="button" class="gallery-card" data-art-open="${e(item.id)}"><img loading="lazy" alt="" src="${e(src(item.art!.replace('map/illustrations/','map/illustrations/thumbs/')))}"><span class="gallery-card-text"><small>${e(kindTitle(lang,item))}</small><strong>${e(title(item))}</strong></span>${icon('maximize')}</button>`).join('')}</div>`:`<div class="entry-list index-list">${list.map(item=>renderCard(item,true)).join('')}</div>`}`;
}
function renderPanel(){
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===(tab==='journal'?'world':tab))));
  const panel=$('panelContent');const active=(document.activeElement instanceof HTMLElement&&panel.contains(document.activeElement))?document.activeElement.dataset.tourAction:null;
  if(activeCodex&&canRevealCodex(activeCodex))journal.visit('codex:'+activeCodex.id);else if(selected&&canReveal(selected)&&selected.kind!=='world-title')journal.visit('entry:'+selected.id);
  panel.innerHTML=journey?renderActiveJourney(journey):activeCodex?renderCodexDetail(activeCodex):selected?renderDetail(selected):tab==='chronicles'?renderChronicles():tab==='index'?renderIndex():tab==='journeys'?renderJourneyList():tab==='journal'?journal.renderPanel(lang,journalRecords(),journalRoutes()):renderWelcome();
  atlasIntro.render();
  if(active)panel.querySelector<HTMLElement>('[data-tour-action="'+active+'"]')?.focus({preventScroll:true});
  updateJourneyProgress();
}
const phoneReader=matchMedia('(max-width: 600px)');
function updateMobileDrawerUI(){
  const button=$('mobileOpen');
  const expanded=String(drawerOpen);
  if(button.getAttribute('aria-expanded')!==expanded){
    button.setAttribute('aria-expanded',expanded);
    button.innerHTML=metalIcon(drawerOpen?'map':'book')+' <span></span>';
  }
  const label=t(drawerOpen?'map':journey?'journeys':'index');
  const span=button.querySelector('span')!;
  if(span.textContent!==label)span.textContent=label;
  // On a phone the full reading sheet replaces the view, but not its canvas size
  // or camera. The hidden map must also be excluded from keyboard navigation.
  $('mapFrame').inert=phoneReader.matches&&drawerOpen;
}
function openDrawer(){
  if(photoOpen)return;
  if(phoneReader.matches)showPopup(null);
  drawerOpen=true;$('inspector').classList.add('is-open');app.classList.add('drawer-open');updateMobileDrawerUI();
}
function closeDrawer(){
  const returnFocus=phoneReader.matches&&$('inspector').contains(document.activeElement);
  drawerOpen=false;$('inspector').classList.remove('is-open');app.classList.remove('drawer-open');updateMobileDrawerUI();
  if(returnFocus)$('mobileOpen').focus({preventScroll:true});
}
phoneReader.addEventListener('change',updateMobileDrawerUI);
function updateJourneyProgress(){
  const state=journey;if(!state)return;
  const fraction=Math.max(0,Math.min(1,state.elapsed/journeyStopMs));
  const whole=Math.max(0,Math.min(100,100*(state.index+fraction)/state.stops.length));
  document.querySelectorAll<HTMLElement>('[data-journey-progress]').forEach(el=>{el.style.setProperty('--journey-completion',whole.toFixed(1)+'%');el.setAttribute('aria-valuenow',String(Math.round(whole)));});
  document.querySelectorAll<HTMLElement>('[data-journey-time]').forEach(el=>el.textContent=`0:${String(Math.max(0,Math.ceil((journeyStopMs-state.elapsed)/1000))).padStart(2,'0')}`);
  document.querySelectorAll<HTMLElement>('[data-journey-dot]').forEach(el=>el.classList.toggle('playing',state.playing));
}
function stopJourneyTimer(){if(journeyTimer!==undefined){window.clearInterval(journeyTimer);journeyTimer=undefined;}}
function startJourneyTimer(){
  stopJourneyTimer();if(!journey?.playing)return;
  journey.lastTick=performance.now();
  journeyTimer=window.setInterval(()=>{
    const state=journey;if(!state||!state.playing){stopJourneyTimer();return;}
    const now=performance.now();state.elapsed+=Math.max(0,Math.min(1000,now-state.lastTick));state.lastTick=now;
    if(state.elapsed>=journeyStopMs){
      if(state.index+1<state.stops.length)moveJourneyStop(state.index+1);
      else{state.elapsed=journeyStopMs;state.complete=true;state.playing=false;stopJourneyTimer();renderPanel();renderJourneyHUD(true);$('announce').textContent=t('tourFinished');}
    }
    updateJourneyProgress();
  },150);
}
function updateTourLine(){
  const current=journey;
  // Historical stops are thematic, never a claimed path on the map.
  scene?.setRoute?.(current&&!current.route.history?current.stops.map(item=>({x:item.xy[0],y:item.xy[1]})):[],current?.index);
}
function clearJourneyState(){
  if(!journey)return;
  journey=null;stopJourneyTimer();updateTourLine();renderJourneyHUD(true);
}
function finishJourney(keepPlace=false){
  const current=journey?.stops[journey.index]??selected;
  clearJourneyState();selected=keepPlace?current:null;activeCodex=null;
  tab=keepPlace?(selected?.type==='chronicle'?'chronicles':'world'):'journeys';
  renderPanel();$('panelContent').scrollTop=0;refreshMarkers(true);updateStatus();
  if(keepPlace||!matchMedia('(max-width: 800px)').matches)openDrawer();else closeDrawer();
  $('announce').textContent=t(keepPlace?'tourDetails':'tourAll');
}
function focusJourneyStop(entry:Entry){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scenic=journeyCinematic&&mode==='3d'&&!fallback;
  const z=scenic?(entry.kind==='country-heraldry'?2.7:entry.kind==='capital'||entry.kind==='city'?9.8:entry.kind==='settlement'||entry.kind==='fortress'?11.3:entry.kind==='landmark'?8.8:entry.kind.includes('water')?6.2:5.8):(entry.kind==='country-heraldry'?2.45:entry.kind==='regional'||entry.kind.includes('water')?3.0:3.8);
  if(scenic){const stop=journey?.index??0,phi=z>8?1.02:.78,theta=-.39+Math.sin(stop*1.62)*.22;scene?.setAngle?.(phi,theta,reduced?0:2100)}
  if(journey?.route.history&&scene?.focusPlace)scene.focusPlace(entry.id,entry.xy[0],entry.xy[1],z,reduced?0:scenic?2400:1700);
  else scene?.focus(entry.xy[0],entry.xy[1],z,reduced?0:scenic?2400:1700);
}
function moveJourneyStop(next:number){
  const state=journey;if(!state||next<0||next>=state.stops.length)return;
  state.index=next;state.elapsed=0;state.complete=false;state.lastTick=performance.now();
  selected=state.stops[next];activeCodex=null;tab='journeys';if(canReveal(selected))journal.recordStop(state.route.id,selected.id);
  renderPanel();$('panelContent').scrollTop=0;refreshMarkers(true);updateTourLine();renderJourneyHUD(true);updateStatus();
  focusJourneyStop(selected);
  if(state.playing)startJourneyTimer();else stopJourneyTimer();
  $('announce').textContent=`${state.index+1} / ${state.stops.length} · ${title(selected)}`;
}
function beginJourney(route:JourneyRoute,resumeStopId?:string){
  const stops=journeyEntries(route);
  if(!stops.length){$('announce').textContent=t('tourUnavailable');return;}
  freeTravel.clearPreview();clearJourneyState();
  const resumeIndex=Math.max(0,stops.findIndex(stop=>stop.id===resumeStopId));
  activeCodex=null;tab='journeys';journeyGroup=route.history?.subject.kind??'geographic';journey={route,stops,index:resumeIndex,playing:!resumeStopId&&!route.history&&!matchMedia('(prefers-reduced-motion: reduce)').matches,elapsed:0,lastTick:performance.now(),complete:false};
  if(matchMedia('(max-width: 800px)').matches)closeDrawer();else openDrawer();
  showPopup(null);$('searchResults').hidden=true;$('searchInput').setAttribute('aria-expanded','false');
  moveJourneyStop(resumeIndex);
}
/** Recompute a route immediately when spoiler visibility changes. No hidden
 * chapter/art/camera target stays selected even if its place itself is public. */
function reconcileJourneyVisibility(){
  const state=journey;if(!state)return;
  const next=journeyEntries(state.route);
  if(next.length===state.stops.length&&next.every((s,i)=>s.id===state.stops[i].id))return;
  if(!next.length){scene?.cancelMotion?.();finishJourney(false);return;}
  const currentId=state.stops[state.index]?.id;
  state.stops=next;state.playing=false;stopJourneyTimer();scene?.cancelMotion?.();
  const stay=next.findIndex(s=>s.id===currentId);
  if(stay>=0){state.index=stay;state.elapsed=0;state.complete=false;selected=next[stay];updateTourLine();}
  else{moveJourneyStop(0);}
}
function setJourneyPlaying(value:boolean){
  const state=journey;if(!state)return;
  if(value===state.playing&&!state.complete)return;
  if(value&&state.complete){state.playing=true;moveJourneyStop(0);return;}
  state.playing=value;state.lastTick=performance.now();
  if(value)startJourneyTimer();else{stopJourneyTimer();scene?.cancelMotion?.();}
  renderPanel();renderJourneyHUD(true);updateJourneyProgress();
}
function runTourAction(action:string){
  const state=journey;if(!state)return;
  if(action==='cinematic'){journeyCinematic=!journeyCinematic;state.elapsed=0;state.lastTick=performance.now();renderPanel();renderJourneyHUD(true);focusJourneyStop(state.stops[state.index]);return;}
  if(action==='play'){setJourneyPlaying(!state.playing||state.complete);return;}
  if(action==='prev'){moveJourneyStop(state.index-1);return;}
  if(action==='next'){if(state.index+1<state.stops.length)moveJourneyStop(state.index+1);else finishJourney(false);return;}
  if(action==='exit'){finishJourney(false);return;}
  if(action==='all'){finishJourney(false);openDrawer();return;}
  if(action==='detail'){finishJourney(true);return;}
  if(action==='drawer'){if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});openDrawer();$('panelContent').scrollTop=0;return;}
}
function selectCodex(entry:CodexEntry){
  clearJourneyState();selected=null;activeCodex=entry;chronicleView='codex';tab='chronicles';
  renderPanel();$('panelContent').scrollTop=0;refreshMarkers(true);openDrawer();updateStatus();
  const anchor=canRevealCodex(entry)?entry.places.map(id=>byId.get(id)).find((place):place is Entry=>!!place&&canReveal(place)):null;
  if(anchor)scene?.focus(anchor.xy[0],anchor.xy[1],anchor.kind==='country-heraldry'?2.4:3.3,matchMedia('(prefers-reduced-motion: reduce)').matches?0:1200);
  $('announce').textContent=`${t('codexSelect')} · ${entry.title[lang]}`;
}
function handleSceneSelect(id:string){
  const idx=journey?.stops.findIndex(stop=>stop.id===id)??-1;
  if(journey&&idx>=0){setJourneyPlaying(false);if(idx!==journey.index)moveJourneyStop(idx);else openDrawer();return;}
  if(epochComparison.selectMarker(id)||worldEvidence.selectMarker(id))return;
  const entry=byId.get(id);if(entry)selectEntry(entry);
}

// Only explicit selection / Travel here may resolve a native 3D model
// anchor. Canonical entry coordinates still serve 2D and route data.
function focusEntryPlace(entry:Entry,zoom:number){
  if(mode==='3d'&&!fallback&&scene?.focusPlace)scene.focusPlace(entry.id,entry.xy[0],entry.xy[1],zoom);
  else scene?.focus(entry.xy[0],entry.xy[1],zoom);
}
function selectEntry(entry:Entry,focus=true){
  clearJourneyState();activeCodex=null;
  selected=entry;tab=entry.type==='chronicle'?'chronicles':'world';
  if(entry.type==='chronicle'&&!entry.visible){layers.details=true;layers.lore=true;scene?.setLayer('details',true);}
  if(entry.type==='chronicle'&&entry.spoiler==='high'&&!layers.spoilers){selected=entry;}
  if(entry.type==='chronicle'){layers.lore=true;scene?.setLayer('lore',true);}
  if(focus)focusEntryPlace(entry,entry.kind==='country-heraldry'?2.3:3.35);
  renderLayers();renderPanel();$('panelContent').scrollTop=0;
  refreshMarkers(true);openDrawer();updateStatus();
  $('announce').textContent=`${t('locationSelected')} ${title(entry)}`;
}
function setTab(next:typeof tab){
  if(next==='journeys'&&journey){openDrawer();renderPanel();return;}
  clearJourneyState();activeCodex=null;selected=null;tab=next;openDrawer();renderPanel();$('panelContent').scrollTop=0;updateStatus();refreshMarkers(true);
}
function clearSelection(){clearJourneyState();selected=null;activeCodex=null;renderPanel();updateStatus();refreshMarkers(true);}
function resetMap(){freeTravel.clearPreview();scenicFrom=null;updateCameraUI();clearJourneyState();selected=null;activeCodex=null;tab='world';scene?.reset();renderPanel();$('panelContent').scrollTop=0;refreshMarkers(true);updateStatus();}
function refreshMarkers(force=false){
  if(!scene)return;
  const detailZoom=mode==='2d'?flatDetailZoom(view.zoom,view.maxZoom??14):view.zoom;const zoomLevel=detailZoom>=5?4:detailZoom>=3?3:detailZoom>=1.9?2:detailZoom>=1.35?1:0;
  const visible=entries.filter(entry=>{
    if(selected?.id===entry.id||journey?.stops.some(stop=>stop.id===entry.id)||(activeCodex&&canRevealCodex(activeCodex)&&activeCodex.places.includes(entry.id)))return canReveal(entry);
    if(!lensVisible(mapLens,entry))return false;
    if(entry.type==='chronicle')return layers.lore&&canReveal(entry)&&(entry.visible||layers.details)&&(entry.zoom<=zoomLevel+1||entry.visible);
    if(entry.kind==='world-title')return false;
    if(entry.kind==='capital')return true;
    if(entry.kind==='country-heraldry')return zoomLevel<4;
    if(mode==='3d'&&['ocean','major-water','regional'].includes(entry.kind))return zoomLevel<3;
    if(mode==='3d'&&entry.kind==='minor-water')return zoomLevel>=2;
    if(zoomLevel===0)return false;
    return entry.zoom<=zoomLevel+1;
  }).sort((a,b)=>b.priority-a.priority);
  const extra=journey?[]:epochComparison.active()?epochComparison.markers():worldEvidence.markers();
  const sig=lang+':'+extra.map(v=>v.id).join(',')+':'+visible.map(v=>v.id).join(',')+':'+(journey?.route.id??'')+':'+(selected?.id??'')+':'+(activeCodex?.id??'');
  if(sig===markerSignature&&!force)return;
  markerSignature=sig;
  scene?.setMarkers([...visible.map(entry=>({id:entry.id,x:entry.xy[0],y:entry.xy[1],label:title(entry),kind:entry.type==='chronicle'?(entry.kind==='lore'?'historic-site':entry.kind):entry.kind})),...extra]);
  $('atlasScene').querySelectorAll<HTMLElement>('.wend-map-marker,[data-marker]').forEach(button=>{
    const id=button.dataset.id??button.dataset.marker;button.dataset.selected=String(id===selected?.id);if(activeCodex&&canRevealCodex(activeCodex)&&id&&activeCodex.places.includes(id))button.dataset.codexRelated='true';else delete button.dataset.codexRelated;
    const idx=journey?.stops.findIndex(stop=>stop.id===id)??-1;
    if(journey){button.dataset.tour=String(idx>=0);if(idx>=0){button.dataset.tourOrder=String(idx+1);button.removeAttribute('aria-hidden');button.tabIndex=0;}else{delete button.dataset.tourOrder;button.setAttribute('aria-hidden','true');button.tabIndex=-1;}}
    else{delete button.dataset.tour;delete button.dataset.tourOrder;button.removeAttribute('aria-hidden');button.tabIndex=0;}
  });
}
function lensLabelValues(){return {...Object.fromEntries(labelLensKinds.map(id=>[id,labelLensVisible(mapLens,id)])),...worldEvidence.labelOverrides(),...epochComparison.labelOverrides()}}
function effectiveLensLayers(next:Exclude<Lens,'custom'>):Partial<Record<Layer,boolean>>{return {...lensLayers[next],...worldEvidence.overrides(next),...epochComparison.overrides(next)}}
function applyLensLabels(){scene?.setLayers?.(lensLabelValues())}
function setLens(next:Lens){if(next==='custom')return;mapLens=next;for(const [id,v] of Object.entries(effectiveLensLayers(next)))layers[id as Layer]=v;scene?.setLayers?.({...effectiveLensLayers(next),...lensLabelValues()});if(!layers.lore&&selected?.type==='chronicle'&&!journey)selected=null;renderLayers();renderPanel();refreshMarkers(true);renderSearch();updateStatus();$('mapFrame').dataset.lens=mapLens;$('announce').textContent=lensWords[lang][mapLens]}
function toggleLayer(id:Layer,value=!layers[id]){
  if(mapLens!=='custom'&&id in effectiveLensLayers(mapLens)&&effectiveLensLayers(mapLens)[id]!==value){mapLens='custom';$('mapFrame').dataset.lens=mapLens;applyLensLabels()}
  layers[id]=value;scene?.setLayer(id,value);
  if(id==='lore'&&!value&&selected?.type==='chronicle'&&!journey)selected=null;
  if(id==='spoilers'&&!value&&selected?.spoiler==='high'&&!journey)selected=null;
  if(id==='spoilers'&&!value&&activeCodex?.spoiler)activeCodex=null;
  if(id==='spoilers'){reconcileJourneyVisibility();freeTravel.refresh();bestiary.refresh();}
  renderLayers();renderPanel();refreshMarkers(true);renderSearch();updateStatus();renderJourneyHUD(true);
}
function updateAudioUI(){
  const copy=soundStatusCopy[lang];
  const silent=soundVolume<=0||(!(musicEnabled&&musicVolume>0)&&!(natureEnabled&&natureVolume>0));
  const state=soundPending?'starting':soundError?'error':soundEnabled?(silent?'silent':'playing'):soundWanted&&!soundAutoAttempted?'waiting':'muted';
  const hint=state==='error'?t('audioError'):copy[state];
  $('soundHint').textContent=hint;$('soundPanel').dataset.soundState=state;
  $('openSound').innerHTML=metalIcon(soundEnabled?'audio':'muted');
  $('openSound').setAttribute('aria-label',soundPending?copy.starting:t(soundEnabled?'soundOn':'soundOff'));
  $('openSound').title=hint;
  $('openSound').classList.toggle('active',soundEnabled);$('openSound').classList.toggle('sound-error',soundError);
  $('soundToggle').setAttribute('aria-checked',String(soundEnabled));
  $('musicToggle').setAttribute('aria-checked',String(musicEnabled));$('natureToggle').setAttribute('aria-checked',String(natureEnabled));
  $('soundToggle').toggleAttribute('disabled',soundPending);$('soundToggle').setAttribute('aria-busy',String(soundPending));$('soundError').hidden=!soundError;
  $('volumeLabel').textContent=`${Math.round(soundVolume*100)}%`;
  ($<HTMLInputElement>('volume')).value=String(soundVolume);
  $('musicVolumeLabel').textContent=`${Math.round(musicVolume*100)}%`;($<HTMLInputElement>('musicVolume')).value=String(musicVolume);
  $('natureVolumeLabel').textContent=`${Math.round(natureVolume*100)}%`;($<HTMLInputElement>('natureVolume')).value=String(natureVolume);
}
async function setSound(value:boolean,persist:boolean){
  if(soundPending)return;
  soundWanted=value;soundAutoAttempted=true;
  if(persist)storage.set('wend-atlas-sound-enabled',String(value));
  soundPending=true;soundError=false;if(!value)soundEnabled=false;updateAudioUI();
  try{
    if(!audio)audio=createAtlasAudio(err=>{soundError=true;updateAudioUI();$('announce').textContent=t('audioError');console.warn('Atlas soundscape unavailable',err)},()=>{if(soundError){soundError=false;updateAudioUI();$('announce').textContent=$('soundHint').textContent}});
    audio.setVolume(soundVolume);audio.setMusicVolume(musicVolume);audio.setNatureVolume(natureVolume);audio.setMusicEnabled(musicEnabled);audio.setNatureEnabled(natureEnabled);
    audio.setRegion(region,Math.min(1,view.zoom/3));await audio.setEnabled(value);soundEnabled=value;
  }catch(err){soundEnabled=false;soundError=true;console.warn('Audio unavailable',err)}
  finally{soundPending=false;updateAudioUI()}
}
function toggleSound(){return setSound(!soundEnabled,true)}
function unlockMapSound(event:Event){
  if(!event.isTrusted||!soundWanted)return;
  if(!soundEnabled){if(!soundAutoAttempted&&!soundPending)void setSound(true,false);return}
  if(audio&&!soundResumePending){soundResumePending=true;void audio.resumeIfNeeded().catch(error=>{soundError=true;updateAudioUI();console.warn('Atlas audio resume unavailable',error)}).finally(()=>soundResumePending=false)}
}
function showPopup(next:typeof popup){
  if(next&&journey?.playing)setJourneyPlaying(false);
  popup=popup===next?null:next;
  $('layersPanel').hidden=popup!=='layers';$('soundPanel').hidden=popup!=='sound';
  $('openLayers').setAttribute('aria-expanded',String(popup==='layers'));$('openSound').setAttribute('aria-expanded',String(popup==='sound'));
}
function nearestBiome(exactRegion?:Biome):Biome{
  const nearest=places.slice().sort((a,b)=>Math.hypot(a.xy[0]-view.x,a.xy[1]-view.y)-Math.hypot(b.xy[0]-view.x,b.xy[1]-view.y))[0];
  const d=nearest?Math.hypot(nearest.xy[0]-view.x,nearest.xy[1]-view.y):1;
  if(nearest&&d<.035&&isSilentRuin(nearest.id))return exactRegion??'mountain';
  if(nearest&&d<.035&&isCity(nearest))return 'city';
  if(exactRegion)return exactRegion;
  if(nearest&&/Ocean|Sea|Harbor|Ponds|Lake|Crossing/i.test(nearest.names.en)&&d<.075)return 'sea';
  if(nearest&&/Mount|Peak|Ice|Pass/i.test(nearest.names.en)&&d<.1)return 'mountain';
  if(nearest&&/Forest|Groves|Osgrove/i.test(nearest.names.en)&&d<.11)return 'forest';
  if(d>.14)return 'sea';
  return 'plains';
}
function onView(next:AtlasView){
  syncSceneMode();view=next;const r=nearestBiome(next.region??scene?.getRegionAt?.(next.x,next.y));
  if(region!==r){region=r;updateRegionLabel();}
  try{audio?.setRegion(region,Math.max(.1,Math.min(1,view.zoom/3)))}catch{}
  refreshMarkers();updateStatus();
}
function renderSearch(show=document.activeElement===$('searchInput')||!$('searchResults').hidden){
  const input=$<HTMLInputElement>('searchInput');const q=normalize(input.value);$('clearSearch').hidden=input.value.length===0;
  const box=$('searchResults');
  if(!q||!show){box.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');queryResults=[];activeResult=-1;return;}
  const score=(names:string[])=>{const normalized=names.map(normalize);return normalized.some(n=>n===q)?200:normalized.some(n=>n.startsWith(q))?120:normalized.some(n=>n.includes(q))?70:0;};
  const results:{hit:SearchHit;n:number;priority:number}[]=[
    ...entries.filter(canReveal).map(entry=>({hit:{type:'entry' as const,entry},n:score(Object.values(entry.names).concat(entry.aliases)),priority:entry.priority})),
    ...codexEntries.filter(canRevealCodex).map(entry=>({hit:{type:'codex' as const,entry},n:score(Object.values(entry.title).concat(Object.values(entry.subtitle))),priority:55})),
    ...historicalPeople.map(entry=>({hit:{type:'person' as const,entry},n:score(Object.values(entry.name).concat(Object.values(entry.role))),priority:60})),
    ...pantheon.map(entry=>({hit:{type:'deity' as const,entry},n:score(Object.values(entry.name).concat(Object.values(entry.ideal))),priority:66})),
    ...narrativeConversations.filter(c=>!c.spoiler||layers.spoilers).map(entry=>({hit:{type:'story' as const,entry},n:score(Object.values(entry.title).concat(Object.values(entry.description))),priority:45})),
  ];
  queryResults=results.filter(item=>item.n).sort((a,b)=>b.n-a.n||b.priority-a.priority).slice(0,16).map(item=>item.hit);
  activeResult=-1;box.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
  box.innerHTML=`<div class="result-caption small-label">${t('searchResults')} · ${queryResults.length}</div>${queryResults.length?queryResults.map((hit,i)=>{
    const name=hit.type==='entry'?title(hit.entry):(hit.type==='deity'||hit.type==='person')?hit.entry.name[lang]:hit.entry.title[lang],typeLabel=hit.type==='entry'?kindTitle(lang,hit.entry):hit.type==='story'?narrativePhrase(lang,'stories'):hit.type==='deity'?pantheonCopy[lang].title:hit.type==='person'?personWords[lang].title:t('codex'),glyph=hit.type==='entry'?iconFor(hit.entry):hit.type==='story'?'book':hit.type==='deity'?'compass':'scroll';
    const english=hit.type==='entry'?hit.entry.names.en:(hit.type==='deity'||hit.type==='person')?hit.entry.name.en:hit.entry.title.en;
    return `<button class="search-result" id="sr-${i}" type="button" role="option" aria-selected="false" data-search-index="${i}">${icon(glyph)}<span><strong>${e(name)}</strong><small>${e(typeLabel)}${english!==name?' · '+e(english):''}</small></span>${icon('chevr')}</button>`;
  }).join(''):`<p class="empty-results">${t('noMatches')}</p>`}`;
}
function chooseResult(i:number){
  const hit=queryResults[i];if(!hit)return;
  if(hit.type==='entry')selectEntry(hit.entry);else if(hit.type==='codex')selectCodex(hit.entry);else if(hit.type==='deity'){if(journey?.playing)setJourneyPlaying(false);divineUI.open(hit.entry.id)}else if(hit.type==='person'){if(journey?.playing)setJourneyPlaying(false);chronologyUI.open(hit.entry.id)}else{chronicleView='stories';setTab('chronicles');narrative?.open(hit.entry.id);}
  $<HTMLInputElement>('searchInput').value=hit.type==='entry'?title(hit.entry):(hit.type==='deity'||hit.type==='person')?hit.entry.name[lang]:hit.entry.title[lang];$('searchResults').hidden=true;$('clearSearch').hidden=false;$('searchInput').setAttribute('aria-expanded','false');$('searchInput').removeAttribute('aria-activedescendant');
}
function searchKeyboard(event:KeyboardEvent){
  if(event.key==='Escape'){$('searchResults').hidden=true;$('searchInput').setAttribute('aria-expanded','false');return;}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    if(!queryResults.length)return;event.preventDefault();
    if(activeResult<0)activeResult=event.key==='ArrowDown'?0:queryResults.length-1;else activeResult=(activeResult+(event.key==='ArrowDown'?1:-1)+queryResults.length)%queryResults.length;
    document.querySelectorAll<HTMLElement>('[data-search-index]').forEach(b=>b.setAttribute('aria-selected',String(Number(b.dataset.searchIndex)===activeResult)));$('searchInput').setAttribute('aria-activedescendant',`sr-${activeResult}`);$('sr-'+activeResult)?.scrollIntoView({block:'nearest'});
  }else if(event.key==='Enter'&&queryResults.length){event.preventDefault();chooseResult(Math.max(activeResult,0))}
}
function updatePhotoUI(){
  document.body.classList.toggle('atlas-photo-labels-off',photoOpen&&!layers.labels);
  const markerLayer=$('atlasScene').querySelector<HTMLElement>('.wend-map-markers');if(markerLayer){markerLayer.hidden=photoOpen&&!layers.labels;markerLayer.style.display=photoOpen&&!layers.labels?'none':'';}
  $('photoLabels').setAttribute('aria-pressed',String(layers.labels));
  $('photoFrame').setAttribute('aria-pressed',String(photoFrame));
  $('photoPreviewFrame').hidden=!photoOpen||!photoFrame;
  $('photoSave').toggleAttribute('disabled',photoBusy||!scene?.captureFrame);
  $('openPhoto').setAttribute('aria-pressed',String(photoOpen));
  $('photoBar').setAttribute('aria-label',t('photoMode'));
  $('photoLink').setAttribute('aria-label',t('shareView'));
}
function setPhoto(enabled:boolean){
  if(enabled===photoOpen)return;
  if(enabled){
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
    if(journey?.playing)setJourneyPlaying(false);showPopup(null);closeDrawer();
    photoOldLabels=layers.labels;photoOldOrbit=orbitEnabled;photoOpen=true;
    if(mode==='3d'){orbitEnabled=true;scene?.setOrbitEnabled?.(true)}
    document.body.classList.add('atlas-photo-mode');$('photoBar').hidden=false;$('photoLink').hidden=true;$('photoHint').textContent=t('photoHint');
    $('photoClose').focus({preventScroll:true});
  }else{
    photoOpen=false;document.body.classList.remove('atlas-photo-mode');$('photoBar').hidden=true;
    layers.labels=photoOldLabels;scene?.setLayer('labels',layers.labels);orbitEnabled=photoOldOrbit;scene?.setOrbitEnabled?.(mode==='3d'&&orbitEnabled);
    $('openPhoto').focus({preventScroll:true});renderLayers();refreshMarkers(true);
  }
  updateCameraUI();updatePhotoUI();
}
async function exportPhoto(){
  if(photoBusy||!scene?.captureFrame)return;
  photoBusy=true;updatePhotoUI();$('photoHint').textContent=t('photoSaving');
  try{
    const blob=await scene.captureFrame({labels:layers.labels,frame:photoFrame,title:t('worldName'),subtitle:t('atlas')});
    if(!blob)throw Error('Capture unavailable');
    const href=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=href;a.download='WEND-Atlas-'+mode+'-'+new Date().toISOString().slice(0,10)+'.png';a.click();
    window.setTimeout(()=>URL.revokeObjectURL(href),10000);$('photoHint').textContent=t('photoSaved');
  }catch{ $('photoHint').textContent=t('photoError'); }
  finally{photoBusy=false;updatePhotoUI()}
}
async function shareView(){
  const url=new URL(location.href);url.search='';url.hash='';
  const current=scene?.getView?.()??view;url.searchParams.set('view',[current.x.toFixed(4),current.y.toFixed(4),current.zoom.toFixed(2)].join(','));
  url.searchParams.set('lang',lang);url.searchParams.set('mode',mode);
  if(mode==='3d'){url.searchParams.set('light',atlasLight);const angle=scene?.getAngle?.();if(angle)url.searchParams.set('angle',[angle.phi.toFixed(4),angle.theta.toFixed(4)].join(','));}
  if(selected&&canReveal(selected))url.searchParams.set('entry',selected.id);
  if(mapLens!=='living'&&mapLens!=='custom')url.searchParams.set('lens',mapLens);worldEvidence.share(url.searchParams);epochComparison.share(url.searchParams);if(!layers.labels)url.searchParams.set('labels','0');if(layers.weather&&mode==='3d')url.searchParams.set('weather','1');
  const input=$<HTMLInputElement>('photoLink');input.value=url.href;input.hidden=false;
  try{await navigator.clipboard.writeText(url.href);$('photoHint').textContent=t('viewCopied')}
  catch{input.focus();input.select();$('photoHint').textContent=t('viewCopyManual')}
}
function parseSharedView(){
  const parts=sharedParams.get('view')?.split(',').map(Number);
  return parts?.length===3&&parts.every(Number.isFinite)&&parts[0]>=0&&parts[0]<=1&&parts[1]>=0&&parts[1]<=1&&parts[2]>=.72&&parts[2]<=(sharedParams.get('mode')==='2d'?14:MAX_3D_ZOOM)?parts:undefined;
}
function primeShared3DView(){
  // Begin the explicit regional camera before asynchronous terrain loading;
  // otherwise the initial global draw compiles unrelated overview variants
  // and holds a second shader reflection/link hitch at the requested zoom.
  if(fallback||sharedParams.get('mode')!=='3d')return;
  const parts=parseSharedView();if(!parts)return;
  scene?.focus(parts[0],parts[1],parts[2],1);
  const angle=sharedParams.get('angle')?.split(',').map(Number);if(angle?.length===2&&angle.every(Number.isFinite))scene?.setAngle?.(angle[0],angle[1]);
}
function restoreSharedView(){
  if(initialViewSet)return false;
  const entryId=sharedParams.get('entry'),entry=entryId?byId.get(entryId):undefined;
  const parts=parseSharedView(),valid=!!parts;
  if(!valid&&!entry)return false;
  initialViewSet=true;
  setMode(!fallback&&sharedParams.get('mode')==='3d'?'3d':sharedParams.get('mode')==='2d'||fallback?'2d':mode);
  worldEvidence.restore(sharedParams.get('epoch'),sharedParams.get('politics'));epochComparison.restore(sharedParams);
  const lens=sharedParams.get('lens');if(lens&&lensKinds.includes(lens as typeof lensKinds[number]))setLens(lens as Lens);
  if(sharedParams.get('weather')==='1'&&mode==='3d'){layers.weather=true;scene?.setLayer('weather',true);renderLayers()}
  if(sharedParams.get('labels')==='0'){layers.labels=false;scene?.setLayer('labels',false);renderLayers();refreshMarkers(true)}
  if(entry)selectEntry(entry,!valid);
  if(valid&&parts)scene?.focus(parts[0],parts[1],parts[2],1);
  const angle=sharedParams.get('angle')?.split(',').map(Number);if(mode==='3d'&&angle?.length===2&&angle.every(Number.isFinite))scene?.setAngle?.(angle[0],angle[1]);
  return true;
}
function updateLightingUI(){const group=$('lightSwitch');group.hidden=mode!=='3d'||fallback;group.setAttribute('aria-label',t('light-label'));group.querySelectorAll<HTMLButtonElement>('[data-light]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.light===atlasLight)));$('mapFrame').dataset.light=mode==='3d'?atlasLight:'day'}
function setAtlasLight(next:AtlasLight){if(fallback||mode!=='3d')return;atlasLight=next;storage.set('wend-atlas-light',atlasLight);scene?.setLighting?.(atlasLight);updateLightingUI();$('announce').textContent=t('light-'+atlasLight)}
function updateCameraUI(){
  updateLightingUI();
  const lock=$('orbitToggle');
  const locked=!orbitEnabled;
  lock.hidden=mode!=='3d'||fallback;const scenic=$('scenicToggle');scenic.hidden=mode!=='3d'||fallback;scenic.setAttribute('aria-pressed',String(!!scenicFrom));scenic.title=({en:scenicFrom?'Return to map view':'Explore the terrain close up',ru:scenicFrom?'Вернуться к карте':'Рассмотреть живой регион',uk:scenicFrom?'Повернутися до мапи':'Роздивитися живий регіон'})[lang];scenic.querySelector('span')!.textContent=({en:scenicFrom?'Map view':'Scenic view',ru:scenicFrom?'Вид карты':'Пейзажный вид',uk:scenicFrom?'Вид мапи':'Пейзажний вид'})[lang];
  lock.setAttribute('aria-pressed',String(locked));
  lock.title=t(locked?'unlockCamera':'lockCamera');
  lock.setAttribute('aria-label',lock.title);
  lock.innerHTML=metalIcon(locked?'lock':'orbit')+ '<span>'+e(t(locked?'cameraLocked':'cameraFree'))+'</span>';
  $('gestureHint').textContent=t(mode==='3d'?(locked?'angle3dLocked':'angle3d'):'angle2d');
}
function toggleScenic(){if(fallback||mode!=='3d'||!scene)return;const v=scene.getView?.(),a=scene.getAngle?.();if(!v||!a)return;if(journey?.playing)setJourneyPlaying(false);if(scenicFrom){const old=scenicFrom;scenicFrom=null;setOrbit(old.orbit);scene.setAngle?.(old.angle.phi,old.angle.theta,850);scene.focus(old.view.x,old.view.y,old.view.zoom,850)}else{scenicFrom={view:v,angle:a,orbit:orbitEnabled};setOrbit(true);scene.setAngle?.(1.08,-.38,950);scene.focus(v.x,v.y,Math.max(v.zoom,24),950)}updateCameraUI()}
function setOrbit(enabled:boolean){
  if(fallback||mode!=='3d')return;
  if(journey?.playing)setJourneyPlaying(false);
  orbitEnabled=enabled;scene?.setOrbitEnabled?.(enabled);updateCameraUI();$('announce').textContent=t(enabled?'cameraFree':'cameraLocked');
}
function syncSceneMode(){
  const notSupported=scene?.is3dSupported?.()===false||!!$('atlasScene').querySelector('[data-scene-mode="fallback"]');
  if(notSupported&&!fallback){fallback=true;mode='2d';$('mode3d').setAttribute('disabled','');$('mode3d').setAttribute('aria-pressed','false');$('mode3d').setAttribute('title',t('viewUnavailable'));$('mode2d').setAttribute('aria-pressed','true');$('mapFrame').dataset.mode='2d';updateCameraUI();renderLayers();$('announce').textContent=t('viewUnavailable');const n=$('atlasScene').querySelector<HTMLElement>('.wend-map-render-note');if(n)n.textContent=t('viewUnavailable');}
}
function initialMobileView(){if(initialViewSet)return;initialViewSet=true;if(!journey&&matchMedia('(max-width: 800px)').matches)requestAnimationFrame(()=>{if(!journey&&!selected)scene?.focus(.66,.52,2.6);});}
function setMode(next:'2d'|'3d'){
  if(journey?.playing)setJourneyPlaying(false);
  syncSceneMode();if(fallback&&next==='3d')return;
  if(next==='2d')scenicFrom=null;mode=next;$('mapFrame').dataset.mode=mode;scene?.setMode(mode);scene?.setOrbitEnabled?.(mode==='3d'&&orbitEnabled);renderLayers();$('mode3d').setAttribute('aria-pressed',String(next==='3d'));$('mode2d').setAttribute('aria-pressed',String(next==='2d'));updateCameraUI();renderPanel();refreshMarkers(true);
}
function installFallback(){
  fallback=true;mode='2d';$('mapFrame').dataset.mode='2d';$('mode3d').setAttribute('disabled','');$('mode3d').setAttribute('title',t('viewUnavailable'));$('mode3d').setAttribute('aria-pressed','false');$('mode2d').setAttribute('aria-pressed','true');
  updateCameraUI();
  const host=$('atlasScene');
  host.innerHTML=`<div class="fallback-scroll" id="fallbackScroll"><div class="fallback-map" id="fallbackMap"><img draggable="false" src="${src('map/original.webp')}" alt="WEND world map"><div id="fallbackMarkers"></div></div></div><div class="fallback-notice">${t('viewUnavailable')}</div>`;
  let z=1;const map=$('fallbackMap'),scroll=$('fallbackScroll');
  const maxZoom=()=>flatZoomLimit(Math.max(scroll.clientWidth,520)/FLAT_MAP_WIDTH,window.devicePixelRatio||1);
  const update=()=>{z=Math.min(z,maxZoom());map.style.width=(z*100)+'%';map.style.minWidth=(z*520)+'px';map.style.maxWidth='none';};
  const fallbackScene={
    setMarkers:(markers:{id:string,x:number,y:number,label:string,kind?:string}[])=>{$('fallbackMarkers').innerHTML=markers.map(m=>`<button type="button" class="fallback-marker" data-marker="${e(m.id)}" title="${e(m.label)}" style="left:${m.x*100}%;top:${m.y*100}%">◆</button>`).join('')},
    focus:(x:number,y:number,zoom=3)=>{z=zoom;update();scroll.scrollTo({left:x*map.clientWidth-scroll.clientWidth/2,top:y*map.clientHeight-scroll.clientHeight/2,behavior:'smooth'});onView({x,y,zoom:z,maxZoom:maxZoom()});},
    setLayer:()=>{},setMode:()=>{},reset:()=>{z=1;update();scroll.scrollTo(0,0);onView({x:.5,y:.5,zoom:z,maxZoom:maxZoom()});},dispose:()=>ro.disconnect(),zoomBy:(factor:number)=>{z=Math.max(Math.min(1,maxZoom()),Math.min(maxZoom(),z*factor));update();onView({...view,zoom:z,maxZoom:maxZoom()})},panBy:(dx:number,dy:number)=>scroll.scrollBy(dx*map.clientWidth,dy*map.clientHeight),
  };
  scene=fallbackScene as ReturnType<typeof createAtlasScene>;const ro=new ResizeObserver(()=>{update();onView({...view,zoom:z,maxZoom:maxZoom()})});ro.observe(scroll);update();onView({...view,zoom:z,maxZoom:maxZoom()});refreshMarkers(true);$('sceneLoading').hidden=true;initialMobileView();
  scroll.addEventListener('wheel',ev=>{ev.preventDefault();fallbackScene.zoomBy(ev.deltaY<0?1.2:1/1.2)},{passive:false});
  scroll.addEventListener('click',ev=>{const button=(ev.target as HTMLElement).closest<HTMLElement>('[data-marker]');if(!button)return;handleSceneSelect(button.dataset.marker!)});
}
function bind(){
  $('brand').addEventListener('click',ev=>{ev.preventDefault();resetMap()});
  $('about').addEventListener('click',()=>$<HTMLDialogElement>('guideDialog').showModal());
  $('guideClose').addEventListener('click',()=>$<HTMLDialogElement>('guideDialog').close());
  $('guideDialog').addEventListener('click',ev=>{if(ev.target===$('guideDialog'))$<HTMLDialogElement>('guideDialog').close()});
  $('openLayers').addEventListener('click',()=>showPopup('layers'));$('closeLayers').addEventListener('click',()=>showPopup(null));
  $('openSound').addEventListener('click',()=>showPopup('sound'));$('closeSound').addEventListener('click',()=>showPopup(null));
  $('soundToggle').addEventListener('click',()=>void toggleSound());
  $('musicToggle').addEventListener('click',()=>{musicEnabled=!musicEnabled;storage.set('wend-atlas-music-enabled',String(musicEnabled));audio?.setMusicEnabled(musicEnabled);updateAudioUI()});
  $('natureToggle').addEventListener('click',()=>{natureEnabled=!natureEnabled;storage.set('wend-atlas-nature-enabled',String(natureEnabled));audio?.setNatureEnabled(natureEnabled);updateAudioUI()});
  $('musicVolume').addEventListener('input',()=>{musicVolume=Number($<HTMLInputElement>('musicVolume').value);storage.set('wend-atlas-music-volume',String(musicVolume));audio?.setMusicVolume(musicVolume);updateAudioUI()});
  $('natureVolume').addEventListener('input',()=>{natureVolume=Number($<HTMLInputElement>('natureVolume').value);storage.set('wend-atlas-nature-volume',String(natureVolume));audio?.setNatureVolume(natureVolume);updateAudioUI()});
  $('volume').addEventListener('input',()=>{soundVolume=Number($<HTMLInputElement>('volume').value);storage.set('wend-atlas-volume',String(soundVolume));audio?.setVolume(soundVolume);updateAudioUI()});
  $('resetLayers').addEventListener('click',()=>{worldEvidence.reset();epochComparison.reset();mapLens='living';$('mapFrame').dataset.lens=mapLens;applyLensLabels();layers={...initialLayers};for(const [k,v] of Object.entries(layers))scene?.setLayer(k,v);renderLayers();renderPanel();refreshMarkers(true)});
  $('searchInput').addEventListener('input',()=>renderSearch(true));
  $('searchInput').addEventListener('focus',()=>{if(journey?.playing)setJourneyPlaying(false);renderSearch(true)});
  $('searchInput').addEventListener('keydown',searchKeyboard);
  $('clearSearch').addEventListener('click',()=>{$<HTMLInputElement>('searchInput').value='';renderSearch();$('searchInput').focus()});
  $('searchResults').addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLElement>('[data-search-index]');if(b)chooseResult(Number(b.dataset.searchIndex))});
  $('orbitToggle').addEventListener('click',()=>setOrbit(!orbitEnabled));$('scenicToggle').addEventListener('click',toggleScenic);
  $('lensOptions').addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLElement>('[data-lens]');if(b&&lensKinds.includes(b.dataset.lens as typeof lensKinds[number]))setLens(b.dataset.lens as Lens)});
  $('graphicsOptions').addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLElement>('[data-graphics]');if(b&&graphicsModes.includes(b.dataset.graphics as AtlasGraphics)){atlasGraphics=b.dataset.graphics as AtlasGraphics;storage.set('wend-atlas-graphics',atlasGraphics);scene?.setGraphics?.(atlasGraphics);renderLayers();$('announce').textContent=t('graphics-'+atlasGraphics)}});
  $('lightSwitch').addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLElement>('[data-light]');if(b&&lightingModes.includes(b.dataset.light as AtlasLight))setAtlasLight(b.dataset.light as AtlasLight)});
  $('mode3d').addEventListener('click',()=>setMode('3d'));$('mode2d').addEventListener('click',()=>setMode('2d'));
  $('zoomIn').addEventListener('click',()=>{if(journey?.playing)setJourneyPlaying(false);scene?.zoomBy(1.35)});$('zoomOut').addEventListener('click',()=>{if(journey?.playing)setJourneyPlaying(false);scene?.zoomBy(1/1.35)});$('resetMap').addEventListener('click',resetMap);
  $('openPhoto').addEventListener('click',()=>setPhoto(true));$('photoClose').addEventListener('click',()=>setPhoto(false));
  $('photoLabels').addEventListener('click',()=>{layers.labels=!layers.labels;scene?.setLayer('labels',layers.labels);refreshMarkers(true);updatePhotoUI()});
  $('photoFrame').addEventListener('click',()=>{photoFrame=!photoFrame;updatePhotoUI()});
  $('photoSave').addEventListener('click',()=>void exportPhoto());$('photoShare').addEventListener('click',()=>void shareView());
  $('fullscreen').addEventListener('click',()=>{if(document.fullscreenElement)void document.exitFullscreen();else void $('mapSection').requestFullscreen().catch(()=>{})});
  $('mobileOpen').addEventListener('click',()=>{if(drawerOpen)closeDrawer();else openDrawer()});$('mobileClose').addEventListener('click',closeDrawer);
  app.addEventListener('click',ev=>{
    if((ev.target as Element).closest('[data-journal-action]')){journal.handleClick(ev,{records:journalRecords(),routes:journalRoutes(),onJournal:()=>setTab('journal'),onBack:()=>setTab('world'),onJourneys:()=>setTab('journeys'),onChange:renderPanel,onOpen:r=>{const id=r.key.slice(r.key.indexOf(':')+1);if(r.kind==='codex'){const x=codexEntries.find(e=>e.id===id);if(x&&canRevealCodex(x))selectCodex(x)}else{const x=byId.get(id);if(x&&canReveal(x))selectEntry(x)}},onResume:(r,stopId)=>{const route=routesById.get(r.id);if(route)beginJourney(route,stopId)}});return;}
    const el=(ev.target as HTMLElement).closest<HTMLElement>('[data-lang],[data-tab],[data-layer],[data-entry],[data-filter],[data-action],[data-journey-start],[data-journey-group],[data-tour-action],[data-tour-stop],[data-codex],[data-chronicle-view],[data-narrative-open],[data-art-open],[data-person]');
    if(!el)return;
    if(el.dataset.artOpen){const item=byId.get(el.dataset.artOpen);if(item&&canReveal(item)){if(journey?.playing)setJourneyPlaying(false);artGallery.open(item)}}
    else if(el.dataset.person){if(journey?.playing)setJourneyPlaying(false);chronologyUI.open(el.dataset.person)}
    else if(el.dataset.narrativeOpen){narrative?.open(el.dataset.narrativeOpen);}
    else if(el.dataset.lang){const search=$<HTMLInputElement>('searchInput');const oldName=activeCodex?.title[lang]??(selected?title(selected):null);const updateSearch=oldName!==null&&search.value===oldName;lang=el.dataset.lang as Lang;storage.set('wend-atlas-language',lang);if(updateSearch)search.value=activeCodex?.title[lang]??(selected?title(selected):'');applyLocale();}
    else if(el.dataset.tab)setTab(el.dataset.tab as typeof tab);
    else if(el.dataset.journeyGroup){const group=el.dataset.journeyGroup;if(group==='geographic'||group==='hero'||group==='event'){journeyGroup=group;renderPanel();$('panelContent').scrollTop=0;$('panelContent').querySelector<HTMLElement>('[data-journey-group='+group+']')?.focus({preventScroll:true});}}
    else if(el.dataset.journeyStart){const route=routesById.get(el.dataset.journeyStart);if(route)beginJourney(route);}
    else if(el.dataset.tourAction)runTourAction(el.dataset.tourAction);
    else if(el.dataset.tourStop!==undefined){if(journey){setJourneyPlaying(false);moveJourneyStop(Number(el.dataset.tourStop));}}
    else if(el.dataset.codex){const entry=codexEntries.find(item=>item.id===el.dataset.codex);if(entry&&canRevealCodex(entry))selectCodex(entry);}
    else if(el.dataset.chronicleView){clearJourneyState();selected=null;activeCodex=null;tab='chronicles';chronicleView=el.dataset.chronicleView as typeof chronicleView;renderPanel();$('panelContent').scrollTop=0;refreshMarkers(true);updateStatus();}
    else if(el.dataset.layer)toggleLayer(el.dataset.layer as Layer);
    else if(el.dataset.entry){const item=byId.get(el.dataset.entry);if(item)selectEntry(item);}
    else if(el.dataset.filter){filter=el.dataset.filter as typeof filter;renderPanel();}
    else if(el.dataset.action==='clear')clearSelection();
    else if(el.dataset.action==='index')setTab('index');
    else if(el.dataset.action==='illustrated'){filter='illustrated';setTab('index');}
    else if(el.dataset.action==='art-index'){if(journey?.playing)setJourneyPlaying(false);artGallery.openIndex();}
    else if(el.dataset.action==='chronology'){if(journey?.playing)setJourneyPlaying(false);chronologyUI.open();}
    else if(el.dataset.action==='pantheon'){if(journey?.playing)setJourneyPlaying(false);divineUI.open();}
    else if(el.dataset.action==='journeys')setTab('journeys');
    else if(el.dataset.action==='free-travel'){if(journey?.playing)setJourneyPlaying(false);showPopup(null);freeTravel.open(selected?.id);}
    else if(el.dataset.action==='bestiary'){if(journey?.playing)setJourneyPlaying(false);showPopup(null);bestiary.open();}
    else if(el.dataset.action==='model-gallery'&&!fallback){if(journey?.playing)setJourneyPlaying(false);modelGallery.open();}
    else if(el.dataset.action==='collection'&&!fallback){if(journey?.playing)setJourneyPlaying(false);modelInspector.openCollection();}
    else if(el.dataset.action==='stories'){chronicleView='stories';setTab('chronicles');}
    else if(el.dataset.action==='codexBack'){activeCodex=null;chronicleView='codex';tab='chronicles';renderPanel();$('panelContent').scrollTop=0;refreshMarkers(true);updateStatus();}
    else if(el.dataset.action==='codexPlaces')$('codex-map-links')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    else if(el.dataset.action==='revealCodex'&&activeCodex){layers.spoilers=true;renderLayers();renderPanel();refreshMarkers(true);}
    else if(el.dataset.action==='focus'&&selected){focusEntryPlace(selected,mode==='3d'&&!fallback&&hasSettlementModel(selected.kind,selected.id==="great-yanden-crossing"?"author-export-36":selected.id)?7.2:3.5);if(matchMedia('(max-width: 800px)').matches)closeDrawer();}
    else if(el.dataset.action==='model-focus'&&selected&&mode==='3d'&&!fallback&&canReveal(selected)&&(selected.kind==='country-heraldry'||hasSettlementModel(selected.kind,selected.id==="great-yanden-crossing"?"author-export-36":selected.id))){if(journey?.playing)setJourneyPlaying(false);modelInspector.open({id:selected.id==="great-yanden-crossing"?"author-export-36":selected.id,recordId:selected.id,kind:selected.kind,title:title(selected),art:selected.art??selected.image,description:selected.description,xy:selected.xy});}
    else if(el.dataset.action==='reveal'&&selected){layers.spoilers=true;renderLayers();renderPanel();refreshMarkers(true)}
  });
  document.addEventListener('click',ev=>{const path=ev.composedPath();const inSelector=(selector:string)=>path.some(node=>node instanceof Element&&node.matches(selector));if(!inSelector('.search-container')){$('searchResults').hidden=true;$('searchInput').setAttribute('aria-expanded','false')}if(popup&&!inSelector('.map-popover,#openLayers,#openSound,.world-evidence-dialog,.epoch-compare-dialog'))showPopup(null)});
  // Mouse press and touch release are trusted activation events. Opening the
  // mixer or using map camera buttons also unlocks sound; the master switch
  // itself remains an explicit mute/re-enable action.
  $('atlasScene').addEventListener('pointerdown',ev=>{if(ev.pointerType==='mouse')unlockMapSound(ev);if(journey?.playing)setJourneyPlaying(false)},{capture:true});
  $('atlasScene').addEventListener('pointerup',ev=>{if(ev.pointerType!=='mouse')unlockMapSound(ev)},{capture:true});
  document.addEventListener('click',ev=>{const node=ev.target;if(node instanceof Element&&node.closest('#atlasScene,#openSound,#zoomIn,#zoomOut,#resetMap,#mode2d,#mode3d,.world-navigator'))unlockMapSound(ev)},{capture:true});
  $('atlasScene').addEventListener('wheel',()=>{if(journey?.playing)setJourneyPlaying(false)},{passive:true,capture:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&journey?.playing)setJourneyPlaying(false)});
  document.addEventListener('keydown',ev=>{
    if(document.querySelector('dialog[open]'))return;
    if(ev.key==='Escape'&&photoOpen){setPhoto(false);return;}
    if(ev.key==='Escape'){const hadPopup=!!popup||!$('searchResults').hidden;showPopup(null);$('searchResults').hidden=true;if(journey&&!hadPopup&&(!matchMedia('(max-width: 800px)').matches||!drawerOpen)){finishJourney(false);}else closeDrawer();return;}
    if((ev.target as HTMLElement)?.closest('input,select,textarea,button,dialog'))return;
    if(['+','=','-','Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key)||(ev.key===' '&&journey))unlockMapSound(ev);
    if(ev.key===' '&&journey){ev.preventDefault();setJourneyPlaying(!journey.playing||journey.complete);return;}
    if(ev.key==='+'||ev.key==='='){ev.preventDefault();if(journey?.playing)setJourneyPlaying(false);scene?.zoomBy(1.35)}
    if(ev.key==='-'){ev.preventDefault();if(journey?.playing)setJourneyPlaying(false);scene?.zoomBy(1/1.35)}
    if(ev.key==='Home'){ev.preventDefault();resetMap()}
    const offsets:Record<string,[number,number]>={ArrowLeft:[-.06,0],ArrowRight:[.06,0],ArrowUp:[0,-.06],ArrowDown:[0,.06]};
    if(offsets[ev.key]){ev.preventDefault();if(journey?.playing)setJourneyPlaying(false);scene?.panBy(...offsets[ev.key])}
  });
}
bind();
applyLocale();
const loadingCopy={
 en:{source:'Reading the original cartographic layers',relief:'Sculpting mountains, rivers and roads',life:'Preparing settlements, woodland and living models',labels:'Registering map labels and historical sites',ready:'The map is ready'},
 ru:{source:'Загружаем исходные картографические слои',relief:'Формируем горы, реки и дороги',life:'Готовим поселения, леса и живые модели',labels:'Наносим названия и исторические места',ready:'Карта готова'},
 uk:{source:'Завантажуємо вихідні картографічні шари',relief:'Формуємо гори, річки й дороги',life:'Готуємо поселення, ліси та живі моделі',labels:'Наносимо назви й історичні місця',ready:'Мапа готова'}
} as const;
function reportLoading(phase:AtlasLoadingPhase){loadingPhase=phase;const i=['source','relief','life','labels','ready'].indexOf(phase);const box=$('loadingSteps');box.setAttribute('aria-valuenow',String(i));box.setAttribute('aria-label',loadingCopy[lang][phase]);box.querySelectorAll('span').forEach((e,k)=>e.classList.toggle('done',k<i));$('sceneLoading').querySelector<HTMLElement>('[data-t=loadingNote]')!.textContent=loadingCopy[lang][phase]}
const sceneCallbacks={onSelect:handleSceneSelect,onLifeSelect:(id:string)=>{if(journey?.playing)setJourneyPlaying(false);modelInspector.openCollection(id)},onView,onProgress:reportLoading,onReady:()=>{$('sceneLoading').hidden=true;syncSceneMode();if(!restoreSharedView())initialMobileView();updatePhotoUI();$('announce').textContent=fallback?t('viewUnavailable'):t('ready');}};
function activateFlatLoading(){
 if($('sceneLoading').hidden)return;scene?.dispose();scene=createFlatAtlasScene($('atlasScene'),sceneCallbacks);scene.setLocale?.(lang);syncSceneMode();for(const [k,v] of Object.entries(layers))scene.setLayer(k,v);setMode('2d');refreshMarkers(true);
}
$('loadingFlat').addEventListener('click',activateFlatLoading);
try{
  scene=createAtlasScene($('atlasScene'),sceneCallbacks);
  scene.setLocale?.(lang);scene.setLighting?.(atlasLight);scene.setGraphics?.(atlasGraphics);
  syncSceneMode();refreshMarkers(true);for(const [k,v] of Object.entries(layers))scene.setLayer(k,v);
  setMode(fallback?'2d':'3d');
  primeShared3DView();
  window.setTimeout(()=>{if(!$('sceneLoading').hidden){$('loadingFlat').hidden=false;$('loadingFlat').title=t('loadingSlow')}},8000);
}catch(err){console.warn('Relief unavailable, using original map',err);installFallback()}
window.addEventListener('pagehide',()=>{stopJourneyTimer();scene?.dispose();audio?.dispose()});
