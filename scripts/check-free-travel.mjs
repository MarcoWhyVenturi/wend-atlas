import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import ts from 'typescript'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const read=f=>readFileSync(resolve(root,f),'utf8')
const raw=JSON.parse(read('src/free-travel-network.json'))
const code=ts.transpileModule(read('src/free-travel-network.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText
const module={exports:{}}
new Function('require','module','exports',code)(id=>{assert.equal(id,'./free-travel-network.json');return raw},module,module.exports)
const {findTravelPlan,chartUnits,travelLinks,travelPlaceIds}=module.exports
const map=JSON.parse(read('src/atlas-public.json'))
const entries=new Set(map.labels.map(e=>e.id))
const hash=f=>createHash('sha256').update(readFileSync(resolve(root,f))).digest('hex')
assert.equal(raw.source.roads,hash('public/map/roads.png'))
assert.equal(raw.source.elevation,hash('public/map/3d/elevation-v4.png'))
assert.equal(travelLinks.length,158)
assert.equal(travelLinks.filter(e=>e.mode==='sea').length,78)
assert.equal(travelLinks.filter(e=>e.mode==='land').length,80)
assert.equal(new Set(travelPlaceIds).size,travelPlaceIds.length)
assert.ok(travelPlaceIds.every(id=>entries.has(id)&&!id.startsWith('supp-irvainen')&&id!=='psd-142'))
const edgeKey=new Set(),anchors=new Map()
for(const edge of travelLinks){
 assert.ok(edge.from!==edge.to&&edge.units>0)
 assert.ok(edge.points.length>=2&&edge.points.every(p=>Number.isFinite(p.x+p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1))
 const key=[edge.mode,...[edge.from,edge.to].sort()].join(':')
 assert.ok(!edgeKey.has(key));edgeKey.add(key)
 for(const [id,p] of [[edge.from,edge.points[0]],[edge.to,edge.points.at(-1)]]){
  const k=edge.mode+':'+id
  if(anchors.has(k))assert.deepEqual(anchors.get(k),p);else anchors.set(k,p)
 }
}
assert.equal(chartUnits([{x:0,y:0},{x:1,y:0}]),100)
assert.ok(Math.abs(chartUnits([{x:0,y:0},{x:0,y:1}])-100*2411/4608)<1e-10)
const verify=(p,a,b,mode)=>{
 assert.equal(p.from,a);assert.equal(p.to,b);assert.equal(p.mode,mode)
 assert.equal(p.stops[0],a);assert.equal(p.stops.at(-1),b)
 assert.ok(p.legs.length>0&&p.units>0)
 assert.ok(Math.abs(p.legs.reduce((sum,e)=>sum+e.units,0)-p.units)<1e-8)
 for(let i=0;i<p.legs.length;i++){
  assert.equal(p.legs[i].from,p.stops[i]);assert.equal(p.legs[i].to,p.stops[i+1])
  if(mode!=='mixed')assert.equal(p.legs[i].mode,mode)
  assert.ok(Math.abs(chartUnits(p.legs[i].points)-p.legs[i].units)<1e-8)
 }
}
assert.ok(!findTravelPlan('psd-162','psd-163','land'))
assert.ok(!findTravelPlan('psd-173','psd-137','land'))
assert.ok(!findTravelPlan('psd-141','psd-162','sea'))
assert.ok(!findTravelPlan('supp-irvainen-east-village','psd-162','mixed'))
assert.ok(!findTravelPlan('psd-142','psd-140','mixed'))
assert.ok(!findTravelPlan('psd-131','psd-131','mixed'))
const road=findTravelPlan('psd-131','psd-151','land')
verify(road,'psd-131','psd-151','land')
const sea=findTravelPlan('psd-162','psd-163','sea')
verify(sea,'psd-162','psd-163','sea')
const mixed=findTravelPlan('psd-141','psd-162','mixed')
verify(mixed,'psd-141','psd-162','mixed')
assert.ok(mixed.seaUnits>0&&mixed.landUnits>0)
assert.deepEqual(findTravelPlan('psd-141','psd-162','mixed'),mixed)
const reversed=findTravelPlan('psd-162','psd-141','mixed')
assert.ok(Math.abs(reversed.units-mixed.units)<1e-8)
const deny=mixed.stops[1],alternate=findTravelPlan('psd-141','psd-162','mixed',id=>id!==deny)
assert.ok(!alternate||!alternate.stops.includes(deny))
assert.equal(findTravelPlan('psd-141','psd-162','mixed',id=>id!=='psd-162'),null)
let all=0
for(let i=0;i<travelPlaceIds.length;i++)for(let j=i+1;j<travelPlaceIds.length;j++){
 const a=travelPlaceIds[i],b=travelPlaceIds[j],r=findTravelPlan(a,b,'mixed')
 if(r){verify(r,a,b,'mixed');all++}
}
console.log(JSON.stringify({edges:travelLinks.length,places:travelPlaceIds.length,allMixedPairs:all,examples:{road:{stops:road.stops,units:road.units},sea:{stops:sea.stops,units:sea.units},mixed:{stops:mixed.stops,land:mixed.landUnits,sea:mixed.seaUnits},spoilerDeny:deny}},null,2))
