# `russkit/names`: full-name declension (`declineName`)

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §O (Q74–Q81), ADR 0023.

## What to build

A new subpath `russkit/names` (spec §4.5): `declineName(name, grammaticalCase, opts?)` and `detectGender(name)`, `FullName` and `Case` types.

- Same keys in and out; no full-name strings.
- Gender: `opts.gender`, patronymic (`-ич`, `-на`, `оглы`/`улы`, `кызы`/`гызы`), last-name endings, first name (dictionary + endings, male `-а/-я` exceptions); otherwise gender-neutral rules.
- Compact suffix rules + exceptions derived from the MIT `petrovich-rules`, with attribution in the source header and a third-party notice in `LICENSE` (and `python/LICENSE`).
- Indeclinable names unchanged; double last names decline each part; Turkic particles unchanged; capitalization per part and `ё` preserved; empty parts returned as given; unknown case/gender → `RangeError`.
- Uses `Case` from `src/shared/case.ts` (create it if slice 01 has not landed yet).
- Root entry re-exports it (ADR 0001); `exports`, `tsdown.config.ts`, smoke test.
- Python: `russkit.names` with `decline_name(name: Mapping[str, str], case, /, *, gender=None) -> dict[str, str]` and `detect_gender`.

## Acceptance criteria

- [ ] 500+ fixture cases: all six cases of 80+ full names covering every rule group (‑ов/‑ин/‑ский, consonant and vowel endings, ‑ия/‑ея, ‑ь names, Turkic patronymics, double last names, indeclinable), both genders and the neutral fallback.
- [ ] Property: the nominative is the identity; capitalization patterns are preserved.
- [ ] Shared fixture `fixtures/names.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./names` (`{ declineName }`) ≤ 3 kB; `./names, all exports` ≤ 3.2 kB; the root `.` limit raised accordingly.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.
- [ ] Needs: maintainer — approve vendoring MIT-licensed `petrovich-rules` data with attribution (third-party notice in the shipped `LICENSE`).

No dependencies.
