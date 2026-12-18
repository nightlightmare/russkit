# Docs site foundation (ru/en) with the amount-in-words page

Replaces the body of #33. Design: `docs/design/promo.md` §A–G, §K, §L (Q1, Q4–Q11, Q15, Q19–Q29,
Q39, Q41–Q48, Q54–Q57). ADR 0024 as amended by ADR 0025. Mirrors llmmend's `site/` setup, with
the differences listed in ADR 0025.

## What to build

- `site/vite.config.mjs`:
  - `base: '/russkit/'`;
  - `root` = the generated `site/.pages`;
  - aliases `russkit/<module>` → `src/<module>/index.ts`;
  - emits `sitemap.xml` (with `xhtml:link` alternates);
  - emits `llms.txt` / `llms-full.txt` copies if they exist at the repo root (slice 08 makes
    them required).
- `site/i18n.mjs`:
  - `LANGS = ['ru', 'en']`, `PAGES` and `STRINGS[lang]`;
  - English error texts keyed by `RequisitesError` codes;
  - the footer's "More from nightlightmare" lines in both languages (texts:
    `docs/design/promo.md` Q38).
- `site/pages.mjs`:
  - one static page per `PAGES × LANGS`: Russian at the base, English under `en/`, same slugs;
  - in `<head>`: `<title>`, description, canonical URL, `hreflang` ru/en plus `x-default` (ru),
    Open Graph, JSON-LD `WebApplication`, `<link rel="describedby" type="text/markdown"
    href="/russkit/llms.txt">`, and the CSP meta (Q45);
  - a header with the brand, a tagline naming the library, the tool tab bar and the
    other-language link;
  - a footer with the repo, npm, PyPI and llms.txt links, the versions from `package.json` and
    `python/pyproject.toml`, and the "More from nightlightmare" lines;
  - a bilingual `404.html`;
  - the verification meta tags from `GOOGLE_SITE_VERIFICATION` / `YANDEX_VERIFICATION`, on the
    Russian root page only, and only if they match `^[A-Za-z0-9_-]+$`;
  - no `robots.txt`, no analytics, no inline executable script.
- `site/src/`: vanilla TS. It contains:
  - shared DOM helpers: labelled fields, `aria-live` results, copy buttons with a status
    region, hash state;
  - `style.css`: system fonts, `prefers-color-scheme`, visible focus, contrast ≥ 4.5:1 in both
    schemes;
  - `snippets.ts`, the typed snippet catalogue: entry = module, TS name, Python name, args and
    options mapping, and `since: { npm, pypi }`;
  - TS and Python renderers (Python options as keyword arguments, ADR 0015);
  - the «Для разработчиков» block component.
- Page `summa-propisyu/` (ru and en):
  - amount, currency, `minor`, `zeroMinor` and `capitalize`;
  - VAT: «НДС не указывать» (→ `amountInWords`), rates 22/20/10/7/5/0, «без НДС» (`rate: null`),
    included/added (→ `amountWithVat`);
  - input kept in the URL hash;
  - «Как это работает» (why strings, not floats; the VAT rounding rule);
  - the developer block.
- The root page `/russkit/` (and `en/`) is a placeholder hub linking the tools until slice 02
  turns it into the requisites checker.
- `scripts/site-snippets.mjs` (`pnpm site:snippets`): writes `site/.snippets.json`. For each
  catalogue entry and 2–3 sample inputs it holds the rendered Python code and the TS result,
  serialized with snake_case keys for result objects.
- `python/scripts/check_site_snippets.py`: executes each Python snippet against `python/src`
  and compares it with the TS result. Exits non-zero with a diff.
- `scripts/check-site.mjs` (`pnpm site:check`), no dependencies. It checks the built
  `site/dist`:
  - every page exists, with one `<h1>`, `lang`, self-canonical, `hreflang` ru/en/x-default,
    title, description and OG tags;
  - every form control is labelled;
  - no off-site `script`, `link` or `img` URLs, and the CSP meta is present;
  - the sitemap lists every page with alternates;
  - `404.html` exists, and the llms copies are byte-identical when present;
  - gzipped JS per page ≤ 30 kB;
  - the `since` gate: no catalogue entry is newer than `package.json` `version` or
    `python/pyproject.toml` `version`.
