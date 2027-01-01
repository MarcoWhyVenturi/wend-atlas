import type {Entry,Lang} from './data'
import {collectionEntries} from './model-collection'
import {avianHabitats} from './scene-avian-ecology'
import type {FaunaSpecies} from './scene-fauna'

type Local=Record<Lang,string>
const L=(en:string,ru:string,uk:string):Local=>({en,ru,uk})
export type HabitatSample={species:FaunaSpecies;x:number;y:number;count:number}
export type BestiaryEntry={id:string;category:'animal'|'bird'|'creature'|'legend';title:Local;description:Local;habitat:Local;image:string;species?:FaunaSpecies;places:string[];source?:string;related?:string[]}
const habitatCopy:Record<FaunaSpecies,Local>={
 horse:L('Open grassland and meadows','Открытые луга и равнины','Відкриті луки та рівнини'),
 stag:L('Temperate woodland and forest edges','Умеренные леса и опушки','Ліси помірного поясу й узлісся'),
 wolf:L('Northern woodland and cold plains','Северные леса и холодные равнины','Північні ліси й холодні рівнини'),
 boar:L('Temperate woodland and undergrowth','Умеренные леса и подлесок','Ліси помірного поясу й підлісок'),
 camel:L('Arid steppes and dry plains','Засушливые степи и равнины','Посушливі степи й рівнини'),
 bear:L('Boreal woodland and sheltered northern ground','Северные леса и защищенные участки','Північні ліси й захищені ділянки'),
 snowcat:L('Cold mountain slopes and alpine country','Холодные горные склоны и высокогорья','Холодні гірські схили й високогір’я'),
 hawk:L('Open uplands and mountain air','Открытые возвышенности и горные земли','Відкриті височини й гірські землі'),
 raven:L('Woodland and inland valleys','Леса и внутренние долины','Ліси й внутрішні долини'),
 gull:L('Coasts and open seas','Побережья и открытое море','Узбережжя й відкрите море'),
}
const faunaCopy:Record<FaunaSpecies,Local>={
 horse:L('Herds move across the open country, pausing to graze before moving on. On the map seek them in milder, open lowlands rather than cold mountains or arid ground.','Табуны держатся открытой местности, останавливаясь на выпас и вновь отправляясь в путь. На карте их стоит искать на мягких открытых равнинах, а не в холодных горах или засушливых землях.','Табуни тримаються відкритої місцевості, зупиняючись на випас і знову рушаючи далі. На мапі їх варто шукати на рівнинах із м’яким кліматом, а не в холодних горах чи посушливих землях.'),
 stag:L('Deer favour shaded woodland and clearings. Small groups browse along the forest edge and move between patches of cover.','Олени предпочитают тенистые леса и поляны. Небольшие группы пасутся у опушек и переходят между укрытиями.','Олені полюбляють затінені ліси й галявини. Невеликі групи пасуться на узліссі та переходять між укриттями.'),
 wolf:L('Wolves favour cool woodland and northern ground. They range in small packs and stop to scent their surroundings.','Волки предпочитают прохладные леса и северные земли. Они передвигаются небольшими стаями и останавливаются, чтобы принюхаться.','Вовки полюбляють прохолодні ліси й північні землі. Вони пересуваються невеликими зграями й зупиняються, щоб принюхатися.'),
 boar:L('Boars feed near the forest floor in small family groups. Look for them among the thickets and sheltered woodland clearings.','Кабаны ищут пищу в лесной подстилке небольшими семейными группами. Ищите их среди зарослей и укромных лесных полян.','Кабани шукають їжу в лісовій підстилці невеликими родинними групами. Шукайте їх серед хащ і захищених лісових галявин.'),
 camel:L('These tall animals travel across dry open steppe, often in loose groups. Their range avoids snowy ground and dense woodland.','Эти высокие животные передвигаются по сухой открытой степи, часто небольшими группами. Их ареал не включает снежные земли и густые леса.','Ці високі тварини пересуваються сухим відкритим степом, часто невеликими групами. Їхній ареал не охоплює засніжені землі та густі ліси.'),
 bear:L('A heavy, solitary animal of northern woodland. Bears keep to sheltered ground away from settlements and roads.','Крупный одиночный зверь северных лесов. Медведи держатся укромных мест вдали от поселений и дорог.','Великий самітний звір північних лісів. Ведмеді тримаються захищених ділянок далеко від поселень і шляхів.'),
 snowcat:L('A solitary highland cat with a long balancing tail. It keeps to cold, sheltered ground near mountain slopes.','Одиночная горная кошка с длинным хвостом для равновесия. Держится холодных, защищенных участков у горных склонов.','Самітна гірська кішка з довгим хвостом для рівноваги. Тримається холодних захищених ділянок біля гірських схилів.'),
 hawk:L('A bird of prey with keen eyesight, often circling above ridges and open ground. Hawks are usually seen alone in the map’s flight ranges.','Зоркая хищная птица, часто кружащая над гребнями и открытой местностью. В ареалах на карте ястребов обычно можно увидеть поодиночке.','Зіркий хижий птах, що часто кружляє над хребтами й відкритою місцевістю. У межах ареалів на мапі яструбів зазвичай можна побачити поодинці.'),
 raven:L('Dark plumage makes the raven distinctive against sky and canopy. Groups cross wooded inland country and valleys.','Темное оперение делает ворона заметным на фоне неба и крон. Группы птиц пересекают лесистые внутренние земли и долины.','Темне оперення вирізняє крука на тлі неба й крон. Групи птахів перетинають лісисті внутрішні землі та долини.'),
 gull:L('A coastal bird that rides the sea winds. Gulls fly in loose groups over the coast and open waters.','Прибрежная птица, использующая морской ветер. Чайки летят небольшими группами над побережьем и открытой водой.','Прибережний птах, що використовує морський вітер. Мартини летять невеликими групами над узбережжям і відкритою водою.'),
}
export const faunaBestiary:BestiaryEntry[]=collectionEntries.flatMap(e=>e.species&&(e.category==='animal'||e.category==='bird')?[{
 id:e.id,category:e.category,title:e.title,description:faunaCopy[e.species],habitat:habitatCopy[e.species],image:'map/3d/collection/'+e.id+'.webp',species:e.species,places:[],related:e.species==='wolf'||e.species==='bear'?['urnas-spirits']:undefined
}]:[])
export const loreBestiary:BestiaryEntry[]=[
 {id:'giant-wilds',category:'creature',title:L('Giant Wilds','Гигантские Дикие','Гігантські Дикі'),habitat:L('Dense Idle Forest','Густой лес Идле','Густий ліс Ідле'),
  description:L('Enormous humanoid creatures inhabit the Dense Idle Forest. Bassena naturalist Anni Erbir led an expedition to study them and later observed living specimens in a protected enclosure. Their form and behaviour remain only partly described.','В Густом лесу Идле обитают огромные человекоподобные существа. Бассенский биолог Анни Эрбир возглавил экспедицию по их изучению и позже наблюдал живых особей в заповеднике. Их внешний вид и поведение описаны лишь частично.','У Густому лісі Ідле мешкають величезні людиноподібні істоти. Бассенський біолог Анні Ербір очолив експедицію для їх вивчення й згодом спостерігав за живими особинами в заповіднику. Їхня зовнішність і поведінка описані лише частково.'),
  image:'map/illustrations/thumbs/dense-idle-forest.webp',places:['author-export-97'],source:'author-export-97'},
 {id:'okaime-monsters',category:'creature',title:L('Monsters of Okaime','Чудовища Окаймэ','Чудовиська Окайме'),habitat:L('Ruins and ash plains','Руины и пепельные равнины','Руїни й попелясті рівнини'),
  description:L('After earthquakes and the eruption of Mount Charon destroyed Okaime, monsters came to inhabit the ruined settlements and ash plains. No established account identifies individual species or explains their origin.','После землетрясений и извержения Харона, уничтоживших Окаймэ, в руинах поселений и на пепельных равнинах поселились чудовища. Достоверных сведений об отдельных видах и их происхождении нет.','Після землетрусів і виверження Харона, що знищили Окайме, у руїнах поселень і на попелястих рівнинах оселилися чудовиська. Достовірних відомостей про окремі види та їхнє походження немає.'),
  image:'map/illustrations/thumbs/okaime.webp',places:['psd-64','psd-134','psd-135','author-export-92'],source:'psd-64'},
 {id:'latgun-giant',category:'legend',title:L('The giant of Latgun','Великан Латгуна','Велетень Латгуна'),habitat:L('Mountains of Staver','Горы Ставера','Гори Ставеру'),
  description:L('In northern tradition, an enormous demigod giant was slain by the Winter Mother. The hollow left by his fall filled with water and became the Eye of Latgun. This is a local legend, not an account of a living species.','Северное предание рассказывает об огромном великане-полубоге, сраженном Зимней Матерью. Впадина, оставленная его падением, заполнилась водой и стала Глазом Латгуна. Это местный миф, а не описание живого вида.','Північний переказ оповідає про величезного велетня-напівбога, якого здолала Зимова Мати. Западина, утворена його падінням, наповнилася водою й стала Оком Латгуна. Це місцевий міф, а не опис живого виду.'),
  image:'map/illustrations/thumbs/eye-latgun-lake.webp',places:['author-export-24'],source:'author-export-24'},
 {id:'urnas-spirits',category:'legend',title:L('Animal spirits of Urnas','Духи животных Урнаса','Духи тварин Урнасу'),habitat:L('Northern hunting country','Северные охотничьи земли','Північні мисливські землі'),
  description:L('The hunters of Urnas venerate animal spirits as gods. Their carved effigies and timber lodges reflect a faith entwined with the forest and the animals they honour. The tradition does not identify a particular species with a particular god.','Охотники Урнаса почитают духов животных как богов. Их резные изваяния и деревянные охотничьи дома отражают веру, неотделимую от леса и почитаемых животных. Предание не связывает конкретный вид с определенным богом.','Мисливці Урнасу шанують духів тварин як богів. Їхні різьблені статуї та дерев’яні мисливські домівки відображають віру, невіддільну від лісу й шанованих тварин. Переказ не пов’язує конкретний вид із певним богом.'),
  image:'map/illustrations/thumbs/urnas.webp',places:['psd-178'],source:'psd-178'},
]
export const bestiaryEntries=[...faunaBestiary,...loreBestiary]
export function revealBestiaryEntry(entry:BestiaryEntry,lookup:(id:string)=>Entry|undefined,canReveal:(entry:Entry)=>boolean){
 if(!entry.source)return true
 const anchor=lookup(entry.source);return !!anchor&&canReveal(anchor)
}
/** Mask-verified area centres from check-fauna-ecology.mjs --json; these
 * are not canonical census data. Live scene positions supersede these when available. */
