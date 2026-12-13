---
'russkit': minor
---

Add `russkit/words`: `numberToWords(n, { gender })` spells integers (number or bigint, |n| < 10^21) with the right genders (одна тысяча, две копейки, одно евро), and `amountInWords(amount, { currency, minor, capitalize, zeroMinor })` writes money amounts in words for invoices: «Одна тысяча двести тридцать четыре рубля 56 копеек». Built-in `currencies`: RUB, USD, EUR, CNY, KZT, BYN, or pass your own `CurrencyDef`. String amounts (`'1 234,56'`) are parsed exactly, a `bigint` counts kopecks, and extra fraction digits round half up. The root entry re-exports the new module.
