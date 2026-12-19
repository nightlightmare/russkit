// The snippet catalogue: every library call the site shows in its «Для разработчиков» blocks,
// with the Python name, the option names in both languages and the releases that introduced it.
// Plain data with no imports: scripts/check-site.mjs reads it with Node's type stripping for the
// `since` gate, scripts/site-snippets.mjs renders the samples for the Python runner.

/** A value an argument or an option can take in a snippet. */
export type Value = string | number | boolean | null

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
const requisite = (ts: string, py: string, samples: readonly (readonly string[])[]): Entry => ({
  module: 'requisites',
  ts,
  py,
  options: {},
  anchor: 'проверка-реквизитов',
  since: { npm: '0.1.0', pypi: '0.1.0' },
  samples: samples.map((args) => ({ args })),
})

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
  validateBik: requisite('validateBik', 'validate_bik', [['044525225'], ['144525225']]),
  validateAccount: requisite('validateAccount', 'validate_account', [
    ['40702810078000000000', '044525225'],
    ['40702810078000000001', '044525225'],
  ]),
  validateCorrAccount: requisite('validateCorrAccount', 'validate_corr_account', [
    ['30101810400000000225', '044525225'],
    ['30101810400000000225', '04452522'],
  ]),
}
