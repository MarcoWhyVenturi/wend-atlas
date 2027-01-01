import {createVigervalCauseway} from './scene-vigerval-causeway'
import {fitArkheitPlacement,arkheitClearance} from './arkheit-layout'
import {fitSurveyedTown,surveyedTownLayouts,surveyedTownClearance} from './surveyed-town-layout'
import {fitTriumviratePlacement,triumvirateLayouts,triumvirateClearance} from './triumvirate-layout'
import {fitKerrotLevels,kerrotClearance} from './kerrot-layout'
import {fitVigervalPlacement} from './vigerval-layout'
import {fitKarvePlacement} from './karve-layout'
import {fitMetronusPlacement} from './metronus-layout'
import {fitSeismitPlacement} from './seismit-layout'
import {fitHelziverLevels} from './scene-helziver-terraces'
import {fitOsgroveLevels} from './scene-osgrove-terraces'
import {fitRizerialLevels} from './scene-rizerial-terraces'
import {fitHvellaLevels} from './scene-hvella-terraces'
import {fitRevirriumLevels} from './scene-revirrium-terraces'
import {fitEmarittLevels} from './scene-emaritt-terraces'
import {setYandenPassGround,yandenPassModel} from './scene-yanden-crossing'
import * as THREE from 'three'
import {createSettlementContacts} from './scene-contact'
import {createWeather} from './scene-weather'
import {updateWake} from './scene-wake'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import atlasSource from './atlas-public.json'
import {isSilentRuin} from './ruin-sites'
import {sourceRegisteredModels,preferredModelAnchor} from './settlement-placement'
import settlementGlyphs from './settlement-glyphs.json'
import { settlementModel, disposeModel, hasSettlementModel, kerrotMapModel, shipModel as farShipModel, animalModel as farAnimalModel, birdModel as farBirdModel } from './scene-models'
import { shipModel, animalModel, birdModel } from './scene-life-v3'
import {createVigervalPlatform} from './scene-vigerval-platform'
import {createNativeTownTerrace,nativeTownCoreRadius,yanteymHarborBearing} from './scene-native-town-terrace'
import {createTownSmoke} from './scene-town-smoke'
import {preloadArchitecturalSurfaces,countArchitecturalSurfaces,setArchitectureLight,setArchitectureWind,preloadVigervalCathedral,vigervalCathedralReady,vigervalCathedralFailed,preloadArkheitGate,arkheitGateReady,arkheitGateFailed,preloadSeismitHall,seismitHallReady,seismitHallFailed,preloadMetronusPalace,metronusPalaceReady,metronusPalaceFailed,preloadFerKeep,ferKeepReady,ferKeepFailed,preloadAsaliyHall,asaliyHallReady,asaliyHallFailed,preloadKarveHall,karveHallReady,karveHallFailed} from './scene-architecture'
import {createHonarHarbors} from './scene-honar-harbors'
import {flightPose,birdScaleFactor,planAvianFlights,avianHabitats} from './scene-flight'
import {createFaunaShadows} from './scene-fauna-shadows'
import {createRiggedFauna,preloadFauna,faunaReady,faunaFailed} from './scene-fauna'
import {planWildlife,wildlifePose,wildlifeGait,faunaProfiles,type WildlifeMember} from './scene-fauna-motion'
import {faunaMapFallback,animateFallbackFauna} from './scene-fauna-silhouettes'
import { createEcology } from './scene-ecology'
import { createBridges } from './scene-bridges'
import { createBoundaryLines } from './scene-boundaries'
import { createFarmland } from './scene-farmland'
import { createDistricts } from './scene-districts'
import { pacedFrame } from './frame-pacing'
import {FLAT_MAP_WIDTH,FLAT_MAP_HEIGHT,flatFitScale,flatZoomLimit,flatDetailZoom,flatMinZoom,fitFlatCameraZoom} from './map-pixel-limit'
import {createFlatCartography,flatLabelLayers,type FlatBox} from './flat-cartography'
import { createCaravans } from './scene-caravans'
import { createStrategyTerrain } from './scene-terrain'
import {createTerrainTiles} from './scene-terrain-tiles'
import { heraldicModel,preloadHeraldicReliefs,countHeraldicReliefs } from './scene-heraldry'
import {createLightingState,type AtlasLight} from './scene-lighting'
import {inspectableFaunaEntries} from './model-collection'
import {isEvidenceKind,evidenceGlyph} from './world-evidence'
import {captureSurface,paintSky,paintMarkers,decorateCapture,captureBlob,type CaptureOptions} from './scene-capture'

export type AtlasMarker={id:string;x:number;y:number;label:string;kind?:string}
export const graphicsModes=['low','balanced','high'] as const
export type AtlasGraphics=typeof graphicsModes[number]
export type AtlasLocale='en'|'ru'|'uk'
export type AtlasRegion='sea'|'forest'|'plains'|'mountain'
export type AtlasRoutePoint={x:number;y:number}
export type AtlasView={x:number;y:number;zoom:number;region?:AtlasRegion;maxZoom?:number}
export type AtlasLoadingPhase='source'|'relief'|'life'|'labels'|'ready'
export type AtlasCallbacks={onSelect?:(id:string)=>void;onLifeSelect?:(id:string)=>void;onView?:(view:AtlasView)=>void;onReady?:()=>void;onProgress?:(phase:AtlasLoadingPhase)=>void}
export interface AtlasScene {
 setMarkers(markers:AtlasMarker[]):void;focus(x:number,y:number,zoom?:number,durationMs?:number):void;focusPlace?(id:string,x:number,y:number,zoom?:number,durationMs?:number):void;setRoute?(points:AtlasRoutePoint[],activeIndex?:number,markerIndices?:number[],breakIndices?:number[]):void;zoomBy(factor:number):void;panBy(dx:number,dy:number):void;
 cancelMotion?():void;getRegionAt?(x:number,y:number):AtlasRegion;is3dSupported?():boolean;setLocale?(lang:AtlasLocale):void;setLayer(id:string,visible:boolean):void;setLayers?(patch:Record<string,boolean>):void;setMode(mode:'2d'|'3d'):void;setOrbitEnabled?(enabled:boolean):void;setLighting?(light:AtlasLight):void;setGraphics?(quality:AtlasGraphics):void;captureFrame?(options:CaptureOptions):Promise<Blob|null>;getView?():AtlasView;getFootprint?():AtlasRoutePoint[];getAngle?():{phi:number;theta:number};setAngle?(phi:number,theta:number,duration?:number):void;reset():void;dispose():void
}
type MapLayer={id:string;src:string;x:number;y:number;width:number;height:number;default?:boolean}
export const MAX_3D_ZOOM=36
const W=120,H=W*2411/4608, MAX_ELEVATION=4.5
const DEFAULT_PHI=Math.PI*32/180,DEFAULT_THETA=-Math.PI*7/180
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
const asset=(name:string)=>new URL(name,document.baseURI).href
const isHistory=(k:string)=>['historic-site','battle','memorial','army','crossing','fortress','lore','naval','ruin'].includes(k)
const cityKind=(k:string)=>['city','capital','settlement','fortress'].includes(k)
const symbol=(k:string)=>isEvidenceKind(k)?evidenceGlyph(k):k==='capital'?'♜':k==='city'?'◆':k==='settlement'?'•':k==='country-heraldry'?'◈':k==='battle'?'⚔':k==='memorial'?'✦':k==='fortress'?'♜':k==='naval'?'◆':isHistory(k)?'✧':k==='ocean'||k.includes('water')?'≈':'◇'
const markerPriority=(k:string)=>isEvidenceKind(k)?34:k==='capital'?10:isHistory(k)?9:k==='country-heraldry'?8:k==='city'?7:k==='landmark'?6:k==='regional'?5:k.includes('water')?4:k==='settlement'?3:1
const initialLayers:Record<string,boolean>={terrain:true,roads:true,borders:true,occupation:true,labels:true,ships:true,wildlife:true,birds:true,caravans:true,water:true,vegetation:true,mist:true,lore:true,details:false}

const glyphRects=settlementGlyphs as Record<string,number[]>
const glyphAnchor=(m:AtlasMarker,zoom:number)=>{const r=glyphRects[m.id];return zoom>=1.45&&r?{x:r[0]+r[2]*.5,y:r[1]+r[3]*.32}:{x:m.x,y:m.y}}

