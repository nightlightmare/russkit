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

## Amendment (2026-12-14, `russkit/regions` implementation)

The range "01–89 and 91–95" (stage-2 Q60) does not match either of its own sources. Article 65
lists 89 subjects, while that range holds 94 codes; and in the FNS tax-office codes (SOUN), which
INN and KPP prefixes use, `90` is Запорожская область (nalog.gov.ru serves it as region 90; 93 is
the DNR, 94 the LNR, 95 Херсонская область). The codes 80, 81, 82, 84, 85 and 88 belonged to
autonomous okrugs that merged with neighbouring subjects in 2005–2008 and are no longer subjects.

- **The table is the 89 subjects of Article 65 under their FNS codes:** 01–79, 83, 86, 87, 89,
  90–95. `90` → «Запорожская область». Article 65 governs the names, the FNS codes the keys.
- **Former okrug codes (80–82, 84, 85, 88) have no name.** Old INNs may still start with them;
  mapping them to the successor subject would be a guess about where a taxpayer is now. A caller
  who needs it can add their own entries.
- **Names.** The three cities of federal significance are written «г. Москва», «г.
  Санкт-Петербург», «г. Севастополь», as the spec's example and the FNS write them. Two-part
  names use an em dash between spaces («Республика Северная Осетия — Алания», «Чувашская
  Республика — Чувашия», «Кемеровская область — Кузбасс», «Ханты-Мансийский автономный округ —
  Югра»). No name contains «ё».
- **Lookup.** `regionName` looks up own keys only (`Object.hasOwn`), so `'toString'` and
  `'__proto__'` give `undefined`; input is not trimmed or padded (`'7'`, `'077'`, `' 77'` →
  `undefined`). `regions` is frozen. In JavaScript the integer-like keys `10`–`95` enumerate before
  `01`–`09`; `Object.keys(regions)` is therefore not in code order.
- **Size.** The plain object literal measures 1.17 kB min+gzip, within the 1.6 kB budget, so the
  table is not compacted.

`Needs: maintainer` — confirm the list and names against the current FNS reference before release.

## Amendment (2026-12-15, `innInfo`, `ogrnInfo`, `kppInfo` implementation, issue #27)

- **Named result types.** The spec spells the result objects inline; the module also exports them
  as `InnInfo`, `OgrnInfo` and `KppInfo` (types only, structurally identical), matching the Python
  dataclasses of the same names. Python fields are snake_case (`tax_office`).
- **Input.** Each function normalizes the input exactly as its validator does (it calls it), so
  `' 7707-083-893 '`, full-width digits and a lower-case KPP reason (`ab` → `'AB'`) work.
  `ogrnInfo` takes either length: it runs `validateOgrn` and, if that rejects the input,
  `validateOgrnip`; `null` when both reject it. A 13-digit number is `legal` only when it starts
  with 1 or 5 and a 15-digit one is `individual` only when it starts with 3; any other first digit
  (GRN record numbers, which pass the validators) gives `null`.
- **Fields are read as written.** `region` is never checked against the subject list (`'99'`,
  `'00'` are returned as they are); `year` is always 2000 + digits 2–3, with no century logic
  (OGRN numbers exist since 2002). `foreign` in `innInfo` is set only for a 10-digit INN starting
  `9909`; a 12-digit INN starting `9909` is not foreign. In `kppInfo` it is set only for the
  numeric reasons 51–99: letter codes (`AB`, `5A`) and 01–50 are Russian organizations.
- **Fixture key names.** `fixtures/requisites-info.json` writes the expected objects with the
  TypeScript keys (`taxOffice`); the Python loader reads camelCase keys of an expected object as
  snake_case field names (an extension of ADR 0014, documented in `fixtures/README.md`).
- **Size.** `{ innInfo, ogrnInfo, kppInfo }` measures 761 B of its 800 B budget (it includes the
  four validators it calls); the typical import is 1 kB of 1.2 kB after the KPP change.

`Needs: maintainer` — the fixture's `9909…` INNs are synthetic values with computed check digits;
add a real INN of a foreign organization from the FNS register.

## Consequences

Callers who only need the code pay nothing for names. Changes to the list of subjects need a
release of `russkit/regions`; the data is small and changes rarely.
