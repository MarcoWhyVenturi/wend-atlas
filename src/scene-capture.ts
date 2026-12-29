/** Local, screen-derived atlas photography. No remote upload, synthetic
 * illustration replacement, or browser-screenshot permission is involved. */
export type CaptureOptions={labels:boolean;frame:boolean;title:string;subtitle:string}
export type CaptureSurface={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;scale:number}
const visible=(node:HTMLElement)=>{const css=getComputedStyle(node);return !node.hidden&&css.display!=='none'&&css.visibility!=='hidden'&&Number(css.opacity||1)>.05&&node.getBoundingClientRect().width>0}
export function captureSurface(root:HTMLElement):CaptureSurface{
  const width=Math.max(1,root.clientWidth),height=Math.max(1,root.clientHeight)
  const scale=Math.min(2,4096/Math.max(width,height))
  const canvas=document.createElement('canvas');canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
  const ctx=canvas.getContext('2d')!;ctx.setTransform(scale,0,0,scale,0,0)
  return {canvas,ctx,width,height,scale}
}
export async function paintSky(root:HTMLElement,s:CaptureSurface){
  const {ctx,width,height}=s
  const css=getComputedStyle(root);ctx.fillStyle='#071615';ctx.fillRect(0,0,width,height)
  const match=css.backgroundImage.match(/url\(["']?(.*?)["']?\)/)
  if(!match)return
  try{
    const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=match[1]})
    const fit=Math.max(width/image.width,height/image.height),w=image.width*fit,h=image.height*fit
    const offsets=css.backgroundPosition.match(/([\d.]+)%\s+([\d.]+)%/),x=offsets?Number(offsets[1])/100:.5,y=offsets?Number(offsets[2])/100:.5
    ctx.drawImage(image,(width-w)*x,(height-h)*y,w,h)
    if(css.backgroundBlendMode.includes('multiply')||css.backgroundBlendMode.includes('screen')){
      ctx.save();ctx.globalCompositeOperation=css.backgroundBlendMode.includes('multiply')?'multiply':'screen';ctx.fillStyle=css.backgroundColor;ctx.fillRect(0,0,width,height);ctx.restore()
    }
  }catch{ /* Dark background is the same graceful fallback as the atlas. */ }
}
export function paintMarkers(root:HTMLElement,s:CaptureSurface,enabled:boolean){
  if(!enabled)return
  const {ctx}=s,ref=root.getBoundingClientRect()
  for(const el of root.querySelectorAll<HTMLElement>('.wend-map-marker')){
    if(!visible(el))continue
    const symbol=el.querySelector<HTMLElement>('span:first-child'),label=el.querySelector<HTMLElement>('.wend-map-marker-name')
    if(symbol&&visible(symbol)){
      const r=symbol.getBoundingClientRect(),css=getComputedStyle(symbol),x=r.left-ref.left+r.width/2,y=r.top-ref.top+r.height/2
      if(r.width>2&&r.height>2){
        ctx.save();ctx.fillStyle='#202c2a';ctx.strokeStyle='#c7b37e';ctx.lineWidth=.9;ctx.beginPath();ctx.arc(x,y,Math.min(r.width,r.height)*.49,0,Math.PI*2);ctx.fill();ctx.stroke()
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ebd8aa';ctx.font=Math.max(7,parseFloat(css.fontSize)||10)+'px Georgia, serif';ctx.fillText(symbol.textContent??'',x,y+.3);ctx.restore()
      }
    }
    if(label&&visible(label)){
      const r=label.getBoundingClientRect(),css=getComputedStyle(label),x=r.left-ref.left+r.width/2,y=r.top-ref.top+r.height/2
      const size=parseFloat(css.fontSize)||12,text=(css.textTransform==='uppercase'?label.textContent?.toLocaleUpperCase():label.textContent)??''
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(css.fontStyle==='italic'?'italic ':'')+(css.fontWeight||'600')+' '+size+'px Georgia, serif'
      const plaque=root.dataset.sceneMode==='3d'&&el.dataset.model==='true'&&el.dataset.selected==='true'&&el.dataset.kind!=='country-heraldry'&&el.dataset.tour!=='true';
      if(plaque){ctx.fillStyle='#18292ef5';ctx.strokeStyle='#cfad72';ctx.lineWidth=1;ctx.fillRect(r.left-ref.left,r.top-ref.top,r.width,r.height);ctx.strokeRect(r.left-ref.left+.5,r.top-ref.top+.5,r.width-1,r.height-1)}
      ctx.shadowColor='#050807';ctx.shadowBlur=3;ctx.shadowOffsetY=1;ctx.strokeStyle='#101512';ctx.lineWidth=1.9;ctx.fillStyle=css.color||'#f2e7c8'
      if(plaque){
        const lines:string[]=[];let line='';const maxWidth=Math.max(12,r.width-12);
        for(const word of text.split(/\s+/)){const candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>maxWidth){lines.push(line);line=word}else line=candidate}
        if(line)lines.push(line);const spacing=size*1.14;
        lines.forEach((v,i)=>{const yy=y+(i-(lines.length-1)/2)*spacing;ctx.strokeText(v,x,yy,maxWidth);ctx.fillText(v,x,yy,maxWidth)})
      }else{ctx.strokeText(text,x,y);ctx.fillText(text,x,y)}
      ctx.restore()
    }
  }
}
export function decorateCapture(s:CaptureSurface,options:CaptureOptions){
  if(!options.frame)return
  const {ctx,width:w,height:h}=s
  const inset=Math.max(8,Math.min(w,h)*.025),gold='#c3a26e'
  ctx.save();ctx.strokeStyle=gold;ctx.lineWidth=1.3;ctx.strokeRect(inset,inset,w-2*inset,h-2*inset);ctx.strokeStyle='#b3986e88';ctx.lineWidth=.8;ctx.strokeRect(inset+4,inset+4,w-2*(inset+4),h-2*(inset+4))
  for(const [x,y,dx,dy] of [[inset+6,inset+6,1,1],[w-inset-6,inset+6,-1,1],[inset+6,h-inset-6,1,-1],[w-inset-6,h-inset-6,-1,-1]]){
    ctx.strokeStyle=gold;ctx.beginPath();ctx.moveTo(x+26*dx,y);ctx.lineTo(x,y);ctx.lineTo(x,y+26*dy);ctx.stroke()
    ctx.fillStyle=gold;ctx.save();ctx.translate(x+9*dx,y+9*dy);ctx.rotate(Math.PI/4);ctx.fillRect(-3,-3,6,6);ctx.restore()
  }
  const band=Math.min(93,h*.19),grad=ctx.createLinearGradient(0,h-band-25,0,h-inset);grad.addColorStop(0,'#0a151a00');grad.addColorStop(.6,'#0a151ae0');grad.addColorStop(1,'#0a151af2');ctx.fillStyle=grad;ctx.fillRect(inset+5,h-band-25,w-2*(inset+5),band+25-inset)
  const titleSize=Math.max(23,Math.min(37,w*.048)),subSize=Math.max(9,Math.min(13,w*.018))
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ead5aa';ctx.font='600 '+titleSize+'px Georgia, serif';ctx.shadowColor='#020605';ctx.shadowBlur=4;ctx.fillText(options.title,w/2,h-inset-band*.60,w-2*inset-30)
  ctx.font='500 '+subSize+'px Georgia, serif';ctx.fillStyle='#cfb98a';ctx.fillText(options.subtitle.toLocaleUpperCase(),w/2,h-inset-band*.26,w-2*inset-30);ctx.restore()
}
export function captureBlob(s:CaptureSurface){return new Promise<Blob|null>(resolve=>s.canvas.toBlob(resolve,'image/png'))}