function setStyle(el:HTMLElement,styles:Partial<CSSStyleDeclaration>){Object.assign(el.style,styles)}
function installSceneStyles(root:HTMLElement){
 const style=document.createElement('style')
 style.textContent=`
 .wend-world-render{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;isolation:isolate;touch-action:none;background:radial-gradient(ellipse at center,#102c2b,#071615 82%);user-select:none}
 .wend-world-render>canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none}
 .wend-map-markers{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3}
 .wend-map-marker{position:absolute;left:0;top:0;transform:translate(-50%,-50%);pointer-events:auto;display:flex;align-items:center;justify-content:center;border:1px solid #ad946c;background:radial-gradient(circle at 35% 30%,#dbc79b,#7e5640 43%,#291d14 84%);color:#fff0c5;border-radius:50%;box-shadow:0 0 0 1px #1a211dcc,0 2px 5px #000b;width:20px;height:20px;min-height:0;padding:0;line-height:1;font:13px Georgia,serif;cursor:pointer;gap:0;transition:filter .15s;will-change:left,top;white-space:nowrap}
 .wend-map-marker[data-kind="capital"],.wend-map-marker[data-kind="fortress"]{width:24px;height:24px;font-size:16px;background:radial-gradient(circle at 35% 30%,#e7d2a5,#9d633d 52%,#3b2417 88%)}
 .wend-map-marker[data-historical="1"]{background:radial-gradient(circle at 35% 30%,#c5ab7f,#8d5149 48%,#361e1d 90%);border-color:#bd9472}
 .wend-map-marker[data-kind="country-heraldry"]{width:15px;height:15px;font-size:10px}
 .wend-map-marker[data-kind="settlement"]{width:15px;height:15px;font-size:10px}
 .wend-map-marker[data-labels="off"] .wend-map-marker-name{display:none!important}
 .wend-map-marker[data-labels="on"][data-showname="1"] .wend-map-marker-name,.wend-map-marker:hover .wend-map-marker-name,.wend-map-marker:focus-visible .wend-map-marker-name{display:block}
 .wend-map-marker-name{position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%) translate(var(--wend-label-dx,0px),var(--wend-label-dy,0px));font:600 12px/1.05 Georgia,serif;letter-spacing:.035em;padding:3px 6px;color:#f8e5b7;background:linear-gradient(#33271ce8,#1c211dea);border:1px solid #b69b6b94;border-radius:2px;text-shadow:0 1px 2px black;display:none;box-shadow:0 2px 4px #0008;pointer-events:none}
 .wend-map-marker:hover,.wend-map-marker:focus-visible{z-index:15!important;filter:brightness(1.28);outline:1px solid #ffe4a3}
 .wend-map-marker[hidden]{display:none}
 .wend-world-render .wend-map-marker[data-flat-name-placed='true'] .wend-map-marker-name,.wend-world-render .wend-map-marker[data-flat-name-blocked='true'] .wend-map-marker-name{display:none!important}

 .wend-world-render[data-scene-mode='2d'] .wend-map-marker[data-printed-label='true']:not([data-tour='true']):not(:hover):not(:focus-visible) .wend-map-marker-name,.wend-world-render[data-scene-mode='fallback'] .wend-map-marker[data-printed-label='true']:not([data-tour='true']):not(:hover):not(:focus-visible) .wend-map-marker-name{display:none!important}
 .wend-map-render-note{position:absolute;bottom:7px;left:8px;background:#101b18db;padding:5px 8px;color:#d6c5a0;font:11px Georgia,serif;border:1px solid #aa946055;pointer-events:none;z-index:4}
 `
 root.append(style);return style
}
function createRoot(container:HTMLElement){
 if(getComputedStyle(container).position==='static')container.style.position='relative'
 const root=document.createElement('div');root.className='wend-world-render';root.dataset.sceneMode='loading';container.append(root)
 installSceneStyles(root)
 root.style.backgroundImage='url("'+asset('map/3d/celestial-sky.webp')+'")';root.style.backgroundSize='cover';root.style.backgroundPosition='center';root.style.backgroundColor='#070e1a'
 const markerLayer=document.createElement('div');markerLayer.className='wend-map-markers';root.append(markerLayer)
 return {root,markerLayer}
}
function markerButton(marker:AtlasMarker,callbacks:AtlasCallbacks) {
 const b=document.createElement('button');b.type='button';b.className='wend-map-marker';b.dataset.id=marker.id;b.dataset.kind=marker.kind??'place';if(glyphRects[marker.id]&&!marker.id.startsWith('supp-irvainen-'))b.dataset.printedLabel='true'
 b.dataset.historical=isHistory(marker.kind??'')?'1':'0';b.title=marker.label;b.setAttribute('aria-label',marker.label)
 const icon=document.createElement('span');icon.textContent=symbol(marker.kind??'');icon.setAttribute('aria-hidden','true')
 const label=document.createElement('span');label.className='wend-map-marker-name';label.textContent=marker.label
 b.append(icon,label)
 b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();callbacks.onSelect?.(marker.id)})
 return b
}
function updateMarkerButton(b:HTMLButtonElement,m:AtlasMarker){b.title=m.label;b.setAttribute('aria-label',m.label);b.dataset.kind=m.kind??'place';const n=b.querySelector('.wend-map-marker-name');if(n)n.textContent=m.label}
function markerVisible(marker:AtlasMarker,zoom:number,layers:Record<string,boolean>,mode:'2d'|'3d'='2d'){
 const k=marker.kind??''
 if(isEvidenceKind(k))return true
 if(isHistory(k)&&layers.lore===false)return false
 if(k==='country-heraldry')return true
 if(k==='capital')return mode==='2d'||zoom>=1.35
 if(mode==='3d'){
   if(k==='ocean')return layers.labels!==false&&zoom<2.9
   if(k==='major-water')return layers.labels!==false&&zoom>=1.35
   if(k==='minor-water')return layers.labels!==false&&zoom>=3.1
   if(k==='regional')return layers.labels!==false&&zoom>=1.15&&zoom<6
   if(k==='landmark')return zoom>=2.0
 }
 if(isHistory(k))return zoom>=1.5
 if(k==='city'||k==='regional')return zoom>=1.7
 if(k==='ocean'||k==='world-title'||k==='major-water')return false
 return zoom>=3.0
}
type MarkerElement={data:AtlasMarker;button:HTMLButtonElement;model?:THREE.Group;contact?:THREE.Mesh;terrace?:ReturnType<typeof createNativeTownTerrace>}
type LabelBox={l:number;r:number;t:number;b:number}
const chromeBoxCache=new WeakMap<HTMLElement,{at:number;w:number;h:number;boxes:LabelBox[]}>()
// Country names use distinct uppercase cartographic typography. Measure
// its real metrics once per translated name and responsive font size.
let strategicTextContext:CanvasRenderingContext2D|null|undefined
const strategicWidths=new Map<string,number>()
function strategicNameWidth(label:string,compact:boolean){
 const size=compact?11:14,upper=label.toLocaleUpperCase(),key=size+':'+upper
 const cached=strategicWidths.get(key);if(cached!==undefined)return cached
 if(strategicTextContext===undefined)strategicTextContext=document.createElement('canvas').getContext('2d')
 const g=strategicTextContext;if(g)g.font='600 '+size+'px Georgia, "Times New Roman", serif'
 const width=Math.max(32,Math.ceil((g?.measureText(upper).width??upper.length*size*.69)+upper.length*size*.12+8))
 strategicWidths.set(key,width);return width
}
function reservedMapChrome(root:HTMLElement,w:number,h:number):LabelBox[]{
 const now=performance.now(),cached=chromeBoxCache.get(root)
 if(cached&&cached.w===w&&cached.h===h&&now-cached.at<220)return cached.boxes
 const map=root.closest('.map-window'),bounds=root.getBoundingClientRect(),boxes:LabelBox[]=[]
 map?.querySelectorAll<HTMLElement>('.small-map-title,.view-tools,.stage-controls,.world-navigator,.region-indicator,.zoom-readout,#journeyHud,#photoBar,#layersPanel,#soundPanel').forEach(el=>{
   const r=el.getBoundingClientRect()
   if(r.width<1||r.height<1||r.right<bounds.left||r.left>bounds.right||r.bottom<bounds.top||r.top>bounds.bottom||getComputedStyle(el).visibility==='hidden')return
   boxes.push({l:r.left-bounds.left-5,r:r.right-bounds.left+5,t:r.top-bounds.top-5,b:r.bottom-bounds.top+5})
 })
 chromeBoxCache.set(root,{at:now,w,h,boxes});return boxes
}
function flatMarkerObstacles(items:{e:MarkerElement;x:number;y:number}[]){
 return items.filter(v=>!v.e.button.hidden&&v.e.button.dataset.tour!=='false').map(({e,x,y})=>{const selected=e.button.dataset.selected==='true',tour=e.button.dataset.tour==='true',r=selected?13:tour?15:9;return {id:e.data.id,box:{l:x-r,r:x+r,t:y-r,b:y+r},selected,tour}})
}
function hideOverlappingLabels(items:{e:MarkerElement;x:number;y:number}[],w:number,h:number,root:HTMLElement,flatLabels?:{id:string;box:FlatBox}[]){

 const available=items.filter(v=>!v.e.button.hidden&&v.e.button.dataset.tour!=='false')
 const placed:LabelBox[]=flatLabels?.map(l=>l.box)??[],chrome=reservedMapChrome(root,w,h)
 const named=new Set(flatLabels?.map(l=>l.id)??[])
 const strategic=root.dataset.sceneMode==='3d'&&!flatLabels,compact=window.innerWidth<=800
 // Regional/water labels have no visible icon in relief mode. Their
 // invisible anchors cannot reserve space against a real heraldic crest.
 const iconObstacles=strategic?available.filter(({e})=>e.button.dataset.tour==='true'||!['regional','ocean','world-title','major-water','minor-water'].includes(e.data.kind??'')):available
 for(const {e} of items){delete e.button.dataset.flatNamePlaced;delete e.button.dataset.flatNameBlocked;if(named.has(e.data.id)&&e.button.dataset.tour!=='true')e.button.dataset.flatNamePlaced='true'}
 const intersects=(a:LabelBox,b:LabelBox)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t
 let chromeHidden=0
 for(const {e,x,y} of available){
   const button=e.button
   button.style.setProperty('--wend-label-dx','0px');button.style.setProperty('--wend-label-dy','0px');delete button.dataset.chromeHidden
   if(button.dataset.tour==='true'||button.dataset.flatNamePlaced==='true')continue
   const selected=button.dataset.selected==='true',country=e.data.kind==='country-heraldry',natural=e.data.kind==='ocean'||e.data.kind?.includes('water')
   if(button.dataset.showname!=='1'&&!selected)continue
   // A selected real 3D landmark gets its name above the model, not over
   // the roof or tower. Measure just this one label instead of forcing a
   // layout read for every ordinary cartographic name on every frame.
   const plaque=selected&&!country&&!natural&&root.dataset.sceneMode==='3d'&&button.dataset.model==='true';
   const label=plaque?button.querySelector<HTMLElement>('.wend-map-marker-name'):null;
   const nominal=Math.max(32,Math.min(340,e.data.label.length*(country?10.4:natural?10:7.8)+16));
   const tw=plaque?Math.min(250,Math.max(32,(label?.offsetWidth||nominal)+5)):country&&strategic?strategicNameWidth(e.data.label,compact):nominal;
   const labelHeight=plaque?Math.max(21,label?.offsetHeight||23):country&&strategic?(compact?16:20):23;
   const top=plaque?y-button.clientHeight*.5-6-labelHeight:country&&strategic?y+9:y+13;
   // Keep names close to their own crest; the opposite baseline is an
   // option when adjacent states crowd the default. Map anchors never move.
   const opts=country&&strategic?[[0,0],[0,-36],[0,16],[-18,0],[18,0],[-18,-36],[18,-36],[-32,14],[32,14],[0,31],[0,-51],[-42,0],[42,0],[-35,-51],[35,-51]]:country?[[0,0],[0,14],[-17,0],[17,0],[-20,13],[20,13],[0,28],[-32,22],[32,22],[-36,0],[36,0]]:natural?[[0,0],[0,12],[-18,0],[18,0]]:plaque?[[0,0],[0,-16],[-30,0],[30,0],[0,labelHeight+32]]:selected?[[0,0],[0,18],[0,-36],[-25,0],[25,0]]:[[0,0]]
   let found=false,chromeConflict=false
   for(const [dx,dy] of opts){
     const box={l:x+dx-tw/2,r:x+dx+tw/2,t:top+dy,b:top+dy+labelHeight}
     const blocked=chrome.some(p=>intersects(box,p))||box.l<4||box.r>w-4||box.t<4||box.b>h-4
     if(blocked){chromeConflict=true;continue}
     const hits=placed.some(p=>intersects(box,p))||iconObstacles.some(v=>{
       if(v.e===e)return false
       const crest=strategic&&v.e.data.kind==='country-heraldry'&&v.e.button.dataset.model==='true',rx=crest?17:12,ry=crest?16:12
       return intersects(box,{l:v.x-rx,r:v.x+rx,t:v.y-ry,b:v.y+ry})
     })
     if((!selected||!!flatLabels)&&hits)continue
     button.style.setProperty('--wend-label-dx',dx+'px');button.style.setProperty('--wend-label-dy',dy+'px');placed.push(box);found=true;break
   }
   if(!found){button.dataset.showname='0';if(flatLabels)button.dataset.flatNameBlocked='true';if(chromeConflict){button.dataset.chromeHidden='true';chromeHidden++}}
 }
 root.dataset.chromeHiddenLabels=String(chromeHidden)
}
 const loadImg=(path:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image;im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Image failed: '+path));im.src=asset(path)})
const loadLayerManifest=async()=>await fetch(asset('map/layers.json')).then(r=>{if(!r.ok)throw Error('Map manifest unavailable');return r.json() as Promise<MapLayer[]>})
function fallbackScene(container:HTMLElement,callbacks:AtlasCallbacks,rootParts?:ReturnType<typeof createRoot>):AtlasScene{
 const {root,markerLayer}=rootParts??createRoot(container), layers={...initialLayers};root.dataset.sceneMode='fallback'
 const stage=document.createElement('div');setStyle(stage,{position:'absolute',transformOrigin:'center',pointerEvents:'none'});root.insertBefore(stage,markerLayer)
 const routeSvg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 routeSvg.setAttribute('viewBox','0 0 4608 2411');routeSvg.setAttribute('aria-hidden','true');Object.assign(routeSvg.style,{position:'absolute',left:0,top:0,width:'4608px',height:'2411px',pointerEvents:'none',zIndex:'4'});stage.append(routeSvg)
 const routeSet=(points:AtlasRoutePoint[],index=0,markerIndices?:number[],breakIndices?:number[])=>{
  routeSvg.replaceChildren();if(points.length<1)return
  const add=(tag:string,attrs:Record<string,string>)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);routeSvg.append(el)}
  const bounds=[0,...(breakIndices??[]),points.length];for(let part=0;part<bounds.length-1;part++){const segment=points.slice(bounds[part],bounds[part+1]);if(segment.length<2)continue;const pts=segment.map(p=>[p.x*4608,p.y*2411].join(',')).join(' ')
  add('polyline',{points:pts,fill:'none',stroke:'#152020','stroke-width':'7','stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke',opacity:'.8'})
  add('polyline',{points:pts,fill:'none',stroke:'#f6cc83','stroke-width':'2.6','stroke-dasharray':'6 6','stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'})}
  points.forEach((p,k)=>{if(markerIndices&&!markerIndices.includes(k))return;add('circle',{cx:String(p.x*4608),cy:String(p.y*2411),r:k===index?'25':'16',fill:k===index?'#9e503c':'#342b20',stroke:'#f7d28b','stroke-width':'2','vector-effect':'non-scaling-stroke'})})
 }
 let mask:ImageData|null=null
 const regionAt=(x:number,y:number):AtlasRegion=>{
  if(!mask)return 'plains';const i=(Math.round(clamp(y,0,1)*(mask.height-1))*mask.width+Math.round(clamp(x,0,1)*(mask.width-1)))*4
  return mask.data[i+1]<=190?'sea':mask.data[i]>=77?'mountain':mask.data[i+2]>=105?'forest':'plains'
 }
 let travelFrame=0
 const cancelTravel=()=>{if(travelFrame)cancelAnimationFrame(travelFrame);travelFrame=0}
 const note=document.createElement('span');note.className='wend-map-render-note';note.textContent='2D · WebGL unavailable';root.append(note)
 const elements=new Map<string,MarkerElement>(), images=new Map<string,HTMLImageElement>();const flatCartography=createFlatCartography(root,markerLayer);let fallbackOriginal=false
 let flatResizeZoom:number|null=null
 let locale:AtlasLocale='en',width=1,height=1,view:AtlasView={x:.5,y:.5,zoom:1},lastReported:AtlasView|null=null,fit=1,dead=false,drag:{x:number;y:number;vx:number;vy:number}|null=null
 const apply=()=>{
    width=root.clientWidth||1;height=root.clientHeight||1;fit=flatFitScale(width,height,'dom');view.maxZoom=flatZoomLimit(fit,window.devicePixelRatio||1);const fitted=fitFlatCameraZoom(view.zoom,view.maxZoom,flatResizeZoom,.8);view.zoom=fitted.zoom;flatResizeZoom=fitted.remembered;root.dataset.maxZoom=view.maxZoom.toFixed(2);root.dataset.flatRasterResolution=FLAT_MAP_WIDTH+'x'+FLAT_MAP_HEIGHT;const detailZoom=flatDetailZoom(view.zoom,view.maxZoom)
    const scale=fit*view.zoom,left=width/2-view.x*4608*scale,top=height/2-view.y*2411*scale
    setStyle(stage,{width:'4608px',height:'2411px',left:left+'px',top:top+'px',transform:'scale('+scale+')',transformOrigin:'0 0'})
    const level=detailZoom>=4.2?3:detailZoom>=2.35?2:detailZoom>=1.45?1:0
    const labelEnabled=layers.labels!==false
    for(const [id,im]of images){
      im.hidden=layers[id]===false||(flatLabelLayers.has(id))||(id==='lore-default'&&layers.lore===false)||(id==='lore-detail'&&(!layers.lore||!layers.details))||(id==='heraldry'&&(!labelEnabled||level>=3))||(id==='map-key'&&(!labelEnabled||locale!=='en'||level!==0))
    }
    root.dataset.flatRasterStretch=(scale*(window.devicePixelRatio||1)).toFixed(3)
    const occupied:{x:number;y:number}[]=[]
    const sorted=[...elements.values()].sort((a,b)=>(markerPriority(b.data.kind??'')+(b.button.dataset.tour==='true'?100:0)+(b.button.dataset.selected==='true'?1000:0))-(markerPriority(a.data.kind??'')+(a.button.dataset.tour==='true'?100:0)+(a.button.dataset.selected==='true'?1000:0)))
    for(const e of sorted){
      const m=e.data,b=e.button,anchor=glyphAnchor(m,detailZoom),px=left+anchor.x*4608*scale,py=top+anchor.y*2411*scale;xset(b,'left',px);xset(b,'top',py)
      b.hidden=(!markerVisible(m,detailZoom,layers)&&b.dataset.tour!=='true'&&b.dataset.selected!=='true')||px<-20||px>width+20||py<-20||py>height+20||occupied.some(p=>Math.abs(p.x-px)<16&&Math.abs(p.y-py)<16)
      if(!b.hidden)occupied.push({x:px,y:py})
      b.dataset.labels=layers.labels?'on':'off';b.dataset.showname=isEvidenceKind(m.kind??'')||detailZoom>2?'1':'0'
    }
    const items=sorted.map(e=>{const a=glyphAnchor(e.data,detailZoom);return {e,x:left+a.x*4608*scale,y:top+a.y*2411*scale}})
    const labels=fallbackOriginal?[]:flatCartography.render({width,height,pixelRatio:window.devicePixelRatio||1,scale,level,locale,layers,project:(x,y)=>({x:left+x*4608*scale,y:top+y*2411*scale}),isWater:mask?((x,y)=>x>=0&&x<=1&&y>=0&&y<=1&&regionAt(x,y)==='sea'):undefined,markers:flatMarkerObstacles(items),chrome:reservedMapChrome(root,width,height)})
    if(fallbackOriginal)flatCartography.hide()
    hideOverlappingLabels(items,width,height,root,labels)

    if(!lastReported||lastReported.x!==view.x||lastReported.y!==view.y||lastReported.zoom!==view.zoom||lastReported.maxZoom!==view.maxZoom){lastReported={...view};callbacks.onView?.({...view,region:regionAt(view.x,view.y)})}
 }
 loadImg('map/3d/elevation-v4.png').catch(()=>loadImg('map/3d/elevation-v3.png')).catch(()=>loadImg('map/3d/elevation-v2.png')).catch(()=>loadImg('map/3d/elevation.png')).then(im=>{if(dead)return;const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const c=cv.getContext('2d')!;c.drawImage(im,0,0);mask=c.getImageData(0,0,cv.width,cv.height);lastReported=null;apply()}).catch(()=>{})
 loadLayerManifest().then(async ls=>{
   root.dataset.flatAssetsReady='false'
   for(const l of ls){
     if(l.id==='lore-detail'&&layers.details===undefined)layers.details=false
     const img=new Image();img.alt='';img.draggable=false;img.src=asset(l.id==='heraldry'&&locale!=='en'?'map/3d/heraldry-'+locale+'.png':l.src);setStyle(img,{position:'absolute',left:l.x+'px',top:l.y+'px',width:l.width+'px',height:l.height+'px'});stage.insertBefore(img,routeSvg);images.set(l.id,img)
   }
   // Keep the loading veil until the source layers are decoded and the
   // current camera transform has actually painted. Otherwise the first
   // deep-link frame can display an earlier atlas region under new labels.
   await Promise.all([...images.values()].map(im=>im.decode().catch(()=>undefined)))
   if(dead)return;apply()
   await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
   if(dead)return;root.dataset.flatAssetsReady='true';callbacks.onReady?.()
 }).catch(async()=>{fallbackOriginal=true;const original=await loadImg('map/original.webp').catch(()=>null);if(dead)return;if(original){stage.style.backgroundImage='url("'+asset('map/original.webp')+'")';stage.style.backgroundSize='100% 100%'}apply();await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));if(dead)return;root.dataset.flatAssetsReady='true';callbacks.onReady?.()})
 const px=(e:PointerEvent)=>{if(e.button!==0||e.target instanceof HTMLButtonElement)return;flatResizeZoom=null;cancelTravel();drag={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y};root.setPointerCapture(e.pointerId)}
 const pm=(e:PointerEvent)=>{if(!drag)return;view.x=clamp(drag.vx-(e.clientX-drag.x)/(4608*fit*view.zoom),0,1);view.y=clamp(drag.vy-(e.clientY-drag.y)/(2411*fit*view.zoom),0,1);apply()}
 const pu=()=>{drag=null}
 const wheel=(e:WheelEvent)=>{e.preventDefault();flatResizeZoom=null;cancelTravel();view.zoom=clamp(view.zoom*Math.exp(-e.deltaY*.0012),flatMinZoom(view.maxZoom??14,.8),view.maxZoom??14);apply()}
 root.addEventListener('pointerdown',px);root.addEventListener('pointermove',pm);root.addEventListener('pointerup',pu);root.addEventListener('pointercancel',pu);root.addEventListener('wheel',wheel,{passive:false})
 const ro=new ResizeObserver(apply);ro.observe(root)
 async function captureFrame(options:CaptureOptions){
   const shot=captureSurface(root);await paintSky(root,shot)
   const base=root.getBoundingClientRect()
   for(const image of images.values()){if(image.hidden||!image.complete||!image.naturalWidth)continue;const r=image.getBoundingClientRect();shot.ctx.drawImage(image,r.left-base.left,r.top-base.top,r.width,r.height)}
   if(options.labels)flatCartography.capture(shot.ctx)
   if(routeSvg.children.length){try{const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(routeSvg)],{type:'image/svg+xml'}));const im=await new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url});const r=routeSvg.getBoundingClientRect();shot.ctx.drawImage(im,r.left-base.left,r.top-base.top,r.width,r.height);URL.revokeObjectURL(url)}catch{/* route labels remain visible */}}
   paintMarkers(root,shot,options.labels);decorateCapture(shot,options);return captureBlob(shot)
 }
 const api:AtlasScene={
 captureFrame,getView:()=>({...view}),getFootprint:()=>{const w=width/(4608*fit*view.zoom)*.5,h=height/(2411*fit*view.zoom)*.5;return [{x:view.x-w,y:view.y-h},{x:view.x+w,y:view.y-h},{x:view.x+w,y:view.y+h},{x:view.x-w,y:view.y+h}]},is3dSupported:()=>false,getRegionAt:regionAt,setRoute:routeSet,
 setLocale(lang){locale=lang;root.dataset.locale=lang;note.textContent=lang==='ru'?'2D · WebGL недоступен':lang==='uk'?'2D · WebGL недоступний':'2D · WebGL unavailable';const h=images.get('heraldry');if(h)h.src=asset(lang==='en'?'map/heraldry.png':'map/3d/heraldry-'+lang+'.png');apply()},
 setMarkers(ms){const ids=new Set(ms.map(m=>m.id));for(const [id,e]of elements)if(!ids.has(id)){e.button.remove();elements.delete(id)}
 for(const m of ms){let e=elements.get(m.id);if(!e){const button=markerButton(m,callbacks);markerLayer.append(button);e={data:m,button};elements.set(m.id,e)}else{e.data=m;updateMarkerButton(e.button,m)}}apply()},
 focus(x,y,zoom,durationMs){flatResizeZoom=null;cancelTravel();const dest:AtlasView={x:clamp(x,0,1),y:clamp(y,0,1),zoom:clamp(zoom??view.zoom,flatMinZoom(view.maxZoom??14,.8),view.maxZoom??14)}
 if(!durationMs||matchMedia('(prefers-reduced-motion: reduce)').matches){view=dest;apply();return}
 const from={...view},started=performance.now();const step=(now:number)=>{if(dead)return;const t=clamp((now-started)/durationMs,0,1),v=t*t*(3-2*t);view={x:from.x+(dest.x-from.x)*v,y:from.y+(dest.y-from.y)*v,zoom:from.zoom+(dest.zoom-from.zoom)*v};apply();travelFrame=t<1?requestAnimationFrame(step):0};travelFrame=requestAnimationFrame(step)
 },
 zoomBy(factor){flatResizeZoom=null;cancelTravel();view.zoom=clamp(view.zoom*factor,flatMinZoom(view.maxZoom??14,.8),view.maxZoom??14);apply()},panBy(dx,dy){flatResizeZoom=null;cancelTravel();view.x=clamp(view.x+dx,0,1);view.y=clamp(view.y+dy,0,1);apply()},
 setLayer(id,v){layers[id]=v;apply()},setLayers(patch){Object.assign(layers,patch);apply()},setMode(){apply()},reset(){flatResizeZoom=null;cancelTravel();view={x:.5,y:.5,zoom:1};apply()},
 dispose(){if(dead)return;dead=true;cancelTravel();ro.disconnect();root.remove()}
 };apply();return api
}
function xset(el:HTMLElement,k:'left'|'top',value:number){el.style[k]=value.toFixed(1)+'px'}

export function createFlatAtlasScene(container:HTMLElement,callbacks:AtlasCallbacks={}):AtlasScene{return fallbackScene(container,callbacks)}

