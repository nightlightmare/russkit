# words: decimal fractions and percents in words

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §E (Q25–Q30), ADR 0022.

## What to build

`decimalToWords(value: number | string | bigint, opts?: { unit?: { forms: Forms; gender: Gender } }): string` and `percentToWords(value: number | string | bigint): string` in `russkit/words` (spec §4.2).

- Input read like amounts (ADR 0008: whitespace removed, one `.`/`,`, optional sign; numbers via `String(n)`; exponent/NaN/±Infinity → `RangeError`), but fraction digits are kept as written, never rounded (`'5.50'` → «пять целых пятьдесят сотых»); at most 6 fraction digits; |integer part| < 10^21.
- Integer part feminine + целая/целых/целых; fraction feminine + десятая…миллионная (`[-ая, -ых, -ых]`); no «целых» without a fraction part.
- Unit after a fraction: `forms[1]` («процента»); after an integer: the plural rule.
- Reuse the shared decimal parser in `src/words/decimal.ts`; do not change `amountInWords` behaviour.
- Python: `decimal_to_words(value, /, *, unit=None)` (`unit` a `CurrencyUnit`-like `(forms, gender)`), `percent_to_words(value)`; `Decimal` inputs keep their exponent's digits.

## Acceptance criteria

- [ ] Cases for 1–6 fraction digits, trailing zeros, zero integer part, negatives, units of each gender, 7 fraction digits and exponent forms throw.
- [ ] Property: integer inputs give `numberToWords(n, { gender })` + the plural form of the unit.
- [ ] Shared fixture `fixtures/words-decimals.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./words decimalToWords` (`{ decimalToWords, percentToWords }`) ≤ 1.6 kB; `./words, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

No dependencies.
