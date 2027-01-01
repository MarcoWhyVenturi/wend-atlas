import atlasSource from './atlas-public.json'
import names from './places-names.json'
import glyphs from './settlement-glyphs.json'
import {FLAT_MAP_WIDTH as W,FLAT_MAP_HEIGHT as H} from './map-pixel-limit'

type Locale='en'|'ru'|'uk'
type Point={x:number;y:number}
export type FlatBox={l:number;r:number;t:number;b:number}
type Project=(x:number,y:number)=>Point
type FlatMarker={id:string;box:FlatBox;selected?:boolean;tour?:boolean}
type FlatLabel={id:string;name:string;kind:string;x:number;y:number;size:number;font:string;angle:number;box:FlatBox;w:number;h:number;plaque:boolean;selected:boolean;shift:number}
type RenderOptions={width:number;height:number;pixelRatio:number;scale:number;level:number;locale:Locale;layers:Record<string,boolean>;project:Project;isWater?:(x:number,y:number)=>boolean;markers:FlatMarker[];chrome:FlatBox[]}
const localized=names as Record<string,{ru:string;uk:string}>
const rects=glyphs as Record<string,number[]>
const angles:Record<string,number>={'author-export-0':7,'author-export-2':-6,'author-export-3':13,'author-export-25':48,'author-export-34':46,'author-export-67':-47,'author-export-68':35,'author-export-77':-20,'author-export-82':-65,'author-export-84':-18,'author-export-94':17,'author-export-95':-7,'author-export-97':-15,'supp-irvainen-lands':7}
const occupations=new Set(['author-export-108','author-export-129'])
export const flatLabelLayers=new Set(['world-title','ocean','regional','occupation-labels','city','historic-site','settlement','major-water','capital','minor-water','landmark'])
const priority:Record<string,number>={capital:100,city:90,settlement:83,landmark:80,'historic-site':75,'major-water':70,'minor-water':66,regional:50,ocean:45,'occupation-labels':40}
const isPlaque=(kind:string)=>['capital','city','landmark','settlement'].includes(kind)
const isNamedLake=(e:{name:string;kind:string})=>e.kind.includes('water')&&e.name.includes('Lake')
// Lake lettering has a much smaller set of honest positions than movable
// settlement plaques. At detail scale reserve that water space after cities
// and capitals, then find another nearby plaque position around its glyph.
const labelPriority=(e:{name:string;kind:string},level:number)=>isNamedLake(e)&&level>=2?84:(priority[e.kind]??0)
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
const box=(x:number,y:number,w:number,h:number):FlatBox=>({l:x-w/2,r:x+w/2,t:y-h/2,b:y+h/2})
export const flatBoxesIntersect=(a:FlatBox,b:FlatBox)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t
const padded=(b:FlatBox,n:number)=>({l:b.l-n,r:b.r+n,t:b.t-n,b:b.b+n})
const projectedRect=(p:Project,x:number,y:number,w:number,h:number)=>{const ps=[p(x,y),p(x+w,y),p(x,y+h),p(x+w,y+h)];return {l:Math.min(...ps.map(p=>p.x)),r:Math.max(...ps.map(p=>p.x)),t:Math.min(...ps.map(p=>p.y)),b:Math.max(...ps.map(p=>p.y))}}

export function flatLabelVisible(kind:string,level:number,layers:Record<string,boolean>){
 if(layers.labels===false||layers[kind]===false)return false
 if(kind==='occupation-labels')return layers.occupation!==false&&level>=2
 if(kind==='historic-site')return layers.lore!==false&&level>=1
 if(kind==='world-title')return level===0
 if(kind==='city')return level>=1
 if(['settlement','minor-water','landmark'].includes(kind))return level>=2
 if(kind==='regional'||kind==='ocean')return level<3
 return kind==='capital'||kind==='major-water'
}
/** A single collision plan across all layers and languages: reserve the real
 * author glyph rectangles and interactive symbols before drawing any names.
 * Only the typography is displaced; original geographic/click coordinates
 * are never changed. All calculations use CSS pixels rather than raster pixels. */
