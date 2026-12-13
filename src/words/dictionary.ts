/** Grammatical gender of the counted noun: masculine, feminine, neuter. */
export type Gender = 'm' | 'f' | 'n'

// 1–9, 10–19, tens and hundreds, ten slots each: WORDS[n], WORDS[10 + n], WORDS[20 + n], WORDS[30 + n].
const WORDS = (
  ',один,два,три,четыре,пять,шесть,семь,восемь,девять,' +
  'десять,одиннадцать,двенадцать,тринадцать,четырнадцать,пятнадцать,шестнадцать,семнадцать,восемнадцать,девятнадцать,' +
  ',,двадцать,тридцать,сорок,пятьдесят,шестьдесят,семьдесят,восемьдесят,девяносто,' +
  ',сто,двести,триста,четыреста,пятьсот,шестьсот,семьсот,восемьсот,девятьсот'
).split(',')
// Only 1 and 2 agree in gender: один/одна/одно, два/две/два. Missing entries fall back to WORDS.
const ONE_TWO: Partial<Record<Gender, readonly string[]>> = { f: ['одна', 'две'], n: ['одно'] }

/** Spells a group of three digits (1..999) in `gender` (masculine if unset); may contain ''. */
export function spellTriad(n: number, gender?: Gender | false): (string | undefined)[] {
  const hundreds = (n / 100) | 0
  const tens = ((n / 10) | 0) % 10
  const ones = n % 10
  return [
    WORDS[30 + hundreds],
    tens === 1 ? WORDS[10 + ones] : WORDS[20 + tens],
    tens === 1 ? '' : (ones < 3 && ONE_TWO[gender as Gender]?.[ones - 1]) || WORDS[ones],
  ]
}

/** Throws the RangeError every invalid input of the words module gets. */
export const fail = (what: string, value: unknown): never => {
  throw new RangeError(`Invalid ${what}: ${value as string}`)
}
