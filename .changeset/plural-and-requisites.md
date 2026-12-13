---
'russkit': minor
---

First release: `russkit/plural` (`plural`, `pluralize`, `createPlural`, `units`) and `russkit/requisites` (`validateInn`, `validateKpp`, `validateOgrn`, `validateOgrnip`, `validateSnils`, `validateBik`, `validateAccount`, `validateCorrAccount`, `formatSnils`, `messages`). Plural forms follow the Russian rules for 11–14, fractions, negatives and exact `bigint`. With `format`, the form agrees with the displayed number (`{ minimumFractionDigits: 1 }` gives «1,0 файла»). Validators normalize spaces, hyphens, NBSP and full-width digits, check control numbers and return error codes with default Russian messages.
