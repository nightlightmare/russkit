import { formIndex } from '../plural/rule'
import { fail, type Gender, spellTriad } from './dictionary'
import { SCALES } from './scales'

/** Spells a non-negative integer; `gender` (masculine if unset) applies to the last group only. */
export function spell(n: bigint, gender?: Gender): string {
  if (!n) return 'ноль'
  if (n >= 1000n ** BigInt(SCALES.length + 1)) fail('Number is too large', n)
  const words: (string | undefined)[] = []
  // Groups of three digits from the right; `scale` indexes SCALES (-1 for the units group).
  for (let scale = -1; n; scale++, n /= 1000n) {
    const value = Number(n % 1000n)
    const forms = SCALES[scale]
    // тысяча is feminine; миллион and larger get `false`, which spellTriad reads as masculine.
    if (value) {
      words.unshift(...spellTriad(value, forms ? !scale && 'f' : gender), forms?.[formIndex(value)])
    }
  }
  return words.filter(Boolean).join(' ')
}
