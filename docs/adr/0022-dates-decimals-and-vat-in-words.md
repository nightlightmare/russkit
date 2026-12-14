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

## Consequences

Old installs never print a stale default VAT rate. A rate such as 22/122 is not accepted as a
fraction; callers pass the percentage rate and choose `included`. Callers who need «г.» or
«01» January formats build them from `ordinalToWords` or plain digits.
