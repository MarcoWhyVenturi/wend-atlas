import raw from './atlas-public.json';
import placeLore from './places-lore.json';
import placeGeo from './places-geo.json';
import placeNames from './places-names.json';
import placeArt from './places-art.json';

export type Lang = 'en'|'ru'|'uk';
export type Biome = 'sea'|'forest'|'plains'|'mountain'|'city';
export type Entry = {
  id:string; kind:string; names:Record<Lang,string>; aliases:string[];
  xy:[number,number]; zoom:number; priority:number; image:string; art?:string; icon?:string;
  type:'place'|'chronicle'; description?:Record<Lang,string>;
  confidence:string; era?:string; sources:string[]; spoiler:string; mapVariant:boolean; visible:boolean;
  capitalStatus?:string|null;
};
export const langs:Lang[]=['en','uk','ru'];
export const initialLayers={roads:true,borders:true,occupation:true,labels:true,lore:true,details:false,spoilers:false,ships:true,wildlife:true,birds:true,caravans:true,water:true,vegetation:true,mist:true,weather:false};
export type Layer = keyof typeof initialLayers;
type Copy = Record<string,string>;
const en:Copy = {
  worldName:'WEND',atlas:'The living atlas',world:'World',chronicles:'Chronicles',index:'Index',search:'Search the world',searchPlaceholder:'Search cities, lands, stories…',
  loading:'Unfolding the atlas…',loadingNote:'Preparing the painted world',loadingFlat:'Explore the illustrated 2D map now',loadingSlow:'The first 3D visit may take a little longer.',onward:'Explore the world',over:'World overview',explore:'Choose a point on the map',
  introTitle:'A world shaped by centuries of battle',intro:'Cross the oceans, follow the roads and discover the lands, settlements and historical traces of WEND.',
  banner:'THE AGE OF BATTLES AND KINGS',worldTitle:'World of WEND',discover:'Discover the chronicle',numbers:'THE ATLAS',places:'Places',stories:'Historical sites',countries:'States & lands',
  layerTitle:'Map layers',mapLayers:'Geography',lifeLayers:'Living world',roads:'Roads',borders:'State borders',occupation:'Occupied territories',labels:'Map labels',lore:'Historical sites',details:'Additional sites',spoilers:'Story spoilers',ships:'Sailing ships',wildlife:'Herds & wildlife',birds:'Bird flocks',caravans:'Travelling caravans',water:'Sea & waves',vegetation:'Living woodland',mist:'Drifting mist',weather:'Local weather effects',
  layerInfo:'Borders and named places follow the author’s map. Roads are a cartographic reconstruction. Animated life and elevation are interpretive.',resetLayers:'Restore layers',
  'photoKicker':'CARTOGRAPHER’S STUDIO','photoMode':'Photo mode','photoLabels':'Map labels','photoFrame':'Title frame','shareView':'Copy view link','savePng':'Save PNG','photoHint':'Drag to compose the view, switch lighting or map mode, and export a high-resolution picture.','photoSaving':'Rendering your image…','photoSaved':'PNG downloaded.','photoError':'The image could not be exported. Try a smaller browser window.','viewCopied':'View link copied.','viewCopyManual':'Select and copy the view link.','graphicsTitle':'Graphics quality','graphics-low':'Economy','graphics-balanced':'Balanced','graphics-high':'High','graphicsHint-low':'Reduced resolution, lighter woodland and clouds; up to 30 fps.','graphicsHint-balanced':'Balanced rendering resolution, woodland and cloud detail.','graphicsHint-high':'Maximum woodland, native resolution and full volumetric clouds.','light-label':'Scene lighting','light-day':'Day','light-dusk':'Dusk','light-night':'Night',flat:'Illustrated map',relief:'Living terrain',cameraLocked:'Camera locked',cameraFree:'Free camera',unlockCamera:'Unlock limited camera rotation',lockCamera:'Lock the camera angle',angle3dLocked:'Drag · scroll · camera locked',zoomIn:'Zoom in',zoomOut:'Zoom out',reset:'World view',map:'Map',fullScreen:'Fullscreen',exitFullScreen:'Exit fullscreen',
  compass:'North',viewLabel:'MAP VIEW',angle:'Drag to explore',angle3d:'Drag · scroll · right mouse to orbit',angle2d:'Drag · scroll · select a landmark',
  audio:'Sound',music:'Atmospheric score',nature:'Nature sounds',audioError:'Sound could not start. Try again.',soundOn:'Sound on',soundOff:'Sound off',ambient:'Regional ambience',volume:'Volume',masterVolume:'Master volume',musicLevel:'Music level',natureLevel:'Nature level',scene:'SOUND OF THE LAND',
  legend:'Legend',capital:'Capital / city',city:'City',settlement:'Settlement',landmark:'Landmark',ocean:'Ocean','country-heraldry':'Realm','river':'River','lake':'Lake','ponds':'Ponds','sea-label':'Sea','unknown-land':'Uncharted lands','major-water':'Sea / lake','minor-water':'Water','regional':'Region','world-title':'World','historic-site':'Historic site',battle:'Battlefield',army:'Historical front',memorial:'Memorial',ruin:'Historical ruin',crossing:'Crossing',fortress:'Fortification',naval:'Naval conflict',loreKind:'Lore location',
  all:'All',realms:'Realms',cities:'Cities & fortresses',landscapes:'Lands & waters',history:'History',worldEntries:'Atlas entries',historyEntries:'Chronicle entries',
  noMatches:'No matching entries. Try another name or enable additional history.',searchResults:'SEARCH RESULTS',searchHint:'Try Vigerval, Yanden or Bassena',
  detailsTitle:'PLACE RECORD',chapter:'CHRONICLE ENTRY',mapIllustration:'DETAIL OF THE AUTHOR’S MAP',interpretiveArt:'ENVIRONMENT CONCEPT · ARTISTIC INTERPRETATION',mapDetail:'Map',mapLocation:'Place on the author’s map.',mapDescription:'This location is present in the source map. Its position is preserved; a separate historical account has not been established.',
  location:'Location',notDated:'Historical date not established',era:'Era',evidence:'Basis',sources:'Sources & notes',sourceMap:'Author’s map',sourceBook:'Published chronicle',sourceBestiary:'WEND bestiary',sourceLore:'World lore',
  focus:'Travel here',inspectModel:'Inspect 3D landmark',related:'Related chronicles',showDetails:'Read the chronicle',spoilerWarning:'Contains later story details. Enable spoilers to reveal it.',
  approximate:'This is an associated or approximate location, not a measured point.',mapVariant:'Historical map variant; position or chronology is uncertain.',
  lowSpoiler:'Includes minor story details.',highSpoiler:'Includes major story details.',confidence:'Location confidence',
  confidenceExact:'Source map',confidenceRelated:'Associated place',confidenceRegion:'Associated region',confidenceVariant:'Approximate variant',
  archive:'Read the chronicle',back:'Back to atlas',browse:'Explore places',next:'See all history',noHistory:'No additional historical account has been verified for this place.',
  close:'Close',clear:'Clear search',openGuide:'About the atlas',reading:'Cartographic edition',guideTitle:'A world that lives and breathes',
  guideBody:'Explore WEND by dragging, zooming and choosing the symbols. In relief mode, the painted world becomes a moving miniature. Click any readable place or a symbol to open its record.',
  guideCanon:'This atlas preserves the author’s geography and historical boundaries. Elevation, ships, wildlife and soundscapes are artistic interpretations, not new canon. Dates and exact events remain unspecified where the sources do.',
  guideControls:'Mouse: drag to pan; unlock the relief camera to orbit with right drag; scroll to zoom. Keyboard: + / − to zoom, arrows to pan, Home to reset, Escape to close dialogs. Touch: drag and pinch. Zoom in and click an animal, bird or ship to inspect its animated model.',
  guideCredit:'World, lore and original artwork: WEND — The Age of Battles and Kings.',
  coordinates:'ATLAS GRID',live:'Living world',overviewLabel:'CONTINENTAL OVERVIEW',locationSelected:'Selected',ready:'Map ready',sea:'Sea & coast',forest:'Woodland',plains:'Open country',mountain:'Highlands',cityBiome:'Settlement',
  viewUnavailable:'The relief view is unavailable in this browser. The original flat map remains interactive.',
  soundHint:'Sound begins only when you enable it.',loadingSafety:'The original map will stay available while relief is prepared.',
};
const ru:Copy = {
  worldName:'ВЭНД',atlas:'Живой атлас',world:'Мир',chronicles:'Хроники',index:'Указатель',search:'Поиск по миру',searchPlaceholder:'Города, земли, истории…',
  loading:'Разворачиваем атлас…',loadingNote:'Оживляем авторскую карту',loadingFlat:'Открыть иллюстрированную 2D-карту',loadingSlow:'Первая загрузка 3D может занять немного больше времени.',onward:'Исследовать мир',over:'Обзор мира',explore:'Выберите точку на карте',
  introTitle:'Мир, выкованный веками сражений',intro:'Пересекайте океаны, следуйте по дорогам и открывайте земли, поселения и свидетельства истории Вэнда.',
  banner:'ЭПОХА СРАЖЕНИЙ И КОРОЛЕЙ',worldTitle:'Мир Вэнда',discover:'Откройте хронику',numbers:'АТЛАС МИРА',places:'Места',stories:'Исторические места',countries:'Державы и земли',
  layerTitle:'Слои карты',mapLayers:'География',lifeLayers:'Живой мир',roads:'Дороги',borders:'Границы государств',occupation:'Захваченные земли',labels:'Названия',lore:'Исторические места',details:'Доп. исторические точки',spoilers:'Сюжетные спойлеры',ships:'Парусные корабли',wildlife:'Стада и животные',birds:'Стаи птиц',caravans:'Торговые караваны',water:'Море и волны',vegetation:'Живые леса',mist:'Движущийся туман',weather:'Местные погодные эффекты',
  layerInfo:'Границы и названия соответствуют авторской карте. Дороги — картографическая реконструкция. Рельеф и живой мир — художественная интерпретация.',resetLayers:'Восстановить слои',
  'photoKicker':'СТУДИЯ КАРТОГРАФА','photoMode':'Фоторежим','photoLabels':'Названия','photoFrame':'Титульная рамка','shareView':'Ссылка на вид','savePng':'Сохранить PNG','photoHint':'Выберите ракурс, освещение или тип карты и сохраните изображение высокого разрешения.','photoSaving':'Создается изображение…','photoSaved':'PNG скачан.','photoError':'Не удалось сохранить изображение. Попробуйте уменьшить окно браузера.','viewCopied':'Ссылка на вид скопирована.','viewCopyManual':'Выделите и скопируйте ссылку.','graphicsTitle':'Качество графики','graphics-low':'Эконом','graphics-balanced':'Баланс','graphics-high':'Высокое','graphicsHint-low':'Ниже разрешение, детализация леса и облаков; до 30 FPS.','graphicsHint-balanced':'Баланс разрешения и детализации леса и облаков.','graphicsHint-high':'Максимум деталей леса, разрешения и объема облаков.','light-label':'Освещение мира','light-day':'День','light-dusk':'Закат','light-night':'Ночь',flat:'Рисованная карта',relief:'Живой рельеф',cameraLocked:'Камера закреплена',cameraFree:'Свободная камера',unlockCamera:'Разрешить ограниченный поворот камеры',lockCamera:'Закрепить угол камеры',angle3dLocked:'Перетаскивание · колесо · камера закреплена',zoomIn:'Приблизить',zoomOut:'Отдалить',reset:'Весь мир',map:'Карта',fullScreen:'На весь экран',exitFullScreen:'Выйти из полноэкранного режима',
  compass:'Север',viewLabel:'РЕЖИМ КАРТЫ',angle:'Перетаскивайте карту',angle3d:'Перетаскивание · колесо · ПКМ — поворот',angle2d:'Перетаскивание · колесо · выбор места',
  audio:'Звук',music:'Музыкальная атмосфера',nature:'Звуки природы',audioError:'Не удалось запустить звук. Попробуйте снова.',soundOn:'Звук включен',soundOff:'Звук выключен',ambient:'Звуки окружения',volume:'Громкость',masterVolume:'Общая громкость',musicLevel:'Громкость музыки',natureLevel:'Громкость природы',scene:'ЗВУКИ ЗЕМЛИ',
  legend:'Легенда',capital:'Столица / город',city:'Город',settlement:'Поселение',landmark:'Достопримечательность',ocean:'Океан','country-heraldry':'Государство','river':'Река','lake':'Озеро','ponds':'Пруды','sea-label':'Море','unknown-land':'Неизвестные земли','major-water':'Море / озеро','minor-water':'Водоем','regional':'Область','world-title':'Мир','historic-site':'Историческое место',battle:'Место сражений',army:'Исторический фронт',memorial:'Мемориал',ruin:'Исторические руины',crossing:'Переправа',fortress:'Укрепление',naval:'Морской конфликт',loreKind:'Лорное место',
  all:'Все',realms:'Государства',cities:'Города и крепости',landscapes:'Земли и воды',history:'История',worldEntries:'Места атласа',historyEntries:'Записи хроник',
  noMatches:'Ничего не найдено. Попробуйте другое имя или включите дополнительные места.',searchResults:'РЕЗУЛЬТАТЫ ПОИСКА',searchHint:'Например: Вигерваль, Янден, Бассена',
  detailsTitle:'МЕСТО НА КАРТЕ',chapter:'ХРОНИКА',mapIllustration:'ФРАГМЕНТ АВТОРСКОЙ КАРТЫ',interpretiveArt:'КОНЦЕПТ ОКРУЖЕНИЯ · ХУДОЖЕСТВЕННАЯ ИНТЕРПРЕТАЦИЯ',mapDetail:'Карта',mapLocation:'Место на авторской карте.',mapDescription:'Это место отмечено на исходной карте. Его положение сохранено; отдельные подробности истории пока не подтверждены.',
  location:'Место',notDated:'Историческая дата не установлена',era:'Эпоха',evidence:'Основание',sources:'Источники и уточнения',sourceMap:'Авторская карта',sourceBook:'Опубликованная книга',sourceBestiary:'Бестиарий Вэнда',sourceLore:'Лор мира',
  focus:'Отправиться сюда',inspectModel:'Рассмотреть 3D-модель',related:'Связанные хроники',showDetails:'Открыть хронику',spoilerWarning:'Содержит подробности сюжета. Включите спойлеры для просмотра.',
  approximate:'Связанное или приблизительное место, а не точные координаты события.',mapVariant:'Исторический вариант карты; местоположение или хронология не установлены.',
  lowSpoiler:'Незначительные сюжетные спойлеры.',highSpoiler:'Значительные сюжетные спойлеры.',confidence:'Точность места',
  confidenceExact:'Исходная карта',confidenceRelated:'Связанное место',confidenceRegion:'Связанный регион',confidenceVariant:'Приблизительная отметка',
  archive:'Читать хронику',back:'Вернуться к атласу',browse:'Исследовать места',next:'Вся история',noHistory:'Дополнительные подробности истории этого места не подтверждены.',
  close:'Закрыть',clear:'Очистить поиск',openGuide:'Об атласе',reading:'Картографическое издание',guideTitle:'Мир, который живет и дышит',
  guideBody:'Перетаскивайте карту, приближайте ее и выбирайте символы. В режиме рельефа живописная карта превращается в живую миниатюру. Нажмите на название или значок, чтобы открыть карточку.',
  guideCanon:'Атлас сохраняет авторскую географию и исторические границы. Рельеф, корабли, животные и звуковое оформление — художественная интерпретация, а не новый канон. Даты и точные места событий не додумываются.',
  guideControls:'Мышь: перетаскивание, при разблокированной камере правая кнопка — поворот, колесо — масштаб. Клавиатура: + / −, стрелки, Home для обзора, Escape для закрытия окон. Сенсорный экран: перетаскивание и два пальца. Приблизьте карту и нажмите на животное, птицу или корабль, чтобы открыть его 3D-модель.',
  guideCredit:'Мир, лор и исходный арт: Вэнд — Эпоха сражений и королей.',
  coordinates:'КООРДИНАТЫ АТЛАСА',live:'Живой мир',overviewLabel:'ОБЗОР МАТЕРИКА',locationSelected:'Выбрано',ready:'Карта готова',sea:'Море и побережье',forest:'Лесные земли',plains:'Открытая местность',mountain:'Горные земли',cityBiome:'Поселение',
  viewUnavailable:'Объемный рельеф недоступен в этом браузере. Оригинальная плоская карта остается интерактивной.',
  soundHint:'Звук начнется после включения.',loadingSafety:'Пока рельеф готовится, доступна исходная карта.',
};
const uk:Copy = {
  worldName:'ВЕНД',atlas:'Живий атлас',world:'Світ',chronicles:'Хроніки',index:'Покажчик',search:'Пошук світом',searchPlaceholder:'Міста, землі, історії…',
  loading:'Розгортаємо атлас…',loadingNote:'Оживлюємо авторську мапу',loadingFlat:'Відкрити ілюстровану 2D-мапу',loadingSlow:'Перше завантаження 3D може тривати трохи довше.',onward:'Досліджувати світ',over:'Огляд світу',explore:'Оберіть точку на мапі',
  introTitle:'Світ, викарбуваний віками битв',intro:'Перетинайте океани, прямуйте дорогами та відкривайте землі, поселення і свідчення історії Венду.',
  banner:'ЕПОХА БИТВ І КОРОЛІВ',worldTitle:'Світ Венду',discover:'Відкрийте хроніку',numbers:'АТЛАС СВІТУ',places:'Місця',stories:'Історичні місця',countries:'Держави й землі',
  layerTitle:'Шари мапи',mapLayers:'Географія',lifeLayers:'Живий світ',roads:'Дороги',borders:'Кордони держав',occupation:'Захоплені землі',labels:'Назви',lore:'Історичні місця',details:'Додаткові історичні точки',spoilers:'Сюжетні спойлери',ships:'Вітрильні кораблі',wildlife:'Стада й тварини',birds:'Зграї птахів',caravans:'Торгові каравани',water:'Море і хвилі',vegetation:'Живі ліси',mist:'Туман у русі',weather:'Місцеві погодні ефекти',
  layerInfo:'Кордони й назви відповідають авторській мапі. Дороги — картографічна реконструкція. Рельєф і живий світ — художня інтерпретація.',resetLayers:'Відновити шари',
  'photoKicker':'СТУДІЯ КАРТОГРАФА','photoMode':'Фоторежим','photoLabels':'Назви','photoFrame':'Титульна рамка','shareView':'Посилання на вид','savePng':'Зберегти PNG','photoHint':'Оберіть ракурс, освітлення або тип мапи та збережіть зображення високої роздільності.','photoSaving':'Створюється зображення…','photoSaved':'PNG завантажено.','photoError':'Не вдалося зберегти зображення. Спробуйте зменшити вікно браузера.','viewCopied':'Посилання на вид скопійовано.','viewCopyManual':'Виділіть і скопіюйте посилання.','graphicsTitle':'Якість графіки','graphics-low':'Економ','graphics-balanced':'Баланс','graphics-high':'Висока','graphicsHint-low':'Нижча роздільність і деталізація лісу та хмар; до 30 FPS.','graphicsHint-balanced':'Баланс роздільності й деталізації лісу та хмар.','graphicsHint-high':'Максимум деталей лісу, роздільності та об’єму хмар.','light-label':'Освітлення світу','light-day':'День','light-dusk':'Захід','light-night':'Ніч',flat:'Мальована мапа',relief:'Живий рельєф',cameraLocked:'Камера закріплена',cameraFree:'Вільна камера',unlockCamera:'Дозволити обмежений поворот камери',lockCamera:'Закріпити кут камери',angle3dLocked:'Перетягування · колесо · камера закріплена',zoomIn:'Наблизити',zoomOut:'Віддалити',reset:'Увесь світ',map:'Мапа',fullScreen:'На весь екран',exitFullScreen:'Вийти з повноекранного режиму',
  compass:'Північ',viewLabel:'РЕЖИМ МАПИ',angle:'Перетягуйте мапу',angle3d:'Перетягування · колесо · ПКМ — поворот',angle2d:'Перетягування · колесо · вибір місця',
  audio:'Звук',music:'Музична атмосфера',nature:'Звуки природи',audioError:'Не вдалося запустити звук. Спробуйте ще раз.',soundOn:'Звук увімкнено',soundOff:'Звук вимкнено',ambient:'Звуки середовища',volume:'Гучність',masterVolume:'Загальна гучність',musicLevel:'Гучність музики',natureLevel:'Гучність природи',scene:'ЗВУКИ ЗЕМЛІ',
  legend:'Легенда',capital:'Столиця / місто',city:'Місто',settlement:'Поселення',landmark:'Пам’ятка',ocean:'Океан','country-heraldry':'Держава','river':'Річка','lake':'Озеро','ponds':'Ставки','sea-label':'Море','unknown-land':'Невідомі землі','major-water':'Море / озеро','minor-water':'Водойма','regional':'Область','world-title':'Світ','historic-site':'Історичне місце',battle:'Місце битв',army:'Історичний фронт',memorial:'Меморіал',ruin:'Історичні руїни',crossing:'Переправа',fortress:'Укріплення',naval:'Морський конфлікт',loreKind:'Лорне місце',
  all:'Усі',realms:'Держави',cities:'Міста й фортеці',landscapes:'Землі й води',history:'Історія',worldEntries:'Місця атласу',historyEntries:'Записи хронік',
  noMatches:'Нічого не знайдено. Спробуйте іншу назву або увімкніть додаткові місця.',searchResults:'РЕЗУЛЬТАТИ ПОШУКУ',searchHint:'Наприклад: Vigerval, Yanden, Bassena',
  detailsTitle:'МІСЦЕ НА МАПІ',chapter:'ХРОНІКА',mapIllustration:'ФРАГМЕНТ АВТОРСЬКОЇ МАПИ',interpretiveArt:'КОНЦЕПТ СЕРЕДОВИЩА · ХУДОЖНЯ ІНТЕРПРЕТАЦІЯ',mapDetail:'Мапа',mapLocation:'Місце на авторській мапі.',mapDescription:'Це місце позначене на вихідній мапі. Його положення збережено; окремі подробиці історії ще не підтверджені.',
  location:'Місце',notDated:'Історичну дату не встановлено',era:'Епоха',evidence:'Основа',sources:'Джерела й уточнення',sourceMap:'Авторська мапа',sourceBook:'Опублікована книга',sourceBestiary:'Бестіарій Венду',sourceLore:'Лор світу',
  focus:'Вирушити сюди',inspectModel:'Оглянути 3D-модель',related:'Пов’язані хроніки',showDetails:'Відкрити хроніку',spoilerWarning:'Містить подробиці сюжету. Увімкніть спойлери для перегляду.',
  approximate:'Пов’язане чи приблизне місце, не точні координати події.',mapVariant:'Історичний варіант мапи; розташування чи хронологію не встановлено.',
  lowSpoiler:'Незначні сюжетні спойлери.',highSpoiler:'Значні сюжетні спойлери.',confidence:'Точність місця',
  confidenceExact:'Вихідна мапа',confidenceRelated:'Пов’язане місце',confidenceRegion:'Пов’язаний регіон',confidenceVariant:'Приблизна позначка',
  archive:'Читати хроніку',back:'Повернутися до атласу',browse:'Досліджувати місця',next:'Уся історія',noHistory:'Додаткові подробиці історії цього місця не підтверджено.',
  close:'Закрити',clear:'Очистити пошук',openGuide:'Про атлас',reading:'Картографічне видання',guideTitle:'Світ, що живе й дихає',
  guideBody:'Перетягуйте мапу, наближайте її та обирайте символи. У режимі рельєфу мальована мапа перетворюється на живу мініатюру. Натисніть назву чи значок, щоб відкрити картку.',
  guideCanon:'Атлас зберігає авторську географію та історичні кордони. Рельєф, кораблі, тварини та звуки — художня інтерпретація, а не новий канон. Дати й точні місця подій не вигадані.',
  guideControls:'Миша: перетягування, при розблокованій камері права кнопка — поворот, колесо — масштаб. Клавіатура: + / −, стрілки, Home для огляду, Escape для закриття вікон. Сенсорний екран: перетягування та два пальці. Наблизьте карту й натисніть на тварину, птаха або корабель, щоб відкрити його 3D-модель.',
  guideCredit:'Світ, лор і вихідне мистецтво: Венд — Епоха битв і королів.',
  coordinates:'КООРДИНАТИ АТЛАСУ',live:'Живий світ',overviewLabel:'ОГЛЯД МАТЕРИКА',locationSelected:'Обрано',ready:'Мапа готова',sea:'Море і узбережжя',forest:'Лісові землі',plains:'Відкрита місцевість',mountain:'Гірські землі',cityBiome:'Поселення',
  viewUnavailable:'Об’ємний рельєф недоступний у цьому браузері. Вихідна пласка мапа залишається інтерактивною.',
  soundHint:'Звук почнеться після увімкнення.',loadingSafety:'Доки рельєф готується, доступна вихідна мапа.',
};
export function tr(lang:Lang,key:string):string {return ({en,ru,uk}[lang][key]??en[key]??key)}
const eraLabels:Record<string,[string,string,string]>={
  'Second Turmoil':['Second Turmoil','Вторая Смута','Друга Смута'],
  'Second Turmoil; chronology ambiguity':['Second Turmoil; chronology unresolved','Вторая Смута; хронология неясна','Друга Смута; хронологія неясна'],
  'Second Turmoil; relation to Vigerval unresolved':['Second Turmoil; chronology unresolved','Вторая Смута; хронология неясна','Друга Смута; хронологія неясна'],
  'ancient catastrophe; cause unknown':['Ancient catastrophe; cause unknown','Древняя катастрофа; причина неизвестна','Давня катастрофа; причина невідома'],
  'before book / historical conquest':['Historical conquest','Историческое завоевание','Історичне завоювання'],
  'before book; Bassena tragedy':['Before the chronicle; Bassena tragedy','До событий книги; трагедия Бассены','До подій книги; трагедія Бассени'],
  'geographical / institutional lore':['Institutional history','История учреждения','Історія установи'],
  'geographical landmark; map era unspecified':['Map era unspecified','Эпоха карты не указана','Епоху мапи не вказано'],
  'geographical/economic description':['Economic history','Экономическая история','Економічна історія'],
  'geography; control depends on era':['Control depends on era','Контроль зависит от эпохи','Контроль залежить від епохи'],
  'historical / geography; later political status distinct':['Historical geography','Историческая география','Історична географія'],
  'historical conflict; precise date unknown':['Historical conflict; date unknown','Исторический конфликт; дата неизвестна','Історичний конфлікт; дата невідома'],
  'historical frontier / source map':['Historical frontier','Исторический рубеж','Історичний рубіж'],
  'historical map condition; destruction date unknown':['Destruction date unknown','Дата разрушения неизвестна','Дата руйнування невідома'],
  'historical map variant; chronology unknown':['Map variant; chronology unknown','Вариант карты; хронология неизвестна','Варіант мапи; хронологія невідома'],
  'later historical map; exact date unresolved':['Exact date unresolved','Точная дата не установлена','Точну дату не встановлено'],
  'unknown historical era':['Historical date not established','Историческая дата не установлена','Історичну дату не встановлено'],
};
export function localizedEra(lang:Lang,e?:string){return e?eraLabels[e]?.[lang==='en'?0:lang==='ru'?1:2]??tr(lang,'notDated'):tr(lang,'notDated')}
const artById=placeArt as Record<string,string>;
const geoById=placeGeo as Record<string,Record<Lang,string>>;
const loreById=placeLore as Record<string,Record<Lang,string>>;
const properRu=(s:string)=>s.length>1&&s===s.toUpperCase()?s.charAt(0)+s.slice(1).toLowerCase():s;
const namesById=placeNames as Record<string,{ru:string,uk:string}>;
const optionalUk:Record<string,string>={'Vigerval':'Вігерваль','Kerrot':'Керрот','Yanden':'Янден','Bassena':'Бассена','Staver':'Ставер','The Union':'Об’єднання','Okfurt':'Окфурт'};
export const entries:Entry[]=[
  ...raw.labels.map(l=>({id:l.id,kind:l.kind,type:'place' as const,names:{en:l.name,ru:namesById[l.id]?.ru?.replaceAll('ё','е').replaceAll('Ё','Е')||properRu(l.sourceName||l.name),uk:namesById[l.id]?.uk||optionalUk[l.name]||l.name},aliases:[l.name,l.sourceName,namesById[l.id]?.ru,namesById[l.id]?.uk].filter(Boolean) as string[],xy:l.xy as [number,number],zoom:l.zoom,priority:l.priority,image:`map/places/${l.id}.webp`,art:artById[l.id],confidence:l.id==='raven-grave-b'?'approximate-variant':'map-visible',description:loreById[l.id]??geoById[l.id],sources:l.id==='raven-grave-b'?['author map','world lore','Wend bestiary']:loreById[l.id]?['author map','world lore']:['author map'],spoiler:l.id==='raven-grave-b'?'low':'none',mapVariant:l.id==='raven-grave-b',visible:true,capitalStatus:l.capitalStatus})),
  ...raw.points.map(p=>({id:p.id,kind:p.kind,type:'chronicle' as const,names:p.names as Record<Lang,string>,aliases:p.aliases,xy:p.xy as [number,number],zoom:p.zoom,priority:p.visible?90:78,image:p.preview,art:artById[p.id],icon:p.icon,description:p.description as Record<Lang,string>,confidence:p.confidence,era:p.era,sources:p.sources,spoiler:p.spoiler,mapVariant:p.mapVariant,visible:p.visible}))
];
export const byId=new Map(entries.map(e=>[e.id,e]));
export const places=entries.filter(e=>e.type==='place');
export const chronicles=entries.filter(e=>e.type==='chronicle');
export const normalize=(s:string)=>s.toLocaleLowerCase().replaceAll('ё','е').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function titleFor(e:Entry,l:Lang) { return e.names[l] || e.names.en }
export function sourceTitle(l:Lang,s:string){return tr(l,s==='author map'?'sourceMap':s==='book'?'sourceBook':s==='Wend bestiary'?'sourceBestiary':'sourceLore')}
const waterKinds:Record<string,string>={'author-export-82':'river','author-export-3':'unknown-land','author-export-22':'lake','author-export-24':'lake','author-export-52':'lake','author-export-60':'lake','author-export-111':'lake','author-export-128':'lake','author-export-77':'sea-label','author-export-95':'sea-label'}
export function kindTitle(l:Lang,e:Entry) {return tr(l,waterKinds[e.id]??(e.kind==='lore'?'loreKind':e.kind))}
export function confidenceTitle(l:Lang,e:Entry) {return tr(l,e.mapVariant?'confidenceVariant':e.confidence==='map-visible'?'confidenceExact':e.confidence==='associated-place'?'confidenceRelated':'confidenceRegion')}
export const isCity=(e:Entry)=>['capital','city','settlement','fortress'].includes(e.kind);
export const isLand=(e:Entry)=>['regional','landmark','ocean','major-water','minor-water'].includes(e.kind);
export const src=(p:string)=>import.meta.env.BASE_URL+p;
