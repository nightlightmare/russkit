// The snippet catalogue: every library call the site shows in its «Для разработчиков» blocks,
// with the Python name, the option names in both languages and the releases that introduced it.
// Plain data with no imports: scripts/check-site.mjs reads it with Node's type stripping for the
// `since` gate, scripts/site-snippets.mjs renders the samples for the Python runner.

/**
 * A value an argument or an option can take in a snippet. Arrays are written as Python tuples
 * (plural forms), objects as dicts with the same keys (a full name).
 */
export type Value =
  | string
  | number
  | boolean
  | null
  | readonly Value[]
  | { readonly [key: string]: Value }

/** One call: positional arguments and options (TypeScript names). */
export interface Call {
  args: readonly Value[]
  options?: Readonly<Record<string, Value>>
}

/** A library function the site shows. */
export interface Entry {
  /** The `russkit/<module>` subpath, also the Python module `russkit.<module>`. */
  module: 'plural' | 'words' | 'requisites' | 'phone' | 'regions' | 'names'
  /** The TypeScript export. */
  ts: string
  /** The Python function (ADR 0015: the snake_case name). */
  py: string
  /** Each TypeScript option and its Python keyword argument. */
  options: Readonly<Record<string, string>>
  /** The README heading the developer block links to (GitHub anchor, without `#`). */
  anchor: string
  /** The first npm and PyPI releases that have the function, with every option listed here. */
  since: { npm: string; pypi: string }
  /** Sample calls: the static page shows the first, the Python runner checks them all. */
  samples: readonly Call[]
}

const AMOUNT_OPTIONS: Readonly<Record<string, string>> = {
  currency: 'currency',
  minor: 'minor',
  zeroMinor: 'zero_minor',
  capitalize: 'capitalize',
}

/**
 * A `russkit/requisites` function without options, documented under «Проверка реквизитов»,
 * in both registries since 0.1.0.
 */
const requisite = (
  ts: string,
  py: string,
  samples: readonly (readonly string[])[],
  anchor = 'проверка-реквизитов',
  since = '0.1.0',
): Entry => ({
  module: 'requisites',
  ts,
  py,
  options: {},
  anchor,
  since: { npm: since, pypi: since },
  samples: samples.map((args) => ({ args })),
})

const INFO = 'регион-и-тип-по-инн-огрн-и-кпп'
const LUHN = 'полис-омс-банковская-карта-и-кио'

const FILE: readonly string[] = ['файл', 'файла', 'файлов']

/** The functions the site shows, by TypeScript name. */
export type EntryId =
  | 'amountInWords'
  | 'amountWithVat'
  | 'validateInn'
  | 'validateKpp'
  | 'validateOgrn'
  | 'validateOgrnip'
  | 'validateSnils'
  | 'formatSnils'
  | 'validateBik'
  | 'validateAccount'
  | 'validateCorrAccount'
  | 'innInfo'
  | 'ogrnInfo'
  | 'kppInfo'
  | 'validateOmsPolicy'
  | 'validateCard'
  | 'validateVin'
  | 'pluralize'
  | 'plural'
  | 'parsePhone'
  | 'formatPhone'
  | 'formatAsYouType'
  | 'phoneRegion'
  | 'declineName'
  | 'detectGender'

