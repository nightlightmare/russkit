// Generates the landline region table of `russkit/phone` from the numbering-plan registry of the
// Ministry of Digital Development (ADR 0021, docs/design/stage-2.md §M).
//
//   pnpm data:phone                  download the ABC-3xx/4xx/8xx files and regenerate
//   pnpm data:phone --input <dir>    read the same files from a local directory instead
//
// The registry host serves its certificate from the Russian Trusted Root CA, which Node does not
// trust by default: pass it with `NODE_EXTRA_CA_CERTS=<file.pem>`. The host may also refuse
// requests from outside Russia (403); download the files elsewhere and use `--input`.
//
// One intermediate JSON (`scripts/data/phone-regions.json`) is written first; `src/phone/regions.ts`
// and `python/src/russkit/_phone_regions_data.py` are rendered from it, so both implementations
// read identical data. The run fails on a non-200 response, an unexpected header row, a region
// name missing from the tables below, or a shrink of more than 10 % against the previous JSON.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** Where the registry files are downloaded from. `Needs: maintainer` — confirm it is canonical. */
export const REGISTRY_URL = 'https://opendata.digital.gov.ru/downloads/'

/** The registry files with geographic (ABC) codes. DEF-9xx (mobile) is not used here. */
export const FILES = ['ABC-3xx.csv', 'ABC-4xx.csv', 'ABC-8xx.csv']

/** Accepted header rows: the current registry format and the legacy one (before ГАР and ИНН). */
export const HEADERS = [
  'АВС/ DEF;От;До;Емкость;Оператор;Регион;Территория ГАР;ИНН',
  'АВС/ DEF;От;До;Емкость;Оператор;Регион',
]

/**
 * The share of an ABC code's numbering capacity that one subject must hold for the code to map to
 * it (ADR 0021, amendment). Below it the code is treated as shared and is left out. In the
 * registry, 495 is about 89 % г. Москва and 11 % Московская область, and 818 is 95 %
 * Архангельская область and 5 % Ненецкий автономный округ; every other geographic code is
 * practically one subject.
 */
export const MIN_SHARE = 2 / 3

/** The run fails when the new data has fewer than this share of the previous rows or codes. */
export const MIN_KEPT = 0.9

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const PATHS = {
  json: resolve(ROOT, 'scripts/data/phone-regions.json'),
  ts: resolve(ROOT, 'src/phone/regions.ts'),
  py: resolve(ROOT, 'python/src/russkit/_phone_regions_data.py'),
}

/**
 * Registry spellings of each subject, by FNS subject code (ADR 0020). Names are compared after
 * `normalizeName`, so `обл.` / `область`, `АО` / `автономный округ`, `город` / `г.` and the
 * spacing around hyphens need no separate entries.
 */
