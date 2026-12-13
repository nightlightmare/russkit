# 7. Words: number range and spelling rules

Date: 2026-12-13. Status: accepted.

## Context

`docs/spec.md` §4.2 fixes `numberToWords(n, { gender })` and asks for "trillions and beyond"
with correct genders. It does not say how far the scales go, what happens to negatives and
fractions, or whether 1000 is «тысяча» or «одна тысяча». The words module has a 1.5 kB min+gzip
budget (§5), and every scale word costs bytes.

## Decision

- Short scale up to **квинтиллион** (10^18): |n| < 10^21. This covers every 64-bit integer
  (2^64 ≈ 1.8 · 10^19) and every `number` that `String()` prints without an exponent, so the
  `number` and `bigint` limits line up. Anything larger throws `RangeError`. Going on to
  дециллион cost about 25 B gzipped, which did not fit the budget.
- The leading «один» is always written: «одна тысяча», «один миллион» (as in the spec examples
  «Одна тысяча двести…», «один миллион один»).
- The gender applies to the last group only. тысяча is feminine (одна/две тысячи), миллион and up
  are masculine, whatever the counted noun is: `numberToWords(1_001_001, { gender: 'n' })` is
  «один миллион одна тысяча одно». Only 1 and 2 change with gender.
- Negative numbers get the word «минус». `-0` is «ноль».
- Fractions, `NaN` and `±Infinity` throw the `RangeError` that `BigInt()` raises. Integer
  doubles above 2^53 are spelled by their exact value.
- A gender outside `'m' | 'f' | 'n'` (from untyped JS) falls back to masculine.

## Consequences

Amounts up to 10^21 − 1 major units are enough for any invoice. If a larger range is needed, the
scale list in `src/words/scales.ts` can grow at about 5 B per scale once the budget allows it.
