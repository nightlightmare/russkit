/** Grammatical gender of the counted noun: masculine, feminine, neuter. */
export type Gender = 'm' | 'f' | 'n'

const ONES = ',один,два,три,четыре,пять,шесть,семь,восемь,девять'.split(',')
const TEENS =
  'десять,одиннадцать,двенадцать,тринадцать,четырнадцать,пятнадцать,шестнадцать,семнадцать,восемнадцать,девятнадцать'.split(
    ',',
  )
const TENS = ',,двадцать,тридцать,сорок,пятьдесят,шестьдесят,семьдесят,восемьдесят,девяносто'.split(
  ',',
)
const HUNDREDS = ',сто,двести,триста,четыреста,пятьсот,шестьсот,семьсот,восемьсот,девятьсот'.split(
  ',',
)
// Only 1 and 2 agree in gender: один/одна/одно, два/две/два.
const ONE_TWO: Record<Gender, readonly string[]> = {
  m: ['один', 'два'],
  f: ['одна', 'две'],
  n: ['одно', 'два'],
}

/** Spells a group of three digits (1..999) in `gender`, appending the words to `out`. */
export function spellTriad(n: number, gender: Gender, out: string[]): void {
  const hundreds = (n / 100) | 0
  const tens = ((n / 10) | 0) % 10
  const ones = n % 10
  if (hundreds) out.push(HUNDREDS[hundreds] as string)
  if (tens === 1) {
    out.push(TEENS[ones] as string)
    return
  }
  if (tens) out.push(TENS[tens] as string)
  if (ones) out.push(((ones < 3 && ONE_TWO[gender]?.[ones - 1]) || ONES[ones]) as string)
}
