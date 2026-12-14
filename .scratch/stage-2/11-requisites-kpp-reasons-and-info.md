# requisites: KPP reason codes and `innInfo` / `ogrnInfo` / `kppInfo`

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §K (Q47, Q50–Q52), ADR 0019, ADR 0020.

## What to build

- `validateKpp` rejects the reason code `00` with `wrong_format` (digits and Latin letters stay allowed). Update `fixtures/requisites.json` and both implementations; the changeset calls this a fix.
- `innInfo`, `ogrnInfo`, `kppInfo` in `src/requisites/info.ts` (spec §4.3 table): subject code `region`, `taxOffice`, `kind`, `year`, `reason`, `foreign`; `null` when the matching validator rejects the input; `ogrnInfo` returns `null` for 13-digit numbers not starting 1/5 and 15-digit numbers not starting 3.
- Validators' results are unchanged.
- Python: `inn_info`, `ogrn_info`, `kpp_info` returning frozen dataclasses `InnInfo`, `OgrnInfo`, `KppInfo` or `None`.

## Acceptance criteria

- [ ] Reference values: `innInfo('7707083893')` → `{ kind: 'legal', region: '77', taxOffice: '7707', foreign: false }`; `ogrnInfo('1027700132195')` → `{ kind: 'legal', region: '77', year: 2002 }`; `ogrnInfo('304500116000157')` → individual, region `'50'`, year 2004; a `9909…` INN → `foreign: true`; KPP with reasons 01, 43, 51, `AB`, `00`.
- [ ] Invalid inputs → `null`.
- [ ] Shared fixture `fixtures/requisites-info.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./requisites info` (`{ innInfo, ogrnInfo, kppInfo }`) ≤ 800 B; the `./requisites` typical import stays ≤ 1.2 kB after the KPP change; `./requisites, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.
- [ ] Needs: maintainer — a real `9909…` INN of a foreign organization (from the FNS register) for the fixture.

No dependencies.
