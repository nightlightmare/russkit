# 22. Words: dates, decimal fractions, percents and VAT

Date: 2026-12-14. Status: accepted.

## Context

`docs/spec.md` §10 asks for dates in words («первое января две тысячи двадцать седьмого года»),
percents and fractions in words («двенадцать целых пять десятых процента») and the amount in
words with VAT in one function («…, в том числе НДС 20 % …»). The general VAT rate is 22 % since
2026-01-01 (Federal Law No. 425-FZ of 2025-11-28); 10 % and 0 % remain, and simplified-tax payers
use 5 % and 7 %.

## Decision

- **`dateToWords(date, { day, year, case })`.** A string must be exactly `YYYY-MM-DD` and is a
  calendar date; a `Date` is read with its local getters. Impossible dates, years outside 1–9999
  and other formats throw `RangeError`. Only the day ordinal (neuter) follows `case`; the month is
  always genitive and the year is always «… года» in the genitive. Never capitalized.
- **`decimalToWords(value, { unit })` and `percentToWords(value)`.** Input is read like an amount
  (ADR 0008), but fraction digits are kept as written, never rounded (`'5.50'` → «пять целых
  пятьдесят сотых»), up to 6 of them. The integer part is feminine with целая/целых, the fraction
  feminine with десятая…миллионная. After a fraction the unit takes its `few` form, which is the
  genitive singular («процента»); after an integer the plural rule applies.
- **`amountWithVat(amount, { rate, vat, …AmountOptions })`.** `rate` is required (no default):
  a non-negative decimal with at most 2 fraction digits, or `null` for «без НДС». `vat:
  'included'` (default) computes `round(total · rate / (100 + rate))`; `'added'` computes
  `round(net · rate / 100)` and prints `net + vat`. Exact `bigint` arithmetic in minor units, round
  half up. Text: `{amount}, в том числе НДС {rate} % — {vat}`, with U+00A0 before `%`, an em dash,
  both amounts under the same options and only the first letter capitalized; `null` gives
  `{amount}, без НДС`.

## Amendment (2026-12-14, implementation of `decimalToWords`)

Details the design left open, decided while implementing:

- An all-zero fraction is still spelled as written: `'5.0'` → «пять целых ноль десятых», `'5.00'`
  with a unit → «… ноль сотых процента». Only a value without a fraction part drops «целых».
- «минус» is written only when a digit is non-zero: `'-0'` → «ноль», `'-0.00'` → «ноль целых ноль
  сотых», but `'-0.5'` → «минус ноль целых пять десятых».
- Without `unit`, an integer is spelled masculine, like `numberToWords` (`decimalToWords(2)` →
  «два»); the fraction and «целая» are always feminine.
- Errors read `Invalid number: <value>` (the amount functions keep `Invalid amount`). Strings with
  an empty integer or fraction part (`'.5'`, `'1.'`) are rejected, as for amounts.
- The parsing regex is shared with `amountInWords` (`parseDecimal` in `src/words/decimal.ts`);
  the frozen typical import grew by 5 B (1448 → 1453 B of 1.5 kB) from the extra function.

## Amendment (2026-12-14, `amountWithVat` implementation)

Details the decision above leaves open:

- **Rate input.** The rate is read from its decimal text, like an amount: `String(rate)` in
  TypeScript, the shortest text of a `float` or the plain text of a `Decimal` in Python. It must
  be digits with an optional dot or comma and one or two fraction digits (`22`, `7.5`, `'7,5'`,
  `'7.50'`). No sign, whitespace, `%` or exponent; `-0` as a number reads as `'0'`.
- **Rate output.** The printed rate is normalized: leading zeros of the integer part and
  trailing zeros of the fraction are dropped (`'7.50'` → «7,5», `'22.00'` → «22»).
- **Negative amounts** (credit notes) are allowed, as in `amountInWords`: the VAT is computed
  on the absolute value and gets the amount's sign, so rounding is symmetric. A zero VAT is
  printed without «минус».
- **`vat`** other than `'included'` or `'added'` throws `RangeError` (`ValueError` in Python),
  even with `rate: null`.
- **Currencies.** The calculation uses the currency's `minorUnits`, so a custom currency
  without minor units rounds the VAT to whole units.
- **Code layout.** The amount writer of `amountInWords` moves unchanged to `src/words/amount.ts`;
  `amountWithVat` calls it on minor units (`fromMinor`) for both amounts and lower-cases the
  VAT through `capitalize: false`. The frozen typical import stays at its pre-VAT size (1447 B).

## Amendment (2026-12-14, implementation of `dateToWords`)

Details the design left open, decided while implementing:

- An unknown `case` throws even with `day: 'digits'`, where the case has no visible effect, so a
  typo is never silent. `day` and `year` are not validated: any value but `'digits'` means words,
  like `minor` of the amount functions.
- Errors read `Invalid date: <input>`. A non-string non-`Date` argument is a type error, not a
  `RangeError` (TypeScript reports it; JavaScript throws `TypeError` from the missing getters;
  Python raises `TypeError`, as `ordinal_to_words("5")` does).
- Years 1001–1999 keep the library's «одна тысяча» (ADR 0007): «одна тысяча девятьсот девяносто
  девятого года», the form of notarial texts. `day: 'digits'` and `year: 'digits'` write plain
  numbers without padding: «1 января 1 года».
- The day count of a month is checked with a `Date.UTC` round trip (a day past the month's end
  rolls over to another day number), which is the smallest code; `Date.UTC` maps the years 0–99
  to 1900–1999, which have the same leap years for 1–99. No time zone is involved.
- Python accepts `datetime.date` and `str`; a `datetime` is a `date`, so its own date part is
  used as is, without a time-zone conversion. Python only checks the `str` format; `date` objects
  cannot hold an impossible date or a year outside 1–9999.
- The budget `./words dateToWords` is 1.75 kB instead of 1.7 kB (ADR 0002 amendment).

## Consequences

Old installs never print a stale default VAT rate. A rate such as 22/122 is not accepted as a
fraction; callers pass the percentage rate and choose `included`. Callers who need «г.» or
«01» January formats build them from `ordinalToWords` or plain digits.

## Size note (merging `amountWithVat` after ordinals)

With `declineNumber`, decimals, ordinals and `amountWithVat` together, `./words, all exports`
measures 3.17 kB, so its limit is set to the spec's stage-2 ceiling of 3.2 kB, and the root limit
to the sum of the full-subpath limits: 650 B + 3.2 kB + 1.2 kB + 1 kB = 6.05 kB. `dateToWords`
(#19) does not fit under the ceiling without savings elsewhere in `words`: its PR must either
compact shared code or revisit the ceiling in an ADR.

With `dateToWords` merged the entry measures 3.44 kB; the ceiling is raised to 3.5 kB and the
root limit to 6.35 kB (ADR 0002 amendment, `./words` ceiling).
