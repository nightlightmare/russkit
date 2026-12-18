// Tests of GitHub's heading slug (scripts/slug.mjs). The expected anchors were copied by hand from
// the rendered README on github.com (2026-12-18).
import { describe, expect, it } from 'vitest'
import { createSlugger, slug } from '../../scripts/slug.mjs'

describe('slug', () => {
  it.each([
    ['Сумма прописью', 'сумма-прописью'],
    ['Регион и тип по ИНН, ОГРН и КПП', 'регион-и-тип-по-инн-огрн-и-кпп'],
    [
      'Паспорт, водительское удостоверение, СТС и ПТС',
      'паспорт-водительское-удостоверение-стс-и-птс',
    ],
    ['`russkit/names`', 'russkitnames'],
    ['🇷🇺 russkit', '-russkit'],
    ['Полис ОМС, банковская карта и КИО', 'полис-омс-банковская-карта-и-кио'],
    ['English', 'english'],
    ['Ёлка и snake_case-слово 2', 'ёлка-и-snake_case-слово-2'],
  ])('%s → %s', (text, expected) => {
    expect(slug(text)).toBe(expected)
  })
})

describe('createSlugger', () => {
  it('suffixes duplicates with -1, -2 in document order', () => {
    const next = createSlugger()
    expect(next('`russkit/names`')).toBe('russkitnames')
    expect(next('`russkit/names`')).toBe('russkitnames-1')
    expect(next('russkit/names')).toBe('russkitnames-2')
    expect(next('Сумма прописью')).toBe('сумма-прописью')
  })

  it('skips a suffix that a literal heading already took', () => {
    const next = createSlugger()
    expect(next('a')).toBe('a')
    expect(next('a-1')).toBe('a-1')
    expect(next('a')).toBe('a-2')
  })

  it('keeps separate documents separate', () => {
    expect(createSlugger()('x')).toBe('x')
    expect(createSlugger()('x')).toBe('x')
  })
})
