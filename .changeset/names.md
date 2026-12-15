---
'russkit': minor
---

New subpath `russkit/names`: `declineName({ last, first, middle }, case, { gender })` declines a full name into any of the six cases and returns an object with the same keys (`{ last: 'Иванову', first: 'Ивану', middle: 'Ивановичу' }`); `detectGender(name)` returns `'m'`, `'f'` or `null` from the patronymic, last name or first name. When the gender is unknown only gender-neutral rules apply (Шмидт stays unchanged). Indeclinable names, double last names, Turkic patronymics, capitalization and `ё` are handled. Rules are derived from the MIT-licensed petrovich-rules (third-party notice in `LICENSE`). Re-exported from the root entry.
