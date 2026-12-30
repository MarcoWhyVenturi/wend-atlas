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
 if(mode==='safe')assert(!a.files.some(f=>/^map\/(original|terrain|lore-default|lore-detail)\./.test(f.path)),'Unsafe map raster')
}
const full=read('full','map-entries.json').entries,safe=read('safe','map-entries.json').entries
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
