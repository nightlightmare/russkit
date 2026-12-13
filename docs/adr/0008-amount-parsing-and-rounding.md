# 8. Amounts: input parsing, rounding, and major and minor units

Date: 2026-12-13. Status: accepted. Amended 2026-12-13 after maintainer review of PR #9: a `bigint`
is now major units, and minor units go through `amountInWordsFromMinor`.

## Context

`docs/spec.md` §4.2 says string amounts (`'1234.56'`, `'1 234,56'`) are parsed without floats,
and that for money one should pass "a string or kopecks in `bigint`". It does not define the
accepted string syntax, what happens to more fraction digits than the currency has, how a
`number` is read, or how `minor: 'none'` and negative amounts behave.

The first version read a `bigint` given to `amountInWords` as kopecks. That made
`amountInWords(100n)` one ruble while `amountInWords(100)` was a hundred, an easy and costly
mistake on an invoice. The maintainer chose to keep one meaning per function instead.

## Decision

- **Strings**: all whitespace (spaces, NBSP, narrow NBSP, tabs) is removed. Then the text must be
  an optional sign (`+`, `-` or the minus sign U+2212), digits, and optionally one `.` or `,`
  followed by digits. `'1,234.56'` (two separators), `'.5'`, `'5.'`, `'1e5'` and the empty
  string throw `RangeError`.
- **Numbers** are read from `String(n)`, the shortest text that round-trips, so `0.1 + 0.2`
  (`'0.30000000000000004'`) is 30 kopecks and `1.005` is 1 ruble 01 kopeck (unlike
  `toFixed(2)`). `NaN`, `±Infinity` and numbers printed in exponent form (|n| ≥ 10^21 or
  |n| < 10^-6) throw `RangeError` (confirmed by the maintainer). Strings remain the recommended
  input.
- **`amountInWords` takes major units** (rubles) for every type: `amountInWords(100n)`,
  `amountInWords(100)` and `amountInWords('100')` are all «Сто рублей 00 копеек». A `bigint` is
  read from its decimal text like the other types.
- **`amountInWordsFromMinor(minor, opts?)` takes minor units** (kopecks, cents): an integer as
  `bigint`, `number` or string, with the same whitespace and sign rules as strings above. The
  currency's `minorUnits` digits are its fraction: `amountInWordsFromMinor(123456n)` is «Одна
  тысяча двести тридцать четыре рубля 56 копеек». A fraction (`1.5`, `'1,0'`), `NaN`,
  `±Infinity` and exponent forms throw `RangeError`. For a currency with `minorUnits: 0` the two
  functions agree. The options are the same `AmountOptions`. This is how the spec's "kopecks in
  `bigint`" advice is followed now.
- **Rounding**: extra fraction digits are rounded half up, away from zero, on the decimal text:
  `'1.005'` → 1.01, `'-1.005'` → −1.01, `'1.999'` → 2.00. No floats are involved.
- **Negative** amounts start with «минус» («Минус пять рублей 30 копеек»), also when the major
  part is zero. An amount that rounds to zero has no sign.
- **`minor: 'digits'`** pads to `minorUnits` digits («05 копеек»). The minor unit agrees with its
  value (01 копейка, 02 копейки, 05 копеек).
- **`minor: 'none'`** drops the minor part without rounding; the major part is not changed:
  `'5.99'` is «Пять рублей» (confirmed by the maintainer; the README says so). `zeroMinor: false`
  omits the minor part only when it is zero.
- **Range**: up to квинтиллион, so |amount| < 10^21 major units (ADR 0007, confirmed).
- **`capitalize`** upper-cases only the first letter.
- An unknown currency code throws `RangeError`; codes are looked up as own properties, so
  `'toString'` is unknown too.

## Consequences

The same amount gives the same text whether it comes as `'1 234,56'`, `'1234.56'`, `1234.56`
or `amountInWordsFromMinor(123456n)`, and a value means the same thing whatever its type.
Callers who need banker's rounding or truncation round before calling. Code written against
the first version that passed kopecks as `bigint` must switch to `amountInWordsFromMinor`; it
was never released.
