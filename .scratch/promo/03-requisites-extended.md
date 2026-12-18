# Docs site: OMS policy, bank card, VIN and INN/OGRN/KPP information

Design: `docs/design/promo.md` Q1, Q12, Q14. ADR 0025 (release gating).

## What to build

- On the requisites page (ru and en), add three fields:
  - OMS policy (`#oms`): `validateOmsPolicy`;
  - bank card (`#card`): `validateCard`. It has `autocomplete="off"`, `inputmode="numeric"` and
    the note «Номер не покидает браузер; для проверки достаточно тестового номера»;
  - VIN (`#vin`): `validateVin`, with a checkbox for `checkDigit`: «Проверить контрольный знак
    (VIN для Северной Америки)».
- Derived information for valid values:
  - INN: `innInfo`, showing the kind, region (through `regionName`), tax office and foreign;
  - OGRN / OGRNIP: `ogrnInfo`, showing the kind, the year and the region;
  - KPP: `kppInfo`, showing the region, tax office, reason and foreign.
- Catalogue entries for all new calls, with `since` set to the released versions: npm `0.3.0`,
  PyPI `0.3.0`, or whatever versions the maintainer releases.
- «Как это работает»:
  - Luhn for OMS and card;
  - VIN check digit only for North American VINs;
  - what the first digits of INN/OGRN/KPP mean.

## Acceptance criteria

- [ ] The README examples reproduce:
  - [ ] `innInfo('7707083893')` → legal, region 77 «г. Москва», tax office 7707;
  - [ ] VIN with and without the check digit;
  - [ ] a valid and a single-digit-changed OMS policy and card.
- [ ] `site:check`'s `since` gate passes, which proves the release happened. Before the release
      it fails by design.
- [ ] The `site-snippets` CI job passes for the new entries. `inn_info` returns a dataclass,
      compared field by field.
- [ ] Vitest: view helpers for the info blocks.
- [ ] Manual check: keyboard only and a screen reader; no URL or storage state.
- [ ] All `ci.yml` checks pass.
- [ ] `npm pack --dry-run` is unchanged.
- [ ] No changeset.
- [ ] `Needs: maintainer`: release the pending changesets (npm `0.3.0`, "Version packages" PR)
      and the Python "Unreleased" section (PyPI `0.3.0`: `uv version 0.3.0`, date the changelog,
      tag `py-v0.3.0`) before this PR can merge.

Depends on 02 and on the 0.3.0 release (npm and PyPI).
