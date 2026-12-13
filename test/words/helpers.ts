// Dev-only reverse parser for round-trip tests (docs/spec.md §6.2). It is written independently of
// `src/words` and knows every word the spelling may contain, so it doubles as the dictionary check.

const VALUES: Record<string, number> = {
  ноль: 0,
  один: 1,
  одна: 1,
  одно: 1,
  два: 2,
  две: 2,
  три: 3,
  четыре: 4,
  пять: 5,
  шесть: 6,
  семь: 7,
  восемь: 8,
  девять: 9,
  десять: 10,
  одиннадцать: 11,
  двенадцать: 12,
  тринадцать: 13,
  четырнадцать: 14,
  пятнадцать: 15,
  шестнадцать: 16,
  семнадцать: 17,
  восемнадцать: 18,
  девятнадцать: 19,
  двадцать: 20,
  тридцать: 30,
  сорок: 40,
  пятьдесят: 50,
  шестьдесят: 60,
  семьдесят: 70,
  восемьдесят: 80,
  девяносто: 90,
  сто: 100,
  двести: 200,
  триста: 300,
  четыреста: 400,
  пятьсот: 500,
  шестьсот: 600,
  семьсот: 700,
  восемьсот: 800,
  девятьсот: 900,
}

const SCALE_STEMS = [
  'тысяч',
  'миллион',
  'миллиард',
  'триллион',
  'квадриллион',
  'квинтиллион',
  'секстиллион',
  'септиллион',
  'октиллион',
  'нониллион',
  'дециллион',
]

const SCALES: Record<string, bigint> = {}
for (const [i, stem] of SCALE_STEMS.entries()) {
  const value = 1000n ** BigInt(i + 1)
  const endings = i === 0 ? ['а', 'и', ''] : ['', 'а', 'ов']
  for (const ending of endings) SCALES[stem + ending] = value
}

/** Every word `numberToWords` may produce. */
export const DICTIONARY: ReadonlySet<string> = new Set([
  'минус',
  ...Object.keys(VALUES),
  ...Object.keys(SCALES),
])

/** Parses a spelling produced by `numberToWords` back into a number. Throws on unknown words. */
export function wordsToNumber(text: string): bigint {
  const words = text.split(' ')
  const negative = words[0] === 'минус'
  if (negative) words.shift()
  let total = 0n
  let group = 0n
  let lastScale = Infinity as unknown as bigint
  for (const word of words) {
    const value = VALUES[word]
    if (value !== undefined) {
      group += BigInt(value)
      continue
    }
    const scale = SCALES[word]
    if (scale === undefined) throw new Error(`unknown word: ${word}`)
    if (group === 0n || scale >= lastScale) throw new Error(`misplaced scale: ${text}`)
    total += group * scale
    group = 0n
    lastScale = scale
  }
  total += group
  return negative ? -total : total
}
