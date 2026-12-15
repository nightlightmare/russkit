import type { Case } from '../shared/case'
import {
  ANDROGYNOUS_LAST,
  ANDROGYNOUS_NAMES,
  FEMALE_NAMES,
  FIRST,
  LAST,
  MALE_NAMES,
  MIDDLE,
  PARTICLES,
} from './rules'

export type { Case } from '../shared/case'

/** A person's full name (ФИО) as separate parts: фамилия, имя, отчество. */
export interface FullName {
  last?: string
  first?: string
  middle?: string
}

const CASES: readonly string[] = [
  'nominative',
  'genitive',
  'dative',
  'accusative',
  'instrumental',
  'prepositional',
]
const KEYS = ['last', 'first', 'middle'] as const

// [gender, whole word, tests, mods]; see the format in ./rules.
type Rule = [string, boolean, string[], string[] | undefined]
const parsed: Record<string, Rule[]> = {}
const rulesOf = (data: string): Rule[] =>
  (parsed[data] ??= data.split(';').map((rule) => {
    const [head = '', mods] = rule.split(':')
    const whole = head[1] === '='
    return [head[0] as string, whole, head.slice(whole ? 2 : 1).split(','), mods?.split(',')]
  }))

// Lower case with е for ё: the form rules and dictionaries are written in (same length).
const key = (word: string): string => word.toLowerCase().replace(/ё/g, 'е')

/** One word in the case with index `slot` (1–5); `gender` is `m`, `f` or `''` (unknown). */
function declineWord(word: string, data: string, gender: string, slot: number): string {
  const k = key(word)
  for (const [g, whole, tests, mods] of rulesOf(data)) {
    if ((g === 'a' || g === gender) && tests.some((t) => (whole ? k === t : k.endsWith(t)))) {
      const mod = mods?.[slot - 1] ?? ''
      const cut = mod.lastIndexOf('-') + 1
      if (!mod || cut >= word.length) return word
      const tail = mod.slice(cut)
      const upper = word !== k && word === word.toUpperCase()
      return word.slice(0, word.length - cut) + (upper ? tail.toUpperCase() : tail)
    }
  }
  return word
}

/** Each word of a part; particles before the last word of a last name stay unchanged. */
function declinePart(value: string, data: string, gender: string, slot: number): string {
  const tokens = value.split(/([\s-]+)/)
  const lastWord = tokens.length - (tokens.at(-1) ? 1 : 3)
  return tokens
    .map((t, i) =>
      i % 2 || (data === LAST && i < lastWord && PARTICLES.includes(` ${key(t)} `))
        ? t
        : declineWord(t, data, gender, slot),
    )
    .join('')
}

type Classify = (word: string) => 'm' | 'f' | null

/** The gender the words of a part tell, from its last word to its first. */
function scan(value: unknown, classify: Classify): 'm' | 'f' | null {
  const words = typeof value === 'string' ? key(value).split(/[\s-]+/) : []
  for (let i = words.length; i--;) {
    const gender = words[i] && classify(words[i] as string)
    if (gender) return gender
  }
  return null
}

const byMiddle: Classify = (w) =>
  /^(оглы|улы)$|ич$/.test(w) ? 'm' : /^(кызы|гызы)$|на$/.test(w) ? 'f' : null

const byLast: Classify = (w) =>
  ANDROGYNOUS_LAST.includes(` ${w} `)
    ? null
    : /(ова|ева|ина|ына|ая|ска)$/.test(w)
      ? 'f'
      : /(ов|ев|ин|ын|кий|хий|ний|ый|ой)$/.test(w)
        ? 'm'
        : null

const byFirst: Classify = (w) => {
  const has = (list: string): boolean => list.includes(` ${w} `)
  return has(ANDROGYNOUS_NAMES)
    ? null
    : has(MALE_NAMES)
      ? 'm'
      : has(FEMALE_NAMES) || /[ая]$/.test(w)
        ? 'f'
        : /[бвгджзйклмнпрстфхцчшщ]$/.test(w)
          ? 'm'
          : null
}

/**
 * The gender a full name tells: `'m'`, `'f'` or `null` if it is unknown. Looks at the patronymic
 * (`-ич`, `оглы`, `улы` → `'m'`; `-на`, `кызы`, `гызы` → `'f'`), then the last name (`-ов`, `-ин`,
 * `-ский`, `-ой` → `'m'`; `-ова`, `-ина`, `-ская` → `'f'`), then the first name (a dictionary
 * and its ending; `-а/-я` → `'f'` except names such as Никита, Илья, Саша).
 */
export function detectGender(name: FullName): 'm' | 'f' | null {
  return scan(name.middle, byMiddle) ?? scan(name.last, byLast) ?? scan(name.first, byFirst)
}

/**
 * A full name in a grammatical case: the result has the same keys as `name`, each part declined
 * («Иванов Иван Иванович», `'dative'` → «Иванову Ивану Ивановичу»). The gender comes from
 * `opts.gender`, else {@link detectGender}; if it is unknown, only the rules that do not depend
 * on gender apply (a consonant-final last name such as Шмидт stays unchanged). Indeclinable
 * names, Turkic patronymics («Гусейн оглы») and empty parts are returned as given; each part of a
 * double last name declines; capitalization and `ё` are kept.
 *
 * @throws {RangeError} for an unknown case or gender.
 */
export function declineName(
  name: FullName,
  grammaticalCase: Case,
  opts: { gender?: 'm' | 'f' | null } = {},
): FullName {
  const slot = CASES.indexOf(grammaticalCase)
  const { gender } = opts
  if (slot < 0) throw new RangeError(`Invalid case: ${String(grammaticalCase)}`)
  if (gender != null && gender !== 'm' && gender !== 'f') {
    throw new RangeError(`Invalid gender: ${String(gender)}`)
  }
  const out = { ...name }
  if (!slot) return out
  const g = gender ?? detectGender(name) ?? ''
  for (const [i, k] of KEYS.entries()) {
    const value = out[k]
    if (
      typeof value === 'string' &&
      !(k === 'middle' && /(^|[\s-])(оглы|улы|кызы|гызы)$/.test(key(value.trim())))
    ) {
      out[k] = declinePart(value, [LAST, FIRST, MIDDLE][i] as string, g, slot)
    }
  }
  return out
}