export const surveyedLandHabitat:HabitatSample[]=[
 {
  "species": "horse",
  "x": 0.46975,
  "y": 0.55,
  "count": 4
 },
 {
  "species": "horse",
  "x": 0.538188,
  "y": 0.438069,
  "count": 3
 },
 {
  "species": "horse",
  "x": 0.814705,
  "y": 0.35507,
  "count": 4
 },
 {
  "species": "horse",
  "x": 0.793823,
  "y": 0.743053,
  "count": 3
 },
 {
  "species": "stag",
  "x": 0.65,
  "y": 0.52,
  "count": 4
 },
 {
  "species": "stag",
  "x": 0.710504,
  "y": 0.471136,
  "count": 4
 },
 {
  "species": "stag",
  "x": 0.738,
  "y": 0.688,
  "count": 3
 },
 {
  "species": "wolf",
  "x": 0.699395,
  "y": 0.475901,
  "count": 3
 },
 {
  "species": "wolf",
  "x": 0.51142,
  "y": 0.200209,
  "count": 2
 },
 {
  "species": "boar",
  "x": 0.647508,
  "y": 0.49091,
  "count": 3
 },
 {
  "species": "boar",
  "x": 0.755,
  "y": 0.68,
  "count": 3
 },
 {
  "species": "boar",
  "x": 0.690218,
  "y": 0.465134,
  "count": 2
 },
 {
  "species": "camel",
  "x": 0.798958,
  "y": 0.812262,
  "count": 3
 },
 {
  "species": "bear",
  "x": 0.504237,
  "y": 0.232063,
  "count": 1
 },
 {
  "species": "bear",
  "x": 0.659442,
  "y": 0.544497,
  "count": 1
 },
 {
  "species": "snowcat",
  "x": 0.142621,
  "y": 0.115851,
  "count": 1
 },
 {
  "species": "snowcat",
  "x": 0.61041,
  "y": 0.18833,
  "count": 1
 }
]
export const surveyedAvianHabitat:HabitatSample[]=avianHabitats.map(h=>({species:h.species,x:h.cx,y:h.cy,count:h.count}))
const knownSpecies=new Set<FaunaSpecies>(faunaBestiary.flatMap(e=>e.species?[e.species]:[]))
export function validHabitatSample(v:unknown):v is HabitatSample{
 if(!v||typeof v!=='object')return false
 const h=v as HabitatSample;return knownSpecies.has(h.species)&&Number.isFinite(h.x)&&h.x>=0&&h.x<=1&&Number.isFinite(h.y)&&h.y>=0&&h.y<=1&&Number.isSafeInteger(h.count)&&h.count>0
}
export function habitatSamples(species:FaunaSpecies,liveLand:unknown,liveBirds:unknown):HabitatSample[]{
 const birds=['hawk','raven','gull'].includes(species)
 const live=birds?Array.isArray(liveBirds)?liveBirds.map(x=>x&&typeof x==='object'?{species:x.species,x:x.cx,y:x.cy,count:x.count}:null):[]:Array.isArray(liveLand)?liveLand:[]
 const available=live.filter(validHabitatSample).filter(h=>h.species===species)
 return available.length?available:(birds?surveyedAvianHabitat:surveyedLandHabitat).filter(h=>h.species===species)
}
export function nearestHabitatPlace(sample:HabitatSample,places:Entry[],canReveal:(entry:Entry)=>boolean):Entry|undefined{
 const isBirdOverWater=sample.species==='gull'
 const valid=places.filter(p=>p.type==='place'&&canReveal(p)&&p.visible&&!p.mapVariant&&(isBirdOverWater?['ocean','major-water','minor-water','regional','city','settlement','capital'].includes(p.kind):['regional','city','capital','settlement','landmark','country-heraldry'].includes(p.kind)))
 const distance=(e:Entry)=>Math.hypot(e.xy[0]-sample.x,(e.xy[1]-sample.y)*2411/4608)
 const nearest=valid.sort((a,b)=>distance(a)-distance(b))[0]
 return nearest&&distance(nearest)<.125?nearest:undefined
}
