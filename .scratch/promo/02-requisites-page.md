# Docs site: requisites checker (released validators)

Design: `docs/design/promo.md` Q6, Q9–Q12, Q20, Q22–Q24. ADR 0025.

## What to build

- Turn the root page `/russkit/` (and `en/`) into the requisites checker. H1: «Проверка ИНН,
  ОГРН, СНИЛС, КПП, БИК и счёта онлайн» / "Validate a Russian INN, OGRN, SNILS, KPP, BIK and bank
  account online".
- One labelled field per requisite, each with an `id` anchor (`#inn`, `#kpp`, `#ogrn`, `#snils`,
  `#bank`) and validated independently:
  - INN: `validateInn`. Shows the normalized value and `kind`.
  - KPP: `validateKpp`.
  - OGRN / OGRNIP: one field; `validateOgrnip` for 15 digits, otherwise `validateOgrn`.
  - SNILS: `validateSnils`; `formatSnils` for a valid value.
  - Bank group: BIK `validateBik`, settlement account `validateAccount(account, bik)` and
    correspondent account `validateCorrAccount(account, bik)`.
- Timing (Q10):
  - results update on `input`;
  - errors show only at full length or on blur;
  - the neutral hint before that is «Введите 10 или 12 цифр» and similar.
- Errors:
  - Russian pages show `messages[error]`;
  - English pages show the site-local English text;
  - each error is wired with `aria-invalid` and `aria-describedby`.
- No URL or storage state for any field.
- «Как это работает»:
  - what a control number is;
  - that a correct checksum does not prove the organization exists;
  - plain links to egrul.nalog.ru and the FNS «Прозрачный бизнес» service (Q11).
- Developer block per field (snippet catalogue entries with `since: { npm: '0.1.0', pypi:
  '0.1.0' }`), and a link to the README section listing the other validators (OKPO, documents,
  plates…; Q13).

## Acceptance criteria

- [ ] The README reference values validate:
  - [ ] INN `7707083893`, `500100732259`;
  - [ ] OGRN `1027700132195`, OGRNIP `304500116000157`;
  - [ ] SNILS `112-233-445 95`;
  - [ ] BIK `044525225` with settlement `40702810078000000000` and correspondent
        `30101810400000000225`.
- [ ] One wrong digit in each of these values shows the checksum message.
- [ ] Vitest: view helpers (result → text, OGRN/OGRNIP dispatch by length, error timing).
- [ ] New catalogue entries pass the `site-snippets` CI job.
- [ ] `pnpm site:build && pnpm site:check` pass.
- [ ] Manual check:
  - [ ] keyboard only and a screen reader;
  - [ ] the requisites never appear in the URL, `localStorage` or `sessionStorage`
        (DevTools → Application).
- [ ] All `ci.yml` checks pass.
- [ ] `npm pack --dry-run` is unchanged.
- [ ] No changeset.

Depends on 01.
