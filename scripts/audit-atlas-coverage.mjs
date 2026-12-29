import fs from 'node:fs';
const load=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const raw=load('src/atlas-public.json'),art=load('src/places-art.json'),lore=load('src/places-lore.json'),geo=load('src/places-geo.json');
const entries=[...raw.labels,...raw.points],langs=['en','uk','ru'];
const refs=new Map();
const noArt=[],missingAsset=[],missingDescription=[],mapContextOnly=[];
for(const e of entries){
 const title=e.name??e.names?.en??e.id;
 const record={id:e.id,title,kind:e.kind,spoiler:e.spoiler??'none'};
 const image=art[e.id];
 if(!image) noArt.push(record);
 else{
  if(!refs.has(image))refs.set(image,[]);
  refs.get(image).push(record);
  if(!fs.existsSync(new URL('../public/'+image,import.meta.url)))missingAsset.push({...record,image});
 }
 const description=lore[e.id]??geo[e.id]??e.description;
 const missing=langs.filter(lang=>!description?.[lang]?.trim());
 if(missing.length)missingDescription.push({...record,missing});
 if(geo[e.id]&&!lore[e.id])mapContextOnly.push(record);
}
// Same geographic feature may have several source-map text anchors. Only
// explicitly documented exact-feature aliases are exempt from uniqueness.
const intentionalAliases=new Map([['map/illustrations/northern-battlefields.webp',new Set(['author-export-32','battlefield-staden'])],['map/illustrations/laiti-mass-graves.webp',new Set(['author-export-49','battlefield-mass-graves'])],['map/illustrations/amligelme.webp',new Set(['psd-148','temple-amligelme'])],['map/illustrations/idis.webp',new Set(['psd-183','ruined-peak-idis'])],['map/illustrations/yanden-crossing.webp',new Set(['author-export-36','great-yanden-crossing'])],['map/illustrations/nirim-mountains.webp',new Set(['author-export-67','author-export-68'])],['map/illustrations/emarit-mountains.webp',new Set(['author-export-33','author-export-34'])],['map/illustrations/laiti-frontier.webp',new Set(['psd-149','laiti-frontier'])],['map/illustrations/bassena-tragedy.webp',new Set(['author-export-109','battlefield-bassena'])],['map/illustrations/kollos-azur-gate.webp',new Set(['psd-167','kollos-azur-gate'])]]);
const shared=[...refs.entries()].filter(([,rows])=>rows.length>1).map(([image,records])=>({image,records,intentionalExactFeatureAlias:records.length===(intentionalAliases.get(image)?.size??0)&&records.every(r=>intentionalAliases.get(image)?.has(r.id))}));
const unresolvedShared=shared.filter(g=>!g.intentionalExactFeatureAlias);

const result={totalRecords:entries.length,withPaintings:entries.length-noArt.length,uniquePaintings:refs.size,noArtCount:noArt.length,sharedAdditionalLinks:shared.reduce((n,g)=>n+g.records.length-1,0),unresolvedSharedAdditionalLinks:unresolvedShared.reduce((n,g)=>n+g.records.length-1,0),mapContextOnlyCount:mapContextOnly.length,missingDescriptionCount:missingDescription.length,missingAssetCount:missingAsset.length,noArt,shared,mapContextOnly,missingDescription,missingAsset};
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2));
else{
 console.log(`Coverage: ${result.withPaintings}/${result.totalRecords} records with dedicated art; ${result.uniquePaintings} unique paintings; ${result.noArtCount} missing; ${result.sharedAdditionalLinks} additional links to shared images.`);
 console.log(`Description coverage: ${result.totalRecords-result.missingDescriptionCount}/${result.totalRecords} trilingual; ${result.mapContextOnlyCount} geographical-context records to enrich against canon.`);
 console.log('Missing paintings:');for(const r of noArt)console.log('  '+r.id+' — '+r.title+' ('+r.kind+')');
 console.log('Shared art (review only; repeated map labels can be same place):');for(const g of shared)console.log('  '+g.image+': '+g.records.map(r=>r.id).join(', '));
}
if(missingAsset.length||missingDescription.length)process.exitCode=1;
if(process.argv.includes('--complete')&&(noArt.length||unresolvedShared.length||mapContextOnly.length))process.exitCode=1;

