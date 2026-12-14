# words: amount in words with VAT (`amountWithVat`)

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §F (Q31–Q36), ADR 0022.

## What to build

`amountWithVat(amount: number | string | bigint, opts: AmountOptions & { rate: number | string | null; vat?: 'included' | 'added' }): string` in `russkit/words` (spec §4.2).

- `rate` required, no default (22 % since 2026-01-01, Federal Law No. 425-FZ; also 10, 0, 5, 7); a non-negative decimal with ≤ 2 fraction digits, else `RangeError`; `null` → «…, без НДС».
- `included` (default): `vat = round(total · rate / (100 + rate))`; `added`: `vat = round(net · rate / 100)`, printed amount `net + vat`. Exact `bigint` in minor units, round half up (ADR 0008).
- Text: `{amount}, в том числе НДС {rate} % — {vat}` (U+00A0 before `%`, em dash, decimal comma in the rate), both amounts with the same `AmountOptions`, only the first letter capitalized (per `capitalize`).
- Python: `amount_with_vat(amount, /, *, rate, vat="included", currency="RUB", minor="digits", capitalize=True, zero_minor=True)`; `rate` may be `int`, `Decimal`, `str` or `None`.

## Acceptance criteria

- [ ] Cases for 22, 10, 0, 5, 7, `'7.5'`, `null`; included and added; half-up rounding at the kopeck boundary; USD and EUR; `minor: 'words'` and `'none'`; invalid rates throw.
- [ ] Property: included VAT ≤ amount; for `added`, the printed total minus VAT equals the input (checked through `amountInWordsFromMinor` on the computed minor units).
- [ ] Shared fixture `fixtures/words-vat.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./words amountWithVat` (`{ amountWithVat }`) ≤ 1.8 kB; `./words, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

No dependencies.
