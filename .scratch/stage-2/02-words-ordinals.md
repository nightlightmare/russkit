# words: ordinal numerals (`ordinalToWords`)

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §C (Q13–Q18), ADR 0018.

## What to build

`ordinalToWords(n: number | bigint, opts?: { gender?: Gender; plural?: boolean; case?: Case; animate?: boolean }): string` in `russkit/words` (spec §4.2).

- Only the last word is ordinal; preceding words stay nominative cardinals («две тысячи двадцать седьмой»).
- Round scales fuse with the multiplier in the genitive: тысячный, двухтысячный, двадцатиоднотысячный (`одно` inside compounds), сорокатысячный, девяностотысячный, стотысячный, трехсоттысячный, миллионный; only the last group fuses («один миллион пятисоттысячный»). 0 → «нулевой».
- Adjective endings for all cases, genders and the plural; третий is soft; accusative masculine/plural follows `animate`.
- 0 ≤ n < 10^21; negative, fractions, NaN, unknown case → `RangeError`. `е`, not `ё`.
- Reuse the genitive stems from `declineNumber` (slice 01).
- Python: `ordinal_to_words(n, /, *, gender="m", plural=False, case="nominative", animate=False)`.

## Acceptance criteria

- [ ] Tables: 0–120 nominative masculine; round numbers up to 10^18; третий in every case/gender/plural; animate accusative.
- [ ] Property: the output differs from `numberToWords(n)` only in its last word (for n not ending in a round scale group).
- [ ] Shared fixture `fixtures/words-ordinals.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./words ordinalToWords` (`{ ordinalToWords }`) ≤ 1.5 kB; `./words, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

Depends on 01.
