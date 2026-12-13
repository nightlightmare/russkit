import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { Forms } from '../../src/plural/index'
import {
  type AmountOptions,
  amountInWords,
  amountInWordsFromMinor,
  type CurrencyCode,
  type CurrencyDef,
  currencies,
  type Gender,
} from '../../src/words/index'
import { wordsToNumber } from './helpers'

const lower = (
  amount: string,
  currency: CurrencyCode = 'RUB',
  minor: AmountOptions['minor'] = 'words',
): string => amountInWords(amount, { currency, minor, capitalize: false })

describe('amountInWords', () => {
  it('reproduces the spec examples', () => {
    expect(amountInWords(1234.56)).toBe('Одна тысяча двести тридцать четыре рубля 56 копеек')
    expect(amountInWords('1234.56')).toBe('Одна тысяча двести тридцать четыре рубля 56 копеек')
    expect(amountInWords('1000000.00', { minor: 'words' })).toBe('Один миллион рублей ноль копеек')
    expect(amountInWords('2000000', { currency: 'USD', minor: 'none' })).toBe(
      'Два миллиона долларов США',
    )
  })

  it('defaults to RUB, digits, capitalized, zero minor shown', () => {
    expect(amountInWords(5)).toBe('Пять рублей 00 копеек')
    expect(amountInWords(5, {})).toBe(
      amountInWords(5, { currency: 'RUB', minor: 'digits', capitalize: true, zeroMinor: true }),
    )
  })

  it.each([
    ['0.00', 'ноль рублей 00 копеек', 'ноль рублей ноль копеек'],
    ['0.01', 'ноль рублей 01 копейка', 'ноль рублей одна копейка'],
    ['0.02', 'ноль рублей 02 копейки', 'ноль рублей две копейки'],
    ['0.05', 'ноль рублей 05 копеек', 'ноль рублей пять копеек'],
    ['0.11', 'ноль рублей 11 копеек', 'ноль рублей одиннадцать копеек'],
    ['0.21', 'ноль рублей 21 копейка', 'ноль рублей двадцать одна копейка'],
    ['0.22', 'ноль рублей 22 копейки', 'ноль рублей двадцать две копейки'],
    ['0.99', 'ноль рублей 99 копеек', 'ноль рублей девяносто девять копеек'],
    ['1.1', 'один рубль 10 копеек', 'один рубль десять копеек'],
  ])('minor units of %s', (amount, digits, words) => {
    expect(amountInWords(amount, { capitalize: false })).toBe(digits)
    expect(amountInWords(amount, { capitalize: false, minor: 'words' })).toBe(words)
  })

  it("reads '0.1' as 10 kopecks", () => {
    expect(amountInWords('0.1')).toBe('Ноль рублей 10 копеек')
    expect(amountInWords(0.1)).toBe('Ноль рублей 10 копеек')
  })

  it('agrees the major unit with the whole number', () => {
    expect(lower('1', 'RUB', 'none')).toBe('один рубль')
    expect(lower('2', 'RUB', 'none')).toBe('два рубля')
    expect(lower('5', 'RUB', 'none')).toBe('пять рублей')
    expect(lower('11', 'RUB', 'none')).toBe('одиннадцать рублей')
    expect(lower('21', 'RUB', 'none')).toBe('двадцать один рубль')
    expect(lower('1000', 'RUB', 'none')).toBe('одна тысяча рублей')
    expect(lower('2000', 'RUB', 'none')).toBe('две тысячи рублей')
    expect(lower('21000', 'RUB', 'none')).toBe('двадцать одна тысяча рублей')
    expect(lower('1000000', 'RUB', 'none')).toBe('один миллион рублей')
    expect(lower('1000001', 'RUB', 'none')).toBe('один миллион один рубль')
  })

  it('parses strings exactly: spaces, NBSP, comma, sign', () => {
    const expected = 'Одна тысяча двести тридцать четыре рубля 56 копеек'
    for (const s of ['1 234,56', '1 234,56', '1 234.56', ' 1234.56 ', '+1234,56']) {
      expect(amountInWords(s)).toBe(expected)
    }
    expect(amountInWords('1234')).toBe('Одна тысяча двести тридцать четыре рубля 00 копеек')
    expect(amountInWords('007.5')).toBe('Семь рублей 50 копеек')
    expect(amountInWords('-5.30')).toBe('Минус пять рублей 30 копеек')
    expect(amountInWords('\u22125.30')).toBe('Минус пять рублей 30 копеек')
    expect(amountInWords('-0.50')).toBe('Минус ноль рублей 50 копеек')
    expect(amountInWords('-0.00')).toBe('Ноль рублей 00 копеек')
  })

  it('handles amounts beyond float precision exactly', () => {
    expect(amountInWords('9007199254740993.99', { capitalize: false })).toBe(
      'девять квадриллионов семь триллионов сто девяносто девять миллиардов двести пятьдесят четыре миллиона семьсот сорок тысяч девятьсот девяносто три рубля 99 копеек',
    )
  })

  it('rounds extra fraction digits half up (away from zero)', () => {
    expect(amountInWords('1.004')).toBe('Один рубль 00 копеек')
    expect(amountInWords('1.005')).toBe('Один рубль 01 копейка')
    expect(amountInWords('1.999')).toBe('Два рубля 00 копеек')
    expect(amountInWords('-1.005')).toBe('Минус один рубль 01 копейка')
    // As a number, 1.005 prints as '1.005' and is rounded from that text, unlike toFixed(2).
    expect(amountInWords(1.005)).toBe('Один рубль 01 копейка')
  })

  it('reads a number by its shortest decimal text: 0.1 + 0.2 is 30 kopecks', () => {
    expect(amountInWords(0.1 + 0.2)).toBe('Ноль рублей 30 копеек')
    expect(amountInWords(-0)).toBe('Ноль рублей 00 копеек')
    expect(amountInWords(1e20, { minor: 'none' })).toBe('Сто квинтиллионов рублей')
    expect(amountInWords(0.000001)).toBe('Ноль рублей 00 копеек')
  })

  it('rejects numbers that print in exponent form', () => {
    // String(1e21) is '1e+21' and String(1e-7) is '1e-7'; pass a string or a bigint instead.
    expect(() => amountInWords(1e21)).toThrow(RangeError)
    expect(() => amountInWords(1e-7)).toThrow(RangeError)
  })

  it('takes a bigint as whole major units (rubles), like a number', () => {
    expect(amountInWords(100n)).toBe('Сто рублей 00 копеек')
    expect(amountInWords(100n)).toBe(amountInWords(100))
    expect(amountInWords(1234n)).toBe('Одна тысяча двести тридцать четыре рубля 00 копеек')
    expect(amountInWords(5n, { minor: 'words' })).toBe('Пять рублей ноль копеек')
    expect(amountInWords(-1n)).toBe('Минус один рубль 00 копеек')
    expect(amountInWords(0n, { zeroMinor: false })).toBe('Ноль рублей')
    expect(amountInWords(10n ** 18n, { minor: 'none', capitalize: false })).toBe(
      'один квинтиллион рублей',
    )
    expect(amountInWords(2n ** 64n - 1n, { minor: 'none' })).toMatch(/^Восемнадцать квинтиллионов/)
  })

  it('omits zero minor units with zeroMinor: false', () => {
    expect(amountInWords('5', { zeroMinor: false })).toBe('Пять рублей')
    expect(amountInWords('5.00', { zeroMinor: false, minor: 'words' })).toBe('Пять рублей')
    expect(amountInWords('5.01', { zeroMinor: false })).toBe('Пять рублей 01 копейка')
  })

  it("never shows minor units with minor: 'none'", () => {
    expect(amountInWords('5.99', { minor: 'none' })).toBe('Пять рублей')
  })

  it('keeps the case with capitalize: false', () => {
    expect(amountInWords('1', { capitalize: false })).toBe('один рубль 00 копеек')
  })

  it('throws RangeError for invalid amounts', () => {
    for (const bad of ['', ' ', 'abc', '1.2.3', '1,234.56', '1e5', '.5', '5.', '--1', '12a']) {
      expect(() => amountInWords(bad)).toThrow(RangeError)
    }
    expect(() => amountInWords(Number.NaN)).toThrow(RangeError)
    expect(() => amountInWords(Number.POSITIVE_INFINITY)).toThrow(RangeError)
    expect(() => amountInWords(`1${'0'.repeat(21)}`)).toThrow(RangeError)
    expect(() => amountInWords(10n ** 21n)).toThrow(RangeError)
    expect(amountInWords(10n ** 21n - 1n)).toMatch(/^Девятьсот девяносто девять квинт.* 00 копеек$/)
  })

  it('throws RangeError for an unknown currency code', () => {
    expect(() => amountInWords(1, { currency: 'XYZ' as CurrencyCode })).toThrow(RangeError)
    expect(() => amountInWords(1, { currency: 'toString' as CurrencyCode })).toThrow(RangeError)
  })

  it('reads the integer part back with wordsToNumber', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 10n ** 14n }), (kopecks) => {
        const text = amountInWordsFromMinor(kopecks, { minor: 'words', capitalize: false })
        const match = /^(.+) рубл(?:ь|я|ей) (.+) копе(?:йка|йки|ек)$/.exec(text)
        expect(match).not.toBeNull()
        expect(wordsToNumber(match?.[1] ?? '')).toBe(kopecks / 100n)
        expect(wordsToNumber(match?.[2] ?? '')).toBe(kopecks % 100n)
        expect(text).not.toMatch(/ {2}/)
      }),
    )
  })

  it('gives the same result for a string and its kopecks via amountInWordsFromMinor', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 23n) + 1n, max: 10n ** 23n - 1n }), (kopecks) => {
        const abs = kopecks < 0n ? -kopecks : kopecks
        const s = `${kopecks < 0n ? '-' : ''}${abs / 100n},${String(abs % 100n).padStart(2, '0')}`
        expect(amountInWords(s)).toBe(amountInWordsFromMinor(kopecks))
      }),
    )
  })

  it('gives the same result for a bigint and its number', () => {
    fc.assert(
      fc.property(fc.maxSafeInteger(), (n) => {
        expect(amountInWords(BigInt(n))).toBe(amountInWords(n))
        expect(amountInWords(BigInt(n))).toBe(amountInWordsFromMinor(BigInt(n) * 100n))
      }),
    )
  })

  it('has the spec signature', () => {
    expectTypeOf(amountInWords).parameter(0).toEqualTypeOf<number | string | bigint>()
    expectTypeOf(amountInWords).parameter(1).toEqualTypeOf<AmountOptions | undefined>()
    expectTypeOf<AmountOptions['currency']>().toEqualTypeOf<
      keyof typeof currencies | CurrencyDef | undefined
    >()
    expectTypeOf<AmountOptions['minor']>().toEqualTypeOf<'digits' | 'words' | 'none' | undefined>()
    expectTypeOf(amountInWords).returns.toEqualTypeOf<string>()
    // @ts-expect-error: unknown currency code
    expectTypeOf(amountInWords).toBeCallableWith(1, { currency: 'GBP' })
  })
})

