// The pure view helpers of the site: hash state and the amount page's call.
import { describe, expect, it } from 'vitest'
import { amountInWords, amountWithVat } from '../../src/words'
import {
  AMOUNT_DEFAULTS,
  amountCall,
  amountProblem,
  amountState,
  decodeHash,
  encodeHash,
} from '../../site/src/view'

const NBSP = String.fromCharCode(0xa0)

/** What `fn` throws. */
function error(fn: () => unknown): unknown {
  try {
    fn()
  } catch (caught) {
    return caught
  }
  return undefined
}

describe('hash state', () => {
  it('writes only the values that differ from the defaults', () => {
    expect(encodeHash({ a: '1', b: '2' }, { a: '1', b: '3' })).toBe('#b=2')
    expect(encodeHash({ a: '1' }, { a: '1' })).toBe('')
  })

  it('round-trips spaces, commas and Cyrillic', () => {
    const state = { amount: '1 234,56', note: 'без НДС & 7%' }
    expect(decodeHash(encodeHash(state, {}))).toEqual(state)
  })

  it('reads an empty or foreign hash as no state', () => {
    expect(decodeHash('')).toEqual({})
    expect(decodeHash('#')).toEqual({})
  })
})

describe('amountState', () => {
  it('fills in the defaults', () => {
    expect(amountState({})).toEqual(AMOUNT_DEFAULTS)
  })

  it('drops values the controls do not have', () => {
    const state = amountState({
      currency: 'GBP',
      minor: 'cents',
      rate: '18',
      vat: 'x',
      amount: '5',
    })
    expect(state).toEqual({ ...AMOUNT_DEFAULTS, amount: '5' })
  })

  it('keeps valid values', () => {
    const values = {
      amount: '10',
      currency: 'EUR',
      minor: 'words',
      zeroMinor: '0',
      capitalize: '0',
      rate: 'null',
      vat: 'added',
    }
    expect(amountState(values)).toEqual(values)
  })
})

describe('amountCall', () => {
  it('calls amountInWords without options by default', () => {
    expect(amountCall(AMOUNT_DEFAULTS)).toEqual({
      id: 'amountInWords',
      call: { args: ['1234.56'] },
    })
  })

  it('lists the options that differ from the defaults', () => {
    const state = {
      ...AMOUNT_DEFAULTS,
      currency: 'USD',
      minor: 'none',
      zeroMinor: '0',
      capitalize: '0',
    }
    expect(amountCall(state).call.options).toEqual({
      currency: 'USD',
      minor: 'none',
      zeroMinor: false,
      capitalize: false,
    })
  })

  it('calls amountWithVat with a rate', () => {
    expect(amountCall({ ...AMOUNT_DEFAULTS, amount: '12200', rate: '22' })).toEqual({
      id: 'amountWithVat',
      call: { args: ['12200'], options: { rate: 22 } },
    })
    expect(amountCall({ ...AMOUNT_DEFAULTS, rate: '22', vat: 'added' }).call.options).toEqual({
      rate: 22,
      vat: 'added',
    })
  })

  it('writes «без НДС» as rate null, without vat', () => {
    expect(amountCall({ ...AMOUNT_DEFAULTS, rate: 'null', vat: 'added' }).call.options).toEqual({
      rate: null,
    })
  })

  // The README examples, through the page's state.
  it('reproduces the README examples', () => {
    const vat = amountCall({ ...AMOUNT_DEFAULTS, amount: '12200', rate: '22' }).call
    expect(amountWithVat('12200', vat.options as { rate: number })).toBe(
      `Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22${NBSP}% — две тысячи двести рублей 00 копеек`,
    )
    const words = amountCall({ ...AMOUNT_DEFAULTS, amount: '1 000 000,00', minor: 'words' }).call
    expect(amountInWords('1 000 000,00', words.options as { minor: 'words' })).toBe(
      'Один миллион рублей ноль копеек',
    )
  })
})

describe('amountProblem', () => {
  it('tells an empty field, a bad amount and a too large one apart', () => {
    expect(
      amountProblem(
        '  ',
        error(() => amountInWords('  ')),
      ),
    ).toBe('empty')
    expect(
      amountProblem(
        '12a',
        error(() => amountInWords('12a')),
      ),
    ).toBe('invalid')
    expect(
      amountProblem(
        '1e21',
        error(() => amountInWords('1' + '0'.repeat(21))),
      ),
    ).toBe('tooLarge')
    expect(amountProblem('1', new TypeError('x'))).toBe('invalid')
  })
})
