import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {settlementModel,hasSettlementModel,setArchitectureWind,preloadVigervalCathedral,vigervalCathedralReady,vigervalCathedralFailed,preloadArkheitGate,arkheitGateReady,arkheitGateFailed,preloadSeismitHall,seismitHallReady,seismitHallFailed,preloadMetronusPalace,metronusPalaceReady,metronusPalaceFailed,preloadFerKeep,ferKeepReady,ferKeepFailed,preloadAsaliyHall,asaliyHallReady,asaliyHallFailed,preloadKarveHall,karveHallReady,karveHallFailed} from './scene-architecture'
import {heraldicModel} from './scene-heraldry'
import {shipModel,animalModel,birdModel} from './scene-life-v3'
import {createRiggedFauna,faunaReady,faunaFailed,preloadFauna,getFaunaSource,isAvian,type FaunaSpecies} from './scene-fauna'
import {createCaravanStudy} from './scene-caravans'
import {collectionEntries,ambientFaunaEntries,inspectableFaunaEntries,collectionWords,type CollectionEntry} from './model-collection'
import {faunaSilhouette} from './scene-fauna-silhouettes'
import type {LandFaunaSpecies} from './scene-fauna-motion'
import {icon} from './ui-icons'
import type {Lang} from './data'
import './model-inspector.css'
import type {createWildlifeHabitat} from './scene-wildlife-habitat'