describe('amountInWordsFromMinor', () => {
  it('takes an integer count of minor units (kopecks)', () => {
    expect(amountInWordsFromMinor(123456n)).toBe(
      'Одна тысяча двести тридцать четыре рубля 56 копеек',
    )
    expect(amountInWordsFromMinor(123456)).toBe(amountInWordsFromMinor(123456n))
    expect(amountInWordsFromMinor('123456')).toBe(amountInWordsFromMinor(123456n))
    expect(amountInWordsFromMinor('123 456')).toBe(amountInWordsFromMinor(123456n))
    expect(amountInWordsFromMinor(5n)).toBe('Ноль рублей 05 копеек')
    expect(amountInWordsFromMinor(10000n)).toBe('Сто рублей 00 копеек')
    expect(amountInWordsFromMinor(-100n)).toBe('Минус один рубль 00 копеек')
    expect(amountInWordsFromMinor('-5')).toBe('Минус ноль рублей 05 копеек')
    expect(amountInWordsFromMinor(0)).toBe('Ноль рублей 00 копеек')
  })

  it('takes every AmountOptions option', () => {
    expect(amountInWordsFromMinor(2101n, { currency: 'EUR', minor: 'words' })).toBe(
      'Двадцать одно евро один цент',
    )
    expect(amountInWordsFromMinor(2100n, { currency: 'EUR', zeroMinor: false })).toBe(
      'Двадцать одно евро',
    )
    expect(amountInWordsFromMinor(599n, { minor: 'none', capitalize: false })).toBe('пять рублей')
    expect(amountInWordsFromMinor(1n, { currency: 'EUR', minor: 'words', capitalize: false })).toBe(
      'ноль евро один цент',
    )
  })

  it('spells the whole range up to квинтиллион', () => {
    expect(amountInWordsFromMinor(10n ** 23n - 1n)).toMatch(
      /^Девятьсот девяносто девять квинт.* 99 копеек$/,
    )
    expect(() => amountInWordsFromMinor(10n ** 23n)).toThrow(RangeError)
  })

  it('throws RangeError for anything but an integer', () => {
    for (const bad of [1.5, Number.NaN, Number.POSITIVE_INFINITY, 1e21, '1.5', '1,0', '', 'abc']) {
      expect(() => amountInWordsFromMinor(bad)).toThrow(RangeError)
    }
    expect(() => amountInWordsFromMinor(1n, { currency: 'XYZ' as CurrencyCode })).toThrow(
      RangeError,
    )
  })

  it('has the decided signature', () => {
    expectTypeOf(amountInWordsFromMinor).parameter(0).toEqualTypeOf<bigint | number | string>()
    expectTypeOf(amountInWordsFromMinor).parameter(1).toEqualTypeOf<AmountOptions | undefined>()
    expectTypeOf(amountInWordsFromMinor).returns.toEqualTypeOf<string>()
  })
})

