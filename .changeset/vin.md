---
'russkit': minor
---

`russkit/requisites`: `validateVin(v, opts?)` checks a VIN: 17 characters of `0-9A-Z` without `I`, `O`, `Q`. Lower case is upper-cased, whitespace and dashes are removed, and Cyrillic look-alikes (А В Е К М Н О Р С Т У Х) are mapped to Latin: `validateVin('хта 21099-043583142')` → `{ valid: true, normalized: 'XTA21099043583142' }`. `{ checkDigit: true }` also checks the North American check digit in position 9 (ISO 3779 / 49 CFR 565); it is off by default because European and Russian VINs do not have one. Error codes: `empty`, `wrong_format`, `checksum`. The typical v0.1 import is unchanged in size.
