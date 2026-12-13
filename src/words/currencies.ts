import type { Forms } from '../plural/rule'
import type { Gender } from './dictionary'

/** A currency: forms and gender of the major and minor units, and the number of minor digits. */
export interface CurrencyDef {
  major: { forms: Forms; gender: Gender }
  minor: { forms: Forms; gender: Gender }
  minorUnits: number
}

/** Codes of the built-in currencies (ISO 4217). */
export type CurrencyCode = 'RUB' | 'USD' | 'EUR' | 'CNY' | 'KZT' | 'BYN'

const KOPECK = { forms: ['копейка', 'копейки', 'копеек'], gender: 'f' } as const
const CENT = { forms: ['цент', 'цента', 'центов'], gender: 'm' } as const

/** Built-in currencies. Евро is neuter and indeclinable; тенге is masculine and indeclinable. */
export const currencies: Record<CurrencyCode, CurrencyDef> = {
  RUB: {
    major: { forms: ['рубль', 'рубля', 'рублей'], gender: 'm' },
    minor: KOPECK,
    minorUnits: 2,
  },
  USD: {
    major: { forms: ['доллар США', 'доллара США', 'долларов США'], gender: 'm' },
    minor: CENT,
    minorUnits: 2,
  },
  EUR: { major: { forms: ['евро', 'евро', 'евро'], gender: 'n' }, minor: CENT, minorUnits: 2 },
  CNY: {
    major: { forms: ['юань', 'юаня', 'юаней'], gender: 'm' },
    minor: { forms: ['фэнь', 'фэня', 'фэней'], gender: 'm' },
    minorUnits: 2,
  },
  KZT: {
    major: { forms: ['тенге', 'тенге', 'тенге'], gender: 'm' },
    minor: { forms: ['тиын', 'тиына', 'тиынов'], gender: 'm' },
    minorUnits: 2,
  },
  BYN: {
    major: {
      forms: ['белорусский рубль', 'белорусских рубля', 'белорусских рублей'],
      gender: 'm',
    },
    minor: KOPECK,
    minorUnits: 2,
  },
}
