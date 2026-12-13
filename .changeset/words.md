---
'russkit': minor
---

Add `russkit/words`: `numberToWords(n, { gender })` spells integers (number or bigint, |n| < 10^21) with the right genders (одна тысяча, две копейки, одно евро), and `amountInWords(amount, { currency, minor, capitalize, zeroMinor })` writes money amounts in words for invoices: «Одна тысяча двести тридцать четыре рубля 56 копеек». The amount is in major units whatever its type (`amountInWords(100n)` is «Сто рублей 00 копеек»); `amountInWordsFromMinor(minor, opts)` takes an integer count of minor units (kopecks, cents) instead. Built-in `currencies`: RUB, USD, EUR, CNY, KZT, BYN, or pass your own `CurrencyDef`. String amounts (`'1 234,56'`) are parsed exactly, extra fraction digits round half up, and `minor: 'none'` drops the minor units without rounding. The root entry re-exports the new module.
