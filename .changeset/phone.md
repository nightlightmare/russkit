---
'russkit': minor
---

Add `russkit/phone` for +7 numbers (Russia and Kazakhstan): `parsePhone(input)` reads `8 912 345 67 89`, `+7(912)3456789`, `79123456789`, `9123456789` and `+7 8 912…` (extra eight), drops junk characters and returns `{ e164, national, international, type, country }` or `null` for incomplete, overlong and foreign numbers. `formatPhone(input, style)` prints `e164` (default), `national` (`8 (912) 345-67-89`), `international` (`+7 912 345-67-89`) or `mask` (`+7 (912) 345-67-89`). `isValidPhone(input, { country, type })` filters by `RU`/`KZ` and `mobile`. `formatAsYouType(partial)` formats an input field as the user types and never leaves a separator after the last digit, so deleting characters keeps a valid mask. Country and type come from a compact prefix table (9xx mobile, 3xx/4xx/8xx landline, 6xx/7xx Kazakhstan); no operator data. Under 1 KB min+gzip. The root entry re-exports the new module.