- `package.json`: scripts `site:dev`, `site:build`, `site:check` and `site:snippets`;
  devDependency `vite`.
- `.gitignore`: `site/dist`, `site/.pages`, `site/.snippets.json`.
- `tsconfig.json` `include` gains `site/src`.
- `.github/workflows/pages.yml`:
  - triggers: push to `main` and `workflow_dispatch`;
  - `build` job: checkout, pnpm, Node 24, `pnpm site:build`, `pnpm site:check`,
    `actions/upload-pages-artifact` from `site/dist`. Passes `GOOGLE_SITE_VERIFICATION` and
    `YANDEX_VERIFICATION` from `vars`;
  - `deploy` job: `actions/deploy-pages` in the `github-pages` environment, with `pages: write`
    and `id-token: write` on that job only;
  - `concurrency: pages`, `cancel-in-progress: false`.
- `.github/workflows/ci.yml`:
  - the `check` job runs `pnpm site:build && pnpm site:check`;
  - a new `site-snippets` job: pnpm, Node 24, `astral-sh/setup-uv`, `pnpm site:snippets`, then
    `uv run --project python --locked python python/scripts/check_site_snippets.py
    site/.snippets.json`.
- README (root): a «Демо: https://nightlightmare.github.io/russkit/» line under the badges.
  This ships in the npm README and rides along with the next release.
- Docs:
  - `docs/spec.md` §5 tree (the `site/` contents) and §10 stage 5 (bilingual site, page list,
    link to `docs/design/promo.md`);
  - `GLOSSARY.md`: a new "site" section (snippet catalogue, `since` gate, developer block).

## Acceptance criteria

- [ ] `pnpm site:build && pnpm site:check` pass locally and in CI. The output has the ru and en
      amount pages, the hub pages, `404.html` and `sitemap.xml`, and no `robots.txt`.
- [ ] The amount page reproduces the README examples, for example `amountWithVat('12200',
      { rate: 22 })` and `amountInWords('1 000 000,00', { minor: 'words' })`.
- [ ] Vitest (`test/site/`):
  - [ ] view helpers;
  - [ ] TS and Python renderers (inline snapshots, escaping of quotes, backslashes and
        Cyrillic);
  - [ ] every catalogue function exists in `src/<module>`;
  - [ ] `ru`/`en` key-tree parity with no empty strings;
  - [ ] English error texts have exactly the keys of `messages`.
- [ ] `site-snippets` CI job passes; a deliberately wrong Python name makes it fail (shown in
      the PR).
- [ ] `since` gate: a test entry with `since.npm` above `package.json` `version` makes
      `site:check` fail.
- [ ] CSP: the built pages load with no CSP violations in the browser console.
- [ ] Manual check, noted in the PR:
  - [ ] Chrome, Firefox and Safari desktop plus one mobile browser;
  - [ ] keyboard only;
  - [ ] VoiceOver or NVDA reads labels, results and the «Скопировано» status;
  - [ ] the dark scheme;
  - [ ] no network requests after load (DevTools Network panel).
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm
      smoke && pnpm check:publish && pnpm size` pass. Coverage `include` stays `src/**`.
- [ ] `npm pack --dry-run` lists the same files as before (`dist/`, README, LICENSE,
      package.json).
- [ ] No changeset (the library does not change). The README line rides along with the next npm
      release.
- [ ] `Needs: maintainer`:
  - [ ] Settings → Pages → Source: "GitHub Actions".
  - [ ] After the first deploy, create the URL-prefix property
        `https://nightlightmare.github.io/russkit/` in Google Search Console and the site in
        Yandex Webmaster (meta-tag method).
  - [ ] Set the repository variables `GOOGLE_SITE_VERIFICATION` and `YANDEX_VERIFICATION` to the
        token values only.
  - [ ] Re-run `pages.yml`, verify, and submit
        `https://nightlightmare.github.io/russkit/sitemap.xml` in both.
  - [ ] Replace issue #33's body with this draft, or close #33 in favour of the new issue.

No dependencies.