export const SUBJECTS = {
  '01': ['Республика Адыгея', 'Республика Адыгея (Адыгея)'],
  '02': ['Республика Башкортостан'],
  '03': ['Республика Бурятия'],
  '04': ['Республика Алтай'],
  '05': ['Республика Дагестан'],
  '06': ['Республика Ингушетия'],
  '07': ['Кабардино-Балкарская Республика', 'Республика Кабардино-Балкарская'],
  '08': ['Республика Калмыкия'],
  '09': ['Карачаево-Черкесская Республика', 'Республика Карачаево-Черкесская'],
  10: ['Республика Карелия'],
  11: ['Республика Коми'],
  12: ['Республика Марий Эл'],
  13: ['Республика Мордовия'],
  14: ['Республика Саха (Якутия)', 'Республика Саха /Якутия/'],
  15: ['Республика Северная Осетия - Алания', 'Республика Северная Осетия'],
  16: ['Республика Татарстан', 'Республика Татарстан (Татарстан)'],
  17: ['Республика Тыва'],
  18: ['Удмуртская Республика', 'Республика Удмуртская'],
  19: ['Республика Хакасия'],
  20: ['Чеченская Республика', 'Республика Чеченская'],
  21: ['Чувашская Республика - Чувашия', 'Чувашская Республика'],
  22: ['Алтайский край'],
  23: ['Краснодарский край'],
  24: ['Красноярский край'],
  25: ['Приморский край'],
  26: ['Ставропольский край'],
  27: ['Хабаровский край'],
  28: ['Амурская область'],
  29: ['Архангельская область'],
  30: ['Астраханская область'],
  31: ['Белгородская область'],
  32: ['Брянская область'],
  33: ['Владимирская область'],
  34: ['Волгоградская область'],
  35: ['Вологодская область'],
  36: ['Воронежская область'],
  37: ['Ивановская область'],
  38: ['Иркутская область'],
  39: ['Калининградская область'],
  40: ['Калужская область'],
  41: ['Камчатский край'],
  42: [
    'Кемеровская область',
    'Кемеровская область - Кузбасс',
    'Кемеровская область - Кузбасс обл.',
    'Кемеровская область - Кузбасс область',
  ],
  43: ['Кировская область'],
  44: ['Костромская область'],
  45: ['Курганская область'],
  46: ['Курская область'],
  47: ['Ленинградская область'],
  48: ['Липецкая область'],
  49: ['Магаданская область'],
  50: ['Московская область'],
  51: ['Мурманская область'],
  52: ['Нижегородская область'],
  53: ['Новгородская область'],
  54: ['Новосибирская область'],
  55: ['Омская область'],
  56: ['Оренбургская область'],
  57: ['Орловская область'],
  58: ['Пензенская область'],
  59: ['Пермский край'],
  60: ['Псковская область'],
  61: ['Ростовская область'],
  62: ['Рязанская область'],
  63: ['Самарская область'],
  64: ['Саратовская область'],
  65: ['Сахалинская область'],
  66: ['Свердловская область'],
  67: ['Смоленская область'],
  68: ['Тамбовская область'],
  69: ['Тверская область'],
  70: ['Томская область'],
  71: ['Тульская область'],
  72: ['Тюменская область'],
  73: ['Ульяновская область'],
  74: ['Челябинская область'],
  75: ['Забайкальский край'],
  76: ['Ярославская область'],
  77: ['г. Москва', 'г. Москва (Новомосковский)', 'г. Москва (Троицкий)'],
  78: ['г. Санкт-Петербург'],
  79: ['Еврейская автономная область'],
  83: ['Ненецкий автономный округ'],
  86: [
    'Ханты-Мансийский автономный округ - Югра',
    'Ханты-Мансийский - Югра автономный округ',
    'Ханты-Мансийский автономный округ - Югра АО',
  ],
  87: ['Чукотский автономный округ'],
  89: ['Ямало-Ненецкий автономный округ'],
  90: ['Запорожская область'],
  91: ['Республика Крым'],
  92: ['г. Севастополь'],
  93: ['Донецкая Народная Республика', 'Республика Донецкая Народная'],
  94: ['Луганская Народная Республика', 'Республика Луганская Народная'],
  95: ['Херсонская область'],
}

/**
 * Registry texts that name no single subject: the whole country, federal districts, exclusions,
 * several subjects at once, Baikonur, and municipalities written without their subject. A row
 * with one of them counts against every subject of its code.
 */
export const NOT_SUBJECTS = [
  'Российская Федерация',
  'Центральный федеральный округ',
  'Северо-Западный федеральный округ',
  'Приволжский федеральный округ',
  'Уральский федеральный округ',
  'Сибирский федеральный округ',
  'Дальневосточный федеральный округ',
  'Южный федеральный округ',
  'Северо-Кавказский федеральный округ',
  'кроме Чеченской Республики',
  'за исключением Чеченской Республики',
  'кроме Чукотского автономного округа',
  'Республики Крым и города Севастополь',
  'Республика Крым и г. Севастополь',
  'г. Севастополь и Республика Крым',
  'Москва',
  'г. Байконур',
  'АО Ленинский',
  'ЗАТО п. Восход',
  'Лысьвенский р-н',
  'Междуреченский м.р-н',
  'Улус Нерюнгринский',
  'г. Казань',
  'г. Когалым',
  'г. Лянтор',
  'г. Москва г.о. Щербинка',
  'г. Муравленко',
  'г. Нефтеюганск',
  'г. Нижневартовск',
  'г. Радужный',
  'г. Симферополь',
  'Симферопольский р-он',
  'г. Ставрополь',
  'г. Ханты-Мансийск',
  'г.о. Борисоглебский',
  'г.о. Верещагино',
  'г.о. Губаха',
  'г.о. Егорьевск',
  'г.о. Златоустовский',
  'г.о. Иваново',
  'г.о. Казань',
  'г.о. Кинешма',
  'г.о. Клин',
  'г.о. Красногорск',
  'г.о. Красновишерск',
  'г.о. Краснокамск',
  'г.о. Кудымкар',
  'г.о. Люберцы',
  'г.о. Магнитогорский',
  'г.о. Мытищи',
  'г.о. Набережные Челны',
  'г.о. Озёры',
  'г.о. Солнечногорск',
  'г.о. Соликамский',
  'г.о. Чусовой',
  'г.о. Щелково',
  'г.п. Никольское',
  'г.п. Сортавала',
  'м.р-н Вашкинский',
  'м.р-н Кирилловский',
  'м.р-н Муниципальные районы Камчатского края',
  'м.р-н Никольский',
  'п. Парца',
  'п. Федюково',
  'пгт. Ува',
  'р-н Рузский Санаторий Русь УПАТС "ЦВТ им. Лиходея"',
  'р-н Чайковский',
  'с.п. Луневское',
  'с.п. Пышлицкое',
]

