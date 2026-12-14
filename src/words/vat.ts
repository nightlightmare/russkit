import { type AmountOptions, write } from './amount'
import { currencies } from './currencies'
import { toMinorUnits } from './decimal'
import { fail } from './dictionary'

/** Options of {@link amountWithVat}. */
export interface VatOptions extends AmountOptions {
  /**
   * VAT rate in percent: a non-negative decimal with at most 2 fraction digits (`22`, `'7.5'`),
   * or `null` for «без НДС». Required: rates differ by goods and change (22 % since 2026).
   */
  rate: number | string | null
  /** Whether the amount already contains the VAT (default) or the VAT is added on top of it. */
  vat?: 'included' | 'added'
}

// Integer digits and at most two fraction digits after a dot or a comma.
const RATE = /^(\d+)(?:[.,](\d{1,2}))?$/

/**
 * Writes a money amount in words followed by its VAT, as on invoices: «…, в том числе НДС 22 % — …».
 *
 * With `vat: 'included'` (default) the amount contains the VAT, `round(amount · rate / (100 +
 * rate))`; with `'added'` the VAT is `round(amount · rate / 100)` and the text shows `amount +
 * VAT`. Exact, in minor units, rounded half up. Both amounts follow the same {@link AmountOptions};
 * only the first letter of the text is capitalized. The rate is printed with a decimal comma and a
 * no-break space before «%»; `rate: null` gives «…, без НДС».
 *
 * @example amountWithVat('12200', { rate: 22 })
 * // 'Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22 % — две тысячи двести рублей 00 копеек'
 * @example amountWithVat('100', { rate: null }) // 'Сто рублей 00 копеек, без НДС'
 * @throws {RangeError} for an invalid rate or `vat`, and as {@link amountInWords} does.
 */
export function amountWithVat(amount: number | string | bigint, opts: VatOptions): string {
  const { rate, vat = 'included', currency = 'RUB' } = opts
  // An unknown currency code reads as 0 minor digits here; `write` then rejects it.
  let total = toMinorUnits(
    amount,
    (typeof currency === 'string' ? currencies[currency] : currency)?.minorUnits ?? 0,
  )
  let tail = ', без НДС'
  if (rate !== null) {
    const [, int = '', fraction = ''] = RATE.exec(String(rate)) || fail('rate', rate)
    const added = vat === 'added' || (vat !== 'included' && fail('vat', vat))
    // The rate in hundredths of a percent: 7.5 % → 750; the VAT rounded half up away from zero.
    const hundredths = BigInt(int + fraction.padEnd(2, '0'))
    const divisor = added ? 10_000n : 10_000n + hundredths
    const sign = total < 0n ? -1n : 1n
    const tax = ((2n * sign * total * hundredths + divisor) / (2n * divisor)) * sign
    if (added) total += tax
    const percent = BigInt(int) + (fraction.replace(/0+$/, '') && `,${fraction.replace(/0+$/, '')}`)
    tail = `, в том числе НДС ${percent}\u00a0% — ${write(tax, { ...opts, capitalize: false }, true)}`
  }
  // Only the first letter of the whole text is capitalized: it is the amount's.
  return write(total, opts, true) + tail
}
