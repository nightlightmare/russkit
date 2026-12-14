import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  type AmountOptions,
  amountInWordsFromMinor,
  amountWithVat,
  type VatOptions,
} from '../../src/words/index'
import vatJson from '../../fixtures/words-vat.json' with { type: 'json' }
import { check, fixture as typed, title } from '../fixtures'
import { wordsToNumber } from './helpers'

const fixture = typed(vatJson)
const NBSP = ' '

/** A rate in hundredths of a percent as the decimal text a caller passes ('7.5', '22'). */
const rateText = (hundredths: bigint): string =>
  `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, '0')}`

/** Reads «… рублей 56 копеек» back into kopecks. */
function kopecks(text: string): bigint {
  const match = /^(минус )?(.+) рубл(?:ь|я|ей) (\d\d) копе(?:йка|йки|ек)$/i.exec(text)
  if (!match) throw new Error(`unreadable amount: ${text}`)
  const value =
    wordsToNumber((match[2] as string).toLowerCase()) * 100n + BigInt(match[3] as string)
  return match[1] ? -value : value
}

/** Splits the result into the amount, the rate text and the VAT. */
function parts(text: string): [bigint, string, bigint] {
  const match = /^(.+), в том числе НДС (\d+(?:,\d\d?)?) % — (.+)$/.exec(text)
  if (!match) throw new Error(`unexpected template: ${text}`)
  return [kopecks(match[1] as string), match[2] as string, kopecks(match[3] as string)]
}

const amounts = fc.bigInt({ min: 0n, max: 10n ** 16n })
const rates = fc.bigInt({ min: 0n, max: 10_000n })

describe('amountWithVat', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ amountWithVat }, c)
  })

  it('never has included VAT above the amount, and rounds it half up', () => {
    fc.assert(
      fc.property(amounts, rates, (total, rate) => {
        const amount = `${total / 100n}.${String(total % 100n).padStart(2, '0')}`
        const [printed, , vat] = parts(amountWithVat(amount, { rate: rateText(rate) }))
        expect(printed).toBe(total)
        expect(vat).toBeGreaterThanOrEqual(0n)
        expect(vat).toBeLessThanOrEqual(total)
        // |vat − total · rate / (100 + rate)| ≤ 1/2 kopeck, ties going up.
        const denominator = 10_000n + rate
        const error = 2n * (vat * denominator - total * rate)
        expect(error).toBeGreaterThan(-denominator)
        expect(error).toBeLessThanOrEqual(denominator)
      }),
    )
  })

  it('prints for added VAT a total that minus the VAT is the input', () => {
    fc.assert(
      fc.property(amounts, rates, (net, rate) => {
        const text = amountWithVat(`${net / 100n},${String(net % 100n).padStart(2, '0')}`, {
          rate: rateText(rate),
          vat: 'added',
        })
        const [total, , vat] = parts(text)
        expect(total - vat).toBe(net)
        const error = 2n * (vat * 10_000n - net * rate)
        expect(error).toBeGreaterThan(-10_000n)
        expect(error).toBeLessThanOrEqual(10_000n)
        // The text is the two amounts of amountInWordsFromMinor on the computed minor units.
        const percent = String(Number(rate) / 100).replace('.', ',')
        expect(text).toBe(
          `${amountInWordsFromMinor(total)}, в том числе НДС ${percent}${NBSP}% — ${amountInWordsFromMinor(vat, { capitalize: false })}`,
        )
      }),
    )
  })

  it('is symmetric in the sign of the amount', () => {
    fc.assert(
      fc.property(amounts.filter(Boolean), rates, fc.boolean(), (minor, rate, added) => {
        const opts = { rate: rateText(rate), vat: added ? 'added' : 'included' } as const
        const amount = `${minor / 100n}.${String(minor % 100n).padStart(2, '0')}`
        const [total, percent, vat] = parts(amountWithVat(amount, opts))
        expect(parts(amountWithVat(`-${amount}`, opts))).toEqual([-total, percent, -vat])
      }),
    )
  })

  it('reads a number, a bigint and a string amount alike', () => {
    fc.assert(
      fc.property(fc.maxSafeInteger(), fc.constantFrom(22, 10, 0, 5, 7, 7.5), (n, rate) => {
        expect(amountWithVat(n, { rate })).toBe(amountWithVat(BigInt(n), { rate }))
        expect(amountWithVat(n, { rate })).toBe(amountWithVat(String(n), { rate: String(rate) }))
      }),
    )
  })

  it('has the README examples', () => {
    expect(amountWithVat('12200', { rate: 22 })).toBe(
      `Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22${NBSP}% — две тысячи двести рублей 00 копеек`,
    )
    expect(amountWithVat(10_000, { rate: 22, vat: 'added' })).toBe(
      `Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22${NBSP}% — две тысячи двести рублей 00 копеек`,
    )
    expect(amountWithVat('1000', { rate: '7.5', minor: 'words' })).toBe(
      `Одна тысяча рублей ноль копеек, в том числе НДС 7,5${NBSP}% — шестьдесят девять рублей семьдесят семь копеек`,
    )
    expect(amountWithVat('100', { rate: null })).toBe('Сто рублей 00 копеек, без НДС')
  })

  it('has the spec signature', () => {
    expectTypeOf(amountWithVat).parameter(0).toEqualTypeOf<number | string | bigint>()
    expectTypeOf(amountWithVat).parameter(1).toEqualTypeOf<VatOptions>()
    expectTypeOf<VatOptions>().toMatchTypeOf<AmountOptions>()
    expectTypeOf<VatOptions['rate']>().toEqualTypeOf<number | string | null>()
    expectTypeOf<VatOptions['vat']>().toEqualTypeOf<'included' | 'added' | undefined>()
    expectTypeOf(amountWithVat).returns.toEqualTypeOf<string>()
    // @ts-expect-error: rate is required
    expectTypeOf(amountWithVat).toBeCallableWith(100, {})
  })
})
