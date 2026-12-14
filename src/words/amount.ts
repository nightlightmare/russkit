import { formIndex } from '../plural/rule'
import { type CurrencyDef, currencies } from './currencies'
import { toMinorUnits } from './decimal'
import { fail } from './dictionary'
import { spell } from './spell'

/** Options of {@link amountInWords}. */
export interface AmountOptions {
  /** A code from {@link currencies} or a custom definition. Default `'RUB'`. */
  currency?: keyof typeof currencies | CurrencyDef
  /** Minor units as digits («56 копеек», default), in words («пятьдесят шесть копеек») or not at all. */
  minor?: 'digits' | 'words' | 'none'
  /** Upper-case the first letter. Default `true`. */
  capitalize?: boolean
  /** Show zero minor units («00 копеек»). Default `true`. */
  zeroMinor?: boolean
}

/** Shared body of the two amount functions; `fromMinor` means `amount` is in minor units. */
export function write(
  amount: number | string | bigint,
  opts?: AmountOptions,
  fromMinor?: true,
): string {
  const currency = opts?.currency ?? 'RUB'
  const { major, minor, minorUnits } =
    (typeof currency === 'string'
      ? Object.hasOwn(currencies, currency) && currencies[currency]
      : currency) || fail('currency', currency)
  const total = toMinorUnits(amount, fromMinor ? 0 : minorUnits, fromMinor)
  const abs = total < 0n ? -total : total
  const scale = 10n ** BigInt(minorUnits)
  const rest = abs % scale
  const mode = opts?.minor
  let text = (total < 0n ? 'минус ' : '') + say(abs / scale, major)
  if (minorUnits && mode !== 'none' && (rest || opts?.zeroMinor !== false)) {
    text += ` ${say(rest, minor, mode === 'words' ? '' : String(rest).padStart(minorUnits, '0'))}`
  }
  return opts?.capitalize === false ? text : (text[0] as string).toUpperCase() + text.slice(1)
}

/** `value` in words (or as `digits`) followed by the agreeing form of the unit. */
const say = (value: bigint, unit: CurrencyDef['major'], digits = ''): string =>
  `${digits || spell(value, unit.gender)} ${unit.forms[formIndex(value)]}`
