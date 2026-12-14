// Tests of the registry data script (scripts/phone-data.mjs), without network access.
import * as fc from 'fast-check'
import { describe, expect, it, vi } from 'vitest'
import {
  build,
  checkShrink,
  download,
  FILES,
  HEADERS,
  namesOf,
  normalizeName,
  pack,
  parseCsv,
  reduce,
  REGISTRY_URL,
  renderJson,
  renderPy,
  renderTs,
  subjectOf,
  SUBJECTS,
} from '../../scripts/phone-data.mjs'
import committed from '../../scripts/data/phone-regions.json' with { type: 'json' }
import { regions } from '../../src/regions/index'
// oxlint-disable-next-line import/default -- the file's text, not the module
import generatedTs from '../../src/phone/regions.ts?raw'
import generatedPy from '../../python/src/russkit/_phone_regions_data.py?raw'

const [CURRENT, LEGACY] = HEADERS as [string, string]

/** A sample in the current format: BOM, CRLF line ends, a ГАР column that may be `-`. */
const SAMPLE = [
  '﻿' + CURRENT,
  '495;1000000;1999999;1000000;ПАО "МГТС";г. Москва;г. Москва;7710016640',
  '495;2000000;2099999;100000;ООО "Связь";Московская обл.;г.о. Мытищи|Московская область;1234567890',
  '812;3000000;3999999;1000000;ПАО "Ростелеком";-;г. Санкт - Петербург;7707049388',
  '818;5000000;5009999;10000;ПАО "Ростелеком";Ненецкий АО;-;7707049388',
  '818;6000000;6099999;100000;ПАО "Ростелеком";Архангельская обл.;г. Архангельск|Архангельская область;7707049388',
  '',
].join('\r\n')

/** A sample in the legacy format (no ГАР and ИНН columns). */
const LEGACY_SAMPLE = [
  LEGACY,
  '343;2000000;2999999;1000000;ПАО "Ростелеком";г. Екатеринбург|Свердловская обл.',
  '800;0000000;0999999;1000000;ПАО "Ростелеком";Российская Федерация',
  '800;1000000;1000999;1000;ПАО "Ростелеком";г. Москва',
].join('\n')

const row = (abc: string, region: string, capacity = 1) => ({ abc, capacity, region })

/** Intermediate data with `rows` rows and `n` codes. */
const data = (rows: number, n: number) => ({
  files: FILES,
  rows,
  codes: Object.fromEntries(Array.from({ length: n }, (_, i) => [String(300 + i), '77'])),
})

const response = (status: number, body = 'x') =>
  new Response(status === 204 ? null : body, { status })

type Fetch = (url: string, init: { signal: AbortSignal }) => Promise<Response>

describe('parseCsv', () => {
  it('reads the current format, preferring the ГАР territory over Регион', () => {
    expect(parseCsv(SAMPLE, 'ABC-4xx.csv')).toEqual([
      row('495', 'г. Москва', 1_000_000),
      row('495', 'г.о. Мытищи|Московская область', 100_000),
      row('812', 'г. Санкт - Петербург', 1_000_000),
      row('818', 'Ненецкий АО', 10_000),
      row('818', 'г. Архангельск|Архангельская область', 100_000),
    ])
  })

  it('reads the legacy format', () => {
    expect(parseCsv(LEGACY_SAMPLE, 'ABC-3xx.csv')).toEqual([
      row('343', 'г. Екатеринбург|Свердловская обл.', 1_000_000),
      row('800', 'Российская Федерация', 1_000_000),
      row('800', 'г. Москва', 1000),
    ])
  })

  it.each([
    ['', ''],
    ['another header', 'another header'],
    [CURRENT.replace('ИНН', 'ОГРН'), CURRENT.replace('ИНН', 'ОГРН')],
    ['<h1>Forbidden</h1>', '<h1>Forbidden</h1>'],
  ])('fails on an unexpected header row: %j', (text, header) => {
    expect(() => parseCsv(text, 'ABC-3xx.csv')).toThrow(
      `ABC-3xx.csv: unexpected header row: ${header}`,
    )
  })

  it.each([
    '343;2000000;2999999;1000000;ПАО "Ростелеком"',
    '34;2000000;2999999;1000000;ПАО "Ростелеком";Свердловская обл.',
    '343;2 000 000;2999999;1000000;ПАО "Ростелеком";Свердловская обл.',
    '343;2000000;;1000000;ПАО "Ростелеком";Свердловская обл.',
  ])('fails on a malformed line: %s', (line) => {
    expect(() => parseCsv(`${LEGACY}\n${line}`, 'ABC-3xx.csv')).toThrow(
      `ABC-3xx.csv:2: malformed line: ${line}`,
    )
  })

  it('fails on a reversed range', () => {
    expect(() => parseCsv(`${LEGACY}\n343;3;2;0;X;Свердловская обл.`, 'ABC-3xx.csv')).toThrow(
      'ABC-3xx.csv:2: malformed range',
    )
  })
})

