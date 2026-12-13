// Dev-only reverse parser for round-trip tests (docs/spec.md §6.2). It is written independently of
// `src/words` and knows every word the spelling may contain, so it doubles as the dictionary check.
// Its tables come from the shared fixture.
import wordsFixture from '../../fixtures/words.json' with { type: 'json' }

const VALUES: Record<string, number> = wordsFixture.dictionary.values
const SCALE_STEMS: readonly string[] = wordsFixture.dictionary.scaleStems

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
