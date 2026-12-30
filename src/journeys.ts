import {byId,type Entry,type Lang} from './data';
import {historyJourneys,historyJourneyFor,historyJourneyPhrase,visibleHistoricalStopIds,type HistoricalJourney,type HistoricalJourneyKind} from './history-journeys';

type LocalText = Record<Lang,string>;
export type JourneyRoute = Readonly<{
  id:string;
  title:LocalText;
  summary:LocalText;
  mood:LocalText;
  cover:string;
  stops:readonly string[];
  history?:HistoricalJourney;
}>;

/**
 * Authored atlas entries are connected for a reader's geographic exploration
 * only. These tours do not assert an in-world historical itinerary, borders,
 * roads, sea lanes, chronology, or newly invented locations.
 */
export const routes:readonly JourneyRoute[]=[
  {id:'heartlands',title:{en:'The Heartlands',ru:'Сердце материка',uk:'Серце материка'},
    summary:{en:'From the western harbor to the inland realms and the cities of the Union.',ru:'От западной гавани через центральные земли к городам Объединения.',uk:'Від західної гавані через центральні землі до міст Об’єднання.'},
    mood:{en:'HARBOURS · CITIES · REALMS',ru:'ГАВАНИ · ГОРОДА · ГОСУДАРСТВА',uk:'ГАВАНІ · МІСТА · ДЕРЖАВИ'},
    cover:'psd-76',stops:['psd-136','psd-137','psd-141','psd-146','psd-147','psd-131']},
  {id:'north',title:{en:'The Northern Heights',ru:'Северные высоты',uk:'Північні висоти'},
    summary:{en:'Discover Staver, the northern refuges, the Emarit mountains and the temple of Amligelme.',ru:'Ставер, северные убежища, горы Эмарита и храм Амлигельме.',uk:'Ставер, північні прихистки, гори Емаріту і храм Амлігельме.'},
    mood:{en:'ICE · MOUNTAINS · SANCTUARIES',ru:'ЛЬДЫ · ГОРЫ · СВЯТЫНИ',uk:'КРИГА · ГОРИ · СВЯТИНІ'},
    cover:'psd-68',stops:['psd-173','psd-174','battlefield-staden','author-export-33','psd-148','great-yanden-crossing']},
  {id:'shores',title:{en:'Across the Open Seas',ru:'За открытыми морями',uk:'За відкритими морями'},
    summary:{en:'A voyage of discovery across the islands and western shores, from Vargen to the Cream Islands.',ru:'Знакомство с островами и западными берегами, от Варгена до Сливочных островов.',uk:'Знайомство з островами й західними берегами, від Варгена до Вершкових островів.'},
    mood:{en:'OCEANS · ISLANDS · RUINS',ru:'ОКЕАНЫ · ОСТРОВА · РУИНЫ',uk:'ОКЕАНИ · ОСТРОВИ · РУЇНИ'},
    cover:'psd-72',stops:['psd-72','psd-181','psd-183','psd-136','psd-74','psd-162']},
  {id:'east',title:{en:'The Eastern Crowns',ru:'Восточные короны',uk:'Східні корони'},
    summary:{en:'Explore Bassena, the strongholds of Kotenton, its mountain gate, and the lands of Indram.',ru:'Бассена, оплоты Котентона, его горные врата и земли Индрама.',uk:'Бассена, оплоти Котентона, його гірські брами та землі Індрама.'},
    mood:{en:'KINGDOMS · FORTRESSES · FRONTIERS',ru:'КОРОЛЕВСТВА · КРЕПОСТИ · РУБЕЖИ',uk:'КОРОЛІВСТВА · ФОРТЕЦІ · РУБЕЖІ'},
    cover:'psd-70',stops:['psd-69','psd-153','psd-70','psd-167','psd-71','psd-156']},
];
export const historicalRoutes:readonly JourneyRoute[]=historyJourneys.map(r=>({id:r.id,title:r.title,summary:r.summary,mood:r.mood,cover:r.cover,stops:r.stops.map(s=>s.entryId),history:r}));
export const allRoutes=[...routes,...historicalRoutes];
export const routesById=new Map(allRoutes.map(r=>[r.id,r]));
export function historicalRouteFor(kind:HistoricalJourneyKind,id:string){const route=historyJourneyFor(kind,id);return route?routesById.get(route.id):undefined;}
export const routeEntries=(route:JourneyRoute):Entry[]=>route.stops.map(id=>byId.get(id)).filter((entry):entry is Entry=>!!entry);
/** Filter both map-level and chapter-level spoilers before rendering, playback, or camera targeting. */
export function availableRouteEntries(route:JourneyRoute,allowEntry:(entry:Entry)=>boolean,spoilers:boolean):Entry[]{
  if(!route.history)return routeEntries(route).filter(allowEntry);
  const allowed=new Set(visibleHistoricalStopIds(route.history,id=>{const entry=byId.get(id);return !!entry&&allowEntry(entry);},spoilers));
  return routeEntries(route).filter(entry=>allowed.has(entry.id));
}
export const journeyStopMs=15000;
const en={
  journeys:'Journeys',tourLabel:'GUIDED EXPLORATION',tourTitle:'Choose your journey',
  tourIntro:'Let the living atlas carry you from one landmark to the next. Pause, explore a place, or choose your own next stop.',
  tourNotice:'These are curated geographic tours, not established travel routes or a new historical chronology.',
  tourStops:'stops',tourTime:'min',tourStart:'Begin journey',tourAll:'All journeys',tourPause:'Pause journey',tourPlay:'Resume journey',tourReplay:'Replay journey',
  tourPrev:'Previous stop',tourNext:'Next stop',tourEnd:'Finish journey',tourExit:'Leave journey',tourStop:'Stop',tourItinerary:'Journey itinerary',
  tourPlaying:'Journey playing',tourPaused:'Journey paused',tourFinished:'Journey complete',tourDetails:'Place details',
  tourInstruction:'The camera moves automatically during playback. Drag or zoom to pause and explore.',
  tourSelected:'CURRENT STOP',tourProgress:'Journey progress',tourExplore:'Explore this stop',tourFree:'Return to free exploration',
  codex:'Codex',events:'Events',codexLabel:'THE WORLD CODEX',codexTitle:'The lore of WEND',
  codexIntro:'Illustrated dossiers on the lands, beliefs and history of the world.',
  codexPlaces:'Places in this dossier',codexMapHint:'Related atlas points are highlighted on the map.',codexRelated:'From the world codex',codexOpen:'Read dossier',codexBack:'Back to the codex',codexNoResults:'No dossiers available.',
  codexRead:'READ THE DOSSIER',codexSpoiler:'Story spoiler',codexSelect:'Selected dossier',tourUnavailable:'This journey has no available stops.',
  reliefEffects:'Moving ships, herds, birds, woodland, waves and mist appear only in relief mode. The controls retain your preferences when you return to it.',
  tourMarker:'Journey stop',tourOverview:'Return to overview',
};
const ru:typeof en={
  journeys:'Маршруты',tourLabel:'ПУТЕШЕСТВИЯ С АТЛАСОМ',tourTitle:'Выберите путешествие',
  tourIntro:'Живой атлас перенесет вас от одного места к другому. Остановитесь, осмотритесь или выберите следующую точку сами.',
  tourNotice:'Это обзорные географические путешествия, а не установленные исторические маршруты или новая хронология мира.',
  tourStops:'точек',tourTime:'мин',tourStart:'Начать путешествие',tourAll:'Все маршруты',tourPause:'Пауза',tourPlay:'Продолжить',tourReplay:'Начать заново',
  tourPrev:'Предыдущая точка',tourNext:'Следующая точка',tourEnd:'Завершить путешествие',tourExit:'Покинуть путешествие',tourStop:'Точка',tourItinerary:'Точки маршрута',
  tourPlaying:'Путешествие идет',tourPaused:'Путешествие на паузе',tourFinished:'Путешествие завершено',tourDetails:'Сведения о месте',
  tourInstruction:'Камера движется автоматически. Перетаскивание и масштабирование ставят путешествие на паузу.',
  tourSelected:'ТЕКУЩАЯ ТОЧКА',tourProgress:'Прогресс путешествия',tourExplore:'Осмотреть это место',tourFree:'Вернуться к свободному обзору',
  codex:'Кодекс',events:'События',codexLabel:'КОДЕКС МИРА',codexTitle:'Лор Вэнда',
  codexIntro:'Иллюстрированные досье о землях, верованиях и истории мира.',
  codexPlaces:'Места, упомянутые в досье',codexMapHint:'Связанные точки выделены на карте.',codexRelated:'Из кодекса мира',codexOpen:'Читать досье',codexBack:'К кодексу',codexNoResults:'Нет доступных досье.',
  codexRead:'ЧИТАТЬ ДОСЬЕ',codexSpoiler:'Сюжетный спойлер',codexSelect:'Выбранное досье',tourUnavailable:'Для этого путешествия нет доступных точек.',
  reliefEffects:'Движущиеся корабли, стада, птицы, леса, волны и туман видны только в режиме рельефа. Настройки сохраняются при возвращении в него.',
  tourMarker:'Точка маршрута',tourOverview:'Вернуться к обзору',
};
const uk:typeof en={
  journeys:'Подорожі',tourLabel:'ПОДОРОЖІ З АТЛАСОМ',tourTitle:'Оберіть подорож',
  tourIntro:'Живий атлас перенесе вас від одного місця до іншого. Зупиніться, огляньтеся або оберіть наступну точку самі.',
  tourNotice:'Це оглядові географічні подорожі, а не встановлені історичні маршрути чи нова хронологія світу.',
  tourStops:'точок',tourTime:'хв',tourStart:'Почати подорож',tourAll:'Усі подорожі',tourPause:'Пауза',tourPlay:'Продовжити',tourReplay:'Почати знову',
  tourPrev:'Попередня точка',tourNext:'Наступна точка',tourEnd:'Завершити подорож',tourExit:'Покинути подорож',tourStop:'Точка',tourItinerary:'Точки подорожі',
  tourPlaying:'Подорож триває',tourPaused:'Подорож на паузі',tourFinished:'Подорож завершено',tourDetails:'Відомості про місце',
  tourInstruction:'Камера рухається автоматично. Перетягування і масштабування ставлять подорож на паузу.',
  tourSelected:'ПОТОЧНА ТОЧКА',tourProgress:'Перебіг подорожі',tourExplore:'Оглянути це місце',tourFree:'Повернутися до вільного огляду',
  codex:'Кодекс',events:'Події',codexLabel:'КОДЕКС СВІТУ',codexTitle:'Лор Венду',
  codexIntro:'Ілюстровані досьє про землі, вірування та історію світу.',
  codexPlaces:'Місця, згадані в досьє',codexMapHint:'Пов’язані точки виділено на мапі.',codexRelated:'З кодексу світу',codexOpen:'Читати досьє',codexBack:'До кодексу',codexNoResults:'Немає доступних досьє.',
  codexRead:'ЧИТАТИ ДОСЬЄ',codexSpoiler:'Сюжетний спойлер',codexSelect:'Обране досьє',tourUnavailable:'Для цієї подорожі немає доступних точок.',
  reliefEffects:'Рухомі кораблі, стада, птахи, ліси, хвилі й туман видно лише в режимі рельєфу. Налаштування зберігаються після повернення до нього.',
  tourMarker:'Точка подорожі',tourOverview:'Повернутися до огляду',
};
export type JourneyPhrase=keyof typeof en;
export const journeyPhrase=(lang:Lang,key:string):string|undefined=>({en,ru,uk}[lang] as Record<string,string>)[key]??historyJourneyPhrase(lang,key);
