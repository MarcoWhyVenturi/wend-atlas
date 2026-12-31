import * as THREE from 'three'
import {getArchitecturalSurface} from './scene-architecture'
import {vigervalOutline,vigervalShift,vigervalApproach} from './vigerval-layout'
type Point=[number,number]
type V=[number,number,number]
/** Full-height retaining masonry, joined to the original mountain at every
 * section. The city on top is the unchanged studio model, fitted only on map. */
export function createVigervalPlatform(cx:number,cy:number,width:number,height:number,elevation:(x:number,y:number)=>number,land:(x:number,y:number)=>boolean,_scale:number,granite?:THREE.Texture){
 const sample=(x:number,z:number)=>elevation(cx+x/width,cy+z/height)
 const pts=vigervalOutline,center=vigervalShift
 const inside=(x:number,z:number)=>pts.every(([a,b],i)=>{const [c,d]=pts[(i+1)%pts.length];return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-8})
 const boundary:Point[]=[]
 let top=sample(...center)
 for(let z=-.50;z<=.61;z+=.0125)for(let x=-1.10;x<=0;x+=.0125)if(inside(x,z))top=Math.max(top,sample(x,z))
 for(let i=0;i<pts.length;i++){
   const [x,z]=pts[i],[u,v]=pts[(i+1)%pts.length],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.045))
   for(let j=0;j<n;j++){const a=THREE.MathUtils.lerp(x,u,j/n),b=THREE.MathUtils.lerp(z,v,j/n);boundary.push([a,b]);top=Math.max(top,sample(a,b))}
 }
 top+=.018
 const stone=getArchitecturalSurface('stone'),paving=getArchitecturalSurface('paving')
 const mat=(color:string,map=stone)=>new THREE.MeshStandardMaterial({color,map:map?.map,bumpMap:map?.bumpMap,bumpScale:.0038,roughness:.95,side:THREE.DoubleSide})
 const wall=mat('#697675'),base=mat('#535e5d'),trim=mat('#8c9794'),floor=mat('#858981',paving)
 const rock=new THREE.MeshStandardMaterial({color:'#a1aaa0',map:granite??null,roughness:1,side:THREE.DoubleSide})
 const group=new THREE.Group();group.name='Vigerval source-registered mountain retaining terrace';group.position.set((cx-.5)*width,0,(cy-.5)*height)
 const batches=new Map<THREE.MeshStandardMaterial,{p:number[];uv:number[]}>()
 const tri=(a:V,b:V,c:V,m:THREE.MeshStandardMaterial,horizontal=false)=>{const out=batches.get(m)??{p:[],uv:[]};for(const[x,y,z]of[a,b,c]){out.p.push(x,y,z);out.uv.push(m===rock?(x+z)/.78:horizontal?x/.24:(x+z)/.21,m===rock?y/.78:horizontal?z/.24:y/.21)}batches.set(m,out)}
 const quad=(a:V,b:V,c:V,d:V,m:THREE.MeshStandardMaterial,horizontal=false)=>{tri(a,b,c,m,horizontal);tri(a,c,d,m,horizontal)}
 let masonryDepth=0,causewayButtresses=0
 // Rocky geology uses the exact same granite texture as the mountain
 // shader. A fractured talus foot blends into the real hillside; only
 // the upper masonry band is a constructed retaining wall.
 const rockring=boundary.map(([x,z],i)=>{
   const dx=x-center[0],dz=z-center[1],len=Math.hypot(dx,dz)||1
   const freedom=z<.20||x<-.92?.20:z<.38?.085:.010
   const flare=freedom*(.72+.19*Math.sin(i*.37)+.07*Math.sin(i*1.13))
   const x0=x+dx/len*flare,z0=z+dz/len*flare,g=sample(x0,z0)-.028
   const notch=Math.min(.022,Math.max(0,top-sample(x,z))*.07)*Math.sin(i*.53)**2,midFlare=flare*.50-notch
   const x1=x+dx/len*midFlare,z1=z+dz/len*midFlare,m=Math.max(sample(x1,z1)-.012,THREE.MathUtils.lerp(g,top-.16,.53)+(Math.sin(i*.67)*.024+Math.sin(i*1.78)*.006))
   const cap=Math.max(sample(x,z)-.018,top-.16)
   return {foot:[x0,g,z0] as V,middle:[x1,Math.min(cap-.002,m),z1] as V,cap:[x,cap,z] as V}
 })
 for(let i=0;i<boundary.length;i++){
   const [x,z]=boundary[i],[u,v]=boundary[(i+1)%boundary.length],g0=Math.min(top-.024,sample(x,z)-.025),g1=Math.min(top-.024,sample(u,v)-.025),rim=top-.026
   masonryDepth=Math.max(masonryDepth,top-g0,top-g1)
   tri([center[0],top,center[1]],[u,top,v],[x,top,z],floor,true)
   // Base and upper courses meet the true terrain, without the previous
   // artificial .17-height skirt suspended over the cliff.
   const A=rockring[i],B=rockring[(i+1)%rockring.length]
   quad(A.foot,B.foot,B.middle,A.middle,rock)
   quad(A.middle,B.middle,B.cap,A.cap,rock)
   quad(A.cap,B.cap,[u,rim,v],[x,rim,z],wall)
   quad([x,rim,z],[u,rim,v],[u,top,v],[x,top,z],trim)
   // Inset buttresses on the high exposed sections form a rhythm in
   // the masonry. All footings remain in the verified source footprint.
   if(i%3===1&&Math.min(top-g0,top-g1)>.23){
     const len=Math.hypot(u-x,v-z),mx=(x+u)/2,mz=(z+v)/2,tx=(u-x)/len,tz=(v-z)/len
     const nx=tz,nz=-tx,w=Math.min(.018,len*.34),depth=.006
     const lower=(along:number,offset:number):V=>{const xx=mx+tx*along+nx*offset,zz=mz+tz*along+nz*offset;return [xx,Math.max(sample(xx,zz)-.022,top-.19),zz]}
     const upper=(along:number,offset:number):V=>[mx+tx*along+nx*offset,top-.024,mz+tz*along+nz*offset]
     const p=[lower(-w,0),lower(w,0),lower(w,depth),lower(-w,depth)],q=[upper(-w*.7,0),upper(w*.7,0),upper(w*.7,depth*.65),upper(-w*.7,depth*.65)]
     for(const[a,b]of[[0,1],[1,2],[2,3],[3,0]])quad(p[a],p[b],q[b],q[a],wall)
     quad(q[0],q[1],q[2],q[3],trim,true)
   }
 }
 // A narrow paved processional staircase runs east along the southern
 // wall and meets the original road on its dry shoulder. Every riser
 // and side wall is supported by the actual ground, not a floating ramp.
 const {points,half}=vigervalApproach,legs=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1])),total=legs.reduce((a,b)=>a+b,0),end=points[points.length-1],toe=sample(...end)+.015
 const heightAt=(x:number,z:number,d:number)=>Math.max(sample(x,z)+.013,THREE.MathUtils.lerp(top,toe,d/total))
 let prior=0
 for(let j=0;j<legs.length;j++){
   const [a,b]=points[j],[c,d]=points[j+1],len=legs[j],dx=(c-a)/len,dz=(d-b)/len,n=Math.max(2,Math.ceil(len/.026))
   const point=(t:number,side:number):Point=>[a+(c-a)*t+dz*half*side,b+(d-b)*t-dx*half*side]
   for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n,l=point(t,1),rr=point(t,-1),ll=point(u,1),r=point(u,-1)
      const y=Math.max(heightAt(...l,prior+t*len),heightAt(...rr,prior+t*len),heightAt(...ll,prior+u*len),heightAt(...r,prior+u*len)),next=Math.max(heightAt(...ll,prior+u*len),heightAt(...r,prior+u*len))
      const A:V=[l[0],y,l[1]],B:V=[ll[0],y,ll[1]],C:V=[r[0],y,r[1]],D:V=[rr[0],y,rr[1]]
      quad(A,B,C,D,floor,true)
      quad([ll[0],next,ll[1]],[r[0],next,r[1]],C,B,trim)
      for(const [p,q] of [[l,ll],[rr,r]])quad([p[0],sample(...p)-.018,p[1]],[q[0],sample(...q)-.018,q[1]],[q[0],y,q[1]],[p[0],y,p[1]],wall)
      if(i%3===1&&y-Math.max(sample(...ll),sample(...r))>.10){
        const mid=(t+u)/2,mx=a+(c-a)*mid,mz=b+(d-b)*mid
        // Exposed south-facing support: its foot is sampled, its cap
        // connects to the paved landing. Keep it off the river/road.
        const side=1,along=.009,out=half+.014,inn=half-.005
        const p=(l:number,o:number):Point=>[mx+dx*l+dz*o*side,mz+dz*l-dx*o*side]
        const basePoints=[p(-along,inn),p(along,inn),p(along,out),p(-along,out)]
        if(basePoints.every(q=>land(cx+q[0]/width,cy+q[1]/height))){
          const low=basePoints.map(q=>[q[0],sample(...q)-.018,q[1]] as V)
          const upper=[p(-along*.75,inn),p(along*.75,inn),p(along*.75,half+.003),p(-along*.75,half+.003)].map(q=>[q[0],y-.007,q[1]] as V)
          for(const[a,b]of[[0,1],[1,2],[2,3],[3,0]])quad(low[a],low[b],upper[b],upper[a],base)
          quad(upper[0],upper[1],upper[2],upper[3],trim,true);causewayButtresses++
        }
      }
   }
   prior+=len
 }
 // Turning landings stay on the verified dry side of the river and road.
 for(let j=1;j<points.length-1;j++){
   const [x,z]=points[j],dist=legs.slice(0,j).reduce((a,b)=>a+b,0),y=heightAt(x,z,dist)
   for(let i=0;i<12;i++){
     const a=i*Math.PI/6,b=(i+1)*Math.PI/6,x0=x+Math.cos(a)*half,z0=z+Math.sin(a)*half,x1=x+Math.cos(b)*half,z1=z+Math.sin(b)*half
     if(!land(cx+x0/width,cy+z0/height)||!land(cx+x1/width,cy+z1/height))continue
     tri([x,y,z],[x1,y,z1],[x0,y,z0],floor,true);quad([x0,sample(x0,z0)-.02,z0],[x1,sample(x1,z1)-.02,z1],[x1,y,z1],[x0,y,z0],wall)
   }
 }
 let triangles=0
 for(const[m,b]of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);triangles+=b.p.length/9}
 return {group,top,triangles,causewayButtresses,masonryDepth,dispose(){group.removeFromParent();group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose()});[wall,base,trim,floor,rock].forEach(m=>m.dispose())}}
}
