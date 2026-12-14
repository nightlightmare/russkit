# words: dates in words (`dateToWords`)

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §D (Q19–Q24), ADR 0022.

## What to build

`dateToWords(date: Date | string, opts?: { day?: 'words' | 'digits'; year?: 'words' | 'digits'; case?: Case }): string` in `russkit/words` (spec §4.2).

- `dateToWords('2027-01-01')` → «первое января две тысячи двадцать седьмого года»; `{ year: 'digits' }` → «первое января 2027 года»; `{ day: 'digits', year: 'digits' }` → «1 января 2027 года».
- Only the day ordinal (neuter) follows `case`; month always genitive; year always genitive with «года». Never capitalized.
- String input exactly `YYYY-MM-DD` (calendar date, no time zone); `Date` read with local getters; invalid `Date`, impossible dates (`2027-02-30`), years outside 1–9999 and other formats → `RangeError`. Proleptic Gregorian leap years.
- README: recommend strings for SSR (time zone of the server).
- Python: `date_to_words(value: datetime.date | str, /, *, day="words", year="words", case="nominative")` (a `datetime` uses its date part; `Date` maps to `datetime.date`).

## Acceptance criteria

- [ ] Every day of a leap and a non-leap year in the nominative; all six cases for a few dates; 29 February validation; years 1, 1000, 2000, 2001, 9999.
- [ ] `Date` versus string input give the same text (tests construct local `Date`s).
- [ ] Shared fixture `fixtures/words-dates.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./words dateToWords` (`{ dateToWords }`) ≤ 1.7 kB; `./words, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

Depends on 02.
