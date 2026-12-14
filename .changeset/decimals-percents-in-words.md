---
'russkit': minor
---

`russkit/words`: `decimalToWords(value, { unit })` and `percentToWords(value)` write decimal fractions and percents in words with the digits as written, never rounded: `percentToWords('12.5')` → «двенадцать целых пять десятых процента», `decimalToWords('5.50')` → «пять целых пятьдесят сотых». The typical import `{ amountInWords, numberToWords }` is unchanged.
