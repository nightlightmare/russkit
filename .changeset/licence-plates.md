---
'russkit': minor
---

`russkit/requisites`: `validatePlate(v)` checks a GOST R 50577 type 1 licence plate (private cars): a letter, 3 digits (not `000`), 2 letters and a 2- or 3-digit region code. Only the 12 letters А В Е К М Н О Р С Т У Х are allowed; Latin twins are mapped to Cyrillic, lower case is upper-cased, spaces, dashes and `|` are removed: `validatePlate('a123bc 777')` → `{ valid: true, normalized: 'А123ВС777', region: '777' }`. `region` is the plate code as written, not a subject code. Other plate types (taxi, trailers, motorcycles…) are out of scope. The typical v0.1 import is unchanged in size.
