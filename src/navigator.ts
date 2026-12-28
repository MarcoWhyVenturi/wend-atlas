import {icon} from './ui-icons'
import {type Lang,src} from './data'
import type {AtlasView,AtlasRoutePoint} from './scene'
export const navigatorWords={
 en:{title:'World navigator',open:'Show world navigator',close:'Hide world navigator',hint:'Select any point to travel · arrow keys to pan',area:'Current map footprint'},
 ru:{title:'Навигатор мира',open:'Показать навигатор мира',close:'Скрыть навигатор мира',hint:'Выберите точку для перехода · стрелки для перемещения',area:'Текущая область карты'},
 uk:{title:'Навігатор світу',open:'Показати навігатор світу',close:'Сховати навігатор світу',hint:'Виберіть точку для переходу · стрілки для переміщення',area:'Поточна область мапи'}
} as const
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
export function createNavigator(o:{host:HTMLElement;getLang:()=>Lang;getView:()=>AtlasView;getFootprint:()=>AtlasRoutePoint[];onTravel:(x:number,y:number)=>void;onOpen:(open:boolean)=>void;initial:boolean}){
 const outer=document.createElement('aside');outer.className='world-navigator';outer.setAttribute('aria-label',navigatorWords[o.getLang()].title)
 outer.innerHTML='<button class="navigator-head" type="button" id="navigatorToggle" aria-expanded="false">'+icon('map')+'<span></span>'+icon('chevr')+'</button><div class="navigator-body" hidden><button type="button" class="navigator-map"><img loading="lazy" draggable="false" alt="" src="'+src('map/navigator.webp')+'"><svg aria-hidden="true" viewBox="0 0 4608 2411" preserveAspectRatio="none"><polygon class="navigator-footprint" points=""></polygon><circle class="navigator-halo" r="87"/><circle class="navigator-center" r="34"/></svg></button><span class="navigator-tip"></span></div>'
 o.host.append(outer)
 const q=<T extends HTMLElement>(s:string)=>outer.querySelector<T>(s)!
 let opened=o.initial
 const head=q<HTMLButtonElement>('.navigator-head'),body=q('.navigator-body'),map=q<HTMLButtonElement>('.navigator-map'),polygon=outer.querySelector<SVGPolygonElement>('.navigator-footprint')!,circles=outer.querySelectorAll<SVGCircleElement>('circle')
 let frame=0,lastStamp=0
 function update(){
   if(!opened||outer.hidden)return
   const v=o.getView(),foot=o.getFootprint()
   if(foot.length===4&&foot.every(p=>Number.isFinite(p.x+p.y)))polygon.setAttribute('points',foot.map(p=>Math.max(-5,Math.min(6,p.x))*4608+','+Math.max(-5,Math.min(6,p.y))*2411).join(' '))
   else polygon.setAttribute('points','')
   for(const circle of circles){circle.setAttribute('cx',String(v.x*4608));circle.setAttribute('cy',String(v.y*2411))}
   outer.dataset.x=v.x.toFixed(4);outer.dataset.y=v.y.toFixed(4);outer.dataset.zoom=v.zoom.toFixed(3)
 }
 function draw(now:number){if(now-lastStamp>100){update();lastStamp=now}frame=opened?requestAnimationFrame(draw):0}
 function refresh(){
   const w=navigatorWords[o.getLang()];outer.setAttribute('aria-label',w.title);head.querySelector('span')!.textContent=w.title;head.title=opened?w.close:w.open;head.setAttribute('aria-label',head.title);head.setAttribute('aria-expanded',String(opened));map.setAttribute('aria-label',w.hint);q('.navigator-tip').textContent=w.hint;body.hidden=!opened;outer.classList.toggle('is-open',opened)
   if(opened&&!frame){update();frame=requestAnimationFrame(draw)}else if(!opened&&frame){cancelAnimationFrame(frame);frame=0}
 }
 head.addEventListener('click',()=>{opened=!opened;refresh();o.onOpen(opened)})
 function travel(e:PointerEvent|MouseEvent){const r=map.getBoundingClientRect();o.onTravel(clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height))}
 map.addEventListener('click',e=>{if(e.detail)travel(e)})
 map.addEventListener('keydown',e=>{
   const v=o.getView(),d=.06/Math.max(1,Math.sqrt(v.zoom)),offset:Record<string,[number,number]>={ArrowDown:[0,d],ArrowUp:[0,-d],ArrowLeft:[-d,0],ArrowRight:[d,0]}
   if(offset[e.key]){e.preventDefault();e.stopPropagation();o.onTravel(clamp(v.x+offset[e.key][0]),clamp(v.y+offset[e.key][1]))}
 })
 refresh()
 return {refresh,update,show(v:boolean){outer.hidden=!v}}
}