describe('region names', () => {
  it('normalizes spelling variants', () => {
    expect(normalizeName('  Амурская   обл. ')).toBe('Амурская область')
    expect(normalizeName('г. Санкт - Петербург')).toBe('г. Санкт-Петербург')
    expect(normalizeName('Город Москва')).toBe('г. Москва')
    expect(normalizeName('город Москва')).toBe('г. Москва')
    expect(normalizeName('г.Москва')).toBe('г. Москва')
    expect(normalizeName('Чукотский АО')).toBe('Чукотский автономный округ')
    expect(normalizeName('Ханты-Мансийский Автономный округ - Югра')).toBe(
      'Ханты-Мансийский автономный округ-Югра',
    )
  })

  it('splits cells into names: commas, paths and asterisks', () => {
    expect(namesOf('г. Улан-Удэ|Республика Бурятия')).toEqual(['Республика Бурятия'])
    expect(namesOf('г. Москва * Московская область')).toEqual(['г. Москва', 'Московская область'])
    expect(namesOf('Амурская обл., Камчатский край')).toEqual(['Амурская обл.', 'Камчатский край'])
    expect(namesOf(' - ')).toEqual([])
  })

  it.each([
    ['г. Москва', '77'],
    ['город Москва', '77'],
    ['г. Москва (Троицкий)', '77'],
    ['Свердловская обл.', '66'],
    ['Свердловская область', '66'],
    ['п. Арти|Свердловская обл.', '66'],
    ['Республика Саха /Якутия/', '14'],
    ['Ханты - Мансийский - Югра АО', '86'],
    ['Кемеровская область - Кузбасс', '42'],
    ['Республика Адыгея', '01'],
    ['Донецкая Народная Республика', '93'],
    ['Запорожская обл.', '90'],
    ['Свердловская обл., Свердловская область', '66'],
  ])('maps %j to %s', (cell, code) => {
    const unmapped = new Set<string>()
    expect(subjectOf(cell, unmapped)).toBe(code)
    expect(unmapped).toEqual(new Set())
  })

  it.each([
    'Российская Федерация',
    'Сибирский федеральный округ * Дальневосточный федеральный округ',
    'г. Москва * Московская область',
    'Амурская обл., Камчатский край',
    'г.о. Мытищи',
    'г. Байконур',
    '',
  ])('maps %j to no single subject', (cell) => {
    const unmapped = new Set<string>()
    expect(subjectOf(cell, unmapped)).toBeNull()
    expect(unmapped).toEqual(new Set())
  })

  it('collects names missing from the tables', () => {
    const unmapped = new Set<string>()
    expect(subjectOf('Атлантида, г. Москва', unmapped)).toBeNull()
    expect(subjectOf('Лемурия', unmapped)).toBeNull()
    expect(unmapped).toEqual(new Set(['Атлантида', 'Лемурия']))
  })

  it('names every subject of russkit/regions, and only those', () => {
    expect(Object.keys(SUBJECTS).map((c) => c.padStart(2, '0'))).toEqual(
      expect.arrayContaining(Object.keys(regions)),
    )
    expect(Object.keys(SUBJECTS)).toHaveLength(Object.keys(regions).length)
    for (const [code, name] of Object.entries(regions)) {
      // The official name, with a hyphen for the em dash, is one of the registry spellings.
      const unmapped = new Set<string>()
      expect([code, subjectOf(name.replaceAll(' — ', ' - '), unmapped)]).toEqual([code, code])
    }
  })
})