type ModelEntry={id:string;recordId?:string;kind:string;title:string;art?:string;description?:Record<Lang,string>;xy:[number,number];collection?:CollectionEntry}
const words={
 en:{heading:'THE CARTOGRAPHER’S COLLECTION',subtitle:'Three-dimensional landmark',interpretation:'Landmark',help:'Drag to orbit · scroll or pinch to zoom',auto:'Pause rotation',stopped:'Rotate model',reset:'Reset view',close:'Return to atlas',coords:'ATLAS GRID',reference:'Illustration',warning:'The 3D viewer is unavailable on this device.',geometry:'Live 3D model'},
 ru:{heading:'КОЛЛЕКЦИЯ КАРТОГРАФА',subtitle:'Объемная достопримечательность',interpretation:'Достопримечательность',help:'Перетаскивание — поворот · колесо — масштаб',auto:'Пауза вращения',stopped:'Вращать модель',reset:'Сбросить вид',close:'Вернуться к атласу',coords:'КООРДИНАТЫ АТЛАСА',reference:'Иллюстрация',warning:'3D-просмотр недоступен на этом устройстве.',geometry:'Живая 3D-модель'},
 uk:{heading:'КОЛЕКЦІЯ КАРТОГРАФА',subtitle:'Об’ємна пам’ятка',interpretation:'Пам’ятка',help:'Перетягування — поворот · колесо — масштаб',auto:'Пауза обертання',stopped:'Обертати модель',reset:'Скинути вигляд',close:'Повернутися до атласу',coords:'КООРДИНАТИ АТЛАСУ',reference:'Ілюстрація',warning:'3D-перегляд недоступний на цьому пристрої.',geometry:'Жива 3D-модель'},
}
const exportWords={en:{download:'Download 3D model · GLB',hint:'Portable geometry and materials. Joint movement is baked when available; procedural cloth stays in a static pose.',busy:'Exporting actual model…',done:'GLB downloaded.',channels:'animation channels',error:'The model could not be exported.'},ru:{download:'Скачать 3D-модель · GLB',hint:'Геометрия и материалы для Blender. Суставная анимация записывается, если доступна; процедурная ткань остается в статической позе.',busy:'Экспортируем настоящую модель…',done:'GLB скачан.',channels:'каналов анимации',error:'Не удалось экспортировать модель.'},uk:{download:'Завантажити 3D-модель · GLB',hint:'Геометрія й матеріали для Blender. Суглобову анімацію записано, якщо доступна; процедурна тканина залишається у статичній позі.',busy:'Експортуємо справжню модель…',done:'GLB завантажено.',channels:'каналів анімації',error:'Не вдалося експортувати модель.'}} as const
const asset=(path:string)=>new URL(path,document.baseURI).href
export function createModelInspector(options:{getLang:()=>Lang;setLang:(lang:Lang)=>void;localizedTitle:(id:string)=>string|undefined}){
 const dialog=document.createElement('dialog');dialog.className='model-viewer';dialog.setAttribute('aria-labelledby','modelTitle')
 dialog.innerHTML=`
  <header class="model-viewer-head"><div><small data-model-word="heading"></small><h2 id="modelTitle"></h2><span data-model-word="subtitle"></span></div><div class="model-head-actions"><nav class="model-langs" aria-label="Language">${(['en','uk','ru'] as Lang[]).map(l=>`<button type="button" data-model-lang="${l}" aria-label="${({en:'English',uk:'Українська',ru:'Русский'})[l]}" aria-pressed="false">${l.toUpperCase()}</button>`).join('')}</nav><button class="model-close" data-model-action="close" type="button">${icon('cross')}</button></div></header>
  <div class="model-viewer-main">
    <div class="model-stage"><span class="model-stage-kicker"><i></i><span data-model-word="geometry"></span></span><div class="model-render-host"></div><div class="model-render-error" hidden data-model-word="warning"></div><div class="model-viewer-tools">
      <button type="button" data-model-action="spin">${icon('pause')}<span></span></button>
      <button type="button" data-model-action="motion" hidden><span></span></button><button type="button" data-model-action="reset">${icon('replay')}<span data-model-word="reset"></span></button>
    </div><div class="model-gesture" data-model-word="help"></div></div>
    <aside class="model-side">
      <figure class="model-concept" hidden><img alt=""></figure><button class="model-landmark-focus" type="button" data-model-action="landmark" hidden aria-pressed="false">${icon('shape')}<span></span></button>
      <p class="model-life-description" hidden></p><div class="model-fauna-controls" hidden><label><span></span><select data-fauna-clip></select></label><button type="button" data-model-action="habitat" class="fauna-habitat-toggle" aria-pressed="false" hidden></button><a href="https://grab3d.com/" target="_blank" rel="noopener noreferrer">Grab3D · CC0</a></div><nav class="model-catalog" hidden></nav><div class="model-coordinates"><small data-model-word="coords"></small><strong></strong></div>
      <div class="model-export-box"><button type="button" data-model-action="export">${icon('download')}<span></span></button><p class="model-export-note" aria-live="polite"></p></div><button class="model-return" type="button" data-model-action="close">${icon('chevr')}<span data-model-word="close"></span></button>
    </aside>
  </div>`
 document.body.append(dialog)
 const q=<T extends HTMLElement>(s:string)=>dialog.querySelector<T>(s)!
 const host=q<HTMLDivElement>('.model-render-host'),error=q<HTMLDivElement>('.model-render-error'),spin=q<HTMLButtonElement>('[data-model-action="spin"]')
 let renderer:THREE.WebGLRenderer|null=null,scene:THREE.Scene|null=null,camera:THREE.PerspectiveCamera|null=null,controls:OrbitControls|null=null
 let model:THREE.Group|null=null,ro:ResizeObserver|null=null,frame=0,environment:THREE.WebGLRenderTarget|null=null,room:RoomEnvironment|null=null,pmrem:THREE.PMREMGenerator|null=null
 let plane:THREE.Mesh<THREE.CircleGeometry,THREE.Material>|null=null,groundTexture:THREE.CanvasTexture|null=null,auto=false,lastFocus:HTMLElement|null=null,entry:ModelEntry|null=null
 let target=new THREE.Vector3(),initial=new THREE.Vector3(),studySize:THREE.Vector3|null=null,studyFitPoints:THREE.Vector3[]=[],initialPolar=1,initialAzimuth=0,fittedDistance=0,lastAspect=0;let motion=false,motionTime=0,animateLife:((t:number)=>void)|null=null

 let studioAnchorY=0,lastContactTime=-1,lastContactFloor=Infinity,contactLayer:THREE.Group|null=null,contactGeo:THREE.PlaneGeometry|null=null,contactMap:THREE.CanvasTexture|null=null;
 const contactDisks:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>[]=[];
 function clearLandContacts(){lastContactTime=-1;lastContactFloor=Infinity;contactLayer?.removeFromParent();contactLayer=null;contactDisks.forEach(o=>o.material.dispose());contactDisks.length=0;contactGeo?.dispose();contactGeo=null;contactMap?.dispose();contactMap=null}
 function createLandContacts(){
  clearLandContacts();if(!scene||!riggedStudy||!activeFauna||isAvian(activeFauna))return;
  const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,.88)');g.addColorStop(.40,'rgba(255,255,255,.58)');g.addColorStop(.72,'rgba(255,255,255,.19)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  contactMap=new THREE.CanvasTexture(c);contactMap.colorSpace=THREE.SRGBColorSpace;contactGeo=new THREE.PlaneGeometry(1,1);contactLayer=new THREE.Group();contactLayer.name='Land fauna sole contact occlusion';scene.add(contactLayer);
  const paw=activeFauna==='bear'? .135:activeFauna==='boar'? .105:activeFauna==='wolf'||activeFauna==='snowcat'?.105:.084;
  for(let i=0;i<4;i++){const m=new THREE.Mesh(contactGeo,new THREE.MeshBasicMaterial({map:contactMap,color:'#14201d',transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-Math.PI/2;m.scale.set(studyRadius*paw,studyRadius*paw*1.32,1);m.renderOrder=2;contactLayer.add(m);contactDisks.push(m)}
 }
 function updateLandContacts(){
  if(!contactLayer||!riggedStudy||!renderer)return;
  const floor=habitatStage?-.008*studyRadius:plane?.position.y??-.002;if(lastContactTime===motionTime&&lastContactFloor===floor)return;lastContactTime=motionTime;lastContactFloor=floor;const points=riggedStudy.sampleLandContacts(),height=Math.max(studySize?.y??studyRadius,.05);
  let lit=0;const clearance:number[]=[];
  for(let i=0;i<contactDisks.length;i++){const disk=contactDisks[i],point=points[i];if(!point){disk.visible=false;continue}
   const h=Math.max(0,point.y-floor);clearance.push(h/height);disk.position.set(point.x,floor+.0015,point.z);
   disk.material.opacity=.58*(1-THREE.MathUtils.smoothstep(h,height*.004,height*.105));disk.visible=disk.material.opacity>.015;if(disk.visible)lit++;
  }
  renderer.domElement.dataset.landContactShadows=String(lit);renderer.domElement.dataset.landPawClearance=JSON.stringify(clearance.map(x=>+x.toFixed(4)))
 }

 const txt=()=>words[options.getLang()];const ct=()=>collectionWords[options.getLang()];const motionButton=q<HTMLButtonElement>('[data-model-action=motion]')
 const landmarkButton=q<HTMLButtonElement>('[data-model-action=landmark]')
 const landmarkNames:Record<string,{name:string;file:string}>={'psd-131':{name:'Vigerval · authored Gothic cathedral',file:'vigerval-cathedral.glb'},'psd-137':{name:'Arkheit · authored fortified river gate',file:'arkheit-river-gate.glb'},'psd-141':{name:'Seismit · authored merchant hall',file:'seismit-merchant-hall.glb'},'psd-181':{name:'Metronus · authored domed palace',file:'metronus-domed-palace.glb'},'psd-146':{name:'Fer · authored citadel keep',file:'fer-citadel-keep.glb'},'psd-145':{name:'Asaliy · authored council hall',file:'asaliy-council-hall.glb'},'psd-173':{name:'Karve · authored winter hall',file:'karve-winter-hall.glb'}}
 const focusWords={en:{open:'Inspect landmark details',close:'Show the whole city',download:'Download landmark · GLB'},ru:{open:'Рассмотреть достопримечательность',close:'Показать весь город',download:'Скачать достопримечательность · GLB'},uk:{open:'Розглянути пам’ятку',close:'Показати все місто',download:'Завантажити пам’ятку · GLB'}}
 let studioKey:THREE.DirectionalLight|null=null;let focusObject:THREE.Object3D|null=null,focusActive=false,fullFrame:{size:THREE.Vector3;points:THREE.Vector3[];radius:number;target:THREE.Vector3;polar:number;azimuth:number}|null=null

 function updateLocale(){
  const t=txt();dialog.querySelectorAll<HTMLButtonElement>('[data-model-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modelLang===options.getLang())));if(entry&&!entry.collection){const name=options.localizedTitle(entry.recordId??entry.id)??entry.title;q<HTMLElement>('#modelTitle').textContent=name;q<HTMLImageElement>('.model-concept img').alt=name;const desc=q<HTMLElement>('.model-life-description');desc.textContent=entry.description?.[options.getLang()]??'';desc.hidden=!desc.textContent}
  dialog.querySelectorAll<HTMLElement>('[data-model-word]').forEach(e=>e.textContent=t[e.dataset.modelWord as keyof typeof t]??'')
  const close=q<HTMLButtonElement>('.model-close');close.title=t.close;close.setAttribute('aria-label',t.close)
  spin.querySelector('span')!.textContent=auto?t.auto:t.stopped;spin.setAttribute('aria-pressed',String(auto))
  if(!motionButton.hidden){motionButton.innerHTML=icon(motion?'pause':'play')+'<span>'+(motion?ct().pause:ct().play)+'</span>';motionButton.setAttribute('aria-pressed',String(motion))}
  const fw=focusWords[options.getLang()];landmarkButton.querySelector('span')!.textContent=focusActive?fw.close:fw.open;landmarkButton.setAttribute('aria-pressed',String(focusActive));const ew=exportWords[options.getLang()];exportButton.querySelector('span')!.textContent=focusActive?fw.download:ew.download;if(!exporting)exportNote.textContent=ew.hint;
  renderFaunaControls();if(entry?.collection){q<HTMLElement>('#modelTitle').textContent=entry.collection.title[options.getLang()];q<HTMLElement>('[data-model-word=subtitle]').textContent=ct().motion;q<HTMLElement>('.model-life-description').textContent=entry.collection.description[options.getLang()];renderCatalog(entry.collection.id);motionButton.innerHTML=icon(motion?'pause':'play')+'<span>'+ (motion?ct().pause:ct().play)+'</span>';motionButton.setAttribute('aria-pressed',String(motion))}

 }
 function renderCatalog(id:string){const l=options.getLang(),catalog=q<HTMLElement>('.model-catalog'),w=ct();const entries=collectionEntries;catalog.innerHTML=(['ship','animal','bird','wagon'] as const).map(k=>'<section><h3>'+w[k]+'</h3><div>'+entries.filter(e=>e.category===k).map(e=>'<button type="button" data-life-id="'+e.id+'" aria-pressed="'+(e.id===id)+'">'+'<img alt="" src="'+asset('map/3d/collection/'+e.id+'.webp')+'">'+'<span>'+e.title[l]+'</span>'+'</button>').join('')+'</div></section>').join('')}
 function setMotion(enabled:boolean){motion=enabled;updateLocale()}
 function setSpin(enabled:boolean){auto=enabled;if(controls)controls.autoRotate=enabled;spin.innerHTML=(enabled?icon('pause'):icon('play'))+'<span></span>';updateLocale()}
 /** A tall, narrow spire has empty top corners in its full bounding box.
  * Slice static architecture into conservative horizontal envelopes of the
  * actual vertices instead, so the camera allows closer scrutiny without
  * cropping the roof, base, or spire. Animated studies keep their full box. */
 function silhouetteFitPoints(size:THREE.Vector3,detail:boolean,subject:THREE.Object3D|null=model,minY=0){
  const box=()=>{const points:THREE.Vector3[]=[];for(const x of [-size.x/2,size.x/2])for(const y of [0,size.y])for(const z of [-size.z/2,size.z/2])points.push(new THREE.Vector3(x,y,z));return points}
  if(!detail||!subject||size.y<.01)return box()
  const bands=18,spans=Array.from({length:bands},()=>({minX:Infinity,minY:Infinity,minZ:Infinity,maxX:-Infinity,maxY:-Infinity,maxZ:-Infinity})),point=new THREE.Vector3()
  subject.updateWorldMatrix(true,true)
  subject.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const pos=o.geometry.getAttribute('position');if(!pos)return
   for(let i=0;i<pos.count;i++){point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);const slice=spans[Math.min(bands-1,Math.max(0,Math.floor((point.y-minY)/size.y*bands)))];slice.minX=Math.min(slice.minX,point.x);slice.minY=Math.min(slice.minY,point.y);slice.minZ=Math.min(slice.minZ,point.z);slice.maxX=Math.max(slice.maxX,point.x);slice.maxY=Math.max(slice.maxY,point.y);slice.maxZ=Math.max(slice.maxZ,point.z)}
  })
  const points:THREE.Vector3[]=[]
  for(const slice of spans){if(!Number.isFinite(slice.minX))continue;for(const x of [slice.minX,slice.maxX])for(const y of [slice.minY,slice.maxY])for(const z of [slice.minZ,slice.maxZ])points.push(new THREE.Vector3(x,y,z))}
  return points.length?points:box()
 }
 /** Frame the actual model bounds, in both axes of the real viewing area.
  * A dozen azimuth samples reserve enough room for normal studio rotation.
  * The bounds are already centered horizontally and grounded at local y=0. */
 function studyFitDistance(aspect:number){
  if(!studySize||!camera)return initial.distanceTo(target)
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),fill=entry?.collection?.species?.77:.85
  let distance=studyRadius*.95
  const directions=[initialAzimuth,...Array.from({length:16},(_,i)=>i*Math.PI*2/16)]
  for(const angle of directions){
   const forward=new THREE.Vector3().setFromSpherical(new THREE.Spherical(1,initialPolar,angle)),right=new THREE.Vector3(0,1,0).cross(forward).normalize(),up=forward.clone().cross(right).normalize()
   for(const point of studyFitPoints){
    const v=point.clone().sub(target),extent=Math.max(Math.abs(v.dot(right))/(tan*Math.max(.18,aspect)*fill),Math.abs(v.dot(up))/(tan*fill))
    distance=Math.max(distance,v.dot(forward)+extent)
   }
  }
  return distance
 }
 function recordFit(){
  if(!renderer||!camera||!studySize)return
  camera.updateMatrixWorld(true)
  const projected=studyFitPoints.map(p=>p.clone().project(camera!))
  renderer.domElement.dataset.fitCoverage=Math.max((Math.max(...projected.map(p=>p.x))-Math.min(...projected.map(p=>p.x)))/2,(Math.max(...projected.map(p=>p.y))-Math.min(...projected.map(p=>p.y)))/2).toFixed(3)
  renderer.domElement.dataset.fitEdge=Math.max(...projected.flatMap(p=>[Math.abs(p.x),Math.abs(p.y)])).toFixed(3)
  renderer.domElement.dataset.fitDistance=fittedDistance.toFixed(3);renderer.domElement.dataset.fitAspect=camera.aspect.toFixed(3);renderer.domElement.dataset.fitEnvelope=String(studyFitPoints.length)
 }
 function fit(){
  if(!renderer||!camera)return
  const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1),aspect=w/h
  renderer.setSize(w,h,false);camera.aspect=aspect;camera.updateProjectionMatrix()
  if(studySize&&controls&&Math.abs(lastAspect-aspect)>.001){
   const old=fittedDistance||initial.distanceTo(target),next=studyFitDistance(aspect),ratio=next/Math.max(.001,old),direction=new THREE.Vector3().setFromSpherical(new THREE.Spherical(next,initialPolar,initialAzimuth))
   initial=direction.add(target);fittedDistance=next;lastAspect=aspect
   // Preserve intentional user zoom/rotation on a resize or language update.
   if(!habitatStage){camera.position.sub(target).multiplyScalar(ratio).add(target);controls.minDistance=Math.max(studyRadius*.8,next*.50);controls.maxDistance=Math.max(studyRadius*5.2,next*2.35)}
   controls.update();recordFit()
  }
 }
 function reset(){
  if(!camera||!controls)return
  camera.position.copy(initial);if(habitatStage&&activeFauna&&isAvian(activeFauna)){const dist=initial.distanceTo(target)*.97;camera.position.setFromSpherical(new THREE.Spherical(dist,1.39,initialAzimuth)).add(target)}else if(habitatStage)camera.position.sub(target).multiplyScalar(1.10).add(target);camera.zoom=1;camera.updateProjectionMatrix();controls.target.copy(target);controls.update();recordFit()
 }
 function toggleLandmark(){
  if(!focusObject||!model||!camera||!controls||!renderer||!studySize)return
  setSpin(false)
  if(!focusActive){
    fullFrame={size:studySize.clone(),points:studyFitPoints.slice(),radius:studyRadius,target:target.clone(),polar:initialPolar,azimuth:initialAzimuth}
    for(const o of model.children)o.visible=o===focusObject
    model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(focusObject),size=bounds.getSize(new THREE.Vector3())
    studySize=size;studyRadius=Math.max(.2,size.x,size.y,size.z);studyFitPoints=silhouetteFitPoints(size,true,focusObject,bounds.min.y)
    target=bounds.getCenter(new THREE.Vector3());target.y=bounds.min.y+size.y*.48
    initialPolar=1.05;initialAzimuth=.60
    if(plane)plane.position.y=bounds.min.y-.006
    focusActive=true
  }else if(fullFrame){
    for(const o of model.children)o.visible=true
    studySize=fullFrame.size;studyFitPoints=fullFrame.points;studyRadius=fullFrame.radius;target=fullFrame.target;initialPolar=fullFrame.polar;initialAzimuth=fullFrame.azimuth
    if(plane)plane.position.y=-.012
    focusActive=false
  }
  renderer.domElement.dataset.detailFocus=focusActive?'landmark':'city'
  if(studioKey){studioKey.position.copy(target).add(new THREE.Vector3(-studyRadius*3,studyRadius*5,studyRadius*3));studioKey.target.position.copy(target);studioKey.target.updateMatrixWorld();studioKey.shadow.camera.left=studioKey.shadow.camera.bottom=-studyRadius*1.65;studioKey.shadow.camera.right=studioKey.shadow.camera.top=studyRadius*1.65;studioKey.shadow.camera.far=studyRadius*12;studioKey.shadow.camera.updateProjectionMatrix();studioKey.shadow.normalBias=.006*studyRadius;studioKey.shadow.needsUpdate=true}
  fittedDistance=0;lastAspect=0;initial=new THREE.Vector3().setFromSpherical(new THREE.Spherical(studyRadius*2,initialPolar,initialAzimuth)).add(target)
  controls.target.copy(target);camera.position.copy(initial);controls.minDistance=studyRadius*.75;controls.maxDistance=studyRadius*6;controls.update();fit();reset();updateLocale()
 }
 let habitatStage:Awaited<ReturnType<typeof createWildlifeHabitat>>|null=null,habitatRequested=false,habitatToken=0,studyRadius=1;let habitatLights:{key:THREE.DirectionalLight;hemi:THREE.HemisphereLight;fill:THREE.DirectionalLight;rim:THREE.DirectionalLight;base:number[];keyPos:THREE.Vector3}|null=null;const habitatButton=q<HTMLButtonElement>('[data-model-action=habitat]');
 let activeFauna:FaunaSpecies|null=null,riggedStudy:ReturnType<typeof createRiggedFauna>=null,faunaClip='idle';const faunaControls=q<HTMLElement>('.model-fauna-controls'),faunaSelect=q<HTMLSelectElement>('[data-fauna-clip]');
 const clipWords:Record<string,Record<Lang,string>>={'idle-chew':{en:'Chew',ru:'Жевать',uk:'Жувати'},alert:{en:'Alert',ru:'Насторожиться',uk:'Насторожитися'},'lie-down':{en:'Lie down',ru:'Лечь',uk:'Лягти'},roar:{en:'Roar',ru:'Реветь',uk:'Ревіти'},sit:{en:'Sit',ru:'Сесть',uk:'Сісти'},pounce:{en:'Pounce',ru:'Прыжок',uk:'Стрибок'},walk:{en:'Walk',ru:'Шаг',uk:'Крок'},trot:{en:'Trot / pace',ru:'Рысь / иноходь',uk:'Рись / інохідь'},run:{en:'Run',ru:'Бег',uk:'Біг'},idle:{en:'Idle',ru:'Покой',uk:'Спокій'},canter:{en:'Canter',ru:'Галоп',uk:'Галоп'},jump:{en:'Jump',ru:'Прыжок',uk:'Стрибок'},'look-around':{en:'Look around',ru:'Осмотреться',uk:'Озирнутися'},howl:{en:'Howl',ru:'Вой',uk:'Виття'},browse:{en:'Browse leaves',ru:'Кормиться',uk:'Живитися'},fly:{en:'Flight',ru:'Полет',uk:'Політ'},glide:{en:'Glide',ru:'Планирование',uk:'Планерування'},peck:{en:'Peck',ru:'Клевать',uk:'Клювати'},call:{en:'Call',ru:'Голос',uk:'Голос'},'bank turn':{en:'Bank turn',ru:'Вираж',uk:'Віраж'},'take off':{en:'Take off',ru:'Взлет',uk:'Зліт'},land:{en:'Land',ru:'Посадка',uk:'Посадка'},sniff:{en:'Sniff',ru:'Принюхаться',uk:'Принюхатися'}}
 const habitatWords={en:{on:'Return to studio',off:'Explore natural habitat',loading:'Building habitat…'},ru:{on:'Вернуться в студию',off:'Живая среда обитания',loading:'Загрузка окружения…'},uk:{on:'Повернутися до студії',off:'Живе середовище існування',loading:'Завантаження середовища…'}} as const
 function renderHabitatControl(){const l=options.getLang();habitatButton.hidden=!activeFauna;habitatButton.disabled=habitatRequested&&!habitatStage;habitatButton.textContent=habitatRequested?(habitatStage?habitatWords[l].on:habitatWords[l].loading):habitatWords[l].off;habitatButton.setAttribute('aria-pressed',String(!!habitatStage));const kicker=q<HTMLElement>('[data-model-word=geometry]');const labels={en:{'arid-steppe':'Arid steppe',meadow:'Living meadow',woodland:'Living woodland','boreal-winter':'Winter habitat'},ru:{'arid-steppe':'Сухая степь',meadow:'Живая поляна',woodland:'Живой лес','boreal-winter':'Зимняя среда'},uk:{'arid-steppe':'Сухий степ',meadow:'Жива галявина',woodland:'Живий ліс','boreal-winter':'Зимове середовище'}} as const;const flightLabels={en:{'coastal-flight':'Coastal flight','woodland-flight':'Woodland flight','highland-flight':'Highland flight'},ru:{'coastal-flight':'Полёт над побережьем','woodland-flight':'Полёт над лесом','highland-flight':'Полёт над нагорьем'},uk:{'coastal-flight':'Політ над узбережжям','woodland-flight':'Політ над лісом','highland-flight':'Політ над нагір’ям'}} as const;if(kicker)kicker.textContent=habitatStage?(labels[l][habitatStage.biome as keyof typeof labels.en]??flightLabels[l][habitatStage.biome as keyof typeof flightLabels.en]):txt().geometry}
 function clearHabitat(){habitatRequested=false;habitatToken++;habitatStage?.dispose();habitatStage=null;if(scene){scene.background=null;scene.fog=null;if(activeFauna)scene.environmentIntensity=.55}if(habitatLights){const l=habitatLights;[l.key.intensity,l.hemi.intensity,l.fill.intensity,l.rim.intensity]=l.base;l.key.position.copy(l.keyPos);const c=l.key.shadow.camera;c.left=-studyRadius*1.6;c.right=studyRadius*1.6;c.top=studyRadius*1.6;c.bottom=-studyRadius*1.6;c.updateProjectionMatrix()}if(plane)plane.visible=true;if(model&&activeFauna&&!isAvian(activeFauna))model.position.y=studioAnchorY;if(renderer){renderer.domElement.dataset.habitat='studio';delete renderer.domElement.dataset.habitatBiome;renderer.domElement.dataset.habitatTrees='0';renderer.domElement.dataset.habitatBroadleaf='0';renderer.domElement.dataset.habitatProps='0';renderer.domElement.dataset.habitatGrass='0';renderer.domElement.dataset.habitatDetailTrees='0';renderer.domElement.dataset.habitatAtmosphere='0';renderer.domElement.dataset.habitatUnderstory='0';if(activeFauna)renderer.toneMappingExposure=.96}if(controls)controls.maxDistance=studyRadius*5.2;dialog.classList.remove('habitat-active');renderHabitatControl()}
 async function toggleHabitat(){
  if(!activeFauna||!scene||!renderer||!controls)return;
  if(habitatRequested){clearHabitat();reset();return};if(isAvian(activeFauna)&&!['fly','glide','bank turn'].includes(faunaClip)){faunaClip='fly';faunaSelect.value='fly';riggedStudy?.setClip('fly',0);motionTime=0;setMotion(true)}
  habitatRequested=true;const token=++habitatToken,owner=scene,species=activeFauna;renderHabitatControl()
  try{const next=isAvian(species)?await (await import('./scene-avian-habitat')).createAvianHabitat(studyRadius,species as 'hawk'|'raven'|'gull'):await (await import('./scene-wildlife-habitat')).createWildlifeHabitat(studyRadius,species);if(!dialog.open||token!==habitatToken||scene!==owner||!renderer||!controls){next.dispose();return}
   habitatStage=next;scene.add(next.group);scene.background=next.background;scene.fog=next.fog;scene.environmentIntensity=species==='horse'?.33:.27;renderer.toneMappingExposure=.88;if(habitatLights){const l=habitatLights;l.key.intensity=2.85;l.hemi.intensity=isAvian(species)?.98:.78;l.fill.intensity=isAvian(species)?.75:.55;l.rim.intensity=isAvian(species)?.72:.38;l.key.position.copy(new THREE.Vector3(-studyRadius*3.9,studyRadius*3.35,studyRadius*3.1));const c=l.key.shadow.camera;const cover=isAvian(species)?2.3:3.75;c.left=-studyRadius*cover;c.right=studyRadius*cover;c.top=studyRadius*cover;c.bottom=-studyRadius*cover;c.updateProjectionMatrix()}if(plane)plane.visible=false;if(model&&!isAvian(species))model.position.y=studioAnchorY-.008*studyRadius;controls.maxDistance=studyRadius*3.4;setSpin(false);reset();dialog.classList.add('habitat-active');renderer.domElement.dataset.habitat='natural-3d';renderer.domElement.dataset.habitatBiome=next.biome;renderer.domElement.dataset.habitatTrees=String(next.trees);renderer.domElement.dataset.habitatBroadleaf=String('broadleaf' in next?next.broadleaf:0);renderer.domElement.dataset.habitatProps=String(next.props);renderer.domElement.dataset.habitatGrass=String(next.grass);renderer.domElement.dataset.habitatDetailTrees=String(next.detailTrees);renderer.domElement.dataset.habitatAtmosphere=String(next.atmosphere);renderer.domElement.dataset.habitatUnderstory=String(next.understory);renderHabitatControl()
  }catch(e){console.warn('Habitat unavailable:',e);if(token===habitatToken)clearHabitat()}
 }
 function renderFaunaControls(){faunaControls.hidden=!riggedStudy;if(!riggedStudy)return;renderHabitatControl();const l=options.getLang();faunaControls.querySelector('label span')!.textContent=({en:'Skeletal animation',ru:'Скелетная анимация',uk:'Скелетна анімація'})[l];faunaSelect.innerHTML=riggedStudy.clips.filter(n=>n!=='death').map(n=>'<option value="'+n+'">'+(n==='trot'?(activeFauna==='camel'?{en:'Pace',ru:'Иноходь',uk:'Інохідь'}[l]:activeFauna==='bear'?{en:'Running walk',ru:'Быстрый шаг',uk:'Швидкий крок'}[l]:{en:'Trot',ru:'Рысь',uk:'Рись'}[l]):clipWords[n]?.[l]??n)+'</option>').join('');faunaSelect.value=faunaClip;const credit=faunaControls.querySelector('a')!;const bird=activeFauna&&isAvian(activeFauna);credit.href=bird?'https://vinish.dev/free-3d-models/':'https://grab3d.com/';credit.textContent=bird?({en:'Vinish.dev · CC BY 4.0 · optimized for WEND',ru:'Vinish.dev · CC BY 4.0 · адаптация WEND',uk:'Vinish.dev · CC BY 4.0 · адаптація WEND'})[l]:({en:'Base mesh & motion: Grab3D · CC0 · adapted for WEND',ru:'Основа и анимации: Grab3D · CC0 · адаптация WEND',uk:'Основа й анімації: Grab3D · CC0 · адаптація WEND'})[l]}
 faunaSelect.addEventListener('change',()=>{faunaClip=faunaSelect.value;if(activeFauna&&isAvian(activeFauna)&&habitatRequested&&!['fly','glide','bank turn'].includes(faunaClip)){clearHabitat();reset()}if(activeFauna&&!isAvian(activeFauna)){riggedStudy?.setClip(faunaClip,.32);setMotion(true)}else{riggedStudy?.setClip(faunaClip,0);motionTime=0;animateLife?.(0);setMotion(true)}})
 let exporting=false;const exportButton=q<HTMLButtonElement>('[data-model-action=export]');const exportNote=q<HTMLElement>('.model-export-note');
 let disposeStudy:(()=>void)|null=null
 async function downloadModel(){
   if(!model||exporting||!entry)return;exporting=true;exportButton.disabled=true;const w=exportWords[options.getLang()],id=entry.id,source=model,anim=animateLife,t=motionTime;exportNote.textContent=w.busy;
   try{const focal=focusActive?landmarkNames[id]?.file:undefined;const precise=focal?await fetch(asset('map/3d/landmarks/'+focal)).then(r=>{if(!r.ok)throw Error('Landmark export unavailable');return r.arrayBuffer()}):undefined;const fauna=activeFauna?getFaunaSource(activeFauna,'study'):undefined;const exported=precise?{buffer:precise,tracks:0}:fauna?{buffer:fauna.buffer,tracks:fauna.gltf.animations.reduce((n,c)=>n+c.tracks.length,0)}:await (await import('./scene-export')).exportStudy(source,anim,t);const href=URL.createObjectURL(new Blob([exported.buffer],{type:'model/gltf-binary'})),a=document.createElement('a');a.href=href;a.download=focal?'WEND-'+focal:'WEND-'+id+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(href),10000);if(entry?.id===id)exportNote.textContent=w.done+(exported.tracks?' · '+exported.tracks+' '+w.channels:'');}
   catch(err){console.warn('WEND model export unavailable',err);if(entry?.id===id)exportNote.textContent=w.error}
   finally{exporting=false;exportButton.disabled=false}
 }
 function stop(){
  clearHabitat();studioKey=null;focusObject=null;focusActive=false;fullFrame=null;landmarkButton.hidden=true;habitatLights=null;disposeStudy?.();disposeStudy=null;riggedStudy=null;activeFauna=null;faunaControls.hidden=true;
  if(frame)cancelAnimationFrame(frame);frame=0
  ro?.disconnect();ro=null;controls?.dispose();controls=null;model?.removeFromParent();model=null;animateLife=null;motionTime=0
  clearLandContacts();plane?.geometry.dispose();plane?.material.dispose();plane=null;groundTexture?.dispose();groundTexture=null
  room?.dispose();room=null;environment?.dispose();environment=null;pmrem?.dispose();pmrem=null
  renderer?.dispose();renderer?.forceContextLoss();renderer=null;host.replaceChildren();scene=null;camera=null
  document.body.classList.remove('model-inspector-open')
 }
 function close(){if(dialog.open)dialog.close();else stop()}
 dialog.addEventListener('close',()=>{stop();const target=lastFocus?.isConnected?lastFocus:document.querySelector<HTMLElement>('dialog.model-index-dialog[open] [data-model-index-id="'+(entry?.id??'')+'"]')??document.querySelector<HTMLElement>('dialog.model-index-dialog[open] .model-index-close')??document.querySelector<HTMLElement>(entry?.collection?'[data-action=collection]':'[data-action=model-focus]');target?.focus({preventScroll:true});lastFocus=null})
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 dialog.addEventListener('click',e=>{
  const locale=(e.target as HTMLElement).closest<HTMLElement>('[data-model-lang]')?.dataset.modelLang;if(locale){options.setLang(locale as Lang);return}
  const action=(e.target as HTMLElement).closest<HTMLElement>('[data-model-action]')?.dataset.modelAction
  const life=(e.target as HTMLElement).closest<HTMLElement>('[data-life-id]')?.dataset.lifeId;if(life){openCollection(life);return}
  if(action==='close')close();else if(action==='spin')setSpin(!auto);else if(action==='motion')setMotion(!motion);else if(action==='reset')reset();else if(action==='export')void downloadModel();else if(action==='habitat')void toggleHabitat();else if(action==='landmark')toggleLandmark()
 })
 function openCollection(id='longship'){const item=inspectableFaunaEntries.find(e=>e.id===id)??collectionEntries[0];return open({id:item.id,kind:'collection',title:item.title[options.getLang()],xy:[0,0],collection:item})}
 function open(next:ModelEntry){
  if(!next.collection&&next.kind!=='country-heraldry'&&!hasSettlementModel(next.kind,next.id))return false
  if(dialog.open)stop()
  entry=next;q<HTMLElement>('.model-side').scrollTop=0;if(!dialog.open)lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null
  const isLife=!!next.collection,signatureCity=!isLife&&(['capital'].includes(next.kind)||['psd-131','psd-177','psd-179','psd-182'].includes(next.id));dialog.classList.toggle('signature-city',signatureCity);dialog.classList.toggle('living-collection',isLife);q<HTMLElement>('.model-catalog').hidden=!isLife;q<HTMLElement>('.model-life-description').hidden=!isLife&&!next.description;q<HTMLElement>('.model-coordinates').hidden=isLife;motionButton.hidden=!isLife;motion=isLife&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  q<HTMLElement>('#modelTitle').textContent=next.title
  const fig=q<HTMLElement>('.model-concept');fig.hidden=!next.art
  if(next.art){const img=fig.querySelector('img')!;img.src=asset(next.art);img.alt=next.title}
  q<HTMLElement>('.model-coordinates strong').textContent=next.xy.map(n=>(n*100).toFixed(2)).join(' · ')
  error.hidden=true;exportButton.hidden=false;q<HTMLElement>('.model-viewer-tools').hidden=false
  updateLocale()
  if(!dialog.open)dialog.showModal();document.body.classList.add('model-inspector-open')
  const species=next.collection?.species;
  const wagonSpecies=next.collection?.category==='wagon'?'horse':null;
  if(wagonSpecies&&!faunaReady(wagonSpecies,'study')&&!faunaFailed(wagonSpecies,'study')){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading detailed harness horse…',ru:'Загрузка упряжной лошади…',uk:'Завантаження запряженого коня…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;void preloadFauna(wagonSpecies,'study').then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(species&&!faunaReady(species,'study')&&!faunaFailed(species,'study')){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading detailed animal…',ru:'Загрузка детальной модели…',uk:'Завантаження детальної моделі…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadFauna(species,'study').then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(next.id==='psd-131'&&!vigervalCathedralReady()&&!vigervalCathedralFailed()){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading authored Gothic cathedral…',ru:'Загрузка готического собора…',uk:'Завантаження готичного собору…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadVigervalCathedral().then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(next.id==='psd-137'&&!arkheitGateReady()&&!arkheitGateFailed()){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading authored river gate…',ru:'Загрузка речных ворот…',uk:'Завантаження річкової брами…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadArkheitGate().then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(next.id==='psd-141'&&!seismitHallReady()&&!seismitHallFailed()){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading authored merchant hall…',ru:'Загрузка торговой ратуши…',uk:'Завантаження торгової ратуші…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadSeismitHall().then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(next.id==='psd-181'&&!metronusPalaceReady()&&!metronusPalaceFailed()){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading authored domed palace…',ru:'Загрузка дворца с куполом…',uk:'Завантаження палацу з куполом…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadMetronusPalace().then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(next.id==='psd-146'&&!ferKeepReady()&&!ferKeepFailed()){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading authored citadel keep…',ru:'Загрузка крепости Фер…',uk:'Завантаження фортеці Фер…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadFerKeep().then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(next.id==='psd-145'&&!asaliyHallReady()&&!asaliyHallFailed()){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading authored council hall…',ru:'Загрузка зала совета…',uk:'Завантаження зали ради…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadAsaliyHall().then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  if(next.id==='psd-173'&&!karveHallReady()&&!karveHallFailed()){
    const loading=document.createElement('div');loading.className='model-fauna-loading';loading.setAttribute('role','status');loading.textContent=({en:'Loading authored winter hall…',ru:'Загрузка зимнего зала…',uk:'Завантаження зимової зали…'})[options.getLang()];host.replaceChildren(loading);exportButton.disabled=true;
    void preloadKarveHall().then(()=>{if(dialog.open&&entry===next){exportButton.disabled=false;open(next)}});return true
  }
  exportButton.disabled=false;
  if(species==='wolf'&&faunaFailed(species,'study')){error.hidden=false;exportButton.hidden=true;return true}
  try{
   renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setClearColor('#111d20',0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace
   renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=next.collection?.species?.96:next.collection?1.25:1.02;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
   renderer.domElement.setAttribute('aria-label',next.title);host.append(renderer.domElement)
   scene=new THREE.Scene();room=new RoomEnvironment();pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(room,.07);scene.environment=environment.texture;scene.environmentIntensity=next.collection?.55:.38
   const hemi=new THREE.HemisphereLight('#d6e4f5','#544035',next.collection?.species==='raven'?1.68:next.collection?.species?1.14:next.collection?1.45:1.22);scene.add(hemi)
   const key=new THREE.DirectionalLight('#fff0d1',next.collection?.species?2.12:next.collection?2.6:2.35);key.position.set(-4,7,5);scene.add(key)
   const fill=new THREE.DirectionalLight('#7899b6',next.collection?.species==='raven'?1.32:next.collection?.species?.8:next.collection?1.3:.94);fill.position.set(4,3,-3);scene.add(fill)
   const rim=new THREE.DirectionalLight('#ffc882',next.collection?.species?.82:next.collection?1.1:.88);rim.position.set(-2,5,-5);scene.add(rim)
   delete renderer.domElement.dataset.bannerRealm;delete renderer.domElement.dataset.animatedBanners;delete renderer.domElement.dataset.bannerVertices;delete renderer.domElement.dataset.motionTime;if(next.collection){const c=next.collection;model=new THREE.Group();if(c.category==='ship'){const life=shipModel(c.index);life.wake.visible=false;life.wake.removeFromParent();life.wake.geometry.dispose();life.wake.material.dispose();model.add(life.root);animateLife=t=>{life.animate(t,0);life.root.rotation.z=Math.sin(t*.75)*.033;life.root.rotation.x=Math.sin(t*.95)*.026}}else if(c.category==='animal'||c.category==='bird'&&c.species&&faunaReady(c.species,'study')){const rig=c.species?createRiggedFauna(c.species,c.index,'study'):null;if(rig){riggedStudy=rig;activeFauna=c.species!;faunaClip=isAvian(c.species!)?'fly':'idle';if(!isAvian(c.species!)){rig.setClip('idle',0);rig.animate(0,0,'idle')}model.add(rig.root);animateLife=t=>rig.animate(t,0,faunaClip);disposeStudy=rig.dispose;renderFaunaControls()}else{const life=c.species&&!isAvian(c.species)&&ambientFaunaEntries.some(x=>x.id===c.id)?faunaSilhouette(c.species as LandFaunaSpecies,c.index):animalModel(!!c.deer,c.index);model.add(life.root);animateLife=t=>life.animate(t,0)}}else if(c.category==='wagon'){const life=createCaravanStudy(c.index);model.add(life.root);animateLife=life.animate;disposeStudy=life.dispose;renderer.domElement.dataset.riggedWagonHorse=String(!!life.root.userData.riggedWagonHorse);renderer.domElement.dataset.horseJoints=String(life.root.userData.horseJoints??0);renderer.domElement.dataset.harnessError=String(life.root.userData.harnessError??0)}else{const life=birdModel(c.index);model.add(life.root);animateLife=t=>{const f=Math.sin(t*5.4)*.60;life.left.rotation.z=f;life.right.rotation.z=-f;life.animate(t,0)}}}else {model=next.kind==='country-heraldry'?heraldicModel(next.id):settlementModel(next.kind,next.id,true);const wheel=model.getObjectByName('atlas-water-wheel');let banners=0,bannerVertices=0,nativeCloth=0,nativeClothVertices=0;model.traverse(o=>{if(o instanceof THREE.Mesh&&(o.geometry.getAttribute('bannerBend')||o.geometry.getAttribute('nativeClothBend'))){banners++;bannerVertices+=(o.geometry.getAttribute('bannerBend')||o.geometry.getAttribute('nativeClothBend')).count;if(o.geometry.getAttribute('nativeClothBend')){nativeCloth++;nativeClothVertices+=o.geometry.getAttribute('nativeClothBend').count}}});renderer.domElement.dataset.nativeCloth=String(nativeCloth);renderer.domElement.dataset.nativeClothVertices=String(nativeClothVertices);renderer.domElement.dataset.animatedBanners=String(banners);renderer.domElement.dataset.bannerVertices=String(bannerVertices);if(model.userData.bannerRealm)renderer.domElement.dataset.bannerRealm=model.userData.bannerRealm;if(wheel||banners){animateLife=t=>{if(wheel)wheel.rotation.z=t*.45;if(banners)setArchitectureWind(t)};motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;motionButton.hidden=false;motionButton.innerHTML=icon(motion?'pause':'play')+'<span>'+(motion?ct().pause:ct().play)+'</span>';motionButton.setAttribute('aria-pressed',String(motion))}}
   let triangles=0,snowTriangles=0
   model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;const count=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;triangles+=count;if(o.name.endsWith('snow')&&o.name.startsWith('Wend architecture'))snowTriangles+=count}})
   renderer.domElement.dataset.archetype=String(model.userData.modelArchetype??'study');renderer.domElement.dataset.signatureCathedral=String(!!model.userData.signatureCathedral);renderer.domElement.dataset.signatureArkheitGate=String(!!model.userData.signatureArkheitGate);renderer.domElement.dataset.signatureSeismitHall=String(!!model.userData.signatureSeismitHall);renderer.domElement.dataset.signatureMetronusPalace=String(!!model.userData.signatureMetronusPalace);renderer.domElement.dataset.signatureFerKeep=String(!!model.userData.signatureFerKeep);renderer.domElement.dataset.signatureAsaliyHall=String(!!model.userData.signatureAsaliyHall);renderer.domElement.dataset.signatureKarveHall=String(!!model.userData.signatureKarveHall);if(model.userData.heraldicRelief)renderer.domElement.dataset.heraldicRelief=String(model.userData.heraldicRelief)
   renderer.domElement.dataset.triangles=String(Math.round(triangles));renderer.domElement.dataset.snowTriangles=String(Math.round(snowTriangles));if(activeFauna&&riggedStudy){renderer.domElement.dataset.riggedFauna=activeFauna;renderer.domElement.dataset.joints=String(riggedStudy.bones.length);renderer.domElement.dataset.clips=riggedStudy.clips.join(',')}scene.add(model)
   const bounds=new THREE.Box3().setFromObject(model,!!activeFauna&&!isAvian(activeFauna)),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),radius=Math.max(size.x,size.y,size.z,.2);studyRadius=radius;studySize=size.clone();fittedDistance=0;lastAspect=0;renderer.domElement.dataset.habitat='studio'
   model.position.sub(center);model.position.y-=bounds.min.y-center.y;studioAnchorY=model.position.y
   focusObject=landmarkNames[next.id]?model.getObjectByName(landmarkNames[next.id].name)??null:null;landmarkButton.hidden=!focusObject;renderer.domElement.dataset.detailFocus='city';updateLocale()
   studyFitPoints=silhouetteFitPoints(size,!next.collection)
   target=new THREE.Vector3(0,size.y*(signatureCity?.44:.51),0)
   studioKey=key;key.position.copy(new THREE.Vector3(-radius*3,radius*5,radius*3));key.target.position.copy(target);scene.add(key.target);key.castShadow=true
   key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-radius*1.6;key.shadow.camera.right=radius*1.6;key.shadow.camera.top=radius*1.6;key.shadow.camera.bottom=-radius*1.6;key.shadow.camera.near=.01;key.shadow.camera.far=radius*12;key.shadow.bias=-.0003;key.shadow.normalBias=activeFauna&&!isAvian(activeFauna)?.002*radius:.006*radius;if(activeFauna)habitatLights={key,hemi,fill,rim,base:[key.intensity,hemi.intensity,fill.intensity,rim.intensity],keyPos:key.position.clone()}
   if(activeFauna&&!isAvian(activeFauna)){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d')!,gradient=ctx.createRadialGradient(128,128,40,128,128,128);gradient.addColorStop(0,'rgba(83,94,77,1)');gradient.addColorStop(.67,'rgba(62,76,64,.88)');gradient.addColorStop(1,'rgba(34,49,44,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);let seed=2001;for(let i=0;i<1800;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed/4294967296*256;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed/4294967296*256;const r=Math.hypot(x-128,y-128);if(r>100)continue;ctx.fillStyle=i%3===0?'rgba(198,183,143,.16)':'rgba(18,30,21,.10)';ctx.fillRect(x,y,1.5,1.5)}groundTexture=new THREE.CanvasTexture(c);groundTexture.colorSpace=THREE.SRGBColorSpace;plane=new THREE.Mesh(new THREE.CircleGeometry(radius*1.40,72),new THREE.MeshStandardMaterial({map:groundTexture,roughness:1,transparent:true,depthWrite:false,side:THREE.DoubleSide}));plane.rotation.x=-Math.PI/2;plane.position.y=-.002;plane.receiveShadow=true;scene.add(plane);createLandContacts()}else{plane=new THREE.Mesh(new THREE.CircleGeometry(radius*1.95,72),new THREE.ShadowMaterial({opacity:next.collection?.category==='bird'?.13:next.collection?.category==='animal'?.19:.25}));plane.rotation.x=-Math.PI/2;plane.position.y=next.collection?.category==='bird'?-radius*.34:-.012;plane.receiveShadow=true;scene.add(plane)}
   camera=new THREE.PerspectiveCamera(36,1,.01,Math.max(20,radius*35))
   const ang=next.kind==='country-heraldry'?-.32:next.collection?.category==='wagon'?1.15:next.collection?.category==='animal'?1.14:next.collection?.category==='ship'?1.1:next.collection?.category==='bird'?.45:.70,polar=next.kind==='country-heraldry'?.93:next.collection?.category==='wagon'?1.08:next.collection?.category==='animal'?1.39:next.collection?.category==='bird'?1.18:next.collection?.category==='ship'?1.0:signatureCity?1.02:.84,d=radius*(next.collection?.category==='animal'?2.75:next.collection?.category==='bird'?1.92:next.collection?1.92:signatureCity?(next.id==='psd-137'&&host.clientWidth>600?2.17:2.52):2.06)
   initialPolar=polar;initialAzimuth=ang;initial=new THREE.Vector3().setFromSpherical(new THREE.Spherical(d,polar,ang)).add(target);camera.position.copy(initial)
   controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(target);controls.enableDamping=true;controls.dampingFactor=.09;controls.enablePan=false;controls.minDistance=radius*1.55;controls.maxDistance=radius*5.2;controls.minPolarAngle=.18;controls.maxPolarAngle=Math.PI*.53;controls.autoRotateSpeed=.44;controls.addEventListener('start',()=>setSpin(false));controls.update()
   setSpin(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   ro=new ResizeObserver(fit);ro.observe(host);fit()
   let prev=performance.now(),renderTick=0
   function render(now:number){if(!dialog.open||!renderer||!scene||!camera||!controls)return;frame=requestAnimationFrame(render);const dt=Math.min(.1,(now-prev)/1000);prev=now;if(motion&&animateLife){motionTime+=dt;animateLife(motionTime);renderer.domElement.dataset.motionTime=motionTime.toFixed(3)}if(Number(renderer.domElement.dataset.animatedBanners)>0)setArchitectureWind(motionTime);habitatStage?.update(motionTime);updateLandContacts();if(riggedStudy)renderer.domElement.dataset.groundError=String(riggedStudy.root.userData.groundError??'');controls.update(dt);renderer.render(scene,camera);renderer.domElement.dataset.modelRenderTick=String(++renderTick);renderer.domElement.dataset.renderedMotionTime=motionTime.toFixed(3)}
   frame=requestAnimationFrame(render)
  }catch(e){console.warn('Model-inspection relief unavailable:',e);stop();error.hidden=false;exportButton.hidden=true;q<HTMLElement>('.model-viewer-tools').hidden=true}
  q<HTMLElement>('.model-side').scrollTop=0;q<HTMLButtonElement>('.model-close').focus({preventScroll:true});return true
 }
 return {open,openCollection,close,isOpen:()=>dialog.open,updateLocale}
}