describe('currencies', () => {
  it.each([
    ['RUB', 'один рубль одна копейка', 'два рубля две копейки', 'пять рублей пять копеек'],
    [
      'USD',
      'один доллар США один цент',
      'два доллара США два цента',
      'пять долларов США пять центов',
    ],
    ['EUR', 'одно евро один цент', 'два евро два цента', 'пять евро пять центов'],
    ['CNY', 'один юань один фэнь', 'два юаня два фэня', 'пять юаней пять фэней'],
    ['KZT', 'один тенге один тиын', 'два тенге два тиына', 'пять тенге пять тиынов'],
    [
      'BYN',
      'один белорусский рубль одна копейка',
      'два белорусских рубля две копейки',
      'пять белорусских рублей пять копеек',
    ],
  ] as const)('%s', (code, a, b, c) => {
    expect(lower('1.01', code)).toBe(a)
    expect(lower('2.02', code)).toBe(b)
    expect(lower('5.05', code)).toBe(c)
  })

  it('declines thousands of every currency with the right gender', () => {
    expect(lower('21001', 'RUB', 'none')).toBe('двадцать одна тысяча один рубль')
    expect(lower('21001', 'EUR', 'none')).toBe('двадцать одна тысяча одно евро')
    expect(lower('21001', 'KZT', 'none')).toBe('двадцать одна тысяча один тенге')
  })

  it('lists exactly the six spec currencies, each with 2 minor digits', () => {
    expect(new Set(Object.keys(currencies))).toEqual(
      new Set(['RUB', 'USD', 'EUR', 'CNY', 'KZT', 'BYN']),
    )
    for (const def of Object.values(currencies)) expect(def.minorUnits).toBe(2)
    expect(currencies.EUR.major).toEqual({ forms: ['евро', 'евро', 'евро'], gender: 'n' })
  })

  it('accepts a custom CurrencyDef', () => {
    const pound: CurrencyDef = {
      major: { forms: ['фунт', 'фунта', 'фунтов'], gender: 'm' },
      minor: { forms: ['пенни', 'пенни', 'пенни'], gender: 'n' },
      minorUnits: 2,
    }
    expect(amountInWords('2.01', { currency: pound, minor: 'words' })).toBe('Два фунта одно пенни')
    const dinar: CurrencyDef = {
      major: { forms: ['динар', 'динара', 'динаров'], gender: 'm' },
      minor: { forms: ['филс', 'филса', 'филсов'], gender: 'm' },
      minorUnits: 3,
    }
    expect(amountInWords('1.5', { currency: dinar })).toBe('Один динар 500 филсов')
    expect(amountInWordsFromMinor(1500n, { currency: dinar })).toBe('Один динар 500 филсов')
    expect(amountInWords(1n, { currency: dinar })).toBe('Один динар 000 филсов')
    const yen: CurrencyDef = {
      major: { forms: ['иена', 'иены', 'иен'], gender: 'f' },
      minor: { forms: ['сен', 'сена', 'сен'], gender: 'm' },
      minorUnits: 0,
    }
    expect(amountInWords('2.4', { currency: yen, minor: 'words' })).toBe('Две иены')
    expect(amountInWords('2.5', { currency: yen })).toBe('Три иены')
    expect(amountInWords(21n, { currency: yen })).toBe('Двадцать одна иена')
    expect(amountInWordsFromMinor(21n, { currency: yen })).toBe('Двадцать одна иена')
  })

  it('has the spec types', () => {
    expectTypeOf(currencies).toEqualTypeOf<Record<CurrencyCode, CurrencyDef>>()
    expectTypeOf<CurrencyCode>().toEqualTypeOf<'RUB' | 'USD' | 'EUR' | 'CNY' | 'KZT' | 'BYN'>()
    expectTypeOf<CurrencyDef>().toEqualTypeOf<{
      major: { forms: Forms; gender: Gender }
      minor: { forms: Forms; gender: Gender }
      minorUnits: number
    }>()
  })
})