/**
 * Brings the registry's spelling variants to one form: single spaces, no spaces around hyphens,
 * `область` for `обл.`, `автономный округ` for a trailing `АО`, `г. ` for `город `.
 */
export const normalizeName = (name) =>
  name
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/ ?- ?/g, '-')
    .replace(/ обл\.?$/, ' область')
    .replace(/ АО$/, ' автономный округ')
    .replace(/Автономный округ/, 'автономный округ')
    .replace(/^[Гг]ород /, 'г. ')
    .replace(/^г\.(?! )/, 'г. ')

/** Normalized name → subject code, or `null` for a known text that names no single subject. */
export const NAMES = new Map([
  ...Object.entries(SUBJECTS).flatMap(([code, names]) =>
    names.map((name) => [normalizeName(name), code.padStart(2, '0')]),
  ),
  ...NOT_SUBJECTS.map((name) => [normalizeName(name), null]),
])

/**
 * Splits a region cell into the names it lists: items are separated by commas, an item may be a
 * `place|district|subject` path (the subject is the last part), and ` * ` joins several regions.
 */
export const namesOf = (cell) =>
  cell
    .split(',')
    .flatMap((item) => (item.split('|').at(-1) ?? '').split('*'))
    .map((name) => name.trim())
    .filter((name) => name && name !== '-')

/**
 * The subject code of a region cell, `null` when it does not name exactly one subject. Names
 * missing from `NAMES` are added to `unmapped`.
 */
export function subjectOf(cell, unmapped) {
  const codes = new Set()
  const names = namesOf(cell)
  for (const name of names) {
    const key = normalizeName(name)
    if (!NAMES.has(key)) unmapped.add(name)
    codes.add(NAMES.get(key) ?? null)
  }
  return codes.size === 1 ? [...codes][0] : null
}

/**
 * Parses one registry file into rows `{ abc, capacity, region }`, where `region` is the region
 * cell (the ГАР territory when present, else `Регион`). Throws on an unexpected header row or a
 * malformed line.
 */
export function parseCsv(text, file) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/)
  const header = lines[0]?.trim()
  if (!HEADERS.includes(header)) throw new Error(`${file}: unexpected header row: ${header}`)
  const width = header.split(';').length
  const rows = []
  for (const [i, line] of lines.entries()) {
    if (i === 0 || !line.trim()) continue
    const f = line.split(';')
    const [abc = '', from = '', to = ''] = f.map((s) => s.trim())
    if (
      f.length !== width ||
      !/^\d{3}$/.test(abc) ||
      !/^\d{1,7}$/.test(from) ||
      !/^\d{1,7}$/.test(to)
    )
      throw new Error(`${file}:${i + 1}: malformed line: ${line}`)
    const capacity = Number(to) - Number(from) + 1
    if (!(capacity > 0)) throw new Error(`${file}:${i + 1}: malformed range: ${line}`)
    const gar = width > 6 ? f[6].trim() : ''
    rows.push({ abc, capacity, region: gar && gar !== '-' ? gar : f[5] })
  }
  return rows
}

/**
 * Reduces registry rows to `{ abc: subject }`: an ABC code maps to a subject that holds at least
 * `MIN_SHARE` of the code's capacity; rows that name no single subject count against it. Throws
 * when some region names are missing from the tables. Keys are sorted.
 */
