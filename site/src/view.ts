// Pure view logic, kept apart from the DOM so test/site/view.test.ts can run it: hash state and
// the amount page's state → library call.
import type { Call, EntryId } from './snippets'

/** Reads `#key=value&…` into a map; an empty or foreign hash gives `{}`. */
export function decodeHash(hash: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(hash.replace(/^#/, '')))
}

/** Writes the values that differ from `defaults` as a hash (`''` when all are defaults). */
export function encodeHash(
  state: Readonly<Record<string, string>>,
  defaults: Readonly<Record<string, string>>,
): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(state))
    if (value !== defaults[key]) params.set(key, value)
  const text = params.toString()
  return text && `#${text}`
}

/** The amount page's controls, as strings (the hash form). */
export type AmountState = {
  amount: string
  currency: string
  minor: string
  /** `'1'` or `'0'`. */
  zeroMinor: string
  /** `'1'` or `'0'`. */
  capitalize: string
  /** `''` (no VAT line), a rate in percent, or `'null'` (без НДС). */
  rate: string
  vat: string
}

export const AMOUNT_DEFAULTS: AmountState = {
  amount: '1234.56',
  currency: 'RUB',
  minor: 'digits',
  zeroMinor: '1',
  capitalize: '1',
  rate: '',
  vat: 'included',
}

export const VAT_RATES: readonly string[] = ['22', '20', '10', '7', '5', '0']

/** Reads a hash into a full state; unknown values fall back to the defaults. */
export function amountState(values: Readonly<Record<string, string>>): AmountState {
  const pick = (key: keyof AmountState, allowed?: readonly string[]): string => {
    const value = values[key]
    return value !== undefined && (!allowed || allowed.includes(value))
      ? value
      : AMOUNT_DEFAULTS[key]
  }
  return {
    amount: pick('amount'),
    currency: pick('currency', ['RUB', 'USD', 'EUR', 'CNY', 'KZT', 'BYN']),
    minor: pick('minor', ['digits', 'words', 'none']),
    zeroMinor: pick('zeroMinor', ['0', '1']),
    capitalize: pick('capitalize', ['0', '1']),
    rate: pick('rate', ['', ...VAT_RATES, 'null']),
    vat: pick('vat', ['included', 'added']),
  }
}

/**
 * The library call for a state: `amountInWords` without a VAT line, `amountWithVat` with one.
 * Options at their defaults are left out, so the snippet stays as short as the README's.
 */
export function amountCall(state: AmountState): { id: EntryId; call: Call } {
  const options: Record<string, string | number | boolean | null> = {}
  if (state.rate) {
    options.rate = state.rate === 'null' ? null : Number(state.rate)
    if (state.rate !== 'null' && state.vat !== 'included') options.vat = state.vat
  }
  if (state.currency !== 'RUB') options.currency = state.currency
  if (state.minor !== 'digits') options.minor = state.minor
  if (state.zeroMinor === '0') options.zeroMinor = false
  if (state.capitalize === '0') options.capitalize = false
  const call: Call = Object.keys(options).length
    ? { args: [state.amount], options }
    : { args: [state.amount] }
  return { id: state.rate ? 'amountWithVat' : 'amountInWords', call }
}

/** Which message explains a failed call: an empty field, an unreadable amount or a too large one. */
export function amountProblem(amount: string, error: unknown): 'empty' | 'invalid' | 'tooLarge' {
  if (!amount.trim()) return 'empty'
  return error instanceof RangeError && error.message.startsWith('Invalid number')
    ? 'tooLarge'
    : 'invalid'
}
