// Group boundaries of the national number: (XXX) XXX-XX-XX.
const ENDS = [3, 6, 8, 10]

/**
 * Writes `prefix` and the groups of the (possibly partial) national number `n`, each group after
 * its separator. Nothing is written after the last digit, so a partial value never ends with a
 * separator.
 */
export function groups(prefix: string, n: string, separators: readonly string[]): string {
  let s = prefix
  for (let i = 0, start = 0; start < n.length; start = ENDS[i++]!) {
    s += separators[i]! + n.slice(start, ENDS[i])
  }
  return s
}

/** Separators of the `national` (`8 (912) 345-67-89`) and `mask` (`+7 (912) 345-67-89`) styles. */
export const MASK: readonly string[] = [' (', ') ', '-', '-']

/** Separators of the `international` style: `+7 912 345-67-89`. */
export const INTERNATIONAL: readonly string[] = [' ', ' ', '-', '-']
