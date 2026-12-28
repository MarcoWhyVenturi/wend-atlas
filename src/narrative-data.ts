import type { Lang } from './data'

/**
 * Authored interpretive conversations, not historical transcripts.
 * Source material: the verified atlas geography, place dossiers and codex.
 * The guides are invented editorial voices. Reading a dialogue changes the
 * reader's journal only; it cannot establish new world canon.
 */
export type LocalizedText = Record<Lang, string>
const t = (en: string, ru: string, uk: string): LocalizedText => ({ en, ru, uk })

export const narrativeSpeakers = {
  cartographer: t('Cartographer', 'Картограф', 'Картограф'),
  scholar: t('Archivist', 'Архивариус', 'Архіваріус'),
  pilot: t('Harbour pilot', 'Лоцман', 'Лоцман'),
  guide: t('Northern guide', 'Северный проводник', 'Північний провідник'),
  chronicler: t('Chronicler', 'Летописец', 'Літописець'),
  curator: t('Keeper of the atlas', 'Хранитель атласа', 'Хранитель атласу'),
} as const
export type NarrativeSpeaker = keyof typeof narrativeSpeakers

export interface DialogueDiscovery {
  id: string
  title: LocalizedText
  description: LocalizedText
  entryIds: string[]
  codexIds: string[]
}
export interface DialogueChoice {
  id: string
  label: LocalizedText
  next: string
  requiresFlag?: string
  grantsFlag?: string
}
export interface DialogueNode {
  id: string
  speaker: NarrativeSpeaker
  body: LocalizedText
  choices: DialogueChoice[]
  discoveries?: DialogueDiscovery[]
}
export interface NarrativeConversation {
  id: string
  title: LocalizedText
  description: LocalizedText
  locationId: string
  relatedEntryIds: string[]
  relatedCodexIds: string[]
  startNodeId: string
  spoiler: boolean
  dramatized: true
  nodes: DialogueNode[]
}

type Branch = { question: LocalizedText; answer: LocalizedText; discovery: DialogueDiscovery }
type ConversationDraft = {
  id: string; title: LocalizedText; description: LocalizedText; locationId: string
  entries: string[]; codex: string[]; speaker: NarrativeSpeaker; spoiler?: boolean
  opening: LocalizedText; a: Branch; b: Branch; reflection: LocalizedText
  ending: LocalizedText; deeperQuestion: LocalizedText; deeperEnding: LocalizedText
}

const discovery = (id: string, title: LocalizedText, description: LocalizedText, entryIds: string[], codexIds: string[]): DialogueDiscovery =>
  ({ id, title, description, entryIds, codexIds })

// A fork with two perspectives, then a shared reflection. The first perspective
// unlocks a contextual follow-up; the second has a different journal reward.
const graph = (d: ConversationDraft): NarrativeConversation => {
  const aid = d.id + ':first-perspective'
  const ask = t('Back to the question.', 'Вернемся к вопросу.', 'Повернімося до запитання.')
  return {
    id: d.id, title: d.title, description: d.description, locationId: d.locationId,
    relatedEntryIds: d.entries, relatedCodexIds: d.codex, startNodeId: 'opening',
    dramatized: true, spoiler: !!d.spoiler,
    nodes: [
      { id: 'opening', speaker: d.speaker, body: d.opening, choices: [
        { id: 'perspective-a', label: d.a.question, next: 'answer-a', grantsFlag: aid },
        { id: 'perspective-b', label: d.b.question, next: 'answer-b' },
      ] },
      { id: 'answer-a', speaker: d.speaker, body: d.a.answer, discoveries: [d.a.discovery],
        choices: [{ id: 'reflect-a', label: ask, next: 'reflection' }] },
      { id: 'answer-b', speaker: d.speaker, body: d.b.answer, discoveries: [d.b.discovery],
        choices: [{ id: 'reflect-b', label: ask, next: 'reflection' }] },
      { id: 'reflection', speaker: d.speaker, body: d.reflection, choices: [
        { id: 'follow-up', label: d.deeperQuestion, next: 'deeper-end', requiresFlag: aid },
        { id: 'depart', label: t('Close the conversation.', 'Завершить беседу.', 'Завершити розмову.'), next: 'end' },
      ] },
      { id: 'end', speaker: d.speaker, body: d.ending, choices: [] },
      { id: 'deeper-end', speaker: d.speaker, body: d.deeperEnding, choices: [] },
    ],
  }
}

