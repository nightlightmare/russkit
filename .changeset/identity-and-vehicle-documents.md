---
'russkit': minor
---

`russkit/requisites`: format validators for identity and vehicle documents, without database lookups. `validatePassport(v)` checks a Russian passport (10 digits) and `formatPassport(v)` prints it as `45 09 123456` (input that does not normalize to 10 digits is returned unchanged). `validateDriverLicense(v)` and `validateSts(v)` accept 2 digits, 2 digits or 2 plate letters, and 6 digits: `validateDriverLicense('77 ab 123456')` → `{ valid: true, normalized: '77АВ123456' }`. `validatePts(v)` accepts a paper PTS (letter series) or a 15-digit electronic one and reports `kind: 'paper' | 'electronic'`. Series letters are the plate alphabet А В Е К М Н О Р С Т У Х; Latin twins are mapped to Cyrillic and lower case is upper-cased; every other mismatch is `wrong_format`. The typical v0.1 import is unchanged in size.
