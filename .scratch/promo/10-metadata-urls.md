# Package metadata and repository settings point to the docs site

Design: `docs/design/promo.md` Q51–Q53. ADR 0025.

## What to build

- `python/pyproject.toml` `[project.urls]`:
  - `Homepage = "https://nightlightmare.github.io/russkit/"`;
  - `Documentation = "https://nightlightmare.github.io/russkit/docs/python/"` (new);
  - `Repository`, `Issues` and `Changelog` unchanged.
- `python/CHANGELOG.md` "Unreleased": one line, "Package metadata: Homepage is the docs site;
  new Documentation URL."
- `package.json` `homepage`: `https://nightlightmare.github.io/russkit/`. This reverses stage 2
  Q87; note that in `docs/design/stage-2.md` Q87 with a pointer to promo Q52.
- `docs/spec.md` §2 "GitHub About": the description below.

## Acceptance criteria

- [ ] `cd python && uv build`; the built wheel's `METADATA` has
      `Project-URL: Homepage, https://nightlightmare.github.io/russkit/` and
      `Project-URL: Documentation, https://nightlightmare.github.io/russkit/docs/python/`.
- [ ] Both URLs return 200 (the site from 01 and the docs page from 07 are deployed). Checked by
      hand and noted in the PR.
- [ ] `pnpm check:publish` passes.
- [ ] `npm pack --dry-run` file list is unchanged.
- [ ] All `ci.yml` and `python.yml` checks pass.
- [ ] No changeset and no version bump: both metadata changes ride along with the next npm and
      PyPI releases.
- [ ] `Needs: maintainer` (repository settings, after the site is live). Run:

      gh repo edit nightlightmare/russkit \
        --homepage https://nightlightmare.github.io/russkit/ \
        --description '🇷🇺 Склонение после чисел, сумма прописью с НДС, проверка ИНН/КПП/ОГРН/СНИЛС/БИК/счетов, телефоны +7, склонение ФИО. TypeScript и Python, без зависимостей.' \
        --add-topic russian,russia,typescript,python,validation,inn,ogrn,snils,kpp,bik,requisites,checksum,number-to-words,amount-in-words,pluralize,declension,russian-language,phone-number,vin,zero-dependency

      This is 20 topics, the GitHub maximum. Check with
      `gh repo view nightlightmare/russkit --json homepageUrl,description,repositoryTopics`.

Depends on 01 and 07 (the URLs must exist).