export function layoutFlatLabels(ctx:CanvasRenderingContext2D,o:RenderOptions){
 const blocked:FlatBox[]=o.chrome.map(b=>padded(b,3))
 // The source image contains architectural glyphs at all detail levels.
 const glyphBoxes=new Map<string,FlatBox>()
 for(const [id,r] of Object.entries(rects)){const b=padded(projectedRect(o.project,r[0],r[1],r[2],r[3]),4);glyphBoxes.set(id,b);blocked.push(b)}
 for(const m of o.markers)blocked.push(padded(m.box,3))
 // Exact alpha-component bounds measured directly from the unchanged
 // author raster layers, including the gravestones/war symbols that are
 // offset from their corresponding chronicle label anchors.
 const sourceIconBoxes:Record<string,number[][]>={
   'lore-default':[[2261,1195,44,38],[2501,641,46,44],[2579,903,48,30],[2655,663,44,50],[3785,1023,40,48]],
   'lore-detail':[[785,1690,40,44],[1837,1490,44,36],[2149,502,42,40],[2305,1304,42,44],[2407,816,44,36],[3061,1706,44,40],[3119,1490,44,40],[3193,1472,42,44],[3207,1396,42,44],[3229,1580,44,44],[3365,1470,44,44],[3667,856,42,40],[3697,1394,42,44],[3723,1588,42,44],[3961,1474,40,36]],
   heraldry:[[803,1878,140,134],[1073,464,144,138],[1953,1190,144,138],[2213,1626,144,138],[2409,156,144,132],[2791,1176,146,138],[2991,1506,144,138],[3203,1116,144,138],[3321,1580,144,138],[3635,1822,144,138],[3747,814,144,138],[3775,1238,144,138],[4319,1576,140,138]]
 }
 for(const [layer,rectangles] of Object.entries(sourceIconBoxes)){
   if(o.layers[layer]===false)continue
   if(layer==='heraldry'?(o.level>=3||o.layers.labels===false):(o.layers.lore===false||(layer==='lore-detail'&&!o.layers.details)))continue
   // The localized crest assets share the exact source registration;
   // reserve extra room for the different alphabet's caption.
   for(const r of rectangles)blocked.push(padded(projectedRect(o.project,r[0]/W,r[1]/H,r[2]/W,r[3]/H),layer==='heraldry'?7:4))
 }
 if(o.locale==='en'&&o.level===0&&o.layers.labels!==false&&o.layers['map-key']!==false)blocked.push(padded(projectedRect(o.project,73/W,1771/H,413/W,305/H),3))
 const reserved=blocked.slice()
 const selected=new Set(o.markers.filter(m=>m.selected).map(m=>m.id))
 const placed:FlatLabel[]=[];let hidden=0
 const entries=atlasSource.labels.map(e=>({...e,kind:occupations.has(e.id)?'occupation-labels':e.kind}))
   .filter(e=>flatLabelVisible(e.kind,o.level,o.layers))
   .sort((a,b)=>(Number(selected.has(b.id))*1000+labelPriority(b,o.level))-(Number(selected.has(a.id))*1000+labelPriority(a,o.level))||a.id.localeCompare(b.id))
 function canPlace(b:FlatBox){return b.l>=5&&b.r<=o.width-5&&b.t>=5&&b.b<=o.height-5&&!blocked.some(v=>flatBoxesIntersect(v,b))}
 for(const e of entries){
   const p=o.project(e.xy[0],e.xy[1]);if(p.x<-20||p.x>o.width+20||p.y<-20||p.y>o.height+20)continue
   const name=o.locale==='en'?e.name:localized[e.id]?.[o.locale]??e.name
   if(!name)continue
   const kind=e.kind,plaque=isPlaque(kind),lake=isNamedLake(e)
   // Native typography stays legible on high-DPI phones without enlarging
   // low-resolution terrain: vector text is re-rasterized at screen density.
   const base=kind==='capital'?31:kind==='city'?27:kind==='settlement'?24:kind==='landmark'?25:kind==='ocean'?46:kind==='major-water'?(lake?23:29):kind==='regional'?27:25
   let size=clamp(base*o.scale,plaque?11.5:11,kind==='ocean'?32:plaque?25:lake?21:24)
   const maxWidth=Math.min(Math.max(98,o.width*.55),plaque?248:340)
   const weight=plaque?'600':'italic 600'
   let font=weight+' '+size.toFixed(2)+'px Georgia, "Times New Roman", serif';ctx.font=font
   let tw=ctx.measureText(name).width
   if(tw>maxWidth){size=Math.max(10,size*maxWidth/tw);font=weight+' '+size.toFixed(2)+'px Georgia, "Times New Roman", serif';ctx.font=font;tw=ctx.measureText(name).width}
   const angle=plaque?0:(angles[e.id]??0)*Math.PI/180
   const w=tw+(plaque?16:8),h=size+(plaque?10:8)
   const aw=Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*h,ah=Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*h
   const glyph=glyphBoxes.get(e.id)
   const candidates:Point[]=[p]
   if(glyph){const cx=(glyph.l+glyph.r)/2,cy=(glyph.t+glyph.b)/2;const gap=6
     candidates.push({x:cx,y:glyph.b+gap+ah/2},{x:cx,y:glyph.t-gap-ah/2},{x:glyph.r+gap+aw/2,y:cy},{x:glyph.l-gap-aw/2,y:cy})}
   const dx=Math.min(65,aw*.20+8),dy=Math.min(36,ah*.72+6)
   for(const n of [1,2,3,4])for(const [a,b]of [[0,1],[0,-1],[-1,0],[1,0],[-1,1],[1,1],[-1,-1],[1,-1]])candidates.push({x:p.x+a*dx*n,y:p.y+b*dy*n})
   // Closest unobstructed candidate wins. Avoid moving geographic names to
   // a remote feature: if the map is too crowded, omit until pan or zoom.
   candidates.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))
   const limit=plaque?Math.max(43,Math.min(72,64*o.scale+18)):Math.max(42,Math.min(74,66*o.scale+15))
   const available=candidates.filter(c=>Math.hypot(c.x-p.x,c.y-p.y)<=limit&&canPlace(box(c.x,c.y,aw,ah)))
   // Water names remain on the feature itself, not on an adjoining forest
   // or city. The source water mask is tested at the candidate centre and
   // at two interior points along the text axis. A place anchor stays intact.
   if(o.isWater&&(kind==='ocean'||kind.includes('water'))&&o.isWater(e.xy[0],e.xy[1])){
     const origin=o.project(0,0),u=o.project(1,0),v=o.project(0,1),ux=u.x-origin.x,uy=u.y-origin.y,vx=v.x-origin.x,vy=v.y-origin.y,det=ux*vy-uy*vx
     const wet=(x:number,y:number)=>{const a=x-origin.x,b=y-origin.y;return Math.abs(det)>1e-8&&o.isWater!((a*vy-b*vx)/det,(b*ux-a*uy)/det)}
     const score=(c:Point)=>Number(wet(c.x,c.y))*3+Number(wet(c.x-Math.cos(angle)*tw*.23,c.y-Math.sin(angle)*tw*.23))+Number(wet(c.x+Math.cos(angle)*tw*.23,c.y+Math.sin(angle)*tw*.23))
     const water=available.filter(c=>score(c)>=3)
     if(lake&&!water.length&&wet(p.x,p.y)){
       // Font metrics vary across OS fonts and DPR. The old axial/diagonal
       // offsets could skip a perfectly free spot inside the same lake.
       // Search that local wet area at independent x/y intervals. An adjacent
       // shoreline or another pond is not eligible: every step must remain
       // in the original water classification, sampled along its length.
       const step=Math.max(2,Math.min(4,o.scale*6)),radius=Math.max(limit,Math.min(108,o.scale*220)),n=Math.ceil(radius/step)
       const queue:[number,number][]=[[0,0]],seen=new Set<number>([(n)*(2*n+1)+n])
       for(let i=0;i<queue.length;i++){
         const [ix,iy]=queue[i],x=p.x+ix*step,y=p.y+iy*step
         if(canPlace(box(x,y,aw,ah))&&score({x,y})>=3)water.push({x,y})
         for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
           const nx=ix+dx,ny=iy+dy,key=(ny+n)*(2*n+1)+nx+n
           if(Math.hypot(nx*step,ny*step)>radius||seen.has(key))continue
           if(![.25,.5,.75,1].every(t=>wet(x+dx*step*t,y+dy*step*t)))continue
           seen.add(key);queue.push([nx,ny])
         }
       }
     }
     water.sort((a,b)=>(Math.hypot(a.x-p.x,a.y-p.y)+(5-score(a))*14)-(Math.hypot(b.x-p.x,b.y-p.y)+(5-score(b))*14))
     available.splice(0,available.length,...water)
   }
   if(plaque&&!available.length&&glyph){
     // A glyph and its original text anchor are not always coincident.
     // A nearby free position relative to the actual architecture is valid,
     // even when the old source label happened to be further to one side.
     // Use the denser search only after all regular positions are exhausted.
     const center={x:(glyph.l+glyph.r)/2,y:(glyph.t+glyph.b)/2},radius=Math.min(72,limit+10),step=3,n=Math.ceil(radius/step)
     const near:Point[]=[]
     for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
       const x=center.x+i*step,y=center.y+j*step
       if(Math.hypot(i*step,j*step)<=radius&&canPlace(box(x,y,aw,ah)))near.push({x,y})
     }
     near.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||Math.hypot(a.x-center.x,a.y-center.y)-Math.hypot(b.x-center.x,b.y-center.y))
     available.push(...near)
   }
   const chosen=available[0]
   if(!chosen){hidden++;continue}
   const b=box(chosen.x,chosen.y,aw,ah);blocked.push(padded(b,2))
   placed.push({id:e.id,name,kind,x:chosen.x,y:chosen.y,size,font,angle,box:b,w,h,plaque,selected:selected.has(e.id),shift:Math.hypot(chosen.x-p.x,chosen.y-p.y)})
 }
 if(flatLabelVisible('world-title',o.level,o.layers)){const p=o.project(1633/W,233/H),size=clamp(70*o.scale,15,36),w=size*4.4,h=size*1.4,b=box(p.x,p.y,w,h);if(canPlace(b))placed.push({id:'world-title',name:'W E N D',kind:'world-title',x:p.x,y:p.y,size,font:'600 '+size+'px Georgia, serif',angle:0,box:b,w,h,plaque:false,selected:false,shift:0})}
 return {placed,hidden,reserved}
}
function paint(ctx:CanvasRenderingContext2D,labels:FlatLabel[]){
 for(const l of labels){
   ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.angle);ctx.font=l.font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
   if(l.plaque){
     // A narrow framed parchment label, deliberately not a glowing blur.
     const w=l.w,h=l.h,r=3;ctx.beginPath();ctx.moveTo(-w/2+r,-h/2);ctx.lineTo(w/2-r,-h/2);ctx.lineTo(w/2,-h/2+r);ctx.lineTo(w/2,h/2-r);ctx.lineTo(w/2-r,h/2);ctx.lineTo(-w/2+r,h/2);ctx.lineTo(-w/2,h/2-r);ctx.lineTo(-w/2,-h/2+r);ctx.closePath()
     const grd=ctx.createLinearGradient(0,-h/2,0,h/2);grd.addColorStop(0,l.selected?'#efd7a7':'#e3cd9e');grd.addColorStop(.48,'#d3bb8c');grd.addColorStop(1,'#b29061')
     ctx.fillStyle=grd;ctx.strokeStyle=l.selected?'#f6dfac':'#725d3e';ctx.lineWidth=l.selected?1.7:.9;ctx.shadowColor='rgba(8,11,9,.38)';ctx.shadowBlur=1.5;ctx.shadowOffsetY=1;ctx.fill();ctx.shadowColor='transparent';ctx.stroke()
     ctx.fillStyle='#392a1c';ctx.fillText(l.name,0,.25)
   }else{
     ctx.strokeStyle='rgba(14,22,20,.9)';ctx.lineWidth=Math.max(2,l.size*.125)
     ctx.fillStyle=l.kind==='occupation-labels'?'#f0c8a3':l.kind.includes('water')||l.kind==='ocean'?'#e0efe6':'#f0ddae'
     ctx.strokeText(l.name,0,.35);ctx.fillText(l.name,0,.35)
   }
   ctx.restore()
 }
}
export function createFlatCartography(root:HTMLElement,before:HTMLElement){
 // Reuse on a real WebGL context loss, not two coincident overlay canvases.
 const canvas=root.querySelector<HTMLCanvasElement>('.wend-flat-cartography')??document.createElement('canvas')
 canvas.className='wend-flat-cartography';canvas.setAttribute('aria-hidden','true');Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'2',display:'none'})
 root.insertBefore(canvas,before)
 let cache='',last:FlatLabel[]=[]
 const ctx=canvas.getContext('2d')!
 function render(o:RenderOptions){
   const ratio=Math.max(1,Math.min(o.pixelRatio,4096/Math.max(o.width,o.height))),p=o.project(.5,.5),stamp=[o.width,o.height,ratio,p.x.toFixed(1),p.y.toFixed(1),o.scale.toFixed(5),o.level,o.locale,!!o.isWater,JSON.stringify(o.layers),JSON.stringify(o.markers.map(m=>[m.id,m.box.l.toFixed(1),m.box.t.toFixed(1),m.selected,m.tour])),JSON.stringify(o.chrome)].join('|')
   canvas.style.display='block'
   if(cache!==stamp){
     cache=stamp;const w=Math.max(1,Math.round(o.width*ratio)),h=Math.max(1,Math.round(o.height*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,o.width,o.height)
     const plan=layoutFlatLabels(ctx,o);last=plan.placed;paint(ctx,last)
     root.dataset.flatLabelRenderer='collision-aware-screen'
     root.dataset.flatLabelCount=String(last.length);root.dataset.flatLabelHidden=String(plan.hidden)
     root.dataset.flatLabelBoxes=JSON.stringify(last.map(l=>({id:l.id,name:l.name,...l.box,shift:Math.round(l.shift)})))
     root.dataset.flatLabelObstacles=JSON.stringify(plan.reserved)
   }
   return last
 }
 return {render,hide(){canvas.style.display='none';root.dataset.flatLabelCount='0'},capture(ctx:CanvasRenderingContext2D){if(canvas.style.display!=='none')paint(ctx,last)},get labels(){return last}}
}
