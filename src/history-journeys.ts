import data from './history-journeys.json';
import type {Lang} from './data';

type T = Readonly<Record<Lang,string>>;
export type HistoricalJourneyKind='hero'|'event';
export type HistoricalJourneyStop=Readonly<{
  entryId:string;
  episode:T;
  spoiler:'none'|'low'|'high';
}>;
export type HistoricalJourney=Readonly<{
  id:string;
  subject:Readonly<{kind:HistoricalJourneyKind;id:string}>;
  order:'thematic';
  title:T;
  summary:T;
  mood:T;
  cover:string;
  coverArt?:string;
  sourceRefs:readonly string[];
  stops:readonly HistoricalJourneyStop[];
}>;

/** Portable, map-ID-based story chapters. No coordinates or routes are fabricated. */
export const historyJourneys:readonly HistoricalJourney[]=data.journeys as HistoricalJourney[];
export const historyJourneysById=new Map(historyJourneys.map(r=>[r.id,r]));
export function historyJourneyFor(kind:HistoricalJourneyKind,id:string){
  return historyJourneys.find(r=>r.subject.kind===kind&&r.subject.id===id)
    // Several event markers belong to a single thematic journey.
    ??(kind==='event'?historyJourneys.find(r=>r.subject.kind==='event'&&r.stops.some(s=>s.entryId===id)):undefined);
}
/** Authorised stop IDs; high-spoiler links on otherwise public places are guarded too. */
export function visibleHistoricalStopIds(route:HistoricalJourney,allowEntry:(id:string)=>boolean,spoilers:boolean){
  return route.stops.filter(s=>allowEntry(s.entryId)&&(spoilers||s.spoiler!=='high')).map(s=>s.entryId);
}

const en={
  journeyGeographic:'Geographic journeys',
  journeyHeroes:'People in history',
  journeyEvents:'Historical events',
  historicalJourney:'Historical journey',
  historyJourneyBegin:'Follow the story',
  historyJourneyIntro:'Follow people and events through the places linked to their chronicles.',
  historyJourneyNotice:'These linked places form a thematic exploration, not a reconstructed itinerary or dated chronology.',
  historyJourneyEmpty:'No journeys are visible with the current spoiler settings.',
  historyEpisode:'From the chronicles',
  historyJourneyStops:'chapters',
  historyJourneyRead:'Source notes',
};
const ru:typeof en={
  journeyGeographic:'Географические путешествия',
  journeyHeroes:'Герои истории',
  journeyEvents:'Исторические события',
  historicalJourney:'Историческое путешествие',
  historyJourneyBegin:'Пройти по истории',
  historyJourneyIntro:'Проследи истории людей и событий через места, связанные с их хрониками.',
  historyJourneyNotice:'Эти связанные места помогают исследовать историю, не восстанавливая точный маршрут или даты.',
  historyJourneyEmpty:'Нет доступных путешествий при текущих настройках спойлеров.',
  historyEpisode:'Из хроник',
  historyJourneyStops:'глав',
  historyJourneyRead:'Источники',
};
const uk:typeof en={
  journeyGeographic:'Географічні подорожі',
  journeyHeroes:'Герої історії',
  journeyEvents:'Історичні події',
  historicalJourney:'Історична подорож',
  historyJourneyBegin:'Пройти історією',
  historyJourneyIntro:'Простеж історії людей і подій через місця, пов’язані з їхніми хроніками.',
  historyJourneyNotice:'Ці пов’язані місця допомагають дослідити історію, не відновлюючи точний маршрут або дати.',
  historyJourneyEmpty:'Немає доступних подорожей за поточних налаштувань спойлерів.',
  historyEpisode:'З хронік',
  historyJourneyStops:'розділів',
  historyJourneyRead:'Джерела',
};
export const historyJourneyWords={en,ru,uk} as const;
export const historyJourneyPhrase=(lang:Lang,key:string):string|undefined=>(historyJourneyWords[lang] as Record<string,string>)[key];
export function historySourceTitle(lang:Lang,source:string){
  const bestiary={en:'WEND bestiary',ru:'Бестиарий Венда',uk:'Бестіарій Венду'}[lang];
  if(source.startsWith('WEND bestiary'))return source.replace('WEND bestiary',bestiary);
  if(source.startsWith('Atlas:'))return {en:'Author’s world lore',ru:'Авторский лор мира',uk:'Авторський лор світу'}[lang];
  if(source==='WEND: the Age of Battles and Kings')return {en:'WEND: The Age of Battles and Kings',ru:'Венд: Эпоха сражений и королей',uk:'Венд: Епоха битв і королів'}[lang];
  return source;
}
