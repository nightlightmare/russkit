---
'russkit': minor
---

`russkit/words`: `dateToWords(date, { day, year, case })` writes a date as in contracts: `dateToWords('2027-01-01')` → «первое января две тысячи двадцать седьмого года», `{ day: 'digits', year: 'digits' }` → «1 января 2027 года». Only the day follows `case` («к первому января»). A string must be exactly `YYYY-MM-DD`; a `Date` is read in local time, so pass strings on servers. Impossible dates and years outside 1–9999 throw `RangeError`. The typical `{ amountInWords, numberToWords }` import is unchanged in size.
