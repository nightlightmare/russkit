import type { Forms } from './rule'

/** Ready-made forms for units of time and frequent nouns. */
export interface Units {
  second: Forms
  minute: Forms
  hour: Forms
  day: Forms
  week: Forms
  month: Forms
  year: Forms
  ruble: Forms
  kopeck: Forms
  item: Forms
  person: Forms
}

export const units: Units = {
  second: ['секунда', 'секунды', 'секунд'],
  minute: ['минута', 'минуты', 'минут'],
  hour: ['час', 'часа', 'часов'],
  day: ['день', 'дня', 'дней'],
  week: ['неделя', 'недели', 'недель'],
  month: ['месяц', 'месяца', 'месяцев'],
  year: ['год', 'года', 'лет'],
  ruble: ['рубль', 'рубля', 'рублей'],
  kopeck: ['копейка', 'копейки', 'копеек'],
  item: ['штука', 'штуки', 'штук'],
  person: ['человек', 'человека', 'человек'],
}