export function createAtlasScene(container:HTMLElement,callbacks:AtlasCallbacks={}):AtlasScene {
 const {root,markerLayer}=createRoot(container)
 let renderer:THREE.WebGLRenderer
 try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}
 catch {return fallbackScene(container,callbacks,{root,markerLayer})}
 let quality:AtlasGraphics='high'
 const nativePixelRatio=()=>Math.min(window.devicePixelRatio||1,1.65)
 renderer.setClearColor('#081614',0);renderer.setPixelRatio(nativePixelRatio());renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Interactive world atlas');root.insertBefore(renderer.domElement,markerLayer)
 const flatCartography=createFlatCartography(root,markerLayer)
 const scene=new THREE.Scene();scene.background=null
 // Celestial illustration lives behind the transparent WebGL scene. No
 // opaque tabletop or board remains in the strategy view.
  const hemi=new THREE.HemisphereLight('#e2d9c7','#756d4b',2.0);scene.add(hemi)
 const lighting=createLightingState();let lastLightTime=performance.now()
 const fillOffset=new THREE.Vector3(30,42,52),fill=new THREE.DirectionalLight('#d7e1ea',.78);fill.position.copy(fillOffset);scene.add(fill,fill.target)
 const ambientFill=new THREE.AmbientLight('#b5c4d4',.56);scene.add(ambientFill)
 const sun=new THREE.DirectionalLight('#ffe2b4',2.2);sun.position.set(-25,65,-24);scene.add(sun,sun.target)
 sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.near=15;sun.shadow.camera.far=140;sun.shadow.bias=-.00025;sun.shadow.normalBias=.012;sun.shadow.radius=2;sun.shadow.intensity=.68
 let modelShadowTime=-1000,modelShadowActive=false;const shadowTarget=new THREE.Vector3(),shadowDirection=new THREE.Vector3();let shadowZoom=0,shadowContent=''
 // City and building shadows are actual directional-light depth captures,
 // limited to the visitor's near region. At world scale no shadow pass runs.
 function updateModelShadows(now:number){
   const active=mode==='3d'&&quality==='high'&&camera.zoom>=9.0&&layerStates.terrain!==false
   if(active!==modelShadowActive){modelShadowActive=active;sun.castShadow=active;renderer.shadowMap.needsUpdate=active;modelShadowTime=-1000}
   if(!active){strategy?.setStructureShadow(null,sun.shadow.matrix,false);root.dataset.modelShadows='off';return}
   const target=controls.target,content=(root.dataset.treeShadowCasters??'0')+':'+String(layerStates.vegetation)+':'+String(layerStates.labels)+':'+(root.dataset.districtModuleBuildings??'0')
   if(now-modelShadowTime>160&&(modelShadowTime<0||shadowContent!==content||shadowTarget.distanceTo(target)>.12||Math.abs(camera.zoom-shadowZoom)>.10||shadowDirection.distanceTo(lighting.state.sun)>.012)){
     shadowContent=content;shadowDirection.copy(lighting.state.sun);shadowZoom=camera.zoom;shadowTarget.copy(target);const half=Math.max(3.5,W/camera.zoom*.68)
     sun.shadow.camera.left=-half;sun.shadow.camera.right=half;sun.shadow.camera.top=half;sun.shadow.camera.bottom=-half;sun.shadow.camera.updateProjectionMatrix()
     sun.target.position.copy(target);sun.target.updateMatrixWorld(true);sun.position.copy(lighting.state.sun).multiplyScalar(70).add(target)
     renderer.shadowMap.needsUpdate=true;modelShadowTime=now
   }
   strategy?.setStructureShadow(sun.shadow.map?.texture??null,sun.shadow.matrix,!!sun.shadow.map)
   root.dataset.modelShadows=sun.shadow.map?'regional-depth':'initializing'
 }
 const camera=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,.1,350)
 const portrait=root.clientWidth<650,fitPhi=portrait?Math.PI*28/180:DEFAULT_PHI,fitTheta=portrait?-Math.PI*12/180:DEFAULT_THETA
 camera.position.setFromSpherical(new THREE.Spherical(125,fitPhi,fitTheta));camera.lookAt(0,0,0)
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.14;controls.enablePan=true;controls.screenSpacePanning=true
 controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE}
 controls.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN}
 controls.minZoom=.72;controls.maxZoom=MAX_3D_ZOOM
 const reliefBounds={minPhi:Math.PI*12/180,maxPhi:Math.PI*66/180,minTheta:-Math.PI/3,maxTheta:Math.PI/3}
 let orbitEnabled=false;controls.enableRotate=false
 const applyOrbitLimits=(flat:boolean)=>{
   controls.enableRotate=!flat&&orbitEnabled
   controls.mouseButtons.RIGHT=controls.enableRotate?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN
   controls.minPolarAngle=flat?.001:reliefBounds.minPhi;controls.maxPolarAngle=flat?.001:reliefBounds.maxPhi
   controls.minAzimuthAngle=flat?0:reliefBounds.minTheta;controls.maxAzimuthAngle=flat?0:reliefBounds.maxTheta
 }
 applyOrbitLimits(false)
 controls.rotateSpeed=.42;controls.panSpeed=.95;controls.zoomSpeed=1.0;controls.target.set(0,0,0);controls.update()
 const layerStates={...initialLayers}, markerRecords=new Map<string,MarkerElement>(), worldObjects=new THREE.Group(), shipGroup=new THREE.Group(), birdGroup=new THREE.Group(), herdGroup=new THREE.Group()
 scene.add(worldObjects,shipGroup,birdGroup,herdGroup)
 const townSmoke=createTownSmoke(scene)
 const routeGroup=new THREE.Group();routeGroup.name='Interpretive tour itinerary';scene.add(routeGroup)
 let routePoints:AtlasRoutePoint[]=[],routeActive=0,routeMarkerIndices:number[]|undefined,routeBreakIndices:number[]|undefined,ecology:ReturnType<typeof createEcology>|null=null,bridges:ReturnType<typeof createBridges>|null=null,vigervalCauseway:ReturnType<typeof createVigervalCauseway>|null=null,caravans:ReturnType<typeof createCaravans>|null=null
 let vigervalPlatform:ReturnType<typeof createVigervalPlatform>|null=null;let vigervalPlatformXY:{x:number;y:number}|null=null;
 let settlementLights:THREE.InstancedMesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>|null=null,settlementLightTexture:THREE.CanvasTexture|null=null
 // Only two nearby actual source-geometry light fixtures cast warm local light.
 // A distant strategic glow remains separate, since the terrain shader doesn't
 // use Three's point-light uniforms. Local lights do not cast expensive shadows.
 const localTownLights=[new THREE.PointLight('#ffc17c',0,.52,2),new THREE.PointLight('#ffd095',0,.48,2)]
 // Keep the two zero-intensity fixture lights registered during day so the
 // renderer does not compile every material again on the first dusk click.
 localTownLights.forEach(l=>{l.visible=true;scene.add(l)})
 const lampWorld=new THREE.Vector3()
 function updateTownLanterns(t:number,sky:number){
   const active=mode==='3d'&&layerStates.terrain!==false&&layerStates.labels!==false&&sky>.34&&camera.zoom>=14&&quality!=='low'
   let chosen:MarkerElement|undefined;let best=Infinity
   if(active){for(const e of markerRecords.values()){if(!e.model?.visible||!cityKind(e.data.kind??'')||!e.model.userData.lanternAnchors?.length)continue;const distance=e.model.position.distanceToSquared(controls.target)*(e.button.dataset.selected==='true'?.07:1);if(distance<best&&distance<4.8){best=distance;chosen=e}}}
   const candidates:{p:THREE.Vector3;priority:number;rank:number}[]=[]
   if(chosen?.model){chosen.model.updateWorldMatrix(true,false);const anchors=chosen.model.userData.lanternAnchors as {position:number[];priority:number}[];for(const a of anchors){const p=new THREE.Vector3().fromArray(a.position).applyMatrix4(chosen.model.matrixWorld);candidates.push({p,priority:a.priority,rank:p.distanceToSquared(camera.position)})}
    candidates.sort((a,b)=>b.priority-a.priority||a.rank-b.rank)}
   const picked:typeof candidates=[];for(const c of candidates){if(picked.every(a=>a.p.distanceToSquared(c.p)>.023)){picked.push(c);if(picked.length>=localTownLights.length)break}}
   for(let i=0;i<localTownLights.length;i++){const l=localTownLights[i],p=picked[i];l.visible=true;l.intensity=p?(.052+.011*Math.sin(t*2.5+i*1.7))*THREE.MathUtils.smoothstep(sky,.34,1.75):0;if(p){lampWorld.copy(p.p);l.position.copy(lampWorld)}}
   // Project the actual visible model's emissive glazing onto wet terrain.
   // Do not invent lights on the shore; only genuine source anchors that
   // reflect onto the canonical sea/lake can join the bounded list.
   const lightRefs:THREE.Vector4[]=[];
   if(strategy&&active&&chosen?.model){
     const eye=camera.position.clone().sub(controls.target).normalize();
     if(eye.y>.12)for(const c of candidates){
       const p=c.p,h=Math.max(.035,p.y+.09),mx=p.x+eye.x/eye.y*h,mz=p.z+eye.z/eye.y*h;
       const wet=(x:number,z:number)=>strategy!.region(x/W+.5,z/H+.5)==='sea';
       if(!wet(mx,mz)&&!wet(mx+.09,mz)&&!wet(mx-.09,mz)&&!wet(mx,mz+.09)&&!wet(mx,mz-.09))continue;
       if(lightRefs.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<.095))continue;
       lightRefs.push(new THREE.Vector4(p.x,p.y,p.z,THREE.MathUtils.smoothstep(sky,.34,1.45)*.92));
       if(lightRefs.length>=4)break;
     }
   }
   strategy?.setHarborLights(lightRefs);root.dataset.waterLightReflections=String(lightRefs.length);
   root.dataset.localLanterns=String(picked.length);root.dataset.localLanternTown=chosen?.data.id??'';root.dataset.localLanternSource=picked.length?picked.every(x=>x.priority===2)?'actual-fixtures':'actual-glazing':'none'
 }
 function makeSettlementLights(){
  const towns=atlasSource.labels.filter(p=>cityKind(p.kind)&&!isSilentRuin(p.id));const c=document.createElement('canvas');c.width=c.height=64;const cx=c.getContext('2d')!;const g=cx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,228,142,1)');g.addColorStop(.13,'rgba(255,206,111,.95)');g.addColorStop(.38,'rgba(239,146,53,.37)');g.addColorStop(1,'rgba(226,107,22,0)');cx.fillStyle=g;cx.fillRect(0,0,64,64);settlementLightTexture=new THREE.CanvasTexture(c);settlementLightTexture.colorSpace=THREE.SRGBColorSpace
  const geom=new THREE.PlaneGeometry(1,1);geom.rotateX(-Math.PI/2);const mat=new THREE.MeshBasicMaterial({map:settlementLightTexture,toneMapped:false,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});settlementLights=new THREE.InstancedMesh(geom,mat,towns.length);settlementLights.frustumCulled=false;settlementLights.renderOrder=4;const dummy=new THREE.Object3D();towns.forEach((town,i)=>{const [sourceX,sourceY]=town.xy;const {x,y}=settlementAnchor(sourceX,sourceY,town.id);const size=town.kind==='capital'?.85:town.kind==='city'?.53:.36;dummy.position.set(worldX(x),elevation(x,y)+.155,worldZ(y));dummy.scale.set(size,1,size);dummy.updateMatrix();settlementLights!.setMatrixAt(i,dummy.matrix)});scene.add(settlementLights);settlementLights.visible=false
 }
 const clearRouteGeometry=()=>{for(const child of [...routeGroup.children]){routeGroup.remove(child);const m=child as THREE.Mesh|THREE.Line;m.geometry?.dispose();if(m.material&&!Array.isArray(m.material))m.material.dispose()}}
 function setRoute(points:AtlasRoutePoint[],activeIndex=0,markerIndices?:number[],breakIndices?:number[]){
   routePoints=points;routeActive=activeIndex;routeMarkerIndices=markerIndices;routeBreakIndices=breakIndices
   if(fallback){fallback.setRoute?.(points,activeIndex,markerIndices,breakIndices);return}
   clearRouteGeometry()
   if(!points.length)return
   const bounds=[0,...(breakIndices??[]),points.length];for(let part=0;part<bounds.length-1;part++){const segment=points.slice(bounds[part],bounds[part+1]),vertices:THREE.Vector3[]=[];
   for(let i=0;i<segment.length-1;i++){const a=segment[i],b=segment[i+1];const steps=Math.max(3,Math.ceil(Math.hypot((a.x-b.x)*W,(a.y-b.y)*H)*4));for(let j=0;j<=steps;j++){if(i&&j===0)continue;const t=j/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;vertices.push(new THREE.Vector3(worldX(x),(mode==='3d'?elevation(x,y):0)+.24,worldZ(y)))}}
   if(vertices.length>1){
     const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(vertices),new THREE.LineDashedMaterial({color:'#f8ce8b',dashSize:.26,gapSize:.18,transparent:true,opacity:.94,depthTest:false}));line.computeLineDistances();line.renderOrder=9;routeGroup.add(line)
   }}
   points.forEach((p,k)=>{if(markerIndices&&!markerIndices.includes(k))return;const ring=new THREE.Mesh(new THREE.RingGeometry(k===activeIndex?.20:.13,k===activeIndex?.32:.21,32),new THREE.MeshBasicMaterial({color:k===activeIndex?'#fcdb91':'#b99862',side:THREE.DoubleSide,transparent:true,opacity:.92,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.set(worldX(p.x),(mode==='3d'?elevation(p.x,p.y):0)+.3,worldZ(p.y));ring.renderOrder=10;routeGroup.add(ring)})
 }
 let boundaries:ReturnType<typeof createBoundaryLines>|null=null,farmland:ReturnType<typeof createFarmland>|null=null,districts:ReturnType<typeof createDistricts>|null=null
 const weather=createWeather();scene.add(weather.points)
 const settlementContacts=createSettlementContacts(W,H,(x,y)=>elevation(x,y));scene.add(settlementContacts.group)
 const faunaShadows=createFaunaShadows(W,H,(x,y)=>elevation(x,y),(x,y)=>land(x,y));scene.add(faunaShadows.group)
 let honarHarbors:ReturnType<typeof createHonarHarbors>|null=null
 let strategy:ReturnType<typeof createStrategyTerrain>|null=null,strategyMesh:THREE.Group|null=null,terrainTiles:ReturnType<typeof createTerrainTiles>|null=null,flatOverlayMesh:THREE.Mesh<THREE.BufferGeometry,THREE.Material>|null=null,flatTexture:THREE.Texture|null=null
 let terrainMesh:THREE.Mesh<THREE.BufferGeometry,THREE.Material>|null=null, overlayMesh:THREE.Mesh<THREE.BufferGeometry,THREE.Material>|null=null
 let locale:AtlasLocale='en';const loadingLocale=new Set<AtlasLocale>();
 let disposed=false, ready=false, mode:'2d'|'3d'='3d', frame=0, layerManifest:MapLayer[]=[],overlayImages=new Map<string,HTMLImageElement>(), lastDrawState=''
 let mapData:Uint8ClampedArray|null=null,mapDataWidth=1200,mapDataHeight=628
 let fallback:AtlasScene|null=null
 const worldX=(x:number)=>(x-.5)*W,worldZ=(y:number)=>(y-.5)*H
 const elevation=(x:number,y:number)=>{
    if(strategy)return strategy.elevation(x,y)
    if(!mapData)return 0
    const fx=clamp(x,0,1)*(mapDataWidth-1),fy=clamp(y,0,1)*(mapDataHeight-1),ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy
    const get=(xx:number,yy:number)=>mapData![(clamp(yy,0,mapDataHeight-1)*mapDataWidth+clamp(xx,0,mapDataWidth-1))*4]/255
    return ((get(ix,iy)*(1-tx)+get(ix+1,iy)*tx)*(1-ty)+(get(ix,iy+1)*(1-tx)+get(ix+1,iy+1)*tx)*ty)*MAX_ELEVATION
 }
 const land=(x:number,y:number)=>{
   if(!mapData||x<0||x>1||y<0||y>1)return false
   const i=(Math.round(y*(mapDataHeight-1))*mapDataWidth+Math.round(x*(mapDataWidth-1)))*4;return mapData[i+1]>190
 }
 // Painted name anchors occasionally sit just offshore in the lower-resolution
 // elevation guide. Keep every authored coordinate and the 2D chart unchanged;
 // ground only the visual miniature and its light on the closest supported shore.
 const groundedAnchors=new Map<string,{x:number;y:number}>()
 function settlementAnchor(x:number,y:number,id=''){
   // The native 3436 x 1798 PSD marker and its printed label occupy
   // separate pixels. Ground the physical models on the graphic, not the text.
   const preferred=preferredModelAnchor(id);if(preferred){x=preferred[0];y=preferred[1]}
   if(!mapData||land(x,y))return {x,y}
   const key=x+','+y,cached=groundedAnchors.get(key);if(cached)return cached
   const iw=mapDataWidth-1,ih=mapDataHeight-1,ix=Math.round(x*iw),iy=Math.round(y*ih)
   let best=Infinity,result={x,y}
   for(let dy=-18;dy<=18;dy++)for(let dx=-18;dx<=18;dx++){
      if(dx*dx+dy*dy>18*18)continue
      const px=ix+dx,py=iy+dy,nx=px/iw,ny=py/ih;if(!land(nx,ny))continue
      let unsupported=0;for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!land((px+Math.round(5*Math.cos(a)))/iw,(py+Math.round(5*Math.sin(a)))/ih))unsupported++}
      const score=Math.hypot(dx,dy)+unsupported*2.5
      if(score<best){best=score;result={x:nx,y:ny}}
   }
   groundedAnchors.set(key,result);return result
 }
 const width=()=>root.clientWidth||1,height=()=>root.clientHeight||1
 let fitStamp=''
 const fitProjection=()=>{
   const w=width(),h=height(),aspect=w/h
   const yaw=mode==='3d'?Math.abs(controls.getAzimuthalAngle()):0,pitch=mode==='3d'?controls.getPolarAngle():0
   const stamp=mode+'|'+w+'|'+h+'|'+yaw.toFixed(2)+'|'+pitch.toFixed(2)
   if(stamp===fitStamp)return;fitStamp=stamp
   const extentX=W*Math.cos(yaw)+H*Math.sin(yaw),extentY=(W*Math.sin(yaw)+H*Math.cos(yaw))*Math.cos(pitch)+(mode==='3d'?6*Math.sin(pitch):0)
   const span=Math.max(extentY*1.065,extentX/aspect*1.025)
   camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix()
   root.style.backgroundPosition=(50+Math.sin(yaw)*6).toFixed(2)+'% '+(50+pitch*5).toFixed(2)+'%'
 }
 const flatRasterWidth=Math.min(FLAT_MAP_WIDTH,renderer.capabilities.maxTextureSize)
 const maximumFlatZoom=()=>flatZoomLimit(flatFitScale(width(),height(),'webgl'),window.devicePixelRatio||1,flatRasterWidth)
 let flatResizeZoom:number|null=null
 const resize=()=>{renderer.setSize(width(),height(),false);if(mode==='2d'){controls.maxZoom=maximumFlatZoom();controls.minZoom=flatMinZoom(controls.maxZoom);const fitted=fitFlatCameraZoom(camera.zoom,controls.maxZoom,flatResizeZoom);camera.zoom=fitted.zoom;flatResizeZoom=fitted.remembered;camera.updateProjectionMatrix()}fitStamp='';fitProjection()}
 const syncGraphics=()=>{const ratio=mode==='2d'?Math.min(window.devicePixelRatio||1,renderer.capabilities.maxTextureSize/Math.max(width(),height()),4096/Math.max(width(),height())):quality==='low'?Math.min(window.devicePixelRatio||1,.75):quality==='balanced'?Math.min(window.devicePixelRatio||1,1.15):nativePixelRatio();renderer.setPixelRatio(ratio);root.dataset.graphics=quality;if(strategy){root.dataset.terrainShadowSteps=String(strategy.setQuality(quality));root.dataset.terrainShadows='heightfield'};root.dataset.pixelRatio=ratio.toFixed(2);resize()}
 function setGraphics(next:AtlasGraphics){quality=next;if(!fallback)syncGraphics()}
  const ro=new ResizeObserver(resize);ro.observe(root);resize()
 const textureLoader=new THREE.TextureLoader()
 const configureMap=(t:THREE.Texture,colors=true)=>{t.colorSpace=colors?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
 const overlayCanvas=document.createElement('canvas');overlayCanvas.width=flatRasterWidth;overlayCanvas.height=Math.round(flatRasterWidth*FLAT_MAP_HEIGHT/FLAT_MAP_WIDTH);root.dataset.flatRasterResolution=overlayCanvas.width+'x'+overlayCanvas.height
 const overlayTexture=configureMap(new THREE.CanvasTexture(overlayCanvas))
 const ctx=overlayCanvas.getContext('2d')!
 function composite(){
    if(!overlayImages.size)return
    const detailZoom=mode==='2d'?flatDetailZoom(camera.zoom,controls.maxZoom):camera.zoom;const level=detailZoom>=4.2?3:detailZoom>=2.35?2:detailZoom>=1.45?1:0
    const key=mode+'|'+locale+'|'+level+'|'+JSON.stringify(layerStates)+'|'+overlayImages.size
    if(key===lastDrawState)return;lastDrawState=key
    ctx.clearRect(0,0,overlayCanvas.width,overlayCanvas.height)
    const sx=overlayCanvas.width/4608,sy=overlayCanvas.height/2411
    for(const l of layerManifest){
      if(l.id==='terrain'||layerStates[l.id]===false)continue
      // In strategy relief only exact geographic linework is projected onto the
      // surface; no baked mountains, forests, castles, coast artwork, heraldry or text.
      if(mode==='3d'){
        if(!['borders','roads','occupation'].includes(l.id))continue
        if(l.id==='roads'&&strategy?.roadTriangleCount)continue
        if(l.id==='borders'&&boundaries)continue
        const im=overlayImages.get(l.id);if(im){ctx.globalAlpha=l.id==='roads'?.86:l.id==='occupation'?.67:.88;ctx.filter=l.id==='borders'?'saturate(.66) brightness(.96)':'none';ctx.drawImage(im,l.x*sx,l.y*sy,l.width*sx,l.height*sy);ctx.globalAlpha=1;ctx.filter='none'}
        continue
      }
      if(flatLabelLayers.has(l.id))continue
      if(locale!=='en'&&l.id==='map-key')continue
      let use=true
      if(l.id==='lore-default'||l.id==='lore-detail')use=layerStates.lore!==false&&(l.id==='lore-default'||layerStates.details===true)
      else if(l.id==='occupation-labels')use=layerStates.occupation!==false&&layerStates.labels!==false&&level>=2
      else if(!['borders','roads','occupation','coast-ships-frame-cities','map-key'].includes(l.id)){
       use=layerStates.labels!==false
       if(['heraldry','regional'].includes(l.id)&&level>=3)use=false
       if(l.id==='world-title'&&level>=1)use=false
       if(l.id==='city'||l.id==='historic-site')use=use&&level>=1
       if(l.id==='settlement'||l.id==='minor-water'||l.id==='landmark')use=use&&level>=2
      }
      if(l.id==='map-key')use=level===0
      if(!use)continue
      const im=overlayImages.get(l.id==='heraldry'&&locale!=='en'?'heraldry-'+locale:l.id)
      if(im)ctx.drawImage(im,l.x*sx,l.y*sy,l.width*sx,l.height*sy)
    }overlayTexture.needsUpdate=true
 }
 function syncWorldMode(){
    const relief=mode==='3d',show=layerStates.terrain!==false
    if(strategyMesh)strategyMesh.visible=relief&&show
    if(boundaries){boundaries.group.visible=relief&&show&&layerStates.borders!==false;const opacity=boundaries.setZoom(currentView().zoom,boundaries.group.visible);strategy?.setBoundaryProjection(boundaries.projection,opacity);root.dataset.boundaryProjection=opacity.toFixed(3);root.dataset.boundarySegments=String(boundaries.group.visible?boundaries.count:0)}
    if(farmland)farmland.group.visible=relief&&show&&currentView().zoom>=2.1
    if(strategy){strategy.water.visible=relief&&show;strategy.rivers.visible=relief&&show;const roadsOn=relief&&show&&layerStates.roads!==false;strategy.setRoadProjection(roadsOn);root.dataset.roads=String(roadsOn?strategy.roadTriangleCount:0);root.dataset.roadSurface=roadsOn?'terrain-integrated':'off';root.dataset.rivers=String(relief&&show?strategy.riverTriangleCount:0)}
    if(terrainMesh)terrainMesh.visible=!relief&&show
    if(overlayMesh)overlayMesh.visible=relief&&show
    if(flatOverlayMesh)flatOverlayMesh.visible=!relief&&show
 }
  function setLocale(lang:AtlasLocale){
   locale=lang;root.dataset.locale=lang;lastDrawState=''
   if(fallback){fallback.setLocale?.(lang);return}
   if(lang!=='en'&&!overlayImages.has('heraldry-'+lang)&&!loadingLocale.has(lang)){
     loadingLocale.add(lang)
     loadImg('map/3d/heraldry-'+lang+'.png').then(im=>{overlayImages.set('heraldry-'+lang,im);lastDrawState='';composite()}).catch(e=>console.warn('Localized heraldry unavailable',e)).finally(()=>loadingLocale.delete(lang))
   }
   composite()
 }
 const viewV=new THREE.Vector3()
 let lastView:AtlasView|null=null,lastViewStamp=0
 function getRegionAt(x:number,y:number):AtlasRegion{
   if(strategy)return strategy.region(x,y)
   if(!mapData)return 'plains'
   if(!land(x,y))return 'sea'
   const ix=Math.round(clamp(x,0,1)*(mapDataWidth-1)),iy=Math.round(clamp(y,0,1)*(mapDataHeight-1))
   const at=(iy*mapDataWidth+ix)*4
   // Each biome reflects the painted atlas, not arbitrarily inferred lore.
   if(mapData[at]>=77)return 'mountain'
   if(mapData[at+2]>=105)return 'forest'
   return 'plains'
 }
 function currentView():AtlasView{const x=clamp(controls.target.x/W+.5,0,1),y=clamp(controls.target.z/H+.5,0,1);return {x,y,zoom:camera.zoom,maxZoom:controls.maxZoom,region:getRegionAt(x,y)}}
 function footprint():AtlasRoutePoint[]{if(fallback)return fallback.getFootprint?.()??[];camera.updateMatrixWorld();const ndc=[[-1,1],[1,1],[1,-1],[-1,-1]];return ndc.map(([x,y])=>{const near=new THREE.Vector3(x,y,-1).unproject(camera),far=new THREE.Vector3(x,y,1).unproject(camera),d=far.sub(near),t=Math.abs(d.y)>1e-6?-near.y/d.y:0;const pt=near.addScaledVector(d,t);return {x:pt.x/W+.5,y:pt.z/H+.5}})}
 function notify(force=false){
   const now=performance.now(),v=currentView()
   if(!force&&lastView&&Math.abs(lastView.x-v.x)<.0005&&Math.abs(lastView.y-v.y)<.0005&&Math.abs(lastView.zoom-v.zoom)<.008&&lastView.maxZoom===v.maxZoom&&lastView.region===v.region)return
   if(!force&&now-lastViewStamp<135)return
   lastView=v;lastViewStamp=now;root.dataset.cameraPhi=controls.getPolarAngle().toFixed(4);root.dataset.cameraTheta=controls.getAzimuthalAngle().toFixed(4);root.dataset.region=v.region??'plains';root.dataset.maxZoom=controls.maxZoom.toFixed(2);callbacks.onView?.({...v})
 }
 type Transition={start:number;duration:number;from:THREE.Vector3;to:THREE.Vector3;fromZoom:number;toZoom:number;viaZoom?:number}
 let transition:Transition|null=null;let angleTransition:{start:number;duration:number;fromPhi:number;fromTheta:number;phi:number;theta:number}|null=null
 function focus(x:number,y:number,z?:number,durationMs=550){
   if(fallback){fallback.focus(x,y,z,durationMs);return}
   flatResizeZoom=null
   const to=new THREE.Vector3(worldX(clamp(x,0,1)),mode==='3d'?elevation(x,y)*THREE.MathUtils.smoothstep(z??camera.zoom,7,13):0,worldZ(clamp(y,0,1))),endZoom=clamp(z??camera.zoom,controls.minZoom,controls.maxZoom),longFlight=mode==='3d'&&durationMs>=1900&&to.distanceTo(controls.target)>W*.12;transition={start:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:clamp(durationMs,1,4500),from:controls.target.clone(),to,fromZoom:camera.zoom,toZoom:endZoom,viaZoom:longFlight?Math.min(2.7,camera.zoom,endZoom):undefined}
 }
 // A direct place-navigation command may target a physical model glyph,
 // but generic focus stays literal for raw camera shares, 2D, and routes.
 function focusPlace(id:string,x:number,y:number,z?:number,durationMs?:number){
   if(!fallback&&mode==='3d'&&sourceRegisteredModels.has(id)){const a=settlementAnchor(x,y,id);focus(a.x,a.y,z,durationMs);return}
   focus(x,y,z,durationMs)
 }
 function updateTransition(now:number){
   if(!transition)return
   const t=clamp((now-transition.start)/transition.duration,0,1),smooth=t*t*(3-2*t)
   const at=transition.from.clone().lerp(transition.to,smooth),delta=at.clone().sub(controls.target)
   controls.target.copy(at);camera.position.add(delta)
   if(transition.viaZoom!==undefined){const u=t<.46?t/.46:(t-.46)/.54,v=u*u*(3-2*u);camera.zoom=t<.46?THREE.MathUtils.lerp(transition.fromZoom,transition.viaZoom,v):THREE.MathUtils.lerp(transition.viaZoom,transition.toZoom,v)}else camera.zoom=THREE.MathUtils.lerp(transition.fromZoom,transition.toZoom,smooth);camera.zoom=Math.min(camera.zoom,controls.maxZoom);camera.updateProjectionMatrix()
   if(t>=1){transition=null;notify(true)}
 }
 function applyCameraAngle(phi:number,theta:number){const r=camera.position.distanceTo(controls.target);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(r,phi,theta)));controls.update();fitStamp='';fitProjection()}
 function updateAngleTransition(now:number){if(!angleTransition)return;const a=angleTransition,t=clamp((now-a.start)/a.duration,0,1),s=t*t*(3-2*t);applyCameraAngle(THREE.MathUtils.lerp(a.fromPhi,a.phi,s),THREE.MathUtils.lerp(a.fromTheta,a.theta,s));if(t>=1){angleTransition=null;notify(true)}}
 controls.addEventListener('start',()=>{flatResizeZoom=null;transition=null;angleTransition=null})
 let savedAngle={phi:fitPhi,theta:fitTheta},savedCloseZoom=0
 function setMode(m:'2d'|'3d'){
   if(fallback){fallback.setMode(m);return}
   if(m===mode)return
   angleTransition=null;transition=null;flatResizeZoom=null;
   if(m==='2d'){savedCloseZoom=camera.zoom>maximumFlatZoom()?camera.zoom:0;savedAngle={phi:controls.getPolarAngle(),theta:controls.getAzimuthalAngle()};applyOrbitLimits(true)
     const d=camera.position.distanceTo(controls.target)
     camera.position.copy(controls.target).add(new THREE.Vector3(0,d,0.0001))
   }else{applyOrbitLimits(false)
     const d=Math.max(90,camera.position.distanceTo(controls.target));const v=new THREE.Vector3().setFromSpherical(new THREE.Spherical(d,savedAngle.phi,savedAngle.theta));camera.position.copy(controls.target).add(v)
   }
   if(m==='3d'&&savedCloseZoom>controls.maxZoom&&Math.abs(camera.zoom-controls.maxZoom)<.08){camera.zoom=savedCloseZoom;camera.updateProjectionMatrix()}
   if(m==='3d')savedCloseZoom=0;mode=m;clearLifeHover();if(m==='2d'){modelShadowActive=false;sun.castShadow=false;strategy?.setStructureShadow(null,sun.shadow.matrix,false);root.dataset.modelShadows='off'}controls.maxZoom=m==='3d'?MAX_3D_ZOOM:maximumFlatZoom();controls.minZoom=m==='3d'?.72:flatMinZoom(controls.maxZoom);if(m==='3d')flatCartography.hide();if(camera.zoom>controls.maxZoom){camera.zoom=controls.maxZoom;camera.updateProjectionMatrix()}syncGraphics();controls.update();resize();root.dataset.sceneMode=m;syncWorldMode();lastDrawState='';if(routePoints.length)setRoute(routePoints,routeActive,routeMarkerIndices,routeBreakIndices);composite();notify(true)
 }
 type LODEntry<M extends {root:THREE.Group}>={model:M;far:M;detail?:M;index:number;size:number}
 type ShipModel=ReturnType<typeof shipModel>|ReturnType<typeof farShipModel>
 type AnimalModel=ReturnType<typeof animalModel>|ReturnType<typeof farAnimalModel>|NonNullable<ReturnType<typeof createRiggedFauna>>
 type BirdModel=ReturnType<typeof birdModel>|ReturnType<typeof farBirdModel>|NonNullable<ReturnType<typeof createRiggedFauna>>
 const ships: (LODEntry<ShipModel>&{cx:number;cy:number;rx:number;ry:number;phase:number;speed:number})[]=[]
 const herds:(LODEntry<AnimalModel>&WildlifeMember)[]=[]
 const birds:(LODEntry<BirdModel>&{cx:number;cy:number;rx:number;ry:number;phase:number;speed:number;offsetX:number;offsetY:number;direction:number;species:'hawk'|'raven'|'gull'})[]=[]
 let detailBudget=0
 // Distant motion is batched with lightweight silhouettes; the detailed assets
 // are built lazily only for visible, zoomed-in creatures and ships.
 function chooseLOD<M extends {root:THREE.Group}>(e:LODEntry<M>,detailWanted:boolean,visible:boolean,parent:THREE.Group,make:()=>M){
   if(!visible){e.far.root.visible=false;if(e.detail)e.detail.root.visible=false;return}
   if(detailWanted&&!e.detail&&detailBudget>0){detailBudget--;e.detail=make();e.detail.root.scale.setScalar(e.size*(e.detail.root.userData.atlasScale??1));e.detail.root.visible=false;parent.add(e.detail.root)}
   e.model=detailWanted&&e.detail?e.detail:e.far
   e.far.root.visible=e.model===e.far
   if(e.detail)e.detail.root.visible=e.model===e.detail
 }
  function pathOK(cx:number,cy:number,rx:number,ry:number,wantsLand:boolean,pad=0) {
   for(let n=0;n<56;n++){const a=n*Math.PI*2/56,x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry
     if(x<.012+pad||x>.988-pad||y<.012+pad||y>.988-pad||land(x,y)!==wantsLand)return false
   }return true
 }
 function makeLife(){
  // Interpretive life animations only, never historical ship positions nor event markers.
  const shipCenters=[[.150,.162],[.165,.246],[.116,.285],[.214,.22],[.254,.27],[.171,.346],[.229,.308],[.322,.344],[.223,.41],[.293,.446],[.423,.202],[.440,.166],[.478,.145],[.49,.282],[.605,.291],[.671,.306],[.724,.362],[.751,.33],[.879,.358],[.912,.46],[.159,.591],[.23,.649],[.383,.625],[.46,.88],[.527,.82],[.709,.88],[.957,.66]]
  shipCenters.forEach(([cx0,cy0],i)=>{
    let cx=cx0,cy=cy0,rx=.010+(i%4)*.003,ry=rx*1.35
    for(let step=0;step<7&&!pathOK(cx,cy,rx,ry,false);step++){rx*=.72;ry*=.72}
    if(!pathOK(cx,cy,rx,ry,false)){let found=false;for(let dy=-3;dy<=3&&!found;dy++)for(let dx=-3;dx<=3;dx++){const xx=cx0+dx*.009,yy=cy0+dy*.014;if(pathOK(xx,yy,.006,.009,false)){cx=xx;cy=yy;rx=.006;ry=.009;found=true;break}}if(!found)return}
    const model=farShipModel(i),size=.78+(i%3)*.060;model.root.scale.setScalar(size);shipGroup.add(model.root)
    ships.push({model,far:model,index:i,size,cx,cy,rx,ry,phase:i*.73,speed:.045+(i%5)*.006})
  })
  // Distinct, verified ecological ranges instead of fixed circular horse/deer grids.
  const houses=atlasSource.labels.filter(p=>['capital','city','settlement','fortress'].includes(p.kind));const habitat=planWildlife({width:W,height:H,land,elevation,region:getRegionAt,climate:(x,y)=>strategy?.climate(x,y)??{dry:0,ash:0,cold:0},clear:(x,y)=>!!strategy?.clearSurface(x,y)||!!districts?.isClearance(x,y)||houses.some(p=>Math.hypot((x-p.xy[0])*W,(y-p.xy[1])*H)<.60)})
  for(const h of habitat){
    const model=faunaMapFallback(h.species,h.index);model.root.scale.setScalar(h.size);model.root.visible=false;herdGroup.add(model.root);herds.push({...h,model,far:model})
  }
  root.dataset.faunaHabitats=JSON.stringify(Object.fromEntries(Object.keys(faunaProfiles).map(s=>[s,habitat.filter(h=>h.species===s).length])))
  root.dataset.faunaHabitatSamples=JSON.stringify([...new Set(habitat.map(h=>h.group))].map(g=>{const same=habitat.filter(h=>h.group===g),h=same[0];return {species:h.species,x:h.cx,y:h.cy,count:same.length,region:getRegionAt(h.cx,h.cy)}}))
  const plan=planAvianFlights(W,H)
  for(const b of plan){const model=farBirdModel(b.index,b.species);model.root.scale.setScalar(b.size);birdGroup.add(model.root);birds.push({...b,model,far:model})}
  root.dataset.avianHabitats=JSON.stringify(avianHabitats.map(h=>({...h,region:getRegionAt(h.cx,h.cy)})))
 }
 const groveFrustum=new THREE.Frustum(),groveProjection=new THREE.Matrix4(),cloudFrustum=new THREE.Frustum(),cloudProjection=new THREE.Matrix4();
 const animalBasis=new THREE.Matrix4(),animalUp=new THREE.Vector3(),animalForward=new THREE.Vector3(),animalRight=new THREE.Vector3();
 /** Ground-oriented body pose: sample real mapped relief over the animal's
  * footprint. The skinned local sole contact remains independent. Clamp
  * slopes so grazing poses do not lean unrealistically on sharp relief. */
 function alignAnimal(root:THREE.Object3D,x:number,y:number,yaw:number,height:number){
    const step=THREE.MathUtils.clamp(height*.55,.045,.15),dx=step/W,dz=step/H;
    const sx=(elevation(x+dx,y)-elevation(x-dx,y))/(2*step),sz=(elevation(x,y+dz)-elevation(x,y-dz))/(2*step);
    animalUp.set(-sx,1,-sz).normalize();const tilt=Math.acos(THREE.MathUtils.clamp(animalUp.y,-1,1));
    if(tilt>.24){const horizontal=Math.hypot(animalUp.x,animalUp.z)||1;animalUp.set(animalUp.x/horizontal*Math.sin(.24),Math.cos(.24),animalUp.z/horizontal*Math.sin(.24))}
    animalForward.set(Math.sin(yaw),0,Math.cos(yaw));animalForward.addScaledVector(animalUp,-animalForward.dot(animalUp)).normalize();
    animalRight.crossVectors(animalUp,animalForward).normalize();animalBasis.makeBasis(animalRight,animalUp,animalForward);root.quaternion.setFromRotationMatrix(animalBasis);
    return Math.acos(THREE.MathUtils.clamp(animalUp.y,-1,1));
 }
 function updateLife(t:number){
    const active=mode==='3d';detailBudget=2;faunaShadows.begin(active&&camera.zoom>=5.4&&quality!=='low')
    shipGroup.visible=active&&layerStates.ships!==false
    birdGroup.visible=active&&layerStates.birds!==false&&camera.zoom>=1.75
    herdGroup.visible=active&&layerStates.wildlife!==false&&camera.zoom>=2.05
    const v=currentView(),limX=.65/camera.zoom+.05,limY=.75/camera.zoom+.05
    if(terrainTiles&&active)root.dataset.fineTerrainTiles=String(terrainTiles.update(v,quality));else root.dataset.fineTerrainTiles='0';const terrainCache=String(terrainTiles?.cachedFineTiles??0),terrainEvictions=String(terrainTiles?.evictedFineTiles??0);if(root.dataset.fineTerrainCached!==terrainCache)root.dataset.fineTerrainCached=terrainCache;if(root.dataset.fineTerrainEvictions!==terrainEvictions)root.dataset.fineTerrainEvictions=terrainEvictions
    if(boundaries){const opacity=boundaries.setZoom(v.zoom,active&&layerStates.borders!==false);strategy?.setBoundaryProjection(boundaries.projection,opacity);root.dataset.boundaryProjection=opacity.toFixed(3)}
    root.dataset.fineWaterTiles=String(active&&strategy?strategy.waterTiles.update(v,quality):0);const waterCache=String(strategy?.waterTiles.cachedFineTiles??0),waterEvictions=String(strategy?.waterTiles.evictedFineTiles??0);if(root.dataset.fineWaterCached!==waterCache)root.dataset.fineWaterCached=waterCache;if(root.dataset.fineWaterEvictions!==waterEvictions)root.dataset.fineWaterEvictions=waterEvictions;root.dataset.waterReflection=active&&strategy&&quality!=='low'?'heightfield-and-clouds':'simple-sky'
    if(honarHarbors){root.dataset.honarPiers=String(honarHarbors.update(v,active&&layerStates.terrain!==false&&layerStates.labels!==false));root.dataset.honarPierWalks=String(honarHarbors.visibleWalks);root.dataset.revirriumPiers=String(honarHarbors.visibleRevirriumPiers);root.dataset.revirriumPierWalks=String(honarHarbors.visibleRevirriumWalks)}
    if(districts){const d=districts.update(v,active&&layerStates.terrain!==false&&layerStates.labels!==false,lighting.state.sky);root.dataset.districtBuildings=String(d.total);root.dataset.visibleDistricts=String(d.active);root.dataset.districtLights=String(d.lit);root.dataset.districtLanes=String(d.lanes);root.dataset.districtStalls=String(d.stalls);root.dataset.districtRoofNormals=districts.roofNormalsOutward?'outward':'invalid';root.dataset.districtModuleBuildings=String(d.modules);root.dataset.districtModuleTriangles=String(d.moduleTriangles);root.dataset.districtVariantBuildings=String(d.variants);root.dataset.warmDistrictModules=String(d.warmModules);root.dataset.civicDistrictModules=String(d.civicModules);root.dataset.districtRoadLinks=String(d.links);root.dataset.districtGroundPatches=String(d.groundPatches);root.dataset.districtGroundTriangles=String(d.groundTriangles);root.dataset.districtPropWells=String(d.propWells);root.dataset.districtPropYards=String(d.propYards);root.dataset.districtPropStorage=String(d.propStorage);root.dataset.districtPropInstances=String(d.propInstances);root.dataset.districtFootprintRejected=String(d.footprintRejected);root.dataset.districtPathRejected=String(d.pathRejected);root.dataset.districtFootings=String(d.footings);root.dataset.districtFootingTriangles=String(d.footingTriangles);root.dataset.districtFootingSamples=String(d.footingSamples);root.dataset.districtFootingGap=String(d.footingGap);root.dataset.districtDoorLanes=String(d.doorLanes)}
    bridges?.update(v,active&&layerStates.terrain!==false&&layerStates.roads!==false);vigervalCauseway?.update(v,active&&layerStates.terrain!==false&&layerStates.roads!==false)
    if(farmland){farmland.group.visible=active&&layerStates.terrain!==false&&v.zoom>=2.1;root.dataset.visibleFields=String(farmland.group.visible?farmland.count:0);root.dataset.closeCropLeaves=String(farmland.update(v,t,farmland.group.visible,quality));root.dataset.cropSample=JSON.stringify(farmland.detailSample)}
    if(bridges)root.dataset.visibleBridges=String(bridges.world.visible?bridges.world.children.filter(b=>b.visible).length:0)
    if(caravans){root.dataset.visibleCaravans=String(caravans.update(t,v,active&&layerStates.caravans!==false&&layerStates.roads!==false&&layerStates.terrain!==false,quality!=='low'));root.dataset.caravanSample=caravans.getSample();root.dataset.riggedCaravans=String(caravans.getRigCount());root.dataset.caravanTraceError=caravans.getTraceError().toFixed(5);const w=caravans.getWagonStats();root.dataset.wagonSourceMeshes=String(w.sourceMeshes);root.dataset.wagonBatchMeshes=String(w.batchMeshes);root.dataset.wagonTriangles=String(w.triangles);root.dataset.wagonTemplates=String(w.templates)}
    let treeFrustum:THREE.Frustum|undefined;let treeStamp='';if(active&&v.zoom>=7.1){camera.updateMatrixWorld();groveFrustum.setFromProjectionMatrix(groveProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));treeFrustum=groveFrustum;treeStamp=[Math.round(v.x*6500),Math.round(v.y*6500),Math.round(v.zoom*80),Math.round(controls.getPolarAngle()*850),Math.round(controls.getAzimuthalAngle()*850),Math.round(controls.target.y*85),width(),height()].join(':')}
    let cloudView:THREE.Frustum|undefined;if(active&&layerStates.terrain!==false&&layerStates.mist!==false){camera.updateMatrixWorld();cloudFrustum.setFromProjectionMatrix(cloudProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));cloudView=cloudFrustum}
    const forest=ecology?.update(t,v,active,layerStates.vegetation!==false,layerStates.terrain!==false&&layerStates.mist!==false,lighting.state,quality==='low'?.50:quality==='balanced'?.76:1,treeFrustum,treeStamp,cloudView);if(forest)strategy?.setCloudBanks(forest.cloudBanks,forest.cloudShapes);root.dataset.visibleClouds=String(forest?.cloudDraws??0);root.dataset.cloudShadowBanks=String(forest?.cloudBanks.length??0);root.dataset.cloudMaxOpacity=(forest?.cloudMaxOpacity??0).toFixed(3);root.dataset.cloudSample=JSON.stringify(forest?.cloudSample??[]);root.dataset.honarPalms=String(forest?.desert.palms??0);root.dataset.honarCacti=String(forest?.desert.cacti??0);root.dataset.honarScrub=String(forest?.desert.scrub??0);root.dataset.oasisPalms=String(forest?.desert.oasisPalms??0);root.dataset.oasisReeds=String(forest?.desert.oasisReeds??0);root.dataset.nearTrees=String(forest?.nearTrees??0);root.dataset.branchedTrees=String(forest?.branchedTrees??0);root.dataset.groundPlants=String(forest?.groundPlants??0);root.dataset.detailedShrubs=String(forest?.detailedShrubs??0);root.dataset.mediumShrubs=String(forest?.mediumShrubs??0);root.dataset.regionalMicroflora=String(forest?.regionalMicroflora??0);root.dataset.scannedTrees=String(forest?.scannedTrees??0);root.dataset.broadleafTrees=String(forest?.broadleafTrees??0);root.dataset.mediumPines=String(forest?.mediumPines??0);root.dataset.mediumBroadleaf=String(forest?.mediumBroadleaf??0);root.dataset.mediumProxyBroadleaf=String(forest?.mediumProxyBroadleaf??0);root.dataset.scannedRocks=String(forest?.scannedRocks??0);root.dataset.scannedCliffs=String(forest?.scannedCliffs??0);root.dataset.coldRocks=String(forest?.coldRocks??0);root.dataset.rockContactMaxGap=String(forest?.rockContactMaxGap??0);root.dataset.rockContactSamples=String(forest?.rockContactSamples??0);root.dataset.culledTrees=String(forest?.culledTrees??0);root.dataset.deadTrees=String(forest?.deadTrees??0);root.dataset.treeShadowCasters=String(forest?.shadowCasters??0);root.dataset.mediterraneanVisible=String(forest?.mediterraneanVisible??0);root.dataset.mediterraneanNear=String(forest?.mediterraneanNear??0);root.dataset.winterFirVisible=String(forest?.winterFirVisible??0);root.dataset.winterFirNear=String(forest?.winterFirNear??0);root.dataset.alpineFirVisible=String(forest?.alpineFirVisible??0);root.dataset.alpineFirNear=String(forest?.alpineFirNear??0);root.dataset.helziverFirVisible=String(forest?.helziverFirVisible??0);root.dataset.helziverFirNear=String(forest?.helziverFirNear??0);root.dataset.snowScannedTrees=String(forest?.snowScannedTrees??0);root.dataset.strataVisible=String(forest?.strataVisible??0);root.dataset.strataTriangles=String(forest?.strataTriangles??0)
    const localWeather=weather.update({t,active:active&&layerStates.weather&&!!strategy,zoom:v.zoom,x:worldX(v.x),z:worldZ(v.y),height:elevation(v.x,v.y),climate:strategy?.climate(v.x,v.y)??{cold:0,ash:0,dry:0},region:v.region??'plains',quality,tint:lighting.state.tint,pixelRatio:renderer.getPixelRatio(),light:undefined});root.dataset.weather=localWeather.kind;root.dataset.weatherParticles=String(localWeather.count);root.dataset.weatherProfile=localWeather.profile
    let shipMaxScale=0,shipMinScale=Infinity,shipMaxWaterError=0,shipSample:number[]=[]
    if(shipGroup.visible)for(const s of ships){const a=t*s.speed+s.phase,x=s.cx+Math.cos(a)*s.rx,y=s.cy+Math.sin(a)*s.ry
       const visible=land(x,y)===false&&Math.abs(x-v.x)<limX&&Math.abs(y-v.y)<limY;chooseLOD(s,camera.zoom>=2.05,visible,shipGroup,()=>shipModel(s.index));if(!visible)continue
       // The strategic silhouette remains readable at world scale, but at
       // harbor close-ups a cargo vessel no longer dwarfs an entire city.
       const scale=s.size*THREE.MathUtils.lerp(1,.36,THREE.MathUtils.smoothstep(camera.zoom,4.2,18.5));s.model.root.scale.setScalar(scale)
       const kind=s.index%4,heading=Math.atan2(-Math.sin(a)*s.rx*W,Math.cos(a)*s.ry*H),waves=layerStates.water!==false
       const sea=(xx:number,yy:number)=>strategy?.waterSurface(xx,yy,t,waves)??-.09
       const center=sea(x,y),stretch=scale*.36,beam=scale*.18,alongX=Math.sin(heading),alongZ=Math.cos(heading)
       const pitch=Math.atan2(sea(x+alongX*stretch/W,y+alongZ*stretch/H)-sea(x-alongX*stretch/W,y-alongZ*stretch/H),stretch*2)
       const roll=Math.atan2(sea(x+alongZ*beam/W,y-alongX*beam/H)-sea(x-alongZ*beam/W,y+alongX*beam/H),beam*2)
       const draft=(kind===0?.032:kind===2?.055:.045)*scale
       s.model.root.userData.atlasLifeId=['longship','cog','carrack','ketch'][kind];s.model.root.position.set(worldX(x),center+draft,worldZ(y));s.model.root.rotation.set(THREE.MathUtils.clamp(-pitch,-.09,.09),heading,THREE.MathUtils.clamp(roll,-.12,.12),'YXZ')
       shipMaxScale=Math.max(shipMaxScale,scale);shipMinScale=Math.min(shipMinScale,scale);shipMaxWaterError=Math.max(shipMaxWaterError,Math.abs(s.model.root.position.y-draft-center));if(!shipSample.length)shipSample=[x,y,center,s.model.root.position.y,scale]
       s.model.sails.forEach((a,i)=>a.rotation.y=.10*Math.sin(t*1.17+s.phase+i));updateWake(s.model.wake,t,s.phase,lighting.state.water,s.model.root,center);s.model.animate?.(t,s.phase)
    }
    root.dataset.shipScaleMax=shipMaxScale.toFixed(4);root.dataset.shipScaleMin=(Number.isFinite(shipMinScale)?shipMinScale:0).toFixed(4);root.dataset.shipWaterlineError=shipMaxWaterError.toFixed(5);root.dataset.shipWaterSample=JSON.stringify(shipSample.map(x=>Number(x.toFixed(5))))
    root.dataset.visibleWakes=String(shipGroup.visible?ships.filter(s=>s.model.root.visible).length:0)
    let riggedCount=0,restingCount=0,riggedMaxHeight=0,riggedMaxGroundError=0,terrainTiltMax=0,terrainTiltCount=0;const gaitCounts={walk:0,trot:0,canter:0,run:0,rest:0},visibleSpecies:Record<string,number>={};let gaitMin=Infinity,gaitMax=0,stationaryFauna=0;const samples:{id:string;species:string;activity:number;position:number[];clip:string}[]=[]
    if(herdGroup.visible)for(const h of herds){
       const pose=wildlifePose(h,t,W,H),{activity,travel,x,y,heading}=pose
       const visible=land(x,y)&&!strategy?.clearSurface(x,y)&&Math.abs(x-v.x)<limX&&Math.abs(y-v.y)<limY,close=camera.zoom>=(quality==='low'?5.5:3.0)
       if(close&&visible&&!faunaReady(h.species,'map')&&!faunaFailed(h.species,'map'))void preloadFauna(h.species,'map')
       const wanted=close&&faunaReady(h.species,'map')&&riggedCount<(quality==='low'?10:18)
       chooseLOD(h,wanted,visible,herdGroup,()=>createRiggedFauna(h.species,h.index,'map')??faunaMapFallback(h.species,h.index));if(!visible)continue
       visibleSpecies[h.species]=(visibleSpecies[h.species]??0)+1
       const rigged=Boolean(h.model.root.userData.riggedFauna),gait=wildlifeGait(h.species,reducedMotion.matches?0:pose.relative,h.index)
       h.model.root.userData.atlasLifeId=h.species==='stag'?'deer':h.species;h.model.root.position.set(worldX(x),elevation(x,y)+(rigged?.013:.009),worldZ(y));
       if(rigged){const tilt=alignAnimal(h.model.root,x,y,(heading),faunaProfiles[h.species].height*h.size);terrainTiltMax=Math.max(terrainTiltMax,tilt);terrainTiltCount++;faunaShadows.animal(x,y,heading,h.size)}
       else h.model.root.rotation.set(0,heading,0)
       if(rigged&&'setClip' in h.model){
        const height=faunaProfiles[h.species].height*h.size,still=gait.still;h.model.animate(t,h.phase,gait.clip,gait.rate);riggedCount++;riggedMaxHeight=Math.max(riggedMaxHeight,height);riggedMaxGroundError=Math.max(riggedMaxGroundError,Math.abs(h.model.root.userData.groundError??0));if(still)restingCount++
        const actual=String(h.model.root.userData.mapGait??gait.clip),actualPace=Number(h.model.root.userData.mapPace??gait.rate);gaitCounts[actual==='walk'||actual==='trot'||actual==='canter'||actual==='run'?actual:'rest']++;gaitMin=Math.min(gaitMin,actualPace);gaitMax=Math.max(gaitMax,actualPace)
        if(activity<.0001){stationaryFauna++;samples.push({id:h.species+':'+h.group+':'+h.index,species:h.species,activity,position:[x,y],clip:actual})}
       }else animateFallbackFauna(h.model,h.species,h.index,t,gait.clip,reducedMotion.matches?0:pose.relative)
    }
    root.dataset.visibleFaunaSpecies=JSON.stringify(visibleSpecies);root.dataset.riggedFauna=String(riggedCount);root.dataset.restingFauna=String(restingCount);root.dataset.maxFaunaHeight=riggedMaxHeight.toFixed(4);root.dataset.maxFaunaGroundError=riggedMaxGroundError.toFixed(4);root.dataset.faunaTerrainTilt=terrainTiltMax.toFixed(5);root.dataset.faunaTerrainAligned=String(terrainTiltCount);root.dataset.mapGaits=JSON.stringify(gaitCounts);root.dataset.gaitMin=Number.isFinite(gaitMin)?gaitMin.toFixed(3):'0';root.dataset.gaitMax=gaitMax.toFixed(3);root.dataset.stationaryFauna=String(stationaryFauna);root.dataset.stationaryFaunaSample=JSON.stringify(samples)
    let riggedBirds=0,bankLeft=0,bankRight=0,clearanceMin=Infinity,pitchMax=0,birdScaleMin=Infinity,birdScaleMax=0;const flightSamples:{id:number;species:string;direction:number;x:number;y:number;height:number;bank:number;pitch:number;turn:number;clearance:number;clip:string;scaleFactor:number}[]=[]
    if(birdGroup.visible)for(const b of birds){
       const pose=flightPose(b,t,{width:W,height:H,elevation}),{x,y}=pose,visible=Math.abs(x-v.x)<limX&&Math.abs(y-v.y)<limY
       const close=camera.zoom>=(quality==='low'?6:3.8)
       if(close&&visible&&!faunaReady(b.species,'map')&&!faunaFailed(b.species,'map'))void preloadFauna(b.species,'map')
       if(b.detail&&!b.detail.root.userData.riggedFauna&&faunaReady(b.species,'map')){b.detail.root.removeFromParent();b.detail=undefined}
       chooseLOD(b,close&&(faunaReady(b.species,'map')||faunaFailed(b.species,'map')),visible,birdGroup,()=>createRiggedFauna(b.species,b.index,'map')??birdModel(b.index,b.species));if(!visible)continue
       const scaleFactor=birdScaleFactor(camera.zoom,b.species);b.model.root.scale.setScalar(b.size*scaleFactor*(b.model.root.userData.atlasScale??1));birdScaleMin=Math.min(birdScaleMin,scaleFactor);birdScaleMax=Math.max(birdScaleMax,scaleFactor)
       b.model.root.userData.atlasLifeId=b.species;b.model.root.position.set(worldX(x),pose.height,worldZ(y));b.model.root.rotation.set(pose.pitch,pose.yaw,pose.bank,'YXZ')
       if('setClip' in b.model){const soaring=Math.sin(t*.64+b.phase+b.index*.27)>(b.species==='hawk'?-.54:b.species==='gull'?-.18:.34),clip=soaring?'glide':'fly';b.model.animate(t,b.phase,clip);faunaShadows.bird(x,y,pose.yaw,pose.clearance,b.size*scaleFactor,lighting.state.sun);riggedBirds++
        if(pose.bank<-.025)bankLeft++;if(pose.bank>.025)bankRight++;clearanceMin=Math.min(clearanceMin,pose.clearance);pitchMax=Math.max(pitchMax,Math.abs(pose.pitch))
        if(flightSamples.length<12)flightSamples.push({id:b.index,species:b.species,direction:b.direction,x,y,height:pose.height,bank:pose.bank,pitch:pose.pitch,turn:pose.turn,clearance:pose.clearance,clip,scaleFactor})
       }
       else{const f=Math.sin(t*5.4+b.offsetX*180+b.phase)*.60;b.model.left.rotation.z=f;b.model.right.rotation.z=-f;b.model.animate?.(t,b.phase)}
    }
    root.dataset.birdScaleMin=Number.isFinite(birdScaleMin)?birdScaleMin.toFixed(4):'0';root.dataset.birdScaleMax=birdScaleMax.toFixed(4);root.dataset.riggedBirds=String(riggedBirds);root.dataset.birdBankLeft=String(bankLeft);root.dataset.birdBankRight=String(bankRight);root.dataset.birdClearanceMin=Number.isFinite(clearanceMin)?clearanceMin.toFixed(4):'0';root.dataset.birdPitchMax=pitchMax.toFixed(4);root.dataset.birdFlightSamples=JSON.stringify(flightSamples);root.dataset.faunaShadows=String(faunaShadows.end())
 }
 // Direction toward the nearby source road, measured in registered raster
 // coordinates (not a new route). Laiti's one-sided road lies SW at ~230
 // degrees, Kollos's nearest approach at ~119; neither is a through-road
 // on both sides of the authored landmark anchor.
 const highlandRoadFacing:Record<string,number>={'psd-144':0,'psd-151':44,'psd-177':0,'psd-149':230,'psd-167':119}
 const terrainApproachIds=new Set(['psd-149','psd-167']),mapApronGeometries=new Set<THREE.BufferGeometry>()
 function fitLandmarkApron(model:THREE.Group,id:string){
   if(!strategy||mode!=='3d'||!model.visible||!terrainApproachIds.has(id)||model.userData.mapApronFitted)return
   model.updateMatrixWorld(true)
   let vertices=0,maxGap=0,maxCorrection=0
   const v=new THREE.Vector3()
   model.traverse(o=>{
     if(!(o instanceof THREE.Mesh)||o.userData.terrainApron!==true)return
     // The native studio/GLB template is immutable; modify this map instance
     // alone. Subdivided ribbons adapt to the same sampled terrain the
     // renderer uses. Retain the central threshold to protect open arches.
     const geom=o.geometry.clone(),pos=geom.getAttribute('position'),sy=model.scale.y
     for(let i=0;i<pos.count;i++){
       const x=pos.getX(i),ly=pos.getY(i),z=pos.getZ(i)
       v.set(x,ly,z).applyMatrix4(o.matrixWorld)
       const nx=v.x/W+.5,ny=v.z/H+.5,ground=elevation(nx,ny)
       const roadNearby=1-THREE.MathUtils.smoothstep(strategy!.roadDistance(nx,ny),.025,.14)
       // Existing terrain roads are raised .031; merge a thin stone apron
       // with that surface without sinking it or floating over bare ground.
       const base=ground+.001+roadNearby*.018;
       const weight=id==='psd-149'?THREE.MathUtils.smoothstep(z,.162,.226):THREE.MathUtils.smoothstep(Math.abs(z),.085,.159)
       const correction=(base-model.position.y)*weight/sy
       pos.setY(i,ly+correction);maxCorrection=Math.max(maxCorrection,Math.abs(correction*sy));vertices++
       if(ly<.002&&weight>.99)maxGap=Math.max(maxGap,Math.abs(model.position.y+(ly+correction)*sy-base))
     }
     pos.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere()
     o.geometry=geom;mapApronGeometries.add(geom)
   })
   model.userData.mapApronFitted=vertices>0
   model.userData.mapApronVertices=vertices
   model.userData.mapApronMaxGap=maxGap
   model.userData.mapApronCorrection=maxCorrection
 }
 /** Fit the compact Verd ruins to the actual uneven ash slope, without a
  * visible display plinth or any geometry/height changes to the source map.
  * The source model and inspector remain immutable, only its map clone is fit. */
 function fitVerdRuins(model:THREE.Group,id:string){
   if(!strategy||mode!=='3d'||!model.visible||id!=='psd-135'||model.userData.verdGroundFitted)return
   model.updateMatrixWorld(true)
   const v=new THREE.Vector3();let vertices=0,maxCorrection=0
   const base=model.position.y-.015
   model.traverse(o=>{
     if(!(o instanceof THREE.Mesh))return
     const geom=o.geometry.clone(),pos=geom.getAttribute('position'),sy=model.scale.y
     for(let i=0;i<pos.count;i++){
       const ly=pos.getY(i);v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
       const correction=elevation(v.x/W+.5,v.z/H+.5)-base
       pos.setY(i,ly+correction/sy);vertices++;maxCorrection=Math.max(maxCorrection,Math.abs(correction))
     }
     pos.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere();o.geometry=geom;mapApronGeometries.add(geom)
   })
   model.userData.verdGroundFitted=vertices>0;model.userData.verdGroundVertices=vertices;model.userData.verdGroundCorrection=maxCorrection
 }
 function fitRifusPieces(model:THREE.Group,id:string){
   if(!strategy||mode!=='3d'||!model.visible||id!=='psd-134'||model.userData.rifusGroundFitted)return
   const ruins=model.getObjectByName('rifus-hillside-ruins');if(!ruins)return
   model.updateMatrixWorld(true);let vertices=0,pieces=0,gap=0;const sy=model.scale.y,v=new THREE.Vector3()
   for(const piece of ruins.children){
     const box=new THREE.Box3().setFromObject(piece,true)
     let top=-Infinity
     for(let row=0;row<=5;row++)for(let col=0;col<=5;col++){const x=THREE.MathUtils.lerp(box.min.x,box.max.x,col/5),z=THREE.MathUtils.lerp(box.min.z,box.max.z,row/5);top=Math.max(top,elevation(x/W+.5,z/H+.5))}
     piece.position.y+=(top-model.position.y)/sy;piece.updateMatrixWorld(true);pieces++
     piece.traverse(o=>{
       if(!(o instanceof THREE.Mesh))return
       const geom=o.geometry.clone(),pos=geom.getAttribute('position')
       for(let i=0;i<pos.count;i++){
         const ly=pos.getY(i);if(ly>.055)continue
         v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
         const ground=elevation(v.x/W+.5,v.z/H+.5),blend=1-THREE.MathUtils.smoothstep(ly,.003,.055)
         const delta=(ground-top)*blend/sy;pos.setY(i,ly+delta);vertices++
         if(ly<=.003)gap=Math.max(gap,Math.abs(v.y+delta*sy-(ground+ly*sy)))
       }
       pos.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere();o.geometry=geom;mapApronGeometries.add(geom)
     })
   }
   model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model,true);model.userData.atlasLift=bounds.max.y-model.position.y+.085
   model.userData.rifusGroundFitted=pieces>0;model.userData.rifusPieces=pieces;model.userData.rifusFoundationVertices=vertices;model.userData.rifusSupportGap=gap
 }
 function fitEskopMill(model:THREE.Group,id:string){
   if(!strategy||mode!=='3d'||!model.visible||id!=='psd-133'||model.userData.eskopGroundFitted)return
   const mill=model.getObjectByName('eskop-bank-mill'),mount=model.getObjectByName('eskop-wheel-mount')
   if(!mill||!mount)return
   const sx=model.scale.x,sz=model.scale.z,sy=model.scale.y
   const sample=(x:number,z:number)=>elevation((model.position.x+x*sx)/W+.5,(model.position.z+z*sz)/H+.5)
   const mx=mill.position.x,mz=mill.position.z
   let top=sample(mx,mz)
   for(const dx of [-.094,0,.094])for(const dz of [-.08,0,.08])top=Math.max(top,sample(mx+dx,mz+dz))
   top+=.013
   mill.position.y=(top-model.position.y)/sy
   // River is rendered 0.025 above the registered terrain. Immerse only
   // the lower paddles, and leave the actual bank and road geometry intact.
   const wheelWater=sample(mx+mount.position.x,mz+mount.position.z)+.025
   mount.position.y=(wheelWater+(.131*sy)-.020-top)/sy
   model.updateMatrixWorld(true);const wheel=model.getObjectByName('atlas-water-wheel');const bounds=wheel?new THREE.Box3().setFromObject(wheel,true):null
   model.userData.eskopGroundFitted=true;model.userData.eskopMillTop=top;model.userData.eskopWheelWater=wheelWater;model.userData.eskopWheelDepth=bounds?wheelWater-bounds.min.y:0
 }
 function alignHarbor(model:THREE.Group,m:AtlasMarker){
   if(m.id==='psd-163'&&!model.userData.harborAligned){model.rotation.y=THREE.MathUtils.degToRad(yanteymHarborBearing);model.userData.harborAligned=true;return}
   if(highlandRoadFacing[m.id]!==undefined&&!model.userData.harborAligned){model.rotation.y=THREE.MathUtils.degToRad(highlandRoadFacing[m.id]);model.userData.harborAligned=true;return}
   if(!mapData||!model.userData.harborFacing||model.userData.harborAligned)return
   // Coast-aware orientation, preserving the exact geographic anchor.
   let best=Infinity,bestAngle=0
   for(let k=0;k<48;k++){const a=k*2*Math.PI/48;for(let r=.18;r<3;r+=.20){const x=m.x+Math.sin(a)*r/W,y=m.y+Math.cos(a)*r/H;if(!land(x,y)&&r<best){best=r;bestAngle=a;break}}}
   model.rotation.y=bestAngle;model.userData.harborAligned=true
 }
 function layoutMarkers(){
   camera.updateMatrixWorld();
   const w=width(),h=height(),zoom=camera.zoom,detailZoom=mode==='2d'?flatDetailZoom(zoom,controls.maxZoom):zoom
   const candidates:{e:MarkerElement;x:number;y:number;priority:number}[]=[]
   let groundedCorrections=0,waterAnchored=0,activeCathedral=0,activeArkheit=0,activeSeismit=0,activeMetronus=0,activeFer=0,activeAsaliy=0,activeKarve=0
   for(const e of markerRecords.values()){
     const m=e.data,k=m.kind??'',visual=(cityKind(k)||sourceRegisteredModels.has(m.id))?settlementAnchor(m.x,m.y,m.id):{x:m.x,y:m.y};let y=mode==='3d'?elevation(visual.x,visual.y):0
     const show=markerVisible(m,detailZoom,layerStates,mode)||e.button.dataset.tour==='true'||e.button.dataset.selected==='true'
     if(m.id==='author-export-36'&&strategy&&e.model&&!e.model.userData.passRegistered){const prior=e.model;const next=yandenPassModel();next.userData.atlasId=m.id;disposeModel(prior);e.model=next;worldObjects.add(next)}
     if(m.id==='psd-131'&&e.model){
       if(strategy&&!vigervalPlatform){vigervalPlatformXY=visual;vigervalPlatform=createVigervalPlatform(visual.x,visual.y,W,H,elevation,land,e.model.scale.x,strategy.material.uniforms.materialGranite.value as THREE.Texture);worldObjects.add(vigervalPlatform.group)}
       if(vigervalPlatform){vigervalPlatform.group.visible=mode==='3d'&&show&&zoom>=1.38;y=mode==='3d'?vigervalPlatform.top-.015:0;root.dataset.vigervalPlatformHeight=vigervalPlatform.top.toFixed(3);root.dataset.vigervalPlatformTriangles=String(mode==='3d'&&vigervalPlatform.group.visible?vigervalPlatform.triangles:0);root.dataset.vigervalMasonryDepth=String(vigervalPlatform.masonryDepth);root.dataset.vigervalCausewayButtresses=String(mode==='3d'&&vigervalPlatform.group.visible?vigervalPlatform.causewayButtresses:0)}
       const close=mode==='3d'&&quality!=='low'&&zoom>=16&&show&&Math.hypot(worldX(visual.x)-controls.target.x,worldZ(visual.y)-controls.target.z)<5;
       if(close&&!vigervalCathedralReady()&&!vigervalCathedralFailed())void preloadVigervalCathedral();
       const authored=close&&vigervalCathedralReady();
       if(authored!==!!e.model.userData.signatureCathedral){
        const prior=e.model;const next=settlementModel(m.kind??'city',m.id,authored);const factor=m.kind==='capital'?1.48:m.kind==='city'?1.34:1.24;
        next.scale.multiplyScalar(factor);next.userData.atlasLift=(Number(next.userData.atlasLift)||.6)*factor;next.userData.atlasId=m.id;next.position.copy(prior.position);next.rotation.copy(prior.rotation);
        next.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=o.receiveShadow=true}});if(e.contact){settlementContacts.remove(e.contact);e.contact=undefined}disposeModel(prior);e.model=next;worldObjects.add(next)
       }if(authored)activeCathedral=1
     }
     if(m.id==='psd-137'&&e.model){
       const close=mode==='3d'&&quality!=='low'&&zoom>=16&&show&&Math.hypot(worldX(visual.x)-controls.target.x,worldZ(visual.y)-controls.target.z)<5;
       if(close&&!arkheitGateReady()&&!arkheitGateFailed())void preloadArkheitGate();
       const authored=close&&arkheitGateReady();
       if(authored!==!!e.model.userData.signatureArkheitGate){
        const prior=e.model,next=settlementModel(m.kind??'capital',m.id,authored),factor=m.kind==='capital'?1.48:1.34;
        next.scale.multiplyScalar(factor);next.userData.atlasLift=(Number(next.userData.atlasLift)||.6)*factor;next.userData.atlasId=m.id;next.position.copy(prior.position);next.rotation.copy(prior.rotation);next.userData.harborAligned=prior.userData.harborAligned;
        next.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true});if(e.contact){settlementContacts.remove(e.contact);e.contact=undefined}disposeModel(prior);e.model=next;worldObjects.add(next)
       }if(authored)activeArkheit=1
     }
     if(m.id==='psd-141'&&e.model){
       const close=mode==='3d'&&quality!=='low'&&zoom>=16&&show&&Math.hypot(worldX(visual.x)-controls.target.x,worldZ(visual.y)-controls.target.z)<5;
       if(close&&!seismitHallReady()&&!seismitHallFailed())void preloadSeismitHall();
       const authored=close&&seismitHallReady();
       if(authored!==!!e.model.userData.signatureSeismitHall){
        const prior=e.model,next=settlementModel(m.kind??'capital',m.id,authored),factor=m.kind==='capital'?1.48:1.34;
        next.scale.multiplyScalar(factor);next.userData.atlasLift=(Number(next.userData.atlasLift)||.6)*factor;next.userData.atlasId=m.id;next.position.copy(prior.position);next.rotation.copy(prior.rotation);next.userData.harborAligned=prior.userData.harborAligned;
        next.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true});if(e.contact){settlementContacts.remove(e.contact);e.contact=undefined}disposeModel(prior);e.model=next;worldObjects.add(next)
       }if(authored)activeSeismit=1
     }
     if(m.id==='psd-181'&&e.model){
       const close=mode==='3d'&&quality!=='low'&&zoom>=16&&show&&Math.hypot(worldX(visual.x)-controls.target.x,worldZ(visual.y)-controls.target.z)<5;
       if(close&&!metronusPalaceReady()&&!metronusPalaceFailed())void preloadMetronusPalace();
       const authored=close&&metronusPalaceReady();
       if(authored!==!!e.model.userData.signatureMetronusPalace){
        const prior=e.model,next=settlementModel(m.kind??'capital',m.id,authored),factor=m.kind==='capital'?1.48:1.34;
        next.scale.multiplyScalar(factor);next.userData.atlasLift=(Number(next.userData.atlasLift)||.6)*factor;next.userData.atlasId=m.id;next.position.copy(prior.position);next.rotation.copy(prior.rotation);next.userData.harborAligned=prior.userData.harborAligned;
        next.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true});if(e.contact){settlementContacts.remove(e.contact);e.contact=undefined}disposeModel(prior);e.model=next;worldObjects.add(next)
       }if(authored)activeMetronus=1
     }
     if(m.id==='psd-146'&&e.model){
       const close=mode==='3d'&&quality!=='low'&&zoom>=16&&show&&Math.hypot(worldX(visual.x)-controls.target.x,worldZ(visual.y)-controls.target.z)<5;
       if(close&&!ferKeepReady()&&!ferKeepFailed())void preloadFerKeep();
       const authored=close&&ferKeepReady();
       if(authored!==!!e.model.userData.signatureFerKeep){
        const prior=e.model,next=settlementModel(m.kind??'capital',m.id,authored),factor=m.kind==='capital'?1.48:1.34;
        next.scale.multiplyScalar(factor);next.userData.atlasLift=(Number(next.userData.atlasLift)||.6)*factor;next.userData.atlasId=m.id;next.position.copy(prior.position);next.rotation.copy(prior.rotation);next.userData.harborAligned=prior.userData.harborAligned;
        next.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true});if(e.contact){settlementContacts.remove(e.contact);e.contact=undefined}disposeModel(prior);e.model=next;worldObjects.add(next)
       }if(authored)activeFer=1
     }
     if(m.id==='psd-145'&&e.model){
       const close=mode==='3d'&&quality!=='low'&&zoom>=16&&show&&Math.hypot(worldX(visual.x)-controls.target.x,worldZ(visual.y)-controls.target.z)<5;
       if(close&&!asaliyHallReady()&&!asaliyHallFailed())void preloadAsaliyHall();
       const authored=close&&asaliyHallReady();
       if(authored!==!!e.model.userData.signatureAsaliyHall){
        const prior=e.model,next=settlementModel(m.kind??'capital',m.id,authored),factor=m.kind==='capital'?1.48:1.34;
        next.scale.multiplyScalar(factor);next.userData.atlasLift=(Number(next.userData.atlasLift)||.6)*factor;next.userData.atlasId=m.id;next.position.copy(prior.position);next.rotation.copy(prior.rotation);next.userData.harborAligned=prior.userData.harborAligned;
        next.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true});if(e.contact){settlementContacts.remove(e.contact);e.contact=undefined}disposeModel(prior);e.model=next;worldObjects.add(next)
       }if(authored)activeAsaliy=1
     }
     if(m.id==='psd-173'&&e.model){
       const close=mode==='3d'&&quality!=='low'&&zoom>=16&&show&&Math.hypot(worldX(visual.x)-controls.target.x,worldZ(visual.y)-controls.target.z)<5;
       if(close&&!karveHallReady()&&!karveHallFailed())void preloadKarveHall();
       const authored=close&&karveHallReady();
       if(authored!==!!e.model.userData.signatureKarveHall){
        const prior=e.model,next=settlementModel(m.kind??'capital',m.id,authored),factor=m.kind==='capital'?1.48:1.34;
        next.scale.multiplyScalar(factor);next.userData.atlasLift=(Number(next.userData.atlasLift)||.6)*factor;next.userData.atlasId=m.id;next.position.copy(prior.position);next.rotation.copy(prior.rotation);next.userData.harborAligned=prior.userData.harborAligned;
        next.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true});if(e.contact){settlementContacts.remove(e.contact);e.contact=undefined}disposeModel(prior);e.model=next;worldObjects.add(next)
       }if(authored)activeKarve=1
     }
     if(e.model&&strategy&&nativeTownCoreRadius[m.id]){
       if(!e.terrace){e.terrace=createNativeTownTerrace(m.id,visual.x,visual.y,W,H,elevation);if(e.terrace)worldObjects.add(e.terrace.group)}
       if(e.terrace){e.terrace.group.visible=mode==='3d'&&show&&zoom>=1.38;y=mode==='3d'?e.terrace.top-.015:0;e.button.dataset.modelTerrace='native-terrain';e.button.dataset.modelTerraceTriangles=String(e.terrace.triangles);e.button.dataset.modelTerraceHeight=e.terrace.top.toFixed(5);e.button.dataset.modelTerraceMaxExposed=e.terrace.maxExposed.toFixed(5)}
     }
     if(e.model){
       const crest=e.model.userData.isHeraldry===true
       e.model.visible=mode==='3d'&&show&&(crest||zoom>=1.38)
       e.model.position.set(worldX(visual.x),y+.015,worldZ(visual.y))
       if(mode==='3d'&&m.id==='psd-137'&&e.terrace&&'districtTops' in e.terrace&&e.terrace.districtTops){fitArkheitPlacement(e.model,e.terrace.districtTops);e.button.dataset.modelNativeFit='arkheit-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5);e.button.dataset.modelDistrictLevels=JSON.stringify(e.terrace.districtTops)}
       if(mode==='3d'&&surveyedTownLayouts[m.id]&&e.terrace){fitSurveyedTown(e.model,m.id);if(e.model.userData.dryStudioDocksHidden)e.button.dataset.modelDryDocksHidden='true';e.button.dataset.modelNativeFit='surveyed-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5)}
       if(mode==='3d'&&triumvirateLayouts[m.id]&&e.terrace){fitTriumviratePlacement(e.model,m.id);e.button.dataset.modelNativeFit='triumvirate-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5)}
       if(mode==='3d'&&m.id==='psd-132'&&e.terrace&&'districtTops' in e.terrace&&e.terrace.districtTops){fitKerrotLevels(e.model,e.terrace.top,e.terrace.districtTops);e.button.dataset.modelDistrictLevels=JSON.stringify(e.terrace.districtTops);e.button.dataset.modelNativeFit='kerrot-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5);e.button.dataset.modelMapArchetype=e.model.userData.modelArchetype}
       if(mode==='3d'&&m.id==='psd-131'&&vigervalPlatform){fitVigervalPlacement(e.model);e.button.dataset.modelNativeFit='vigerval-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5)}
       if(mode==='3d'&&m.id==='psd-173'&&e.terrace){fitKarvePlacement(e.model,e.terrace.top);e.button.dataset.modelNativeFit='karve-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5)}
       if(mode==='3d'&&m.id==='psd-181'&&e.terrace){fitMetronusPlacement(e.model);e.button.dataset.modelNativeFit='metronus-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5)}
       if(mode==='3d'&&m.id==='psd-141'&&e.terrace){fitSeismitPlacement(e.model);e.button.dataset.modelNativeFit='seismit-glyph';e.button.dataset.modelScale=e.model.scale.x.toFixed(5)}
       if(mode==='3d'&&(m.id==='psd-144'||m.id==='psd-164'||m.id==='psd-180'||m.id==='psd-179'||m.id==='psd-165'||m.id==='psd-177')&&e.terrace&&'districtTops' in e.terrace&&e.terrace.districtTops){(m.id==='psd-144'?fitEmarittLevels:m.id==='psd-164'?fitRevirriumLevels:m.id==='psd-180'?fitHvellaLevels:m.id==='psd-179'?fitRizerialLevels:m.id==='psd-177'?fitHelziverLevels:fitOsgroveLevels)(e.model,e.terrace.top,e.terrace.districtTops);e.button.dataset.modelDistrictLevels=JSON.stringify(e.terrace.districtTops);e.button.dataset.modelDistrictGround='native-terraces'}
       if(mapData&&(cityKind(k)||sourceRegisteredModels.has(m.id)||terrainApproachIds.has(m.id)||m.id==='psd-172')){
         const px=e.model.position.x/W+.5,py=e.model.position.z/H+.5,grounded=land(px,py)
         if(!grounded)waterAnchored++;else if(!land(m.x,m.y))groundedCorrections++
         e.button.dataset.modelGrounded=grounded?'true':'false'
         if(m.id==='psd-131'||m.id==='psd-148'||m.id==='psd-174'||m.id==='psd-172'||m.id==='psd-159'||isSilentRuin(m.id)||nativeTownCoreRadius[m.id]){e.button.dataset.modelAnchor=JSON.stringify([visual.x,visual.y]);e.button.dataset.modelLabelAnchor=JSON.stringify([m.x,m.y]);e.button.dataset.modelSource=sourceRegisteredModels.has(m.id)?'native-glyph':'authored-label'}
       }
       if(m.id==='author-export-36'){e.model.visible=mode==='3d'&&layerStates.terrain!==false&&zoom>=1.38;e.model.scale.setScalar(1);root.dataset.yandenPassPieces=String(e.model.visible?e.model.userData.passPieces??0:0);root.dataset.yandenPassTriangles=String(e.model.visible?e.model.userData.passTriangles??0:0)}
       else if(crest){const factor=Math.min(1,2/Math.max(1,zoom));e.model.scale.setScalar(2.85*factor);e.model.rotation.y=controls.getAzimuthalAngle();e.model.userData.atlasLift=2.8*factor}
       else {alignHarbor(e.model,{...m,x:visual.x,y:visual.y});fitLandmarkApron(e.model,m.id);fitVerdRuins(e.model,m.id);fitRifusPieces(e.model,m.id);fitEskopMill(e.model,m.id);if(m.id==='psd-134'&&e.model.userData.rifusGroundFitted){e.button.dataset.modelRuinGround='native-pieces';e.button.dataset.modelRuinPieces=String(e.model.userData.rifusPieces);e.button.dataset.modelRuinFoundationVertices=String(e.model.userData.rifusFoundationVertices);e.button.dataset.modelRuinSupportGap=Number(e.model.userData.rifusSupportGap).toFixed(5)}if(m.id==='psd-133'&&e.model.userData.eskopGroundFitted){e.button.dataset.modelMillGround='native-riverbank';e.button.dataset.modelMillTop=Number(e.model.userData.eskopMillTop).toFixed(5);e.button.dataset.modelMillWater=Number(e.model.userData.eskopWheelWater).toFixed(5);e.button.dataset.modelWheelDepth=Number(e.model.userData.eskopWheelDepth).toFixed(5)}if(m.id==='psd-135'&&e.model.userData.verdGroundFitted){e.button.dataset.modelRuinGround='native-terrain';e.button.dataset.modelRuinVertices=String(e.model.userData.verdGroundVertices);e.button.dataset.modelRuinCorrection=Number(e.model.userData.verdGroundCorrection).toFixed(4)}if(terrainApproachIds.has(m.id)&&e.model.userData.mapApronFitted){e.button.dataset.modelApron='native-terrain';e.button.dataset.modelApronVertices=String(e.model.userData.mapApronVertices);e.button.dataset.modelApronMaxGap=Number(e.model.userData.mapApronMaxGap).toFixed(5);e.button.dataset.modelApronCorrection=Number(e.model.userData.mapApronCorrection).toFixed(4)}if(highlandRoadFacing[m.id]!==undefined||m.id==='psd-163')e.button.dataset.modelBearing=THREE.MathUtils.radToDeg(e.model.rotation.y).toFixed(1);if(strategy&&!e.contact&&!isSilentRuin(m.id)&&m.id!=='psd-163'&&m.id!=='psd-133'){const offset=e.model.userData.mapVisualOffset as [number,number]|undefined;e.contact=settlementContacts.create(visual.x+(offset?.[0]??0)/W,visual.y+(offset?.[1]??0)/H,e.model)}if(e.contact)e.contact.visible=e.model.visible;const wheel=e.model.getObjectByName('atlas-water-wheel');if(wheel){wheel.rotation.z=reducedMotion.matches?.18:(performance.now()-start)*.00045;if(m.id==='psd-133')e.button.dataset.modelWheelAngle=wheel.rotation.z.toFixed(4)}}
     }
     if(e.model?.visible){if(e.model.userData.bannerCount===undefined){let n=0;e.model.traverse(o=>{if(o instanceof THREE.Mesh&&(o.geometry.getAttribute('bannerBend')||o.geometry.getAttribute('nativeClothBend')))n++});e.model.userData.bannerCount=n}}e.button.dataset.model=e.model?.visible?'true':'false'
     if(!show){e.button.hidden=true;continue}
     const lift=mode==='3d'&&e.model?.visible?(typeof e.model.userData.atlasLift==='number'?e.model.userData.atlasLift:((k==='capital'||k==='fortress')?.91:.49)):.09
     const offset=e.model?.visible?e.model.userData.mapVisualOffset as [number,number]|undefined:undefined;const mapVisual=offset?{x:visual.x+offset[0]/W,y:visual.y+offset[1]/H}:visual;if(offset)e.button.dataset.modelVisualAnchor=JSON.stringify([mapVisual.x,mapVisual.y]);const anchor=mode==='2d'?glyphAnchor(m,detailZoom):offset?mapVisual:m.id==='psd-135'&&e.model?.visible?{x:visual.x-.41/W,y:visual.y+.41/H}:m.id==='psd-133'&&e.model?.visible?{x:visual.x+.42/W,y:visual.y-.03/H}:visual;viewV.set(worldX(anchor.x),(mode==='3d'?(m.id==='psd-131'||e.terrace?y:elevation(anchor.x,anchor.y)):0)+lift,worldZ(anchor.y)).project(camera)
     const x=(viewV.x+1)*w*.5,sy=(-viewV.y+1)*h*.5
     if(viewV.z<-1||viewV.z>1||x<-20||x>w+20||sy<-20||sy>h+20){e.button.hidden=true;if(e.model&&m.id!=='author-export-36')e.model.visible=false;if(e.contact)e.contact.visible=false;if(e.terrace)e.terrace.group.visible=false;if(m.id==='psd-131'&&vigervalPlatform)vigervalPlatform.group.visible=false;continue}
     candidates.push({e,x,y:sy,priority:markerPriority(k)+(k==='country-heraldry'&&mode==='3d'?20:0)+(e.button.dataset.tour==='true'?100:0)+(e.button.dataset.selected==='true'?1000:0)})
   }
   candidates.sort((a,b)=>b.priority-a.priority)
   const occupied:{x:number;y:number}[]=[]
   for(const {e,x,y,priority} of candidates){
      const radius=zoom<1.6?12:10,collides=occupied.some(p=>Math.abs(p.x-x)<radius*1.45&&Math.abs(p.y-y)<radius*1.45)
      const b=e.button;b.hidden=collides
      if(collides)continue
      occupied.push({x,y});xset(b,'left',x);xset(b,'top',y)
      b.dataset.labels=layerStates.labels===false?'off':'on';b.dataset.showname=mode==='3d'?(layerStates.labels===false?'0':'1'):(isEvidenceKind(e.data.kind??'')||(detailZoom>=2.3&&markerPriority(e.data.kind??'')>=7)||(detailZoom<1.6&&markerPriority(e.data.kind??'')===10)?'1':'0')
      b.style.zIndex=String(2+priority)
   }
   root.dataset.settlementContacts=String(settlementContacts.group.children.filter(m=>m.visible).length);root.dataset.animatedBanners=String([...markerRecords.values()].reduce((n,e)=>n+(e.model?.visible?(e.model.userData.bannerCount??0):0),0))
   if(mapData){
     root.dataset.activeCorrectedSettlements=String(groundedCorrections);root.dataset.waterAnchoredSettlements=String(waterAnchored)
     root.dataset.signatureCathedral=String(activeCathedral);root.dataset.signatureArkheitGate=String(activeArkheit);root.dataset.signatureSeismitHall=String(activeSeismit);root.dataset.signatureMetronusPalace=String(activeMetronus);root.dataset.signatureFerKeep=String(activeFer);root.dataset.signatureAsaliyHall=String(activeAsaliy);root.dataset.signatureKarveHall=String(activeKarve);if(root.dataset.groundedSettlementCorrections===undefined){
       const towns=atlasSource.labels.filter(p=>cityKind(p.kind))
       root.dataset.groundedSettlementCorrections=String(towns.filter(p=>{const a=settlementAnchor(p.xy[0],p.xy[1],p.id);return !land(p.xy[0],p.xy[1])&&land(a.x,a.y)}).length)
     }
   }
   if(mode==='2d'){
     const pv=new THREE.Vector3(),project=(x:number,y:number)=>{pv.set(worldX(x),0,worldZ(y)).project(camera);return {x:(pv.x+1)*w*.5,y:(1-pv.y)*h*.5}}
     const origin=project(0,0),edge=project(1,0),scale=Math.hypot(edge.x-origin.x,edge.y-origin.y)/FLAT_MAP_WIDTH
     const level=detailZoom>=4.2?3:detailZoom>=2.35?2:detailZoom>=1.45?1:0
     root.dataset.flatRasterStretch=(scale*(window.devicePixelRatio||1)*FLAT_MAP_WIDTH/flatRasterWidth).toFixed(3)
     const labels=flatCartography.render({width:w,height:h,pixelRatio:window.devicePixelRatio||1,scale,level,locale,layers:layerStates,project,isWater:mapData?((x,y)=>x>=0&&x<=1&&y>=0&&y<=1&&!land(x,y)):undefined,markers:flatMarkerObstacles(candidates),chrome:reservedMapChrome(root,w,h)})
     hideOverlappingLabels(candidates,w,h,root,labels)
   }else hideOverlappingLabels(candidates,w,h,root)

 }
 let pointerDown:{x:number;y:number;button:number}|null=null
 const pointer=(e:PointerEvent)=>{clearLifeHover();pointerDown={x:e.clientX,y:e.clientY,button:e.button}}
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),lifePoint=new THREE.Vector3();const lifeTooltip=document.createElement('div');lifeTooltip.className='atlas-life-tooltip';lifeTooltip.hidden=true;lifeTooltip.setAttribute('aria-hidden','true');root.append(lifeTooltip)
 const visibleLife=()=>[shipGroup,herdGroup,birdGroup].filter(g=>g.visible).flatMap(g=>g.children.filter(o=>o.visible&&o.userData.atlasLifeId))
 const nearbyLife=(px:number,py:number,rect:DOMRect)=>visibleLife().map(o=>{
   lifePoint.copy(o.position);lifePoint.y+=o.parent===shipGroup?.10:o.parent===herdGroup?.1:0;lifePoint.project(camera);
   return {o,d:Math.hypot((lifePoint.x+1)*rect.width/2-px,(-lifePoint.y+1)*rect.height/2-py),z:lifePoint.z}
 }).filter(v=>v.d<12&&v.z>=-1&&v.z<=1).sort((a,b)=>a.d-b.d)
 function sampleLife(){delete root.dataset.lifePickSample;delete root.dataset.faunaPickSamples;if(mode!=='3d'||camera.zoom<3.4)return;const w=width(),h=height(),animals:Record<string,{id:string;x:number;y:number}>={};for(const o of visibleLife()){
   lifePoint.copy(o.position);lifePoint.y+=o.parent===shipGroup?.10:o.parent===herdGroup?.1:0;lifePoint.project(camera);
   const x=(lifePoint.x+1)*w/2,y=(-lifePoint.y+1)*h/2;if(lifePoint.z>=-1&&lifePoint.z<=1&&x>w*.17&&x<w*.68&&y>h*.22&&y<h*.70){const id=String(o.userData.atlasLifeId),sample={id,x,y};if(!root.dataset.lifePickSample)root.dataset.lifePickSample=JSON.stringify(sample);if(o.parent===herdGroup&&!animals[id])animals[id]=sample}
 }root.dataset.faunaPickSamples=JSON.stringify(animals)}
 const pointerUp=(e:PointerEvent)=>{if(!pointerDown||pointerDown.button!==0||Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y)>5){pointerDown=null;return};pointerDown=null
    const rect=renderer.domElement.getBoundingClientRect();camera.updateMatrixWorld();ndc.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1)
    ray.setFromCamera(ndc,camera);const models=Array.from(markerRecords.values()).map(e=>e.model).filter((m):m is THREE.Group=>!!m&&m.visible)
    const hit=ray.intersectObjects(models,true)[0];if(hit){let o:THREE.Object3D|null=hit.object;while(o&&!o.userData.atlasId)o=o.parent;if(o?.userData.atlasId){callbacks.onSelect?.(o.userData.atlasId);return}}
    if(mode==='3d'&&camera.zoom>=3.4){const close=nearbyLife(e.clientX-rect.left,e.clientY-rect.top,rect);if(close.length){const hitLife=ray.intersectObjects(close.map(v=>v.o),true)[0];let found:THREE.Object3D|null=hitLife?.object??null;while(found&&!found.userData.atlasLifeId)found=found.parent;callbacks.onLifeSelect?.(found?.userData.atlasLifeId??close[0].o.userData.atlasLifeId)}}
 }
 function clearLifeHover(){lifeTooltip.hidden=true;renderer.domElement.style.cursor=''}
 const hoverLife=(e:PointerEvent)=>{if(pointerDown||e.pointerType==='touch'||mode!=='3d'||camera.zoom<3.4){clearLifeHover();return}const rect=renderer.domElement.getBoundingClientRect();camera.updateMatrixWorld();const x=e.clientX-rect.left,y=e.clientY-rect.top,near=nearbyLife(x,y,rect)[0]
   if(!near){clearLifeHover();return}const entry=inspectableFaunaEntries.find(c=>c.id===near.o.userData.atlasLifeId);if(!entry){clearLifeHover();return}
   lifeTooltip.textContent=entry.title[locale]+' · '+({en:'Inspect 3D',ru:'Осмотреть 3D',uk:'Оглянути 3D'}[locale]);lifeTooltip.hidden=false;lifeTooltip.style.left=Math.max(6,Math.min(rect.width-180,x+13))+'px';lifeTooltip.style.top=Math.max(6,y-30)+'px';renderer.domElement.style.cursor='pointer'
 }
 renderer.domElement.addEventListener('pointerdown',pointer);renderer.domElement.addEventListener('pointerup',pointerUp);renderer.domElement.addEventListener('pointermove',hoverLife);renderer.domElement.addEventListener('pointerleave',clearLifeHover);renderer.domElement.addEventListener('pointercancel',()=>{pointerDown=null;clearLifeHover()});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault())
 const start=performance.now();const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');let lastFrame=0,lastLayout=0,statsStart=performance.now(),framesRendered=0,smokeRenderTick=0
 function animate(now:number){
   if(disposed||fallback)return
   frame=requestAnimationFrame(animate)
   if(document.body.classList.contains('model-inspector-open')||document.querySelector('dialog[open]'))return
   if(document.hidden&&now-lastFrame<180)return
   // While a narrow-screen reading drawer covers most of the scene, reserve
   // more rendering time for layout, images, and touch input. Map animation
   // remains continuous and the ordinary camera returns to its normal pace.
   const readingDrawer=mode==='3d'&&width()<=800&&root.closest('#app')?.classList.contains('drawer-open');
   const targetFps=mode==='3d'&&(quality==='low'||readingDrawer)?30:60;root.dataset.renderTargetFps=String(targetFps)
   const paced=pacedFrame(now,lastFrame,1000/targetFps);if(paced===null)return;lastFrame=paced
   const l=lighting.step(Math.min(1,Math.max(0,(now-lastLightTime)/1000)),reducedMotion.matches);lastLightTime=now
   if(mode==='3d'){
     // Close models receive a locally calibrated key/fill ratio. The broad
     // cartographic view and the terrain's own light simulation stay unchanged.
     // At night reduce broad fill instead of making bright walls compete with
     // the actual warm window and lantern emitters. Fade in continuously as
     // the regional shadow map becomes detailed enough to resolve courtyards.
     const close=quality==='high'?THREE.MathUtils.smoothstep(camera.zoom,9,21):0,night=THREE.MathUtils.smoothstep(l.sky,.75,2),contrast=close*(.45+.55*night);
     hemi.color.copy(l.hemi);hemi.groundColor.copy(l.ground);hemi.intensity=l.hemiPower*(1-contrast*.19);sun.color.copy(l.sunColor);sun.intensity=l.sunPower*(1+close*.045*(1-night));sun.position.copy(l.sun).multiplyScalar(70).add(controls.target);sun.target.position.copy(controls.target);sun.target.updateMatrixWorld(true);
     strategy?.setLighting(l);setArchitectureLight(l.sky);sun.shadow.intensity=THREE.MathUtils.lerp(.66,.48,l.sky/2)+close*.085;
     fill.intensity=(.72+l.sky*.22)*(1-contrast*.25);fill.target.position.copy(controls.target);fill.target.updateMatrixWorld(true);fill.position.copy(controls.target).add(fillOffset);ambientFill.intensity=(.31+l.sky*.35)*(1-contrast*.24);settlementContacts.update(l.sun,l.sky);
     root.dataset.modelLightProfile=close>.5?'regional-key-fill':'cartographic';
   }
   if(settlementLights){settlementLights.visible=mode==='3d'&&layerStates.terrain!==false&&l.sky>.25;settlementLights.material.opacity=THREE.MathUtils.clamp((l.sky-.25)*.55,0,.92)*(1-.66*THREE.MathUtils.smoothstep(camera.zoom,9,24));root.dataset.settlementLights=settlementLights.visible?'on':'off'}
   const t=reducedMotion.matches?0:(now-start)/1000;setArchitectureWind(t);strategy?.update(t,layerStates.water!==false,mode==='3d'&&layerStates.mist!==false)
   updateTransition(now);updateAngleTransition(now);controls.update()
   const focusX=controls.target.x/W+.5,focusY=controls.target.z/H+.5,ground=elevation(focusX,focusY);
   const nearVigerval=vigervalPlatform&&vigervalPlatformXY?1-THREE.MathUtils.smoothstep(Math.hypot((focusX-vigervalPlatformXY.x)*W,(focusY-vigervalPlatformXY.y)*H),.35,1.3):0
   let targetLevel=mode==='3d'&&camera.zoom>7?THREE.MathUtils.lerp(ground,(vigervalPlatform?.top??ground)+.06,nearVigerval)*THREE.MathUtils.smoothstep(camera.zoom,7,13):0
   // Preserve the normal terrain camera, but at close selected-city details
   // frame the actual vertical silhouette, not only the feet of the landmark.
   // Manual panning disengages this blend as the target leaves its footprint.
   let framing='terrain';
   if(mode==='3d'&&camera.zoom>=19){
     const selected=[...markerRecords.values()].find(e=>e.button.dataset.selected==='true'&&e.model?.visible&&cityKind(e.data.kind??''))
     if(selected?.model){
       const m=selected.model,dist=Math.hypot(m.position.x-controls.target.x,m.position.z-controls.target.z),weight=(1-THREE.MathUtils.smoothstep(dist,.18,.82))*THREE.MathUtils.smoothstep(camera.zoom,19,32);
       if(weight>.02){const center=m.position.y+Math.max(.1,Number(m.userData.atlasLift??.25)-.07)*.38;targetLevel=THREE.MathUtils.lerp(targetLevel,center,weight);framing=selected.data.id}
     }
   }
   root.dataset.closeFraming=framing;root.dataset.cameraTargetHeight=controls.target.y.toFixed(3)
   const lift=(targetLevel-controls.target.y)*.12;if(Math.abs(lift)>.0005){controls.target.y+=lift;camera.position.y+=lift;controls.update()}fitProjection()
   // Bound the pan target in canonical chart coordinates, not in arbitrary screen pixels.
   const nx=clamp(controls.target.x,-W*.53,W*.53),nz=clamp(controls.target.z,-H*.57,H*.57)
   if(nx!==controls.target.x||nz!==controls.target.z){camera.position.x+=nx-controls.target.x;camera.position.z+=nz-controls.target.z;controls.target.x=nx;controls.target.z=nz}
   updateAtmosphere();updateLife(t);composite()
   if(now-lastLayout>34){layoutMarkers();sampleLife();notify();root.dataset.detailedLife=String([...ships,...herds,...birds].filter(e=>e.detail&&e.model===e.detail&&e.model.root.visible).length);lastLayout=now}
   const smoke=townSmoke.update(t,camera.zoom>=12&&mode==='3d'?[...markerRecords.values()].filter(e=>e.model&&cityKind(e.data.kind||'')&&!isSilentRuin(e.data.id)).map(e=>({model:e.model!,selected:e.button.dataset.selected==='true'})):[],controls.target,camera.zoom,renderer.domElement.height,l.sky,mode==='3d'&&quality!=='low'&&layerStates.mist!==false&&layerStates.labels!==false&&layerStates.terrain!==false,reducedMotion.matches);root.dataset.chimneyCount=String(smoke.chimneys);root.dataset.smokePuffs=String(smoke.puffs);root.dataset.smokeDrift=smoke.drift.toFixed(4);root.dataset.smokeStatic=String(reducedMotion.matches);
   updateTownLanterns(t,l.sky);updateModelShadows(now);renderer.render(scene,camera);framesRendered++;root.dataset.smokeRenderTick=String(++smokeRenderTick)
   if(now-statsStart>=1000){root.dataset.renderFps=(framesRendered*1000/(now-statsStart)).toFixed(1);root.dataset.renderTriangles=String(renderer.info.render.triangles);root.dataset.renderCalls=String(renderer.info.render.calls);framesRendered=0;statsStart=now}
 }
 const atmosphereFog=new THREE.Fog('#889da2',125,140),atmosphereSRGB=new THREE.Color(),atmosphereVector=new THREE.Vector3()
 const atmosphereDay=new THREE.Color('#84979d'),atmosphereDusk=new THREE.Color('#807886'),atmosphereNight=new THREE.Color('#263c53')
 function updateAtmosphere(){
   const weight=mode==='3d'&&layerStates.mist!==false?THREE.MathUtils.smoothstep(camera.zoom,12,28)*THREE.MathUtils.smoothstep(controls.getPolarAngle(),.78,1.15):0,active=weight>.018
   if(!active){if(scene.fog===atmosphereFog)scene.fog=null;strategy?.setAtmosphere(atmosphereVector,125,145,false);root.dataset.scenicAtmosphere='off';return}
   atmosphereFog.color.copy(lighting.state.sky<=1?atmosphereDay:atmosphereDusk).lerp(lighting.state.sky<=1?atmosphereDusk:atmosphereNight,lighting.state.sky<=1?lighting.state.sky:lighting.state.sky-1)
   const distance=camera.position.distanceTo(controls.target);atmosphereFog.near=distance+1.10;atmosphereFog.far=atmosphereFog.near+Math.max(10.,230/camera.zoom)/Math.max(.13,weight)
   scene.fog=atmosphereFog;atmosphereSRGB.copy(atmosphereFog.color).convertLinearToSRGB();atmosphereVector.set(atmosphereSRGB.r,atmosphereSRGB.g,atmosphereSRGB.b)
   strategy?.setAtmosphere(atmosphereVector,atmosphereFog.near,atmosphereFog.far,true);root.dataset.scenicAtmosphere='depth'
 }
 const phase=(p:AtlasLoadingPhase)=>{root.dataset.loadingPhase=p;callbacks.onProgress?.(p)}
 const yieldPaint=()=>new Promise<void>(resolve=>setTimeout(resolve,0))
 async function init(){
   try{
      phase('source');
      // Fetch original label layers concurrently with core relief assets.
      // Defer compositing them until terrain initialization is finished.
      const manifestPromise=loadLayerManifest()
      const optionalOverlayLoads=manifestPromise.then(ls=>Promise.all(ls.filter(l=>!['terrain','roads'].includes(l.id)).map(async l=>{try{return [l.id,await loadImg(l.src)] as const}catch{return null}}))).catch(()=>[])

      const [mapTex,maskIm,manifest,geographyIm,paletteIm,roadsIm,bakedReliefIm,detailMaps,roadProfileIm]=await Promise.all([textureLoader.loadAsync(asset('map/terrain.webp')),loadImg('map/3d/elevation-v4.png').catch(()=>loadImg('map/3d/elevation-v3.png')).catch(()=>loadImg('map/3d/elevation-v2.png')).catch(()=>loadImg('map/3d/elevation.png')),manifestPromise,loadImg('map/3d/geography-v4.png').catch(()=>loadImg('map/3d/geography-v3.png')).catch(()=>loadImg('map/3d/geography-v2.png')).catch(()=>loadImg('map/3d/geography.png')).catch(()=>null),loadImg('map/3d/regional-palette.png').catch(()=>null),loadImg('map/roads.png').catch(()=>null),loadImg('map/3d/eroded-relief-v19.png').catch(()=>loadImg('map/3d/eroded-relief-v18.png')).catch(()=>loadImg('map/3d/eroded-relief-v17.png')).catch(()=>loadImg('map/3d/eroded-relief-v16.png')).catch(()=>loadImg('map/3d/eroded-relief-v15.png')).catch(()=>loadImg('map/3d/eroded-relief-v14.png')).catch(()=>loadImg('map/3d/eroded-relief-v13.png')).catch(()=>loadImg('map/3d/eroded-relief-v12.png')).catch(()=>loadImg('map/3d/eroded-relief-v11.png')).catch(()=>loadImg('map/3d/eroded-relief-v10.png')).catch(()=>loadImg('map/3d/eroded-relief-v9.png')).catch(()=>loadImg('map/3d/eroded-relief-v8.png')).catch(()=>loadImg('map/3d/eroded-relief-v7.png')).catch(()=>loadImg('map/3d/eroded-relief-v6.png')).catch(()=>loadImg('map/3d/eroded-relief-v5.png')).catch(()=>loadImg('map/3d/eroded-relief-v4.png').catch(()=>loadImg('map/3d/eroded-relief-v3.png').catch(()=>loadImg('map/3d/eroded-relief-v2.png').catch(()=>null)))),Promise.all(['meadow','granite','dry-earth','woodland-floor','coastal-sediment','snow-crust','bark','bark-height'].map(n=>textureLoader.loadAsync(asset('map/3d/materials/'+n+(n==='bark-height'?'.png':'.webp'))).catch(()=>null))),loadImg('map/3d/road-profile.png').catch(()=>null),preloadArchitecturalSurfaces(),preloadHeraldicReliefs(atlasSource.labels.filter(e=>e.kind==='country-heraldry').map(e=>e.id))])
      if(disposed){mapTex.dispose();detailMaps.forEach(t=>t?.dispose());return}
      phase('relief');await yieldPaint();if(disposed){mapTex.dispose();detailMaps.forEach(t=>t?.dispose());return}
      flatTexture=configureMap(mapTex)
      const canvas=document.createElement('canvas');canvas.width=maskIm.width;canvas.height=maskIm.height
      const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(maskIm,0,0);mapDataWidth=canvas.width;mapDataHeight=canvas.height
      const maskImage=c.getImageData(0,0,canvas.width,canvas.height);mapData=maskImage.data
      layerManifest=manifest
      let geography:ImageData|undefined
      if(geographyIm){const g=document.createElement('canvas');g.width=geographyIm.width;g.height=geographyIm.height;const gc=g.getContext('2d')!;gc.drawImage(geographyIm,0,0);geography=gc.getImageData(0,0,g.width,g.height)}
      let palette:ImageData|undefined
      if(paletteIm){const g=document.createElement('canvas');g.width=paletteIm.width;g.height=paletteIm.height;const gc=g.getContext('2d')!;gc.drawImage(paletteIm,0,0);palette=gc.getImageData(0,0,g.width,g.height)}
      let roadImage:ImageData|undefined
      const roadLayer=manifest.find(l=>l.id==='roads')
      if(roadsIm&&roadLayer){const g=document.createElement('canvas');g.width=2400;g.height=Math.round(2400*2411/4608);const c=g.getContext('2d')!;const sx=g.width/4608,sy=g.height/2411;c.drawImage(roadsIm,roadLayer.x*sx,roadLayer.y*sy,roadLayer.width*sx,roadLayer.height*sy);roadImage=c.getImageData(0,0,g.width,g.height);overlayImages.set('roads',roadsIm)}
      const terrainDetail=detailMaps.slice(0,6),treeBark=detailMaps[6],treeBarkHeight=detailMaps[7]
      const materialMaps=terrainDetail.slice(0,3).every(t=>t!==null)?(()=>{for(const t of terrainDetail)if(t){t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true}return {meadow:terrainDetail[0]!,granite:terrainDetail[1]!,earth:terrainDetail[2]!,forest:terrainDetail[3]??undefined,shore:terrainDetail[4]??undefined,snow:terrainDetail[5]??undefined}})():undefined
      if(!materialMaps)terrainDetail.forEach(t=>t?.dispose())
      if(treeBarkHeight){treeBarkHeight.colorSpace=THREE.NoColorSpace;treeBarkHeight.wrapS=treeBarkHeight.wrapT=THREE.RepeatWrapping;treeBarkHeight.anisotropy=4;treeBarkHeight.needsUpdate=true}
      if(treeBark){treeBark.colorSpace=THREE.SRGBColorSpace;treeBark.wrapS=treeBark.wrapT=THREE.RepeatWrapping;treeBark.anisotropy=4;treeBark.needsUpdate=true}
      root.dataset.terrainMaterials=materialMaps?String(terrainDetail.filter(Boolean).length):'0';root.dataset.architectureMaterials=String(countArchitecturalSurfaces());root.dataset.crestReliefs=String(countHeraldicReliefs());root.dataset.treeBark=treeBark?'authored':'fallback'
      let bakedRelief:ImageData|undefined;if(bakedReliefIm){const b=document.createElement('canvas');b.width=bakedReliefIm.width;b.height=bakedReliefIm.height;const c=b.getContext('2d')!;c.drawImage(bakedReliefIm,0,0);bakedRelief=c.getImageData(0,0,b.width,b.height)}
      let roadProfile:ImageData|undefined;if(roadProfileIm){const c=document.createElement('canvas');c.width=roadProfileIm.width;c.height=roadProfileIm.height;const ctx=c.getContext('2d')!;ctx.drawImage(roadProfileIm,0,0);roadProfile=ctx.getImageData(0,0,c.width,c.height)}
      const shoreGL=renderer.getContext(),shoreMSAA=Number(shoreGL.getParameter(shoreGL.SAMPLES))>0&&Number(shoreGL.getParameter(shoreGL.SAMPLE_BUFFERS))>0;root.dataset.shoreAA=shoreMSAA?'msaa-coverage':'point-threshold';strategy=createStrategyTerrain(maskImage,W,H,geography,palette,roadImage,materialMaps,bakedRelief,roadProfile,shoreMSAA);setYandenPassGround({width:W,height:H,elevation:strategy.elevation,land,roadDistance:strategy.roadDistance,riverBank:strategy.riverBank,granite:materialMaps?.granite});root.dataset.riverGapRepairs=String(strategy.riverGapRepairs);root.dataset.roadProfile=roadProfile?'registered-cross-section':'fallback';root.dataset.roadMaterial='regional-weathered-tracks';root.dataset.reliefProfile=bakedRelief?'eroded-16bit':'runtime-fallback';root.dataset.reliefRevision=bakedReliefIm?.src.match(/eroded-relief-v([0-9]+)/)?.[1]??'runtime';root.dataset.reliefResolution=bakedRelief?bakedRelief.width+'x'+bakedRelief.height:'runtime';root.dataset.terrainShadowSteps=String(strategy.setQuality(quality));root.dataset.terrainShadows='heightfield'
      terrainTiles=createTerrainTiles({geometry:strategy.geometry,material:strategy.material,width:W,height:H,elevation:strategy.elevation,clearSurface:strategy.clearSurface});strategyMesh=terrainTiles.group;root.dataset.terrainTiles=String(terrainTiles.count);strategyMesh.name='Sculpted regional land relief';scene.add(strategyMesh,strategy.water,strategy.rivers);
      // Begin linking the three costly, shared custom terrain programs in
      // parallel while CPU work builds districts and ecology. Do not wait here:
      // the normal first draw still validates the programs and owns readiness.
      // On drivers without parallel compilation leave the original path intact.
      root.dataset.terrainShaderPrelink=mode==='3d'?'unsupported':'skipped-2d';
      if(mode==='3d'&&renderer.extensions.has('KHR_parallel_shader_compile')){
        const begin=performance.now(),before=renderer.info.programs?.length??0
        try{for(const object of [strategyMesh.children[0],strategy.water.children[0],strategy.rivers])if(object)renderer.compile(object,camera,scene);root.dataset.terrainShaderPrelink=String((renderer.info.programs?.length??0)-before);root.dataset.terrainShaderPrelinkMs=(performance.now()-begin).toFixed(1)}catch{root.dataset.terrainShaderPrelink='unavailable'}
      }
      const kerrotXY=preferredModelAnchor('psd-132')!,capitalXY=Object.keys(triumvirateLayouts).map(id=>({id,xy:preferredModelAnchor(id)!})),surveyedXY=Object.keys(surveyedTownLayouts).map(id=>({id,xy:preferredModelAnchor(id)!})),arkheitXY=preferredModelAnchor('psd-137')!,kerrotGround=(x:number,y:number)=>kerrotClearance((x-kerrotXY[0])*W,(y-kerrotXY[1])*H)||capitalXY.some(p=>triumvirateClearance(p.id,(x-p.xy[0])*W,(y-p.xy[1])*H))||surveyedXY.some(p=>surveyedTownClearance(p.id,(x-p.xy[0])*W,(y-p.xy[1])*H))||arkheitClearance((x-arkheitXY[0])*W,(y-arkheitXY[1])*H);boundaries=createBoundaryLines(W,H,elevation);scene.add(boundaries.group);farmland=createFarmland({width:W,height:H,elevation,region:strategy.region,climate:strategy.climate,clearSurface:strategy.clearSurface,places:atlasSource.labels,excludedCore:{...settlementAnchor(.7913271245634459,.7027252502780867,'psd-159'),radius:.76},additionalExcludedCores:atlasSource.labels.filter(p=>nativeTownCoreRadius[p.id]).map(p=>{const a=settlementAnchor(p.xy[0],p.xy[1],p.id);return {...a,radius:nativeTownCoreRadius[p.id],id:p.id,intersects:p.id==='psd-137'?((x:number,y:number,r:number)=>arkheitClearance((x-a.x)*W,(y-a.y)*H,r)):surveyedTownLayouts[p.id]?((x:number,y:number,r:number)=>surveyedTownClearance(p.id,(x-a.x)*W,(y-a.y)*H,r)):undefined}})});scene.add(farmland.group);root.dataset.fieldPlots=String(farmland.count);root.dataset.localFieldSuppression=String(farmland.suppressedPlots);root.dataset.localFieldSuppressionExtra=String(farmland.additionalSuppressedPlots);root.dataset.localFieldSuppressionCoreIds=JSON.stringify(farmland.additionalSuppressedBy);root.dataset.ruralDetails=String(farmland.details);root.dataset.fieldShelters=String(farmland.shelterCount);root.dataset.fieldShelterVariants=String(farmland.shelterVariants);root.dataset.fieldShelterTriangles=String(farmland.shelterTriangles);root.dataset.fieldShelterBounds=JSON.stringify(farmland.shelterBounds);districts=createDistricts(atlasSource.labels,{width:W,height:H,land,elevation,clearSurface:(x,y)=>strategy!.clearSurface(x,y)||kerrotGround(x,y),roadDistance:strategy.roadDistance,roadAccess:(x,y)=>land(x,y)&&strategy!.riverBank(x,y)>.34&&!kerrotGround(x,y)&&!farmland?.isClearance(x,y,.02),anchor:(x,y,id)=>settlementAnchor(x,y,id==='psd-159'||nativeTownCoreRadius[id??'']?id:''),fieldClearance:farmland.isClearance,climate:strategy.climate});scene.add(districts.group);honarHarbors=createHonarHarbors({width:W,height:H,land,elevation,anchor:settlementAnchor,places:atlasSource.labels});scene.add(honarHarbors.group);makeSettlementLights();bridges=createBridges(W,H,elevation,{land,roadDistance:strategy.roadDistance,riverBank:strategy.riverBank});root.dataset.bridgeApproaches=String(bridges.approachCount);root.dataset.bridgeApproachProfile=JSON.stringify(bridges.approachProfile);scene.add(bridges.world);root.dataset.bridges=String(bridges.count);root.dataset.bridgeSurfaces=String(bridges.surfaceCount);root.dataset.bridgeShadowMeshes=String(bridges.shadowMeshes);vigervalCauseway=createVigervalCauseway(W,H,elevation,land,(x,y)=>bridges?.deckAt(x,y));scene.add(vigervalCauseway.group);const caravanSurface=(x:number,y:number)=>vigervalCauseway?.deckAt(x,y)??bridges?.deckAt(x,y)??elevation(x,y)+.031;const causewaySamples=vigervalCauseway.samples;let caravanGrade=0;for(let k=1;k<causewaySamples.length;k++){const a=causewaySamples[k-1],b=causewaySamples[k],g=Math.abs(caravanSurface(...a.p)-caravanSurface(...b.p))/(b.d-a.d);caravanGrade=Math.max(caravanGrade,g)}root.dataset.vigervalCauseway=JSON.stringify({ready:vigervalCauseway.ready,before:vigervalCauseway.gradeBefore,after:vigervalCauseway.gradeAfter,fill:vigervalCauseway.fill,caravanGrade,joinError:Math.abs(caravanSurface(...causewaySamples[causewaySamples.length-1].p)-(bridges?.deckAt(...causewaySamples[causewaySamples.length-1].p)??0))});caravans=createCaravans(W,H,caravanSurface);scene.add(caravans.world);root.dataset.caravans=String(caravans.count)
      const flatGeo=new THREE.PlaneGeometry(W,H);flatGeo.rotateX(-Math.PI/2)
      terrainMesh=new THREE.Mesh(flatGeo,new THREE.MeshBasicMaterial({map:flatTexture,toneMapped:false}));scene.add(terrainMesh)
      const overlayGeo=strategy.geometry.clone();const ov=overlayGeo.attributes.position;for(let i=0;i<ov.count;i++)ov.setY(i,ov.getY(i)+.078);ov.needsUpdate=true
      const overlayMat=new THREE.MeshBasicMaterial({map:overlayTexture,toneMapped:false,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
      overlayMesh=new THREE.Mesh(overlayGeo,overlayMat);overlayMesh.renderOrder=3;scene.add(overlayMesh)
      flatOverlayMesh=new THREE.Mesh(flatGeo.clone(),overlayMat.clone());flatOverlayMesh.position.y=.028;flatOverlayMesh.renderOrder=3;scene.add(flatOverlayMesh)
      syncWorldMode()
      phase('life');await yieldPaint();if(disposed)return
      makeLife()
      ecology=createEcology({width:W,height:H,bark:treeBark??undefined,barkHeight:treeBarkHeight??undefined,granite:materialMaps?.granite,riverBank:strategy.riverBank,shoreBank:strategy.shoreBank,freshwaterBank:strategy.freshwaterBank,roadDistance:strategy.roadDistance,elevation,region:getRegionAt,climate:strategy.climate,clearSurface:strategy.clearSurface,urbanGround:(x,y)=>kerrotGround(x,y)||!!districts?.isClearance(x,y),excluded:atlasSource.labels.filter(p=>cityKind(p.kind)||p.kind==='landmark').map(p=>{const a=(cityKind(p.kind)||sourceRegisteredModels.has(p.id))?settlementAnchor(p.xy[0],p.xy[1],p.id):{x:p.xy[0],y:p.xy[1]};return [a.x,a.y] as [number,number]})})
      scene.add(ecology.vegetation,ecology.mist,ecology.outcrops);root.dataset.rockOutcrops=String(ecology.rockCount);root.dataset.cragOutcrops=String(ecology.cragCount);root.dataset.riparianClumps=String(ecology.bankClumps);strategy.setCloudBanks(ecology.cloudBanks,ecology.cloudShapes);root.dataset.trees=String(ecology.treeCount);root.dataset.mediterraneanTrees=String(ecology.mediterraneanTotal);root.dataset.winterFirTotal=String(ecology.winterFirTotal);root.dataset.alpineFirTotal=String(ecology.alpineFirTotal);root.dataset.alpineExcluded=String(ecology.alpineExcluded);root.dataset.helziverFirTotal=String(ecology.helziverFirTotal);root.dataset.helziverMaxTreeSlope=String(ecology.maxHelzSlope.toFixed(3));root.dataset.strataTotal=String(ecology.strataTotal);root.dataset.deadTreeCount=String(ecology.deadTreeCount);root.dataset.mist=String(ecology.mistCount);root.dataset.volumetricClouds=String(ecology.volumetricCloudCount)
      if(routePoints.length)setRoute(routePoints,routeActive,routeMarkerIndices,routeBreakIndices)
      phase('labels');await yieldPaint();if(disposed)return
      const overlays=await optionalOverlayLoads;for(const pair of overlays)if(pair)overlayImages.set(pair[0],pair[1]);if(!overlayImages.has('roads')&&roadLayer){try{overlayImages.set('roads',await loadImg(roadLayer.src))}catch{/* Optional layer unavailable */}}
      if(disposed)return
      renderer.render(scene,camera);ready=true;root.dataset.sceneMode=mode;root.dataset.orbit=orbitEnabled?'unlocked':'locked';root.dataset.terrain3d='sculpted';root.dataset.crests=String(atlasSource.labels.filter(e=>e.kind==='country-heraldry').length);root.dataset.ships=String(ships.length);root.dataset.animals=String(herds.length);root.dataset.birds=String(birds.length);lastDrawState='';composite();layoutMarkers();phase('ready');callbacks.onReady?.();notify(true);if(!reducedMotion.matches&&quality!=='low')setTimeout(()=>{if(!disposed)for(const s of ['horse','stag','wolf'] as const)void preloadFauna(s,'map')},900)
   }catch(error){
      console.warn('Terrain renderer switched to 2D fallback:',error);if(disposed)return
      cancelAnimationFrame(frame);ro.disconnect();controls.dispose();renderer.dispose();renderer.domElement.remove()
      markerLayer.replaceChildren();fallback=fallbackScene(container,callbacks,{root,markerLayer});fallback.setLocale?.(locale);fallback.setMarkers([...markerRecords.values()].map(e=>e.data));for(const [k,v]of Object.entries(layerStates))fallback.setLayer(k,v);fallback.setRoute?.(routePoints,routeActive,routeMarkerIndices,routeBreakIndices)
   }
 }
 async function captureFrame(options:CaptureOptions){
   if(fallback)return fallback.captureFrame?.(options)??null
   if(!ready||disposed)return null
   const shot=captureSurface(root);await paintSky(root,shot)
   if(disposed||fallback)return null
   const previous=renderer.getPixelRatio()
   try{renderer.setPixelRatio(shot.scale);renderer.setSize(shot.width,shot.height,false);controls.update();fitProjection();layoutMarkers();renderer.render(scene,camera);shot.ctx.drawImage(renderer.domElement,0,0,shot.width,shot.height)}
   finally{renderer.setPixelRatio(previous);renderer.setSize(width(),height(),false)}
   if(options.labels&&mode==='2d')flatCartography.capture(shot.ctx)
   paintMarkers(root,shot,options.labels);decorateCapture(shot,options);return captureBlob(shot)
 }
 let lossHandler=()=>{if(disposed||fallback)return;cancelAnimationFrame(frame);controls.dispose();ro.disconnect();renderer.dispose();renderer.domElement.remove();markerLayer.replaceChildren();fallback=fallbackScene(container,callbacks,{root,markerLayer});fallback.setLocale?.(locale);fallback.setMarkers([...markerRecords.values()].map(e=>e.data));for(const [k,v]of Object.entries(layerStates))fallback.setLayer(k,v);fallback.setRoute?.(routePoints,routeActive,routeMarkerIndices,routeBreakIndices)}
 renderer.domElement.addEventListener('webglcontextlost',lossHandler,{once:true})
 frame=requestAnimationFrame(animate);void init()
 return {
    setMarkers(ms){
      if(fallback){fallback.setMarkers(ms);return}
      const ids=new Set(ms.map(m=>m.id))
      for(const [id,old]of markerRecords)if(!ids.has(id)){old.button.remove();if(old.model)disposeModel(old.model);if(old.contact)settlementContacts.remove(old.contact);old.terrace?.dispose();markerRecords.delete(id)}
      for(const marker of ms){let rec=markerRecords.get(marker.id)
        if(!rec){const button=markerButton(marker,callbacks);markerLayer.append(button);rec={data:marker,button};if(marker.kind==='country-heraldry'){rec.model=heraldicModel(marker.id);rec.model.visible=false;worldObjects.add(rec.model)}
        else if(hasSettlementModel(marker.kind??'',marker.id)){rec.model=marker.id==='psd-132'?kerrotMapModel():settlementModel(marker.kind??'',marker.id)
        const factor=marker.id==='psd-132'?1:marker.kind==='capital'?1.48:marker.kind==='city'?1.34:marker.kind==='settlement'?1.06:marker.kind==='fortress'?1.40:1.24
        if(marker.id!=='author-export-36')rec.model.scale.multiplyScalar(factor);rec.model.userData.atlasLift=(Number(rec.model.userData.atlasLift)||.6)*factor
        rec.model.userData.atlasId=marker.id;rec.model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true}});rec.model.visible=false;worldObjects.add(rec.model)}markerRecords.set(marker.id,rec)}
        else {rec.data=marker;updateMarkerButton(rec.button,marker)}
      }
      layoutMarkers()
    },
    focus,focusPlace,setRoute,cancelMotion(){transition=null;angleTransition=null},getRegionAt,setLocale,setGraphics,captureFrame,getView:()=>fallback?.getView?.()??currentView(),getFootprint:footprint,getAngle:()=>({phi:controls.getPolarAngle(),theta:controls.getAzimuthalAngle()}),setAngle(phi,theta,duration=0){if(fallback||mode!=='3d'||!Number.isFinite(phi+theta))return;phi=clamp(phi,reliefBounds.minPhi,reliefBounds.maxPhi);theta=clamp(theta,reliefBounds.minTheta,reliefBounds.maxTheta);if(duration>0&&!reducedMotion.matches){angleTransition={start:performance.now(),duration:Math.min(duration,3000),fromPhi:controls.getPolarAngle(),fromTheta:controls.getAzimuthalAngle(),phi,theta}}else{angleTransition=null;applyCameraAngle(phi,theta);notify(true)}},setLighting(next){lighting.setMode(next);root.dataset.light=next},is3dSupported:()=>!fallback,setOrbitEnabled(enabled){orbitEnabled=enabled;applyOrbitLimits(mode==='2d');root.dataset.orbit=enabled?'unlocked':'locked';controls.update()},
    zoomBy(factor){if(fallback){fallback.zoomBy(factor);return}const v=currentView();focus(v.x,v.y,(transition?.toZoom??v.zoom)*factor)},
    panBy(dx,dy){if(fallback){fallback.panBy(dx,dy);return}const v=currentView();focus(v.x+dx,v.y+dy,v.zoom)},
    setLayers(patch){Object.assign(layerStates,patch);if(fallback){fallback.setLayers?.(patch);return}syncWorldMode();lastDrawState='';composite();layoutMarkers()},
    setLayer(id,visible){layerStates[id]=visible;if(fallback){fallback.setLayer(id,visible);return}if(id==='terrain'||id==='roads'||id==='borders')syncWorldMode();lastDrawState='';composite();layoutMarkers()},
    setMode,
    reset(){if(fallback){fallback.reset();return}const d=camera.position.distanceTo(controls.target),phi=mode==='3d'?fitPhi:.001,theta=mode==='3d'?fitTheta:0;camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(d,phi,theta)));controls.update();focus(.5,.5,1)},
    dispose(){
      if(disposed)return;disposed=true;if(fallback){fallback.dispose();return}
      cancelAnimationFrame(frame);ro.disconnect();controls.dispose();renderer.domElement.removeEventListener('webglcontextlost',lossHandler)
      mapApronGeometries.forEach(g=>g.dispose());mapApronGeometries.clear();vigervalPlatform?.dispose();for(const e of markerRecords.values())e.terrace?.dispose();townSmoke.dispose();settlementContacts.dispose();faunaShadows.dispose();weather.dispose();ecology?.dispose();honarHarbors?.dispose();bridges?.dispose();vigervalCauseway?.dispose();caravans?.dispose();boundaries?.dispose();farmland?.dispose();districts?.dispose();terrainTiles?.dispose();strategy?.dispose();localTownLights.forEach(l=>{l.removeFromParent();l.dispose()});settlementLights?.geometry.dispose();settlementLights?.material.dispose();settlementLightTexture?.dispose();clearRouteGeometry();terrainMesh?.geometry.dispose();overlayMesh?.geometry.dispose();flatOverlayMesh?.geometry.dispose();terrainMesh?.material.dispose();overlayMesh?.material.dispose();flatOverlayMesh?.material.dispose();flatTexture?.dispose();overlayTexture.dispose();sun.shadow.map?.dispose();renderer.dispose();root.remove()
    }
 }
}