export const catalogue: Readonly<Record<EntryId, Entry>> = {
  amountInWords: {
    module: 'words',
    ts: 'amountInWords',
    py: 'amount_in_words',
    options: AMOUNT_OPTIONS,
    anchor: 'сумма-прописью',
    since: { npm: '0.1.0', pypi: '0.1.0' },
    samples: [
      { args: ['1234.56'] },
      { args: ['1 000 000,00'], options: { minor: 'words' } },
      { args: ['2000000'], options: { currency: 'USD', minor: 'none' } },
    ],
  },
  amountWithVat: {
    module: 'words',
    ts: 'amountWithVat',
    py: 'amount_with_vat',
    options: { rate: 'rate', vat: 'vat', ...AMOUNT_OPTIONS },
    anchor: 'сумма-прописью-с-ндс',
    since: { npm: '0.2.0', pypi: '0.2.0' },
    samples: [
      { args: ['12200'], options: { rate: 22 } },
      { args: ['10000'], options: { rate: 22, vat: 'added', zeroMinor: false } },
      { args: ['100'], options: { rate: null } },
    ],
  },

  // The requisites page (docs/design/promo.md Q12): the validators of the first release.
  validateInn: requisite('validateInn', 'validate_inn', [
    ['7707083893'],
    ['500100732259'],
    ['7707083894'],
  ]),
  validateKpp: requisite('validateKpp', 'validate_kpp', [['773601001'], ['773600001']]),
  validateOgrn: requisite('validateOgrn', 'validate_ogrn', [['1027700132195'], ['1027700132194']]),
  validateOgrnip: requisite('validateOgrnip', 'validate_ogrnip', [
    ['304500116000157'],
    ['304500116000158'],
  ]),
  validateSnils: requisite('validateSnils', 'validate_snils', [
    ['112-233-445 95'],
    ['112-233-445 96'],
  ]),
  formatSnils: requisite('formatSnils', 'format_snils', [['11223344595'], ['112 233 445 95']]),
  validateBik: requisite('validateBik', 'validate_bik', [['044525225'], ['344525225']]),
  validateAccount: requisite('validateAccount', 'validate_account', [
    ['40702810078000000000', '044525225'],
    ['40702810078000000001', '044525225'],
  ]),
  validateCorrAccount: requisite('validateCorrAccount', 'validate_corr_account', [
    ['30101810400000000225', '044525225'],
    ['30101810400000000225', '04452522'],
  ]),
  // Released in 0.3.0 on both registries (docs/design/promo.md Q1, slice 03).
  innInfo: requisite('innInfo', 'inn_info', [['7707083893'], ['9909123454']], INFO, '0.3.0'),
  ogrnInfo: requisite(
    'ogrnInfo',
    'ogrn_info',
    [['1027700132195'], ['304500116000157']],
    INFO,
    '0.3.0',
  ),
  kppInfo: requisite('kppInfo', 'kpp_info', [['773601001'], ['773651001']], INFO, '0.3.0'),
  validateOmsPolicy: requisite(
    'validateOmsPolicy',
    'validate_oms_policy',
    [['7700 0000 0000 0008'], ['7700000000000009']],
    LUHN,
    '0.3.0',
  ),
  validateCard: requisite(
    'validateCard',
    'validate_card',
    [['4111 1111 1111 1111'], ['4111 1111 1111 1112'], ['3782 822463 10005']],
    LUHN,
    '0.3.0',
  ),
  validateVin: {
    module: 'requisites',
    ts: 'validateVin',
    py: 'validate_vin',
    options: { checkDigit: 'check_digit' },
    anchor: 'vin',
    since: { npm: '0.3.0', pypi: '0.3.0' },
    samples: [
      { args: ['xta 21099-043583142'] },
      { args: ['XTA21099043583142'], options: { checkDigit: true } },
      { args: ['1M8GDM9AXKP042788'], options: { checkDigit: true } },
    ],
  },

  // The plurals, phone and full-name declension pages.
  pluralize: {
    module: 'plural',
    ts: 'pluralize',
    py: 'pluralize',
    options: { format: 'format', hideNumber: 'hide_number' },
    anchor: 'склонение-после-чисел',
    since: { npm: '0.1.0', pypi: '0.1.0' },
    samples: [
      { args: [12, FILE] },
      { args: [1.5, FILE] },
      { args: [1234, FILE], options: { format: true } },
    ],
  },
  plural: {
    module: 'plural',
    ts: 'plural',
    py: 'plural',
    options: {},
    anchor: 'склонение-после-чисел',
    since: { npm: '0.1.0', pypi: '0.1.0' },
    samples: [{ args: [5, FILE] }, { args: [-23, ['день', 'дня', 'дней']] }],
  },
  parsePhone: {
    module: 'phone',
    ts: 'parsePhone',
    py: 'parse_phone',
    options: {},
    anchor: 'телефоны',
    since: { npm: '0.1.0', pypi: '0.1.0' },
    samples: [
      { args: ['8 (912) 345-67-89'] },
      { args: ['+7 701 123 45 67'] },
      { args: ['+380 44 123 45 67'] },
    ],
  },
  formatPhone: {
    module: 'phone',
    ts: 'formatPhone',
    py: 'format_phone',
    options: {},
    anchor: 'телефоны',
    since: { npm: '0.1.0', pypi: '0.1.0' },
    samples: [
      { args: ['79123456789', 'national'] },
      { args: ['+7 8 912 345 67 89'] },
      { args: ['8 495 123 45 67', 'mask'] },
    ],
  },
  formatAsYouType: {
    module: 'phone',
    ts: 'formatAsYouType',
    py: 'format_as_you_type',
    options: {},
    anchor: 'телефоны',
    since: { npm: '0.1.0', pypi: '0.1.0' },
    samples: [{ args: ['+7912345'] }, { args: ['89123456789'] }, { args: ['+380'] }],
  },
  phoneRegion: {
    module: 'phone',
    ts: 'phoneRegion',
    py: 'phone_region',
    options: {},
    anchor: 'регион-стационарного-номера',
    since: { npm: '0.2.0', pypi: '0.2.0' },
    samples: [
      { args: ['+7 (495) 123-45-67'] },
      { args: ['8 812 123-45-67'] },
      { args: ['+7 912 345-67-89'] },
    ],
  },
  declineName: {
    module: 'names',
    ts: 'declineName',
    py: 'decline_name',
    options: { gender: 'gender' },
    anchor: 'склонение-фио',
    since: { npm: '0.3.0', pypi: '0.3.0' },
    samples: [
      { args: [{ last: 'Иванов', first: 'Иван', middle: 'Иванович' }, 'dative'] },
      { args: [{ last: 'Шмидт' }, 'genitive'], options: { gender: 'm' } },
      { args: [{ last: 'Мамедов', first: 'Ахмед', middle: 'Гусейн оглы' }, 'instrumental'] },
    ],
  },
  detectGender: {
    module: 'names',
    ts: 'detectGender',
    py: 'detect_gender',
    options: {},
    anchor: 'склонение-фио',
    since: { npm: '0.3.0', pypi: '0.3.0' },
    samples: [{ args: [{ last: 'Иванова' }] }, { args: [{ first: 'Женя' }] }],
  },
}
