# words: numerals by grammatical case (`declineNumber`)

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §B (Q5–Q12), ADR 0018.

## What to build

`declineNumber(n: number | bigint, grammaticalCase: Case, opts?: { gender?: Gender; animate?: boolean }): string` in `russkit/words` (spec §4.2), plus the shared `Case` type in `src/shared/case.ts`, exported as a type from `russkit/words`.

- Every word of the numeral declines; scale nouns take the singular of the case after 1 and the plural after 2+ («одной тысячи», «двух тысяч», «пяти тысяч»); сорок/девяносто/сто → сорока/девяноста/ста; ноль declines as a noun.
- Accusative: inanimate = nominative except одна → одну; `animate: true` changes only simple 1–4 (одного/одну/одно, двух, трех, четырех); composite numerals keep the nominative.
- `е`, not `ё` (трех, четырех, трехсот).
- «минус» undeclined; |n| < 10^21; fractions, NaN, ±Infinity, unknown case → `RangeError`; unknown gender → masculine.
- Oblique forms derived by rule (5–20, 30: -ь → -и/-ью; 50–80: both parts; 200–900: двух/трех… + сот/стам/стами/стах), not a full table.
- `numberToWords` and `amountInWords` are not touched.
- Python: `decline_number(n, case, /, *, gender="m", animate=False)`, `Case` Literal in `_case.py`.

## Acceptance criteria

- [ ] Hand-written tables: 0–30, round tens and hundreds, 1000/2000/5000/21 000, several composites, in all six cases and three genders; animate accusative of 1–4, 21, 22.
- [ ] Property tests (fast-check / hypothesis): `declineNumber(n, 'nominative', o)` equals `numberToWords(n, o)`; every word of the output comes from the case dictionary; no double spaces.
- [ ] Shared fixture `fixtures/words-cases.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./words declineNumber` (`{ declineNumber }`) ≤ 1.4 kB; `./words, all exports` raised to cover it; the `./words` typical import entry is unchanged and still ≤ 1.5 kB.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

No dependencies.
