# 9. Currency names and genders

Date: 2026-12-13. Status: accepted.

## Context

`docs/spec.md` §4.2 lists the codes `RUB, USD, EUR, CNY, KZT, BYN` and asks for correct genders
(euro is neuter and indeclinable). The README example spells USD as «Два миллиона долларов США».
The names of the other units are not given.

## Decision

| Code | Major unit                                                   | Minor unit                   |
| ---- | ------------------------------------------------------------ | ---------------------------- |
| RUB  | рубль, рубля, рублей (m)                                     | копейка, копейки, копеек (f) |
| USD  | доллар США, доллара США, долларов США (m)                    | цент, цента, центов (m)      |
| EUR  | евро (n, indeclinable)                                       | цент, цента, центов (m)      |
| CNY  | юань, юаня, юаней (m)                                        | фэнь, фэня, фэней (m)        |
| KZT  | тенге (m, indeclinable)                                      | тиын, тиына, тиынов (m)      |
| BYN  | белорусский рубль, белорусских рубля, белорусских рублей (m) | копейка, копейки, копеек (f) |

- «США» and «белорусский» tell these currencies apart from other dollars and from RUB in the
  same document.
- CNY uses фэнь (1/100 yuan), not цзяо (1/10), because `minorUnits` is 2.
- Every built-in currency has `minorUnits: 2`. A custom `CurrencyDef` may use any non-negative
  integer; with 0 there is no minor part.
- The extra type `CurrencyCode` (the union of the built-in codes) is exported. `currencies` is a
  plain object; callers should not mutate it.

## Consequences

Users who prefer «доллар» or «рубль» without the qualifier pass their own `CurrencyDef`, e.g.
`{ ...currencies.USD, major: { forms: ['доллар', 'доллара', 'долларов'], gender: 'm' } }`.
