# 23. `russkit/names`: full-name declension

Date: 2026-12-14. Status: accepted.

## Context

`docs/spec.md` §10 plans `declineName({ last, first, middle }, 'dative')` → «Иванову Ивану
Ивановичу» in a separate subpath, because it needs a dictionary of exceptions. Declension depends
on gender (Шмидту for a man, Шмидт for a woman), which is often not stored.

## Decision

- `declineName(name, grammaticalCase, { gender })` takes and returns an object with the same
  optional keys `last`, `first`, `middle`; no full-name strings (word order varies).
  `detectGender(name)` returns `'m'`, `'f'` or `null`.
- Gender: `opts.gender`, else the patronymic (`-ич`, `-на`, `оглы`/`улы`, `кызы`/`гызы`), else the
  last-name ending, else the first name (dictionary and endings, with male names in `-а/-я` such
  as Никита, Илья, Кузьма, Фома, Лука, Савва as exceptions). If unknown, gender-neutral rules
  apply: last names that decline only for men stay unchanged.
- Rules are a compact suffix-rule set with exceptions derived from the MIT-licensed
  `petrovich-rules` data, with attribution in the source and a third-party notice. The TypeScript
  and Python implementations embed the same rules and pass the same fixture.
- Indeclinable names stay unchanged; double last names decline each part; Turkic patronymic
  particles stay unchanged; the capitalization of each part and any `ё` in the input are kept.
- Never throws for string input; an unknown case or gender throws `RangeError`.
- Budget: `./names` ≤ 3 kB min+gzip for `{ declineName }`. Re-exported from the root entry (ADR
  0001).

## Consequences

Mailings and documents can address people correctly without storing gender. Rare names may need an
explicit `gender`. Updating the rules from upstream is a manual, reviewed change.
