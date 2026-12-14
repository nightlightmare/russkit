---
'russkit': minor
---

`russkit/words`: `amountWithVat(amount, { rate, vat, …AmountOptions })` writes the invoice line «Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22 % — две тысячи двести рублей 00 копеек». `rate` is required (`null` gives «без НДС»); VAT is included (default) or added, computed exactly in minor units and rounded half up. New type `VatOptions`. The typical `{ amountInWords, numberToWords }` import is unchanged in size.
