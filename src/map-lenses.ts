import type {Entry,Layer} from './data'
export const lensKinds=['living','political','history','nature'] as const
export type Lens=typeof lensKinds[number]|'custom'
export const lensWords={
 en:{title:'Map styles',living:'Living world',political:'Political',history:'Chronicle',nature:'Nature',custom:'Custom layers',livingSub:'All living details',politicalSub:'Realms & borders',historySub:'Historical traces',natureSub:'Land & water'},
 ru:{title:'Режимы карты',living:'Живой мир',political:'Политический',history:'Хроника',nature:'Природа',custom:'Свои слои',livingSub:'Все живые детали',politicalSub:'Державы и границы',historySub:'Исторические следы',natureSub:'Земля и воды'},
 uk:{title:'Режими мапи',living:'Живий світ',political:'Політичний',history:'Хроніка',nature:'Природа',custom:'Власні шари',livingSub:'Усі живі деталі',politicalSub:'Держави й кордони',historySub:'Історичні сліди',natureSub:'Земля й води'}
} as const
export const lensIcons={living:'compass',political:'shield',history:'book',nature:'mountain'} as const
const life={ships:true,wildlife:true,birds:true,caravans:true,vegetation:true,mist:true}
const still={ships:false,wildlife:false,birds:false,caravans:false,vegetation:true,mist:false}
export const lensLayers:Record<Exclude<Lens,'custom'>,Partial<Record<Layer,boolean>>>={
 living:{roads:true,borders:true,occupation:true,lore:true,details:false,...life},
 political:{roads:false,borders:true,occupation:true,lore:false,details:false,...still},
 history:{roads:true,borders:true,occupation:true,lore:true,details:true,...still},
 nature:{roads:false,borders:false,occupation:false,lore:false,details:false,...life}
}
export function lensVisible(lens:Lens,entry:Entry){
 if(lens==='living'||lens==='custom')return true
 if(lens==='political')return entry.type==='place'&&['country-heraldry','capital'].includes(entry.kind)
 if(lens==='history')return entry.type==='chronicle'||['country-heraldry','capital','city','landmark','settlement'].includes(entry.kind)
 return entry.type==='place'&&!['country-heraldry','capital','city','settlement','world-title'].includes(entry.kind)
}
export const labelLensKinds=['heraldry','capital','city','settlement','landmark','regional','ocean','major-water','minor-water','historic-site','world-title','occupation-labels'] as const
export function labelLensVisible(lens:Lens,id:string){
 if(lens==='living'||lens==='custom')return true
 if(lens==='political')return ['heraldry','capital','occupation-labels','world-title'].includes(id)
 if(lens==='history')return ['heraldry','capital','city','settlement','landmark','historic-site','occupation-labels','world-title'].includes(id)
 return !['heraldry','capital','city','settlement','historic-site','occupation-labels'].includes(id)
}