export const narrativeConversations: NarrativeConversation[] = [
graph({
  id:'union-three-voices', title:t('Three cities, one crown','Три города, одна корона','Три міста, одна корона'),
  description:t('Read the shape of power in the heart of the continent.','Разобраться в устройстве власти в сердце материка.','Розібратися в устрої влади в серці материка.'),
  locationId:'psd-76', entries:['psd-76','psd-131','psd-132','psd-133','author-export-82'], codex:['union-crowns'], speaker:'scholar',
  opening:t('On a map, a single crest can make a very difficult agreement look effortless. Three ancient city communities became the Union through both conquest and negotiation. If you had to explain this country to a stranger, where would you begin?','На карте один герб может скрывать историю непростого соглашения. Три древних полиса создали Объединение путем завоеваний и договоров. С чего бы вы начали, если бы пришлось объяснить устройство этой державы чужестранцу?','На мапі один герб може приховувати історію непростої угоди. Три давні поліси утворили Об’єднання шляхом завоювань і договорів. З чого б ви почали, якби мали пояснити устрій цієї держави чужинцеві?'),
  a:{question:t('With the crown. Who chooses its bearer?','С короны. Кто выбирает ее обладателя?','З корони. Хто обирає її носія?'),
  answer:t('The monarchy is elective, not simply hereditary. And the crown is only one centre of authority: the tribunal of the High Ones and the academies suggest other sources of influence. Avoid the temptation to write one simple chain of command.','Монархия здесь выборная, а не просто наследственная. И корона лишь один из центров власти: трибунал Высших и Академия указывают на другие источники влияния. Не поддавайтесь искушению свести все к простой лестнице подчинения.','Монархія тут виборна, а не просто спадкова. І корона лише один із центрів влади: трибунал Вищих та Академія вказують на інші джерела впливу. Не піддавайтеся спокусі звести все до простої ієрархії підлеглості.'),
  discovery:discovery('union-powers',t('An elective crown','Выборная корона','Виборна корона'),t('Record the balance of monarchy, religion and learning.','Отметить соотношение монархии, религии и учености.','Занотувати співвідношення монархії, релігії та вченості.'),['psd-76'],['union-crowns'])},
  b:{question:t('With the land. What connects these cities?','С земли. Что связывает эти города?','Із землі. Що поєднує ці міста?'),
  answer:t('Begin with Vigerval, Kerrot and Eskop, then look at the Great Shira. The central lands are shaped by water, marsh, woodland and mountains. Comparing their positions tells you more than drawing a triumphant line around the borders.','Начните с Вигерваля, Керрота и Эскопа, затем взгляните на Великую Ширу. Центральные земли сформированы водами, болотами, лесами и горами. Сопоставление этих мест скажет больше, чем победная черта вокруг границы.','Почніть із Вігерваля, Керрота й Ескопа, а далі погляньте на Велику Ширу. Центральні землі сформовані водами, болотами, лісами й горами. Зіставлення цих місць скаже більше, ніж переможна лінія довкола кордону.'),
  discovery:discovery('union-land',t('The geography of union','География Объединения','Географія Об’єднання'),t('Compare the three cities and the Great Shira.','Сопоставьте три города и Великую Ширу.','Зіставте три міста й Велику Ширу.'),['psd-131','psd-132','psd-133','author-export-82'],['union-crowns'])},
  reflection:t('Both readings belong in the margin of a good map. A state is at once an arrangement of people and a particular piece of earth. Neither alone tells the whole story.','Оба прочтения достойны заметки на полях хорошей карты. Держава одновременно и союз людей, и определенная часть земли. Ни одно прочтение не дает полной картины.','Обидва прочитання варті нотатки на полях доброї мапи. Держава водночас є союзом людей і певною частиною землі. Жодне прочитання не дає повної картини.'),
  ending:t('Keep the cities in view whenever you return to the crest.','Возвращаясь к гербу, не забывайте о городах.','Повертаючись до герба, не забувайте про міста.'),
  deeperQuestion:t('Can faith and the crown be treated as the same institution?','Можно ли считать веру и корону одним институтом?','Чи можна вважати віру й корону однією інституцією?'),
  deeperEnding:t('No. The sources name both civic and religious institutions; they should remain distinct in your notes. Their exact relationships can depend on the period of the chronicle.','Нет. Источники называют и светские, и религиозные институты; в ваших записях они должны оставаться различными. Их точные взаимоотношения могут зависеть от периода хроники.','Ні. Джерела називають і світські, і релігійні інституції; у ваших записах вони мають залишатися окремими. Їхні точні взаємини можуть залежати від періоду хроніки.'),
}),
graph({
  id:'yanden-three-capitals',title:t('A state with three capitals','Держава трех столиц','Держава трьох столиць'),
  description:t('Follow a debate about the different ambitions of Yanden.','Проследить спор о разных устремлениях Яндена.','Простежити суперечку про різні прагнення Яндену.'),
  locationId:'psd-65',entries:['psd-65','psd-145','psd-146','psd-147','psd-148'],codex:['yanden-triumvirate'],speaker:'cartographer',
  opening:t('Most travellers ask which city is the capital. In Yanden the better question is which one they mean. Asaliy, Fer and Mirr share the distinction, but not the same way of governing.','Обычно путники спрашивают, какой город является столицей. В Яндене прежде следует уточнить, какую из них имеют в виду. Асалий, Фер и Мирр разделяют этот статус, но управляются по-разному.','Зазвичай мандрівники запитують, яке місто є столицею. У Яндені спершу варто уточнити, яку з них мають на увазі. Асалій, Фер і Мірр поділяють цей статус, проте мають різний устрій.'),
  a:{question:t('Show me how their governments differ.','Расскажите, чем различается их управление.','Розкажіть, чим відрізняється їхнє врядування.'),
  answer:t('Fer preserves a hereditary monarchy; the other two capitals elect their rulers. A common crest therefore does not mean a common political tradition. The distinction matters whenever you read the name of a ruler in a chronicle.','В Фере существует наследственная монархия, а две другие столицы избирают правителей. Общий герб, следовательно, не означает единой политической традиции. Это важно помнить при чтении любой хроники о правителях страны.','У Фері існує спадкова монархія, а дві інші столиці обирають правителів. Спільний герб, отже, не означає єдиної політичної традиції. Це важливо пам’ятати, читаючи будь-яку хроніку про правителів країни.'),
  discovery:discovery('yanden-governance',t('Different paths to power','Разные пути к власти','Різні шляхи до влади'),t('Compare Fer with elective Asaliy and Mirr.','Сопоставьте Фер с выборными Асалием и Мирром.','Зіставте Фер із виборними Асалієм і Мірром.'),['psd-145','psd-146','psd-147'],['yanden-triumvirate'])},
  b:{question:t('Why is trade as important as warfare here?','Почему торговля здесь не менее важна, чем война?','Чому торгівля тут не менш важлива за війну?'),
  answer:t('Mirr is a telling example: its identity changed from military pursuits to commerce. The record combines martial and commercial ambitions within one triumvirate. It would be a poor atlas that made every city look like another fortress.','Мирр служит выразительным примером: его характер изменился от военного к торговому. В хронике военные и торговые устремления сосуществуют в одном триумвирате. Плох был бы атлас, где каждый город выглядит очередной крепостью.','Мірр є промовистим прикладом: його характер змінився від військового до торговельного. У хроніці військові й торговельні прагнення співіснують в одному тріумвіраті. Поганим був би атлас, де кожне місто виглядає черговою фортецею.'),
  discovery:discovery('yanden-trade',t('Mirr beyond the walls','Мирр за стенами','Мірр за мурами'),t('Explore the changing commercial identity of Mirr.','Изучите изменившийся торговый характер Мирра.','Дослідіть зміну торговельного характеру Мірра.'),['psd-147'],['yanden-triumvirate'])},
  reflection:t('Three capitals are more than a curiosity. They are a reminder not to speak of an entire realm as though it were one person.','Три столицы не просто диковина. Они напоминают: нельзя говорить о целой державе так, словно речь идет об одном человеке.','Три столиці не просто дивина. Вони нагадують: не варто говорити про цілу державу так, ніби йдеться про одну людину.'),
  ending:t('Read each city on its own terms. The triumvirate will make more sense once you have.','Читайте о каждом городе отдельно. Тогда и триумвират станет понятнее.','Читайте про кожне місто окремо. Тоді й тріумвірат стане зрозумілішим.'),
  deeperQuestion:t('Does a shared capital status establish equality of actual power?','Означает ли общий статус столицы равенство реальной власти?','Чи означає спільний статус столиці рівність реальної влади?'),
  deeperEnding:t('The atlas confirms their status and their different traditions, not a precise measure of authority. That is a question to leave open rather than fill with an invented hierarchy.','Атлас подтверждает их статус и разные традиции, но не дает точной меры власти. Лучше оставить этот вопрос открытым, чем заполнить его выдуманной иерархией.','Атлас підтверджує їхній статус та різні традиції, але не дає точної міри влади. Краще залишити це питання відкритим, аніж заповнити його вигаданою ієрархією.'),
}),
graph({
  id:'ebb-visible-hidden',title:t('What the forest keeps','Что хранит лес','Що береже ліс'),
  description:t('Consider the difference between public names and hidden authority.','Понять разницу между явными названиями и скрытой властью.','Зрозуміти різницю між явними назвами та прихованою владою.'),
  locationId:'psd-66',entries:['psd-66','psd-141','psd-140','author-export-60'],codex:['ebb-community'],speaker:'curator',
  opening:t('An atlas has room for the market at Seismit, the lakes and the forest. It is less easy to locate authority. Ebb is a good lesson in the difference between what is visible and what is understood.','Атлас вмещает рынок Сейсмита, озера и лес. Но гораздо труднее указать на карте власть. Эбб хорошо учит различать видимое и понятное.','Атлас вміщує ринок Сейсміта, озера й ліс. Але позначити на мапі владу значно складніше. Ебб добре вчить розрізняти видиме й зрозуміле.'),
  a:{question:t('Is the capital really the centre of authority?','Столица действительно является центром власти?','Чи справді столиця є осередком влади?'),
  answer:t('Seismit is named as the capital and known for its market. Accounts also identify the Community as the seat of real authority. That distinction is significant, though it should be attributed to the surviving accounts rather than treated as a timeless rule.','Сейсмит назван столицей и известен своим рынком. При этом свидетельства называют Общину средоточием подлинной власти. Различие важно, однако его следует связывать с дошедшими до нас свидетельствами, а не считать вечным правилом.','Сейсміт названо столицею, і він відомий своїм ринком. Водночас свідчення називають Громаду осередком справжньої влади. Різниця важлива, проте її слід пов’язувати зі збереженими свідченнями, а не вважати вічним правилом.'),
  discovery:discovery('ebb-authority',t('Capital and Community','Столица и Община','Столиця та Громада'),t('Record two distinct roles in Ebb’s political geography.','Отметьте две разные роли в политической географии Эбба.','Занотуйте дві різні ролі в політичній географії Еббу.'),['psd-141','psd-140'],['ebb-community'])},
  b:{question:t('What do we know about the forest?','Что нам известно о лесах?','Що нам відомо про ліси?'),
  answer:t('Dense woodland and sheltered waters form much of Ebb’s identity. The enigmatic Web of Tolin is associated with the forested interior. Its name survives in the record; an exact explanation would go beyond what we can establish here.','Густые леса и укрытые воды во многом определяют характер Эбба. С внутренними лесными землями связана загадочная Паутина Толина. Ее название сохранилось в свидетельствах; точное объяснение выходит за пределы того, что здесь можно установить.','Густі ліси й приховані води значною мірою визначають характер Еббу. З внутрішніми лісовими землями пов’язане загадкове Павутиння Толіна. Його назва збереглася у свідченнях; точне пояснення виходить за межі того, що тут можна встановити.'),
  discovery:discovery('ebb-woodland',t('A name among the trees','Имя среди деревьев','Ім’я поміж дерев'),t('Explore Ebb and Lake Natanlialel without enlarging uncertainty into legend.','Изучите Эбб и озеро Натанлиалель, не превращая неизвестное в легенду.','Дослідіть Ебб і озеро Натанліалель, не перетворюючи невідоме на легенду.'),['psd-66','author-export-60'],['ebb-community'])},
  reflection:t('The most valuable note in an atlas may be a question mark. It prevents the next traveller mistaking our ignorance for certainty.','Самой ценной пометкой в атласе порой становится вопросительный знак. Он не дает следующему путнику принять наше незнание за истину.','Найціннішою позначкою в атласі часом стає знак питання. Він не дає наступному мандрівникові сприйняти наше незнання за істину.'),
  ending:t('Leave space in the journal. Ebb has not told us everything.','Оставьте место в дневнике. Эбб поведал нам не все.','Залиште місце в щоденнику. Ебб розповів нам не все.'),
  deeperQuestion:t('Should I mark the Community as the capital instead?','Значит, следует отметить Общину как столицу?','Отже, слід позначити Громаду як столицю?'),
  deeperEnding:t('Keep both names and both roles. Overwriting the recorded capital would remove exactly the tension that makes Ebb interesting.','Сохраните оба названия и обе роли. Замена указанной в источниках столицы уничтожила бы само противоречие, которое делает Эбб интересным.','Збережіть обидві назви й обидві ролі. Заміна зазначеної в джерелах столиці знищила б саме те протиріччя, що робить Ебб цікавим.'),
}),
graph({
  id:'niiz-two-horizons',title:t('Between two oceans','Между двумя океанами','Між двома океанами'),
  description:t('Explore Niiz through the perspective of a harbour pilot.','Увидеть Нииз глазами лоцмана.','Побачити Ніїз очима лоцмана.'),
  locationId:'psd-136',entries:['psd-67','psd-136','psd-137','author-export-52','psd-149'],codex:['niiz-ocean-market'],speaker:'pilot',
  opening:t('A land map stops at the shore, but a sailor’s map begins there. At Khreigriar we read Niiz through its connection to other realms and the wider seas. Would you rather measure a kingdom by its harbours or its inland waters?','Карта суши заканчивается на берегу, а карта моряка там начинается. В Хрейгериаре Нииз раскрывается через его связь с другими державами и морями. Чем бы вы измерили королевство: его гаванями или внутренними водами?','Мапа суходолу закінчується на березі, а мапа моряка там починається. У Хрейгеріарі Ніїз розкривається через зв’язки з іншими державами й морями. Чим би ви виміряли королівство: його гаванями чи внутрішніми водами?'),
  a:{question:t('By the harbours. What makes Khreigriar notable?','Гаванями. Чем примечателен Хрейгериар?','Гаванями. Чим примітний Хрейгеріар?'),
  answer:t('The lore associates Khreigriar with the commerce of two oceans. That is its remarkable horizon. The atlas gives its coastal position and commercial significance, not a verified itinerary for every ship.','Лор связывает Хрейгериар с торговлей двух океанов. Таков его необычный горизонт. Атлас указывает положение гавани и ее торговое значение, но не подтвержденный маршрут каждого корабля.','Лор пов’язує Хрейгеріар із торгівлею двох океанів. Такий його незвичний обрій. Атлас зазначає розташування гавані та її торговельне значення, але не підтверджений маршрут кожного корабля.'),
  discovery:discovery('niiz-port',t('A harbour of wider horizons','Гавань дальних горизонтов','Гавань далеких обріїв'),t('Read the maritime dossier and locate Khreigriar.','Прочитайте морское досье и найдите Хрейгериар.','Прочитайте морське досьє та знайдіть Хрейгеріар.'),['psd-136','psd-67'],['niiz-ocean-market'])},
  b:{question:t('By the rivers and lakes. Where should I look?','Реками и озерами. Куда смотреть?','Річками й озерами. Куди дивитися?'),
  answer:t('Look towards Arkheit, the River Evr and Lake Rin. The coast is only part of the story: settlement geography follows the water inland too. The waters connect the landscape even where the sources do not establish a particular voyage.','Обратите внимание на Архейт, реку Эвр и озеро Рин. Побережье лишь часть истории: география поселений следует за водой и вглубь материка. Воды связывают ландшафт даже там, где источники не подтверждают определенного плавания.','Зверніть увагу на Архейт, річку Евр та озеро Рін. Узбережжя лише частина історії: географія поселень іде за водою й углиб материка. Води поєднують краєвид навіть там, де джерела не підтверджують певного плавання.'),
  discovery:discovery('niiz-waters',t('Beyond the sea shore','За пределами морского берега','За межами морського берега'),t('Compare Arkheit and Lake Rin.','Сопоставьте Архейт и озеро Рин.','Зіставте Архейт і озеро Рін.'),['psd-137','author-export-52'],['niiz-ocean-market'])},
  reflection:t('A name on land, a destination at sea: the same place can be read in both ways. That is what makes a harbour more than a dot.','Название на суше, цель плавания на море: одно и то же место можно прочесть двумя способами. Потому гавань и значит больше, чем точка на карте.','Назва на суходолі, мета плавання на морі: те саме місце можна прочитати двома способами. Тому гавань і означає більше, ніж цятка на мапі.'),
  ending:t('May the next map you open start at the water.','Пусть следующая карта, которую вы раскроете, начнется с воды.','Нехай наступна мапа, яку ви розгорнете, почнеться з води.'),
  deeperQuestion:t('Are the animated vessels documented historic routes?','Анимированные корабли показывают достоверные исторические маршруты?','Анімовані кораблі показують достовірні історичні маршрути?'),
  deeperEnding:t('They express the maritime life of the world, not a record of particular voyages. Keep the harbour and its role in your notes; treat the moving ships as interpretation.','Они передают морскую жизнь мира, а не свидетельства об отдельных плаваниях. Сохраните в заметках гавань и ее роль, а движущиеся корабли воспринимайте как художественное прочтение.','Вони передають морське життя світу, а не свідчення про окремі плавання. Збережіть у нотатках гавань та її роль, а рухомі кораблі сприймайте як художнє прочитання.'),
}),
graph({
  id:'staver-cold-crown',title:t('A crown of winter','Корона зимы','Корона зими'),
  description:t('Read the northern islands through tradition, landscape and memory.','Взглянуть на северные острова через традицию, природу и память.','Поглянути на північні острови через традицію, природу й пам’ять.'),
  locationId:'psd-68',entries:['psd-68','psd-72','psd-173','psd-174'],codex:['staver-vargen'],speaker:'guide',
  opening:t('Snow can make two islands look alike from a distance. That does not make their peoples the same. Staver and Vargen belong to the northern maritime story, but you should approach each separately.','Снег издали делает два острова похожими друг на друга. Но это не значит, что одинаковы их народы. Ставер и Варген принадлежат истории северных морей, однако к каждому стоит подходить отдельно.','Сніг здалеку робить два острови схожими. Але це не означає, що однакові їхні народи. Ставер і Варген належать до історії північних морів, однак до кожного варто підходити окремо.'),
  a:{question:t('Tell me about the crown and the old faith of Staver.','Расскажите о короне и старой вере Ставера.','Розкажіть про корону й давню віру Ставеру.'),
  answer:t('The clans of Staver choose their king. The old faith honours Hida, Mother of Ice, and lesser powers of nature. The cold landscape is a useful companion to that account, but it is not proof of any unrecorded rite.','Кланы Ставера выбирают короля. Старая вера чтит Хиду, Мать Льда, и меньшие силы природы. Холодный пейзаж помогает прочувствовать этот рассказ, но не доказывает существование неописанных обрядов.','Клани Ставеру обирають короля. Давня віра шанує Хіду, Матір Льоду, і менші сили природи. Холодний краєвид допомагає відчути цю розповідь, але не доводить існування неописаних обрядів.'),
  discovery:discovery('staver-faith',t('The clans and the old faith','Кланы и старая вера','Клани й давня віра'),t('Discover Staver’s elective kingship and northern faith.','Узнайте о выборной королевской власти и северной вере Ставера.','Дізнайтеся про виборну королівську владу та північну віру Ставеру.'),['psd-68'],['staver-vargen'])},
  b:{question:t('Why does Vargen have a different place in the records?','Почему Варген занимает иное место в свидетельствах?','Чому Варген посідає інше місце у свідченнях?'),
  answer:t('The accounts describe seafaring clans in Vargen rather than confirming a single kingdom. They also link the islands to the history of Karve Lattun. Compare those traditions before placing the same political label on both lands.','Свидетельства говорят о мореходных кланах Варгена, а не подтверждают существование единого королевства. Они также связывают острова с историей Карвэ Латтун. Сравните эти традиции, прежде чем обозначать обе земли одним политическим термином.','Свідчення розповідають про морехідні клани Варгену, а не підтверджують існування єдиного королівства. Вони також пов’язують острови з історією Карве Латтун. Порівняйте ці традиції, перш ніж позначати обидві землі одним політичним терміном.'),
  discovery:discovery('vargen-clans',t('Across the northern strait','По ту сторону северного пролива','По той бік північної протоки'),t('Compare the island lands and Karve Lattun.','Сопоставьте островные земли и Карвэ Латтун.','Зіставте острівні землі й Карве Латтун.'),['psd-72','psd-173'],['staver-vargen'])},
  reflection:t('The sea links their histories; it need not erase the boundaries between them. Let the mountains and forests remind you that this is more than a tale of crowns.','Море связывает их истории, но не обязано стирать различия между ними. Пусть горы и леса напомнят вам, что речь идет не только о коронах.','Море поєднує їхні історії, проте не мусить стирати відмінності між ними. Нехай гори й ліси нагадають вам, що йдеться не лише про корони.'),
  ending:t('When the northern shore appears, look inland as well.','Когда покажется северный берег, взгляните и вглубь острова.','Коли покажеться північний берег, погляньте й углиб острова.'),
  deeperQuestion:t('Can we locate every encounter in the northern chronicles?','Можем ли мы найти на карте каждое столкновение из северных хроник?','Чи можемо знайти на мапі кожне зіткнення з північних хронік?'),
  deeperEnding:t('No. A city may be associated with an encounter without identifying its exact site. A marked battlefield near Staden Refuge should not be assigned a particular date or name without a source.','Нет. Связь города с событием не устанавливает его точного места. Отмеченному полю сражений у Приюта Штаден нельзя приписывать конкретную дату или название без источника.','Ні. Зв’язок міста з подією не встановлює її точного місця. Позначеному полю битв біля Притулку Штаден не можна приписувати певну дату чи назву без джерела.'),
}),
graph({
  id:'kotenton-thread-of-power',title:t('The thread of power','Нить власти','Нитка влади'),
  description:t('Discover the court and magic traditions beyond the gates of Azur.','Открыть дворцовые и магические традиции за вратами Азур.','Відкрити придворні й магічні традиції за брамою Азур.'),
  locationId:'psd-70',entries:['psd-70','psd-167','psd-168','psd-169','psd-172'],codex:['kotenton-threads'],speaker:'scholar',
  opening:t('Beyond the mountain gates of Azur, a traveller finds more than a beautiful landscape. The court of Vegeliad and the school of Shtirn tell rather different stories about Kotenton. Which shall we read first?','За горными вратами Азур путника ждет не только прекрасный пейзаж. Двор Вегелиада и школа Штирна рассказывают о Котентоне довольно разные истории. Какую прочтем первой?','За гірською брамою Азур мандрівника чекає не лише прекрасний краєвид. Двір Вегеліада й школа Штірна розповідають про Котентон доволі різні історії. Яку прочитаємо першою?'),
  a:{question:t('The school. What does it tell us about magic?','Школу. Что она говорит нам о магии?','Школу. Що вона розповідає нам про магію?'),
  answer:t('The School of Shtirn belongs to the tradition of the Thread Carvers, who are associated in the lore with restraint of uncontrolled magic. Their existence reminds us that knowledge and permission are two different things.','Школа Штирна связана с традицией резчиков нитей, которые в лоре выступают против бесконтрольной магии. Само ее существование напоминает, что знание и право им пользоваться не одно и то же.','Школа Штірна пов’язана з традицією різьбярів ниток, які в лорі виступають проти неконтрольованої магії. Саме її існування нагадує, що знання та право ним користуватися не одне й те саме.'),
  discovery:discovery('kotenton-school',t('Learning and restraint','Знание и сдержанность','Знання та стриманість'),t('Locate the School of Shtirn and read its magical context.','Найдите школу Штирна и прочитайте о ее магической традиции.','Знайдіть школу Штірна та прочитайте про її магічну традицію.'),['psd-172'],['kotenton-threads'])},
  b:{question:t('The court. Where is political authority visible on the map?','Двор. Где на карте видна политическая власть?','Двір. Де на мапі видно політичну владу?'),
  answer:t('Vegeliad and the Aliseym Palace are places to begin. The gates of Azur also deserve attention: a realm’s power has a geographical setting, not just a throne. The sources preserve their locations and roles, not every decision made there.','Начните с Вегелиада и дворца Алисейм. Врата Азур также заслуживают внимания: власть державы существует не только при троне, но и в определенном географическом пространстве. Источники сохраняют местоположение и роль этих мест, а не каждое принятое там решение.','Почніть із Вегеліада й палацу Алісейм. Брама Азур також варта уваги: влада держави існує не лише при троні, а й у певному географічному просторі. Джерела зберігають розташування й роль цих місць, а не кожне ухвалене там рішення.'),
  discovery:discovery('kotenton-court',t('Sites of government','Места власти','Місця влади'),t('Locate Vegeliad, Aliseym Palace and the gates.','Найдите Вегелиад, дворец Алисейм и врата.','Знайдіть Вегеліад, палац Алісейм і браму.'),['psd-168','psd-169','psd-167'],['kotenton-threads'])},
  reflection:t('The court and the school are not interchangeable. It is their coexistence that gives this land character.','Двор и школа не взаимозаменяемы. Именно их сосуществование придает этой земле характер.','Двір і школа не взаємозамінні. Саме їхнє співіснування надає цій землі характеру.'),
  ending:t('The next time you pass Azur, look for both threads in the chronicle.','При следующем проходе через Азур поищите в хронике обе нити.','Наступного разу, проходячи Азур, пошукайте в хроніці обидві нитки.'),
  deeperQuestion:t('Does the school’s existence prove all magic is forbidden?','Доказывает ли существование школы, что вся магия запрещена?','Чи доводить існування школи, що вся магія заборонена?'),
  deeperEnding:t('No. Opposition to uncontrolled magic is not the same as a universal prohibition. Preserve that distinction in the journal rather than inventing a law.','Нет. Противодействие бесконтрольной магии не равнозначно всеобщему запрету. Сохраните это различие в дневнике, а не придумывайте закон.','Ні. Протидія неконтрольованій магії не дорівнює загальній забороні. Збережіть цю різницю в щоденнику, а не вигадуйте закон.'),
}),
graph({
  id:'indram-six-voices',title:t('Six voices in one history','Шесть голосов одной истории','Шість голосів однієї історії'),
  description:t('Explore how institutions can be remembered differently.','Понять, как по-разному могут запоминать государственные институты.','Зрозуміти, як по-різному можуть пам’ятати державні інституції.'),
  locationId:'psd-71',entries:['psd-71','psd-156','psd-157','psd-159','psd-160','psd-161','author-export-128'],codex:['indram-archons'],speaker:'chronicler',
  opening:t('When several records describe one institution, I resist the urge to make them sound alike. Indram’s six archons and the Peak of Indram give us a remarkable frame, though not a complete account of every age.','Когда несколько свидетельств описывают один институт, я стараюсь не делать их одинаковыми. Шесть архонтов Индрама и Пик Индрама дают нам замечательную отправную точку, хотя и не полное описание каждой эпохи.','Коли кілька свідчень описують одну інституцію, я намагаюся не робити їх однаковими. Шість архонтів Індраму й Пік Індраму дають чудову відправну точку, хоча й не повний опис кожної доби.'),
  a:{question:t('What is certain about the archons?','Что достоверно известно об архонтах?','Що достеменно відомо про архонтів?'),
  answer:t('Six archons belong to the recorded history of Indram. The descriptions preserve differing perspectives on its institutions. Naming a perfect and unchanging hierarchy would resolve those differences only by invention.','Шесть архонтов принадлежат документированной истории Индрама. Описания сохраняют различные взгляды на его институты. Утверждение об идеальной и неизменной иерархии разрешило бы эти различия только выдумкой.','Шість архонтів належать до засвідченої історії Індраму. Описи зберігають різні погляди на його інституції. Твердження про ідеальну й незмінну ієрархію розв’язало б ці розбіжності лише вигадкою.'),
  discovery:discovery('indram-archons-note',t('The six archons','Шесть архонтов','Шість архонтів'),t('Read the dossier without erasing its historical distinctions.','Прочитайте досье, не стирая его исторические различия.','Прочитайте досьє, не стираючи його історичних відмінностей.'),['psd-71','psd-156'],['indram-archons'])},
  b:{question:t('Let us begin with the places rather than the offices.','Давайте начнем с мест, а не должностей.','Почнімо з місць, а не посад.'),
  answer:t('Find Samora, Ludvil, Rata and Virminyon, then turn towards Lake Unan. Each is a geographical anchor for the written descriptions. Their names and positions can survive even when the meaning of political titles changes.','Найдите Самору, Людвиль, Рату и Вирминьон, затем обратитесь к озеру Унан. Каждое из этих мест служит географической опорой письменных описаний. Их имена и положения могут сохраняться, даже когда меняется значение политических титулов.','Знайдіть Самору, Людвіль, Рату й Вірміньйон, а далі зверніться до озера Унан. Кожне з цих місць є географічною опорою письмових описів. Їхні імена й розташування можуть зберігатися навіть тоді, коли змінюється значення політичних титулів.'),
  discovery:discovery('indram-geography',t('The anchors of Indram','Опорные точки Индрама','Опорні точки Індраму'),t('Compare the named cities and Lake Unan.','Сопоставьте названные города и озеро Унан.','Зіставте названі міста й озеро Унан.'),['psd-157','psd-159','psd-160','psd-161','author-export-128'],['indram-archons'])},
  reflection:t('An honest chronicle lets different periods and perspectives remain visible. If you choose only one of them, the others may be lost.','Честная хроника позволяет разным периодам и точкам зрения оставаться видимыми. Выбрав лишь одну из них, можно потерять остальные.','Чесна хроніка дає різним періодам і точкам зору залишатися видимими. Обравши лише одну з них, можна втратити решту.'),
  ending:t('Indram is worth returning to when you have read the neighbouring realms.','К Индраму стоит вернуться, изучив соседние державы.','До Індраму варто повернутися, вивчивши сусідні держави.'),
  deeperQuestion:t('So the archons should not be treated as six fixed offices for all eras?','Значит, архонтов нельзя считать шестью неизменными должностями во всех эпохах?','Отже, архонтів не слід вважати шістьма незмінними посадами в усі доби?'),
  deeperEnding:t('Exactly. Preserve the attested number and distinguish accounts and periods. A tidy table of duties is no substitute for a missing source.','Именно. Сохраните засвидетельствованное число и различайте свидетельства и периоды. Аккуратная таблица обязанностей не заменит отсутствующего источника.','Саме так. Збережіть засвідчену кількість і розрізняйте свідчення та періоди. Охайна таблиця обов’язків не замінить відсутнього джерела.'),
}),
graph({
  id:'honar-unanswered-peak',title:t('A peak without an answer','Пик без ответа','Пік без відповіді'),
  description:t('Explore Honar with care for uncertain history.','Исследовать Хонар, бережно относясь к неясной истории.','Дослідити Хонар, дбайливо ставлячись до неясної історії.'),
  locationId:'psd-73',entries:['psd-73','psd-181','psd-183','author-export-22'],codex:['honar-mages'],speaker:'curator',
  opening:t('Honar has green hills, woodland, dry southern lands and a mountain barrier. Yet many eyes go straight to the Peak of Idis. It is a natural place to begin, provided we can bear an unanswered question.','В Хонаре есть зеленые холмы, леса, сухие южные земли и горная преграда. И все же взгляд многих сразу обращается к Пику Идиса. С него естественно начать, если мы готовы оставить вопрос без ответа.','У Хонарі є зелені пагорби, ліси, сухі південні землі й гірська перешкода. І все ж погляд багатьох одразу звертається до Піку Ідіса. З нього природно почати, якщо ми готові залишити питання без відповіді.'),
  a:{question:t('What precisely is the Peak of Idis?','Что именно представляет собой Пик Идиса?','Що саме являє собою Пік Ідіса?'),
  answer:t('It is associated with Honar’s magical tradition and stands near Lake Vatuno. Some versions of the map show it in ruins, but neither the date nor the cause of that condition is established. I would rather leave a margin blank than supply a dramatic answer.','Он связан с магической традицией Хонара и расположен у озера Ватуно. Некоторые версии карты показывают его в руинах, но ни дата, ни причина такого состояния не установлены. Я предпочту оставить поле пустым, чем вписать эффектный ответ.','Він пов’язаний із магічною традицією Хонару й розташований біля озера Ватуно. Деякі версії мапи показують його в руїнах, але ні дата, ні причина такого стану не встановлені. Я радше залишу поле порожнім, аніж впишу ефектну відповідь.'),
  discovery:discovery('honar-peak',t('The uncertain Peak','Загадочный Пик','Загадковий Пік'),t('Locate the Peak of Idis and Lake Vatuno; preserve uncertainty.','Найдите Пик Идиса и озеро Ватуно; сохраните неопределенность.','Знайдіть Пік Ідіса й озеро Ватуно; збережіть невизначеність.'),['psd-183','author-export-22'],['honar-mages'])},
  b:{question:t('I would rather see Honar beyond the famous landmark.','Я хотел бы увидеть Хонар за пределами знаменитого места.','Я волів би побачити Хонар за межами відомої пам’ятки.'),
  answer:t('Then begin at Metronus, the capital, and study the island’s varied terrain. The magical landmark is only one part of Honar; the settlements and landscape deserve the same attentive reading.','Тогда начните с Метронуса, столицы, и изучите разнообразный рельеф острова. Магическая достопримечательность лишь часть Хонара; поселения и пейзажи достойны такого же внимательного прочтения.','Тоді почніть із Метронуса, столиці, й дослідіть різноманітний рельєф острова. Магічна пам’ятка лише частина Хонару; поселення й краєвиди варті такого самого уважного прочитання.'),
  discovery:discovery('honar-island',t('The island beyond its mystery','Остров за пределами тайны','Острів за межами таємниці'),t('Explore Metronus and the geography of Honar.','Исследуйте Метронус и географию Хонара.','Дослідіть Метронус і географію Хонару.'),['psd-181','psd-73'],['honar-mages'])},
  reflection:t('Mystery and ordinary geography can share a page. They need not compete with one another.','Тайна и обычная география могут делить одну страницу. Им незачем соперничать.','Таємниця та звичайна географія можуть ділити одну сторінку. Їм не потрібно змагатися.'),
  ending:t('There is still beauty in a place we cannot fully explain.','В месте, которое мы не можем до конца объяснить, все равно есть красота.','У місці, яке ми не можемо до кінця пояснити, усе одно є краса.'),
  deeperQuestion:t('Should I record a theory about the ruins as fact?','Стоит ли записать теорию о руинах как факт?','Чи варто записати теорію про руїни як факт?'),
  deeperEnding:t('Never without a source. You can record what the map editions show and what the lore associates with the place. The cause is a separate question.','Никогда без источника. Можно записать, что показывают версии карты и с чем лор связывает это место. Причина остается отдельным вопросом.','Ніколи без джерела. Можна записати, що показують версії мапи й із чим лор пов’язує це місце. Причина лишається окремим питанням.'),
}),
graph({
  id:'cream-islands-two-centres',title:t('The crown that moved','Корона, сменившая место','Корона, що змінила місце'),
  description:t('Examine the relationship between old and later political centres.','Изучить связь прежнего и более поздних центров власти.','Дослідити зв’язок колишнього й пізніших осередків влади.'),
  locationId:'psd-164',entries:['psd-74','psd-162','psd-163','psd-164','psd-165'],codex:['cream-islands-split'],speaker:'chronicler',spoiler:true,
  opening:t('An old capital can remain on a map long after a new one appears. Look closely at Revirrium. The Cream Islands have a mainland history too, and the later split makes chronology especially important here.','Старая столица может оставаться на карте еще долго после появления новой. Внимательно взгляните на Ревирриум. У Сливочных островов есть и материковая история, а позднейший раскол делает хронологию здесь особенно важной.','Стара столиця може залишатися на мапі ще довго після появи нової. Уважно погляньте на Ревірріум. Вершкові острови мають і материкову історію, а пізніший розкол робить хронологію тут особливо важливою.'),
  a:{question:t('Was Revirrium always the capital?','Всегда ли Ревирриум был столицей?','Чи завжди Ревірріум був столицею?'),
  answer:t('The records identify Revirrium as an earlier capital on the mainland. After civil war, the political centres are described differently, at Asgin and the Young Crown. The earlier title has meaning but must stay attached to its period.','Свидетельства называют Ревирриум прежней столицей на материке. После гражданской войны политические центры описываются иначе: Асгин и Молодая Корона. Прежний титул имеет значение, но должен оставаться привязанным к своему периоду.','Свідчення називають Ревірріум колишньою столицею на материку. Після громадянської війни політичні осередки описано інакше: Асгін і Молода Корона. Колишній титул має значення, але мусить залишатися пов’язаним зі своїм періодом.'),
  discovery:discovery('cream-capitals',t('The chronology of capitals','Хронология столиц','Хронологія столиць'),t('Distinguish Revirrium from the later political centres.','Отличайте Ревирриум от более поздних центров власти.','Відрізняйте Ревірріум від пізніших осередків влади.'),['psd-164','psd-162'],['cream-islands-split'])},
  b:{question:t('What connects the mainland to the islands?','Что связывает материк с островами?','Що поєднує материк з островами?'),
  answer:t('Consider Asgin and Yanteym alongside the mainland coast and the lands beyond the Nirim Mountains mentioned in the chronicles. A name built around the islands does not describe the full historical geography.','Рассмотрите Асгин и Янтейм рядом с материковым побережьем и землями за горами Нирим, упомянутыми в хрониках. Название, связанное с островами, не описывает всей исторической географии.','Розгляньте Асгін і Янтейм поряд із материковим узбережжям та землями за горами Нірім, згаданими у хроніках. Назва, пов’язана з островами, не описує всієї історичної географії.'),
  discovery:discovery('cream-geography',t('An island realm on the mainland','Островная держава на материке','Острівна держава на материку'),t('Compare the original islands with Revirrium.','Сопоставьте исходные острова с Ревирриумом.','Зіставте первісні острови з Ревірріумом.'),['psd-162','psd-163','psd-164'],['cream-islands-split'])},
  reflection:t('The same city can appear under different political descriptions. To remember the past is not to deny the later map.','Один и тот же город может фигурировать в разных политических описаниях. Помнить прошлое не значит отрицать более позднюю карту.','Те саме місто може фігурувати в різних політичних описах. Пам’ятати минуле не означає заперечувати пізнішу мапу.'),
  ending:t('Keep the old capital in the journal, but do not forget its era.','Сохраните старую столицу в дневнике, но не забывайте ее эпоху.','Збережіть стару столицю в щоденнику, але не забувайте її добу.'),
  deeperQuestion:t('Should both political centres be marked as the capital of every period?','Следует ли отмечать оба центра как столицы всех периодов?','Чи слід позначати обидва осередки як столиці всіх періодів?'),
  deeperEnding:t('No. Mark the status attached to the accounts. Where a map or dossier does not pin down its era, leave the chronology open.','Нет. Отмечайте статус, относящийся к свидетельствам. Если карта или досье не уточняют эпоху, оставьте хронологию открытой.','Ні. Позначайте статус, пов’язаний зі свідченнями. Якщо мапа чи досьє не уточнюють добу, залиште хронологію відкритою.'),
}),
graph({
  id:'okaime-name-of-water',title:t('The water remembers','Вода помнит','Вода пам’ятає'),
  description:t('Read the scars of Okaime without confusing memory and explanation.','Прочитать следы катастрофы Окаймэ, не путая память с объяснением.','Прочитати сліди катастрофи Окайме, не плутаючи пам’ять із поясненням.'),
  locationId:'psd-64',entries:['psd-64','psd-134','psd-135','author-export-95'],codex:['okaime-ruins'],speaker:'chronicler',spoiler:true,
  opening:t('Names can outlive the places they once described. On the map of Okaime, familiar forms become unfamiliar: ruined settlements and waters once known as the Sea of Izlira. There is a difference between reading the scars and claiming to know how they were made.','Названия могут пережить места, которые когда-то обозначали. На карте Окаймэ знакомые формы становятся чужими: разрушенные поселения и воды, прежде называвшиеся Морем Излира. Есть разница между чтением следов и утверждением, будто нам известно их происхождение.','Назви можуть пережити місця, які колись позначали. На мапі Окайме знайомі форми стають чужими: зруйновані поселення й води, що колись звалися Морем Ізліра. Є різниця між прочитанням слідів і твердженням, нібито нам відоме їхнє походження.'),
  a:{question:t('What do the chronicles say about the cause?','Что хроники говорят о причине?','Що хроніки кажуть про причину?'),
  answer:t('The catastrophe is recorded in connection with Mount Charon. But the surviving accounts preserve conflicting explanations, not a single conclusive cause. A darker story is not necessarily a truer one.','Катастрофа описана в связи с вулканом Харон. Но дошедшие свидетельства сохраняют разные объяснения, а не единственную доказанную причину. Более мрачный рассказ не обязательно более правдив.','Катастрофу описано у зв’язку з вулканом Харон. Але збережені свідчення містять різні пояснення, а не єдину доведену причину. Похмуріша розповідь не обов’язково правдивіша.'),
  discovery:discovery('okaime-cause-uncertain',t('The unresolved catastrophe','Необъясненная катастрофа','Непояснена катастрофа'),t('Read the Okaime dossier, keeping the cause unresolved.','Прочитайте досье Окаймэ, оставив причину открытой.','Прочитайте досьє Окайме, залишивши причину відкритою.'),['psd-64'],['okaime-ruins'])},
  b:{question:t('Show me the places whose names survived.','Покажите места, чьи имена сохранились.','Покажіть місця, чиї імена збереглися.'),
  answer:t('Find Rifus and Verd, then look towards the former Sea of Izlira. A ruined place is not an empty place in a chronicle. Its name is evidence of continuity, even where the landscape has changed.','Найдите Рифус и Верд, затем взгляните на бывшее Море Излира. Разрушенное место не является пустым местом в хронике. Его имя служит свидетельством преемственности даже там, где изменился пейзаж.','Знайдіть Ріфус і Верд, а далі погляньте на колишнє Море Ізліра. Зруйноване місце не є порожнім місцем у хроніці. Його ім’я свідчить про тяглість навіть там, де змінився краєвид.'),
  discovery:discovery('okaime-ruined-places',t('Names after catastrophe','Имена после катастрофы','Імена після катастрофи'),t('Explore Rifus, Verd and the waters of Izlira.','Исследуйте Рифус, Верд и воды Излира.','Дослідіть Ріфус, Верд і води Ізліра.'),['psd-134','psd-135','author-export-95'],['okaime-ruins'])},
  reflection:t('A map should preserve memory without manufacturing certainty. Sometimes the most respectful thing to write is simply what the record allows.','Карта должна хранить память, не создавая ложной определенности. Иногда самое уважительное решение — записать лишь то, что позволяет источник.','Мапа має берегти пам’ять, не створюючи хибної певності. Іноді найшанобливіше рішення — записати лише те, що дозволяє джерело.'),
  ending:t('Leave these names where they are. They deserve to be remembered.','Оставьте эти имена на их местах. Они достойны памяти.','Залиште ці імена на їхніх місцях. Вони варті пам’яті.'),
  deeperQuestion:t('Does the name of the sea establish the cause of the catastrophe?','Устанавливает ли название моря причину катастрофы?','Чи встановлює назва моря причину катастрофи?'),
  deeperEnding:t('No. A name is evidence of how a place was remembered or recorded, not an explanation of everything that happened there. Keep the two kinds of knowledge separate.','Нет. Название свидетельствует о том, как место запомнили или описали, но не объясняет всего, что там случилось. Разделяйте эти виды знания.','Ні. Назва свідчить про те, як місце пам’ятали чи описували, але не пояснює всього, що там сталося. Розділяйте ці види знання.'),
}),
]

export function getAvailableChoices(node: DialogueNode, flags: ReadonlySet<string>): DialogueChoice[] {
  return node.choices.filter(choice => !choice.requiresFlag || flags.has(choice.requiresFlag))
}
export function findDialogueNode(conversation: NarrativeConversation, nodeId: string): DialogueNode | undefined {
  return conversation.nodes.find(node => node.id === nodeId)
}
export function applyDialogueChoice(conversation: NarrativeConversation, choice: DialogueChoice, flags: ReadonlySet<string>): { node: DialogueNode; flags: Set<string> } | undefined {
  // Resolve the supplied choice against this graph to avoid accepting invented edges.
  const actual = conversation.nodes.flatMap(node => node.choices).find(edge => edge.id === choice.id)
  if (!actual || (actual.requiresFlag && !flags.has(actual.requiresFlag))) return undefined
  const node = findDialogueNode(conversation, actual.next)
  if (!node) return undefined
  const nextFlags = new Set(flags)
  if (actual.grantsFlag) nextFlags.add(actual.grantsFlag)
  return { node, flags: nextFlags }
}
