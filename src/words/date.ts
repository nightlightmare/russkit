import type { Case } from '../shared/case'
import { fail } from './dictionary'
import { ordinalToWords } from './ordinal'

// Month names in the genitive. A literal, so that bundlers drop it from imports without dateToWords.
const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

/**
 * Writes a calendar date in Russian words, as in contracts and powers of attorney: the day as a
 * neuter ordinal in `case` (default nominative), the month in the genitive, the year as a genitive
 * ordinal with «года». `day: 'digits'` and `year: 'digits'` keep the numbers. Never capitalized.
 *
 * A string must be exactly `YYYY-MM-DD` (a calendar date, no time zone). A `Date` is read with its
 * local getters, the date the user sees; on a server pass a string instead.
 *
 * @example dateToWords('2027-01-01') // 'первое января две тысячи двадцать седьмого года'
 * @example dateToWords('2027-01-01', { case: 'genitive', year: 'digits' }) // 'первого января 2027 года'
 * @example dateToWords(new Date(2027, 0, 1), { day: 'digits', year: 'digits' }) // '1 января 2027 года'
 * @throws {RangeError} for an invalid `Date`, an impossible date (`'2027-02-30'`), a year outside
 *   1–9999, any other string format and an unknown case.
 */
export function dateToWords(
  date: Date | string,
  opts?: { day?: 'words' | 'digits'; year?: 'words' | 'digits'; case?: Case },
): string {
  // A string that does not match gives no numbers and an invalid Date NaNs; both fail below.
  const [y, m, d] = (
    typeof date === 'string'
      ? (/^(\d{4})-(\d\d)-(\d\d)$/.exec(date)?.slice(1).map(Number) ?? [])
      : [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  ) as [number, number, number]
  const month = MONTHS[m - 1]
  // A day past the end of the month rolls over to another day number. Date.UTC maps the years
  // 0–99 to 1900–1999, which have the same leap years for 1–99.
  if (!(month && y > 0 && y < 1e4 && new Date(Date.UTC(y, m - 1, d)).getUTCDate() === d)) {
    fail('date', date)
  }
  // Spelled even for digits, so that an unknown case always throws; a missing case is nominative.
  const day = ordinalToWords(d, { gender: 'n', case: opts?.case as Case })
  return `${opts?.day === 'digits' ? d : day} ${month} ${
    opts?.year === 'digits' ? y : ordinalToWords(y, { case: 'genitive' })
  } года`
}
