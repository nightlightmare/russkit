# 8. Amounts: input parsing, rounding and bigint as minor units

Date: 2026-12-13. Status: accepted.

## Context

`docs/spec.md` §4.2 says string amounts (`'1234.56'`, `'1 234,56'`) are parsed without floats,
and that for money one should pass "a string or kopecks in `bigint`". It does not define the
accepted string syntax, what happens to more fraction digits than the currency has, how a
`number` is read, or how `minor: 'none'` and negative amounts behave.

## Decision

- **Strings**: all whitespace (spaces, NBSP, narrow NBSP, tabs) is removed. Then the text must be
  an optional sign (`+`, `-` or the minus sign U+2212), digits, and optionally one `.` or `,`
  followed by digits. `'1,234.56'` (two separators), `'.5'`, `'5.'`, `'1e5'` and the empty
  string throw `RangeError`.
- **Numbers** are read from `String(n)`, the shortest text that round-trips, so `0.1 + 0.2`
  (`'0.30000000000000004'`) is 30 kopecks and `1.005` is 1 ruble 01 kopeck (unlike
  `toFixed(2)`). `NaN`, `±Infinity` and numbers printed in exponent form (|n| ≥ 10^21 or
  |n| < 10^-6) throw `RangeError`. Strings remain the recommended input.
- **`bigint` is a count of minor units** (kopecks, cents), as the spec recommends:
  `amountInWords(123456n)` is «Одна тысяча двести тридцать четыре рубля 56 копеек». For a currency
  with `minorUnits: 0` it is a count of major units.
- **Rounding**: extra fraction digits are rounded half up, away from zero, on the decimal text:
  `'1.005'` → 1.01, `'-1.005'` → −1.01, `'1.999'` → 2.00. No floats are involved.
- **Negative** amounts start with «минус» («Минус пять рублей 30 копеек»), also when the major
  part is zero. An amount that rounds to zero has no sign.
- **`minor: 'digits'`** pads to `minorUnits` digits («05 копеек»). The minor unit agrees with its
  value (01 копейка, 02 копейки, 05 копеек).
- **`minor: 'none'`** omits the minor part and does not change the major part: `'5.99'` is «Пять
  рублей». `zeroMinor: false` omits the minor part only when it is zero.
- **`capitalize`** upper-cases only the first letter.
- An unknown currency code throws `RangeError`; codes are looked up as own properties, so
  `'toString'` is unknown too.

## Consequences

The same amount gives the same text whether it comes as `'1 234,56'`, `'1234.56'` or `123456n`.
Callers who need banker's rounding or truncation round before calling.
