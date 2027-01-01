import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
const root=path.resolve(process.argv[2]??'.')
const assert=(v,m)=>{if(!v)throw Error(m)}
const read=(mode,p)=>JSON.parse(fs.readFileSync(path.join(root,mode,p),'utf8'))
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(p,x.name)):[path.join(p,x.name)])
for(const mode of ['full','safe']){
 const dir=path.join(root,mode),m=read(mode,'manifest.json'),a=read(mode,'assets.json')
 assert(m.projection===mode,'Projection mismatch')
 for(const f of m.files){const p=path.join(dir,f.path);assert(hash(p)===f.sha256&&fs.statSync(p).size===f.bytes,'Invalid file '+p)}
 if(m.assetsIncluded){for(const f of a.files){const p=path.join(dir,'assets',f.path);assert(hash(p)===f.sha256&&fs.statSync(p).size===f.bytes,'Invalid asset '+p)}assert(walk(path.join(dir,'assets')).length===a.files.length,'Unlisted asset files')}
 assert(a.files.length===m.counts.assets,'Asset count')
 const fauna=read(mode,'fauna-ecology.json');assert(fauna.species.length===7,'Seven portable land species');const fa=new Set(a.files.map(f=>f.path));for(const e of fauna.species)assert(fa.has(e.mapModel)&&fa.has(e.studyModel)&&fa.has(e.preview),'Missing rigged fauna '+e.id);assert(fauna.avians.species.length===3&&fauna.avians.habitats.length===10,'Three portable aerial species and ten territories');for(const e of fauna.avians.species)assert(fa.has(e.mapModel)&&fa.has(e.studyModel)&&fa.has(e.preview)&&e.creator==='vinish.dev'&&e.license==='CC BY 4.0'&&e.licenseUrl&&e.sourceUrl&&e.modifications,'Missing attributed rigged bird '+e.id)
 const ids=new Set(read(mode,'map-entries.json').entries.map(e=>e.id));const bestiary=read(mode,'bestiary.json'),travel=read(mode,'free-travel.json');assert(bestiary.entries.length===m.counts.bestiary&&bestiary.entries.filter(e=>e.species).length===10&&bestiary.observationAreas.length===27,'Portable bestiary and habitat inventory');for(const e of bestiary.entries){assert(fa.has(e.image)&&e.places.every(id=>ids.has(id))&&(!e.source||ids.has(e.source)),'Unresolved bestiary record '+e.id);assert((e.related??[]).every(id=>bestiary.entries.some(v=>v.id===id)),'Broken bestiary relation '+e.id)}assert(travel.links.length===m.counts.freeTravelLinks&&travel.links.length>0,'Portable route links');for(const l of travel.links)assert(ids.has(l.from)&&ids.has(l.to)&&l.units>0&&l.points.length>=2&&l.points.every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1),'Invalid portable travel link '+l.from);
 if(mode==='safe')assert(!a.files.some(f=>/^map\/(original|terrain|lore-default|lore-detail)\./.test(f.path)),'Unsafe map raster')
}
const relief=read('full','map-geometry.json').interpretiveRelief;const assets=new Set(read('full','assets.json').files.map(x=>x.path));for(const [key,p] of [['elevation','map/3d/elevation-v4.png'],['geography','map/3d/geography-v4.png'],['activeRelief','map/3d/eroded-relief-v19.png']])assert(relief[key]===p&&assets.has(p),'Missing active derived terrain '+p);
const full=read('full','map-entries.json').entries,safe=read('safe','map-entries.json').entries
for(const entries of [full,safe]){for(const e of entries){if(e.sourceGlyph){const g=e.sourceGlyph;assert(g.length===4&&g.every(Number.isFinite)&&g[2]>0&&g[3]>0&&g[0]>=0&&g[1]>=0&&g[0]+g[2]<=1&&g[1]+g[3]<=1,'Invalid source glyph '+e.id)}if(e.preferredModelAnchor){const g=e.sourceGlyph;const surveyed={'psd-175':[0.5227568333333333,0.24866144981335547]}[e.id];const expected=surveyed??(g?[g[0]+g[2]/2,g[1]+g[3]/2]:[]);assert(g&&e.preferredModelAnchor[0]===expected[0]&&e.preferredModelAnchor[1]===expected[1]&&expected[0]>=g[0]&&expected[0]<=g[0]+g[2]&&expected[1]>=g[1]&&expected[1]<=g[1]+g[3],'Incorrect preferred model anchor '+e.id)}}for(const id of ['psd-134','psd-135']){const e=entries.find(x=>x.id===id);assert(e?.kind==='city'&&e.scenePresentation?.kind==='ruin'&&e.scenePresentation.inhabited===false&&e.scenePresentation.ambient==='terrain','Lost ruined city presentation '+id)}for(const id of ['psd-133','psd-134','psd-139','psd-143','psd-144','psd-150','psd-163','psd-164','psd-165','psd-176','psd-177','psd-141','psd-181','psd-173','psd-131','psd-132','psd-145','psd-146','psd-147','psd-138','psd-151','psd-178','psd-137','psd-154','psd-160','psd-170','psd-179','psd-180','psd-182','psd-161','psd-162','psd-171','psd-175','psd-155','psd-157','psd-158','psd-168'])assert(entries.find(e=>e.id===id)?.preferredModelAnchor,'Lost corrected physical placement '+id)}
for(const entries of [full,safe])for(const e of entries)if(e.id.startsWith('psd-')&&['capital','city','settlement','fortress'].includes(e.kind))assert(e.sourceGlyph&&e.preferredModelAnchor,'Unregistered original urban glyph '+e.id)
const fg=read('full','encyclopedia-graph.json'),sg=read('safe','encyclopedia-graph.json')
const hidden=new Set([...full.filter(x=>x.spoiler==='high').map(x=>x.id),...fg.nodes.filter(x=>x.spoiler==='high').map(x=>x.id)])
for(const id of hidden){assert(!safe.some(x=>x.id===id),'Hidden entry '+id);assert(!sg.nodes.some(x=>x.id===id),'Hidden node '+id)}
for(const p of fs.readdirSync(path.join(root,'safe')).filter(x=>x.endsWith('.json'))){
 const t=fs.readFileSync(path.join(root,'safe',p),'utf8')
 for(const id of hidden)assert(!t.includes('"'+id+'"'),'Hidden ID in '+p+': '+id)
}
assert(sg.edges.every(e=>e.spoiler!=='high'),'Hidden edge')
const sa=new Set(read('safe','assets.json').files.map(x=>x.path))
for(const e of full.filter(x=>x.spoiler==='high'))for(const p of [e.art,e.image,e.icon].filter(Boolean)){
 const usedElsewhere=safe.some(x=>[x.art,x.image,x.icon].includes(p))||sg.nodes.some(x=>[x.art,x.image].includes(p))
 if(!usedElsewhere)assert(!sa.has(p),'Hidden art '+p)
}
for(const n of fg.nodes.filter(n=>n.spoiler==='high'))for(const p of [n.art,n.image,n.thumbnail].filter(Boolean)){if(!sg.nodes.some(x=>[x.art,x.image,x.thumbnail].includes(p)))assert(!sa.has(p),'Hidden graph artwork '+p)}
console.log('Validated both projections, every manifest/asset hash, exact asset inventory and hidden IDs.')
if(process.argv[3]){const other=path.resolve(process.argv[3]);for(const mode of ['full','safe'])assert(hash(path.join(root,mode,'manifest.json'))===hash(path.join(other,mode,'manifest.json')),'Reproducibility mismatch '+mode);console.log('Independent export manifest hashes are byte-identical.')}