describe('reduce', () => {
  it('maps a code to the subject with at least two thirds of its capacity', () => {
    expect(
      reduce([
        row('495', 'г. Москва', 89),
        row('495', 'Московская обл.', 11),
        row('818', 'Архангельская обл.', 95),
        row('818', 'Ненецкий АО', 5),
        row('333', 'Тверская обл.', 60),
        row('333', 'Тульская обл.', 40),
        row('334', 'Тверская обл.', 3),
        row('334', 'г.о. Клин', 1),
        row('800', 'Российская Федерация', 90),
        row('800', 'г. Москва', 10),
      ]),
    ).toEqual({ '334': '69', '495': '77', '818': '29' })
  })

  it('fails with every name missing from the tables', () => {
    expect(() =>
      reduce([row('301', 'Лемурия'), row('302', 'Атлантида'), row('303', 'Лемурия')]),
    ).toThrow(/missing from SUBJECTS \/ NOT_SUBJECTS.*:\n {2}Атлантида\n {2}Лемурия$/)
  })

  it('does not depend on the order of rows', () => {
    const rows = [...parseCsv(SAMPLE, 'a'), ...parseCsv(LEGACY_SAMPLE, 'b')]
    fc.assert(
      fc.property(fc.shuffledSubarray(rows, { minLength: rows.length }), (shuffled) => {
        const codes = reduce(shuffled)
        expect(codes).toEqual({ '343': '66', '495': '77', '812': '78', '818': '29' })
        expect(Object.keys(codes)).toEqual(['343', '495', '812', '818'])
      }),
    )
  })
})

describe('checkShrink', () => {
  it('accepts the first run, growth and a shrink of at most 10 %', () => {
    expect(() => checkShrink(undefined, data(1, 1))).not.toThrow()
    expect(() => checkShrink(data(1000, 100), data(2000, 120))).not.toThrow()
    expect(() => checkShrink(data(1000, 100), data(900, 90))).not.toThrow()
  })

  it('fails when rows or codes shrink by more than 10 %', () => {
    expect(() => checkShrink(data(1000, 100), data(899, 100))).toThrow(
      'Registry shrank from 1000 to 899 rows',
    )
    expect(() => checkShrink(data(1000, 100), data(1000, 89))).toThrow(
      'Region table shrank from 100 to 89 codes',
    )
  })
})

describe('build and render', () => {
  it('is deterministic', () => {
    const texts = [LEGACY_SAMPLE, SAMPLE, LEGACY]
    const built = build(texts)
    expect(built).toEqual({
      files: FILES,
      rows: 8,
      codes: { '343': '66', '495': '77', '812': '78', '818': '29' },
    })
    expect(JSON.stringify(build(texts))).toBe(JSON.stringify(built))
    expect(renderTs(build(texts))).toBe(renderTs(built))
    expect(renderPy(build(texts))).toBe(renderPy(built))
    expect(renderJson(build(texts))).toBe(renderJson(built))
  })

  it('packs each ABC code with its subject code', () => {
    expect(pack({ '343': '66', '495': '77' })).toBe('3436649577')
  })

  it('renders Python lines of at most 100 characters', () => {
    const codes = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [String(300 + i), '77']))
    const py = renderPy({ files: FILES, rows: 1, codes })
    for (const line of py.split('\n')) expect(line.length).toBeLessThanOrEqual(100)
    const literal = [...py.matchAll(/^ {4}"(\d+)"$/gm)].map((m) => m[1]).join('')
    expect(literal).toBe(pack(codes))
  })

  it('matches the committed generated files', () => {
    expect(generatedTs).toBe(renderTs(committed))
    expect(generatedPy).toBe(renderPy(committed))
  })

  it('committed the registry files of FILES', () => {
    expect(committed.files).toEqual(FILES)
    const keys = Object.keys(committed.codes)
    expect(keys.every((k, i) => i === 0 || keys[i - 1]! < k)).toBe(true)
  })
})

describe('download', () => {
  it('fetches a registry file with a 60 s timeout', async () => {
    const fetchImpl = vi.fn<Fetch>(async () => response(200, 'text'))
    await expect(download('ABC-3xx.csv', fetchImpl)).resolves.toBe('text')
    expect(fetchImpl).toHaveBeenCalledWith(REGISTRY_URL + 'ABC-3xx.csv', {
      signal: expect.any(AbortSignal),
    })
  })

  it.each([403, 404, 500, 204])('fails on HTTP %i', async (status) => {
    const fetchImpl = vi.fn<Fetch>(async () => response(status))
    await expect(download('ABC-8xx.csv', fetchImpl)).rejects.toThrow(
      `${REGISTRY_URL}ABC-8xx.csv: HTTP ${status}`,
    )
  })
})
