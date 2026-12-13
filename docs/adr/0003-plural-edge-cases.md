# 3. Plural edge cases and number formatting

Date: 2026-12-12. Status: accepted. Amended 2026-12-13: with `format`, the form follows the
displayed number (maintainer decision on PR #9).

## Context

`docs/spec.md` §4.1 and §6.1 fix the form rules (absolute value, fractions → few, 11–14 → many,
exact `bigint`, `NaN`/`Infinity` → many) but not how `pluralize` prints the number by default.

## Decision

- Without `format`, the number is printed with `String(n)` and the decimal point replaced by a
  comma: `1234 файла`, `1,5 файла`, `-2 файла`, `NaN файлов`. No digit grouping, sign kept.
- `format: true` uses `new Intl.NumberFormat('ru-RU')`, which groups thousands with a
  non-breaking space (U+00A0) and uses a decimal comma. An options object is passed to
  `Intl.NumberFormat('ru-RU', options)` unchanged. `bigint` is formatted exactly.
- `format: false` is the same as omitting it. `hideNumber` wins over `format`.
- Without `format`, the form is chosen from the value. With `format`, it is chosen from the
  displayed number, as `Intl.PluralRules('ru', sameDigitOptions)` would: `pluralize(1, …, {
  format: { minimumFractionDigits: 1 } })` prints `1,0 файла`, `1.0004` with `format: true` prints
  `1 файл`, and `4.6` with `maximumFractionDigits: 0` prints `5 файлов`. The form is read from the
  formatted text (digits and the decimal comma): a fraction takes `few`, an integer its last two
  digits. This works for `bigint`, which `Intl.PluralRules#select` rejects, and also follows
  `notation: 'compact'` (`5 тыс. файлов`). The same form is returned with `hideNumber`, so it
  matches a number the caller prints with the same options.
- `-0` is treated as 0 (`many`).
- `Forms` is a readonly tuple, so passing two forms is a type error.

## Consequences

The number and the word never disagree: the text a reader sees is always grammatical, even when
rounding or padding changes the number's category. Options that print something other than the
plain number (`style: 'percent'`) are counted by the digits shown.
