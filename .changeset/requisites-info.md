---
'russkit': minor
---

`russkit/requisites`: `innInfo`, `ogrnInfo` and `kppInfo` read what a valid number says, without registry lookups: the FNS subject code `region`, the tax office, `kind` (legal entity or individual), the registration `year` (OGRN/OGRNIP), the KPP `reason` code and `foreign` (a 10-digit INN starting `9909`, a numeric KPP reason 51–99). `innInfo('7707083893')` → `{ kind: 'legal', region: '77', taxOffice: '7707', foreign: false }`, `ogrnInfo('1027700132195')` → `{ kind: 'legal', region: '77', year: 2002 }`. They return `null` when the matching validator rejects the input, and `ogrnInfo` also for 13-digit numbers not starting 1 or 5 and 15-digit numbers not starting 3. New exported types `InnInfo`, `OgrnInfo`, `KppInfo`. The validators' results are unchanged.

Fix: `validateKpp` rejects the reason code `00` with `wrong_format`, since no such code exists; a value like `773600001` was valid before.
