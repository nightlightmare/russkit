# 3. Plural edge cases and number formatting

Date: 2026-12-12. Status: accepted.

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
- The form is chosen from the value, not from the formatted text: `pluralize(1.0, …, { format: {
  minimumFractionDigits: 1 } })` prints `1,0 файл`.
- `-0` is treated as 0 (`many`).
- `Forms` is a readonly tuple, so passing two forms is a type error.
