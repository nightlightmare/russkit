# 20. Subject codes, info functions and `russkit/regions`

Date: 2026-12-14. Status: accepted.

## Context

`docs/spec.md` §10 asks to detect the region from INN, OGRN and KPP and the organization type from
OGRN, and the region of landline phone numbers. The validators are in the frozen typical import
(ADR 0017), and region names (about 90 Russian strings) are data that most callers do not need.

## Decision

- A **region** is the two-digit subject code (код субъекта РФ) used by the FNS, as a string
  (`'77'`). Every stage 2 function that reports a region returns this code: `innInfo`,
  `ogrnInfo`, `kppInfo` (`russkit/requisites`) and `phoneRegion` (`russkit/phone`). Service
  codes such as `99` (interregional inspections) are returned as they are.
- **Info functions** are separate from the validators and return `null` for input the matching
  validator rejects: `innInfo` → `{ kind, region, taxOffice, foreign }` (`foreign` for a 10-digit
  INN starting `9909`); `ogrnInfo` → `{ kind, region, year }` (1 or 5 on 13 digits → `legal`, 3 on
  15 digits → `individual`, other first digits → `null`; region = digits 4–5; year = 2000 +
  digits 2–3); `kppInfo` → `{ region, taxOffice, reason, foreign }`. The validators' results do
  not change.
- **`russkit/regions`** is a new subpath with `regions` (subject code → official Russian name)
  and `regionName(code)`. It holds the FNS subject codes 01–89 and 91–95; service codes have no
  name. Both `requisites` and `phone` stay independent of it; callers combine them.
- Plate region codes (`77`, `177`, `777`…) are not subject codes and are not mapped.

## Consequences

Callers who only need the code pay nothing for names. Changes to the list of subjects need a
release of `russkit/regions`; the data is small and changes rarely.
