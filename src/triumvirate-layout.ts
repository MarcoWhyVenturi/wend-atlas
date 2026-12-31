import * as THREE from 'three'
type Point=[number,number]
type CapitalLayout={shift:Point;outline:Point[];approach:{points:Point[];half:number}}
// Full-sized original three capitals, registered to measured dry
// source glyphs, with exact original studio and heraldry.
export const triumvirateLayouts:Record<string,CapitalLayout>={"psd-145":{"shift":[0,0.05],"outline":[[-0.77122,-0.09175],[-0.57735,-0.55085],[-0.54235,-0.58585],[-0.45182,-0.59652],[0.45182,-0.59652],[0.54235,-0.58585],[0.57735,-0.55085],[0.77122,-0.09175],[0.75034,0.32544],[0.73003,0.63594],[0.72398,0.6457],[0.68898,0.6807],[0.68372,0.68505],[0.46176,0.75988],[-0.46176,0.75988],[-0.68372,0.68505],[-0.68898,0.6807],[-0.72398,0.6457],[-0.73003,0.63594],[-0.75034,0.32544]],"approach":{"points":[[0,0.75988],[0,0.855]],"half":0.065}},"psd-146":{"shift":[-0.275,-0.45],"outline":[[-1.09209,0.0655],[-1.0854,-1.14619],[-1.07759,-1.17091],[-1.06359,-1.18917],[-1.02859,-1.22417],[-0.99961,-1.23199],[0.44961,-1.23199],[0.47859,-1.22417],[0.51359,-1.18917],[0.52759,-1.17091],[0.5354,-1.14619],[0.54209,0.0655],[0.54209,0.11431],[0.52311,0.20811],[0.50336,0.22786],[0.46836,0.26286],[0.37456,0.28185],[-0.92456,0.28185],[-1.01836,0.26286],[-1.05336,0.22786],[-1.07311,0.20811],[-1.09209,0.11431]],"approach":{"points":[[-0.275,0.28185],[-0.275,0.325],[0.31,0.325],[0.47,0.375]],"half":0.065}},"psd-147":{"shift":[0.025,-0.375],"outline":[[-0.72578,0.06073],[-0.68632,-0.93835],[-0.66967,-0.98175],[-0.63842,-1.02608],[-0.60342,-1.06108],[-0.58594,-1.06392],[0.57911,-1.06392],[0.59659,-1.06108],[0.63159,-1.02608],[0.76139,-0.24954],[0.80799,0.13696],[0.80224,0.14676],[0.76724,0.18176],[0.76183,0.18619],[0.46545,0.26384],[-0.41545,0.26384],[-0.6799,0.11018],[-0.68539,0.10562],[-0.72039,0.07062]],"approach":{"points":[[0.025,0.26384],[0.025,0.765]],"half":0.075}}}
export function fitTriumviratePlacement(model:THREE.Group,id:string){
 if(model.userData.triumvirateMapFitted)return
 const layout=triumvirateLayouts[id];if(!layout)return
 const x=layout.shift[0]/model.scale.x,z=layout.shift[1]/model.scale.z
 for(const child of model.children){child.position.x+=x;child.position.z+=z}
 model.userData.lanternAnchors=(model.userData.lanternAnchors??[]).map((a:{position:number[];priority:number})=>({...a,position:[a.position[0]+x,a.position[1],a.position[2]+z]}))
 model.userData.chimneyAnchors=(model.userData.chimneyAnchors??[]).map((a:number[])=>[a[0]+x,a[1],a[2]+z])
 model.rotation.y=0;model.userData.harborAligned=true
 model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model,true)
 model.userData.atlasLift=b.max.y-model.position.y+.085;model.userData.mapVisualOffset=layout.shift.slice();model.userData.triumvirateMapFitted=true
}

export function triumvirateClearance(id:string,x:number,z:number,margin=.12){
 const p=triumvirateLayouts[id];if(!p)return false
 if(x<Math.min(...p.outline.map(q=>q[0]))-margin||x>Math.max(...p.outline.map(q=>q[0]))+margin||z<Math.min(...p.outline.map(q=>q[1]))-margin||z>Math.max(...p.outline.map(q=>q[1]))+margin)return false
 return p.outline.every(([a,b],i)=>{const[c,d]=p.outline[(i+1)%p.outline.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-8})||p.outline.some(([a,b],i)=>{const[c,d]=p.outline[(i+1)%p.outline.length],u=c-a,v=d-b,t=THREE.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);return Math.hypot(x-a-t*u,z-b-t*v)<margin})
}
