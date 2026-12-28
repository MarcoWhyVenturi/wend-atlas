import type {Lang} from './data'
type Text=Record<Lang,string>
const t=(en:string,ru:string,uk:string):Text=>({en,ru,uk})
export const historicalRelations=[
 {a:'tsiven-riddon',b:'vitol-riddon',label:t('Family · diverging convictions','Семья · расхождение убеждений','Родина · розбіжність переконань'),source:2},
 {a:'tsiven-riddon',b:'orwein-riddon',label:t('Family · Blood Parish','Семья · Приход крови','Родина · Приход крові'),source:2},
 {a:'tsiven-riddon',b:'lirika-riddon',label:t('Father and daughter','Отец и дочь','Батько й донька'),source:2},
 {a:'tsiven-riddon',b:'valeirik-saydriddon',label:t('Adoptive father and son','Приемный отец и сын','Прийомний батько й син'),spoiler:true,source:66},
 {a:'vigon-saydriddon',b:'valeirik-saydriddon',label:t('Father and son','Отец и сын','Батько й син'),spoiler:true,source:64},
 {a:'vitol-riddon',b:'amalia-iznaver',label:t('Co-founders of the Cult of Knowledge','Сооснователи Культа познания','Співзасновники Культу пізнання'),source:79},
 {a:'valeirik-saydriddon',b:'lirika-riddon',label:t('Shared convictions and knowledge','Общие убеждения и знания','Спільні переконання й знання'),source:66},
 {a:'valeirik-saydriddon',b:'ektir-aran',label:t('Left the Blood Parish together','Вместе покинули Приход крови','Разом залишили Приход крові'),source:66},
 {a:'valeirik-saydriddon',b:'alchemist-virt',label:t('Bound by an oath','Связаны клятвой','Пов’язані клятвою'),spoiler:true,source:61},
 {a:'merkus-greyvin',b:'elric-hindebland',label:t('A later betrayal','Позднейшее предательство','Пізніша зрада'),spoiler:true,source:69},
 {a:'vilgerd-ostvin',b:'ivrilyan',label:t('Mentor and young ruler','Наставник и молодой правитель','Наставник і молодий правитель'),source:37},
 {a:'tsiven-riddon',b:'vigon-saydriddon',label:t('Kinship and friendship','Родство и дружба','Спорідненість і дружба'),spoiler:true,source:64},
] as const