export function reduce(rows) {
  const unmapped = new Set()
  const byCode = new Map()
  for (const { abc, capacity, region } of rows) {
    const subject = subjectOf(region, unmapped)
    const counts = byCode.get(abc) ?? new Map()
    counts.set(subject, (counts.get(subject) ?? 0) + capacity)
    byCode.set(abc, counts)
  }
  if (unmapped.size)
    throw new Error(
      `Region names missing from SUBJECTS / NOT_SUBJECTS in scripts/phone-data.mjs:\n  ${[
        ...unmapped,
      ]
        .toSorted()
        .join('\n  ')}`,
    )
  const codes = {}
  for (const abc of [...byCode.keys()].toSorted()) {
    const counts = byCode.get(abc)
    const total = [...counts.values()].reduce((a, b) => a + b, 0)
    for (const [subject, n] of counts)
      if (subject !== null && n >= MIN_SHARE * total) codes[abc] = subject
  }
  return codes
}

/** Throws when `next` has lost more than 10 % of the rows or codes of `previous`. */
export function checkShrink(previous, next) {
  if (!previous) return
  const was = Object.keys(previous.codes).length
  const now = Object.keys(next.codes).length
  if (next.rows < MIN_KEPT * previous.rows)
    throw new Error(`Registry shrank from ${previous.rows} to ${next.rows} rows`)
  if (now < MIN_KEPT * was) throw new Error(`Region table shrank from ${was} to ${now} codes`)
}

/** `{ '301': '03', … }` → `'30103…'`: each ABC code followed by its subject code. */
export const pack = (codes) =>
  Object.entries(codes)
    .map(([abc, subject]) => abc + subject)
    .join('')

const HEADER = 'Generated by scripts/phone-data.mjs from the numbering-plan registry. Do not edit.'

/** The intermediate JSON, formatted as oxfmt formats it. */
export const renderJson = (data) =>
  JSON.stringify(data, null, 2).replace(
    /"files": \[[^\]]*\]/,
    `"files": ${JSON.stringify(data.files).replaceAll('","', '", "')}`,
  ) + '\n'

/** The source of `src/phone/regions.ts`. */
export const renderTs = (data) => `// ${HEADER}

/**
 * ABC codes whose numbering capacity belongs to one subject (ADR 0021): each 3-digit ABC code
 * followed by its 2-digit FNS subject code, sorted by ABC code.
 */
export const ABC_REGIONS =
  '${pack(data.codes)}'
`

/** The source of `python/src/russkit/_phone_regions_data.py`. */
export function renderPy(data) {
  const s = pack(data.codes)
  const chunks = []
  for (let i = 0; i < s.length; i += 90) chunks.push(`    "${s.slice(i, i + 90)}"\n`)
  return `"""${HEADER}"""

ABC_REGIONS = (
${chunks.join('')})
"""Each 3-digit ABC code followed by its 2-digit FNS subject code, sorted by ABC code."""
`
}

/** Fetches one registry file; throws on a non-200 response or after 60 s. */
export async function download(file, fetchImpl = fetch) {
  const url = REGISTRY_URL + file
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(60_000) })
  if (res.status !== 200) throw new Error(`${url}: HTTP ${res.status}`)
  return res.text()
}

/** Builds the intermediate JSON from the registry files' texts, in `FILES` order. */
export function build(texts) {
  const rows = texts.flatMap((text, i) => parseCsv(text, FILES[i]))
  return { files: FILES, rows: rows.length, codes: reduce(rows) }
}

async function main(args) {
  const i = args.indexOf('--input')
  const dir = i >= 0 ? args[i + 1] : undefined
  if (i >= 0 && !dir) throw new Error('--input needs a directory')
  const texts = await Promise.all(
    FILES.map((file) => (dir ? readFile(resolve(dir, file), 'utf8') : download(file))),
  )
  const data = build(texts)
  const previous = await readFile(PATHS.json, 'utf8').then(JSON.parse, () => undefined)
  checkShrink(previous, data)
  await writeFile(PATHS.json, renderJson(data))
  await writeFile(PATHS.ts, renderTs(data))
  await writeFile(PATHS.py, renderPy(data))
  console.log(`phone regions: ${Object.keys(data.codes).length} codes from ${data.rows} rows`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
