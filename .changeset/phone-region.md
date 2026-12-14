---
'russkit': minor
---

`russkit/phone`: `phoneRegion(input)` returns the FNS subject code of a Russian landline number by its ABC code: `phoneRegion('+7 (495) 123-45-67')` → `'77'`, `812` → `'78'`; `null` for mobile, non-geographic 8xx, Kazakh, shared and unparsable numbers. The function with its code table (about 0.5 kB min+gzip) is generated from the numbering-plan registry of the Ministry of Digital Development by `pnpm data:phone`; `parsePhone` and the other phone functions do not load it.
