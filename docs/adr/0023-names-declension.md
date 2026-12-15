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

## Amendment (2026-12-15, `russkit/names` implementation)

Decisions the spec and the design log leave open:

- **Rule data.** `src/names/rules.ts` holds the rules as compact strings (format in the file's
  header); `python/src/russkit/names.py` embeds the same strings and a Vitest test checks that
  they match. Rules are tried in order and the first fitting one wins, as in petrovich. The
  derivation from `petrovich-rules` `rules.json` and `gender.json`:
  - masculine and feminine rules with the same endings are merged into gender-independent ones;
    unreachable rules (shadowed by an earlier one) and `first_word`-only rules are dropped;
  - the particle exceptions (`ван`, `фон`, `де`, `тер`, `бонч`, `кара`…) stay unchanged before
    the last word of a last name (Бонч-Бруевичу, ван Бетховену, Тер-Петросяну); every word of a
    part, split at whitespace and hyphens, declines on its own;
  - corrections: first names in `-жа/-ча/-ша/-ща` take `-ей` in the instrumental for both
    genders (Серёжей, Сашей); feminine first names in `-ь` all decline (Нинели, Адели);
    Воробьём; petrovich's indeclinable list (Гусь, Камень…) is dropped, because Q76 has Гусь
    decline for men; the rare `-бек/-ек` and stressed `-ия` (Алия) first-name rules are dropped;
  - tests are written with `е` for `ё` and the input is matched the same way, so Королев and
    Королёв, Петр and Пётр follow one rule; the output keeps the input's letters.
- **Gender dictionary.** A short list instead of petrovich's 340 first-name exceptions: male
  names in `-а/-я` (Q76's list plus common diminutives such as Миша, Ваня, Лёва), names in `-ь`
  of both genders (Игорь, Шамиль; Любовь, Нинель), feminine names ending in a consonant (Кармен,
  Айгерим) and androgynous names (Женя, Валя, Слава, Шура, Саня), which give no gender. A first
  name in `-ь` that is not listed, or ending in another vowel (Нино, Мари), gives no gender. Саша
  is male, as Q76 lists it. Last names Дарвин, Грин, Цой and a few others look gendered but are
  not and give no gender.
- **Options.** `opts.gender` may be `null` (or missing) to detect the gender, so
  `declineName(n, c, { gender: detectGender(other) })` type-checks; the Python `gender=None` is
  the same.
- **Keys.** The result is a copy of the input object: other keys are kept unchanged, as are parts
  that are not strings; only `last`, `first` and `middle` decline.
- **Turkic patronymics.** A patronymic whose last word is `оглы`, `улы`, `кызы` or `гызы` (after a
  space or a hyphen) stays unchanged as a whole.
- **Non-words.** A word that a rule would remove completely (a single letter), initials («И.»)
  and words in other scripts stay unchanged.
- **Python root.** `Case` is exported by both `russkit.words` and `russkit.names` (the same
  object); the root `__all__` lists it once.
- **Size.** `./names` measures 2.47 kB min+gzip for `{ declineName }` (budget 3 kB), 2.5 kB for
  all exports (3.2 kB). The root limit grows by 3.2 kB to 13.45 kB (Q81).

## Consequences

Mailings and documents can address people correctly without storing gender. Rare names may need an
explicit `gender`. Updating the rules from upstream is a manual, reviewed change.
