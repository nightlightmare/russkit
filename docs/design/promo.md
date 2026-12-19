# Promotion prep design pass: docs site, llms.txt, Context7, cross-links, metadata

Date: 2026-12-18. Scope: the repo-side preparation for promoting russkit, from the portfolio
research `nightlightmare/packages-portfolio` `docs/research/promotion.md` (2026-12-15; §0, §1.10–1.13,
§3 "russkit", §5 "Repo prep" and "russkit"). The launch itself is out of scope: Habr articles,
Telegram messages, Stack Overflow answers, awesome-list PRs and every other launch text are
written by the maintainer by hand. Habr bans AI-written posts, so no slice drafts them.

The maintainer pre-approved every recommended answer. Where a recommendation would have broken a
library principle of `docs/spec.md` or an ADR, the compliant option was adopted instead, and the
entry says so (**Principle override**). This pass builds on ADR 0024 (demo site) and on the
stage 2 design log `docs/design/stage-2.md` §Q (Q83–Q90). Open issue #33 is that earlier demo
slice; slice 01 here replaces its body.

The principles checked against are the same as in `docs/design/stage-2.md`. The ones this pass
touches:

- **P1 zero dependencies**: the library has no runtime dependencies. Site and build tools may be
  devDependencies only.
- **P2 size budgets** (ADR 0002): measured on `dist/`. This pass changes no library code, so no
  budget moves.
- **P4 codes, not texts**: validators return error codes; `messages` holds the Russian texts.
- **P6 parity**: TypeScript and Python behave the same (ADR 0013–0015).
- **Package boundaries** (ADR 0013): npm ships `dist` only (plus README, LICENSE and
  package.json, which npm always includes); the wheel ships `src/russkit`, README, LICENSE and
  pyproject.
- **ADR 0024 privacy**: requisites are never put in the URL, and nothing is sent anywhere.

Baseline on 2026-12-18:

- npm `russkit@0.2.0` and PyPI `russkit 0.2.0` are released.
- `main` additionally has unreleased features: OMS policy, bank card, KIO, documents, VIN,
  `innInfo`/`ogrnInfo`/`kppInfo`, the KPP `00` fix and `russkit/names`. These are recorded in
  `.changeset/*.md` and in `python/CHANGELOG.md` "Unreleased".
- There is no `site/`, no `llms.txt` and no `context7.json`.
- The repository has no homepage and no topics. Its About text is the English npm description
  without names declension.
- `python/pyproject.toml` already has `Homepage` (the python README on GitHub), `Repository`,
  `Issues` and `Changelog`, but no `Documentation`.

Each entry has **Q** (the question), **Options**, **A** (the adopted answer) and **Why** (one
line).

## A. Scope and release gating

**1. Q:** The required demo includes OMS, card, VIN and name declension, which are unreleased.
How does the site avoid telling visitors to `npm i russkit` for a function the registry version
does not have?
Options:

- (a) Build the site from `main` and show everything.
- (b) Build the site against the published npm package.
- (c) Build from `src/` (ADR 0024). Every tool on the site declares the release that introduced
  it on each registry, and a check fails if that is newer than the current `package.json` /
  `pyproject.toml` version.

**A:** (c). Each entry of the snippet catalogue (Q24) has `since: { npm: '0.2.0', pypi: '0.2.0' }`.
The site check (Q43) fails when `since.npm > package.json version` or
`since.pypi > python/pyproject.toml version`. Both version fields only move in release commits:
the changesets "Version packages" PR and `uv version` before a `py-v*` tag (ADR 0016). So the
check needs no network.

- The released subset ships first: requisites v0.1, amount in words with VAT, plurals, phones.
- OMS, card, VIN, the info functions and names come in slices 03 and 06, after the next release.
  The pending changesets are all minor, so that release is npm 0.3.0, and the Python
  "Unreleased" section becomes 0.3.0.
- `Needs: maintainer`: release npm 0.3.0 (merge the "Version packages" PR) and PyPI 0.3.0 (tag
  `py-v0.3.0`) before slices 03 and 06 can merge.

**Why:** a demo whose install line fails is the first thing a commenter points out (research
§0), and option (b) would put a second copy of the code in the repo.

**2. Q:** Does this pass touch release state?
**A:** No.

- No changesets: site, docs, llms and CI changes do not change the library.
- Three edits do ship inside published packages and ride along with the next release, with no
  version bump of their own:
  - the README changes (npm always packs `README.md`);
  - `python/README.md` (the PyPI long description);
  - the metadata URLs (slice 10).
- npm `files` gains `llms.txt` and `llms-full.txt` (Q35); that is also a ride-along.
- The Python metadata change gets one line under `python/CHANGELOG.md` "Unreleased", because
  that changelog is hand-written (ADR 0013). This is a changelog line, not a release.

**Why:** the maintainer asked for no release-state changes.

**3. Q:** Is a comparison page in scope?
**A:** No. §R records python-stdnum's Russian coverage as input for the maintainer's own text.
**Why:** maintainer's instruction; comparison text is launch content.

## B. Site: stack, structure and URLs

**4. Q:** Site stack.
Options:

- (a) A docs framework (VitePress, Astro, Docusaurus).
- (b) Keep ADR 0024: vanilla TypeScript with Vite, static pages generated by `site/pages.mjs`,
  and `russkit/<module>` aliased to `src/<module>/index.ts`.

**A:** (b). The new parts are the docs pages (Q30), which reuse the same generator plus one
Markdown renderer.

**Why:** mirrors llmmend's proven setup (`site/pages.mjs`, `site/vite.config.mjs`). A framework
would add a large dependency tree and a second build system for a dozen pages.

**5. Q:** Markdown renderer for the docs pages.
Options:

- (a) Write our own.
- (b) `marked` as a devDependency, run at build time only.
- (c) `markdown-it` with plugins.

**A:** (b). It runs in `pages.mjs` at build time, and no Markdown code reaches the browser.
Heading ids are generated by our own slug function, so that anchors match GitHub's (Q31).
**Why:** a well-known renderer with no dependencies of its own. Writing our own would mean
maintaining a parser; P1 is about runtime dependencies of the library, and this is neither.

**6. Q:** Which pages exist, and at which URLs?
Options:

- (a) One page per requisite, for search intents like «проверить СНИЛС онлайн».
- (b) One page per tool group, keeping the ADR 0024 URLs.
- (c) A single page.

**A:** (b), Russian at the base and English under `en/`, with the same slugs in both languages:

| Page                    | Russian URL (under `https://nightlightmare.github.io/russkit/`) | English URL                  |
| ----------------------- | --------------------------------------------------------------- | ---------------------------- |
| Requisites checker      | `` (root)                                                       | `en/`                        |
| Amount in words (+ VAT) | `summa-propisyu/`                                               | `en/summa-propisyu/`         |
| Plurals after numbers   | `sklonenie-posle-chisel/`                                       | `en/sklonenie-posle-chisel/` |
| Phone formatting        | `telefon/`                                                      | `en/telefon/`                |
| Full-name declension    | `sklonenie-fio/`                                                | `en/sklonenie-fio/`          |
| Docs (TypeScript)       | `docs/`                                                         | `en/docs/`                   |
| Docs (Python)           | `docs/python/`                                                  | `en/docs/python/`            |

- Each requisite gets an `id` anchor on the requisites page (`#inn`, `#snils`…).
- A `404.html` at the base serves both languages.

**Why:** ADR 0024 already uses these URLs, so they stay stable. Per-requisite pages would mean
many thin pages, and anchors cover in-page links. Identical slugs make `hreflang` pairs trivial,
as llmmend's `pagePath(lang, tab)` does.

**7. Q:** Which language sits at the root?
Options: (a) English at the root (as llmmend); (b) Russian at the root.
**A:** (b). `x-default` points to the Russian page.
**Why:** the research (§3) expects mostly Russian-speaking visitors, from queries such as
«проверить ИНН онлайн» and «сумма прописью онлайн».

**8. Q:** Navigation.
**A:**

- A header with the brand, a tab bar of the five tools plus «Документация», and a language link
  to the same page in the other language (`hreflang`, `lang`).
- llmmend's theme menu is not ported. The site follows `prefers-color-scheme`, so it needs no
  storage and no inline script.

**Why:** fewer moving parts, and no `localStorage` on a page that handles personal data.

## C. Audience: accountants and developers

**9. Q:** The research expects mostly accountants on these pages. How does a page serve them
without hiding the developer path?
Options:

- (a) Separate pages for each audience.
- (b) Tool first, with the developer block always visible below the tool.
- (c) The developer block collapsed in `<details>`.

**A:** (b). Every page has this order:

1. H1 in the words of the search query: «Проверка ИНН, ОГРН, СНИЛС, КПП, БИК и счёта онлайн».
2. A one-line lead.
3. The tool. Plain labels, a clear result (✓ «Верно» / ✗ with the `messages` text), and a
   «Скопировать» button on every result.
4. «Как это работает». A short explanation of the check (what a control number is, why a
   correct number may still not exist) and links to official services for existence checks
   (Q11).
5. «Для разработчиков» (Q22). Always visible, with its own H2, so it shows in the outline and
   in search snippets.

The header tagline names the library («russkit — библиотека для TypeScript и Python»), so a
developer sees on the first screen that this is a library.

**Why:** the accountant's answer comes first; the developer path is one scroll down and never
hidden. A collapsed block is easy to miss, and search engines give less weight to hidden text.

**10. Q:** Live validation timing.
**A:**

- Results update on `input`.
- An error is shown only once the field has its full length or loses focus. Before that the
  status is neutral («Введите 10 или 12 цифр»). Every length a field accepts counts as full
  (INN 10 and 12, OGRN 13 and OGRNIP 15), as does anything longer (ADR 0025, slice 02 notes).
- Valid input shows the normalized value and the derived information.

**Why:** a red error at the first keystroke is noise, especially for people pasting numbers
from documents.

**11. Q:** Does the page say what a checksum check cannot tell?
**A:** Yes, in «Как это работает»: «Проверка контрольного числа ловит опечатки, но не
подтверждает, что организация существует». It links to the official FNS services
(egrul.nalog.ru for INN/OGRN, the FNS «Прозрачный бизнес» service).
The links are plain `<a>`, with no tracking parameters.
**Why:** accountants act on the result; a false sense of verification is a real harm.

## D. Tools on each page

**12. Q:** Requisites page fields.
**A:** One labelled field per requisite, each validated independently.

- INN: `validateInn` plus `innInfo` (kind, region name through `regionName`, tax office,
  foreign).
- KPP: `validateKpp` plus `kppInfo`.
- OGRN / OGRNIP: one field. 15 digits runs `validateOgrnip`, anything else runs
  `validateOgrn`; `ogrnInfo` shows the kind, the year and the region.
- SNILS: `validateSnils` plus `formatSnils`.
- Bank group: BIK (`validateBik`), settlement account (`validateAccount(account, bik)`) and
  correspondent account (`validateCorrAccount(account, bik)`).
- OMS policy: `validateOmsPolicy`.
- Bank card: `validateCard`.
- VIN: `validateVin`, with a «Проверить контрольный знак (VIN для Северной Америки)» checkbox
  for `checkDigit`.

The info functions, OMS, card and VIN are released-gated (Q1, slice 03).

**Why:** this is the list the maintainer gave. Separate fields avoid guessing the type from the
length: 9 digits could be a KPP or a BIK, and 16 digits an OMS policy or a card.

**13. Q:** Other requisites the library supports (OKPO, OKATO, OKTMO, passport, driver's
licence, STS, PTS, plates, KIO)?
**A:** Not in this pass. The page's developer block links to the README section that lists
them.
**Why:** scope. They are format checks with little search demand, and they can be added later
as catalogue entries.

**14. Q:** Bank card input: a privacy concern?
**A:**

- The card field has `autocomplete="off"` and `inputmode="numeric"`.
- A note under it: «Номер не покидает браузер; для проверки достаточно тестового номера».
- No URL or storage state, as for all requisites.

**Why:** people may paste real card numbers; the page must not make that worse.

**15. Q:** Amount page controls.
**A:**

- Amount (text, so `1 234,56` works).
- Currency: the built-in `currencies`.
- Kopecks: `minor` `digits` / `words` / `none`.
- `zeroMinor` and `capitalize` checkboxes.
- VAT: none / `rate` 22, 20, 10, 7, 5, 0 or «без НДС» (`null`), plus included / added.

With VAT set, the page calls `amountWithVat`; otherwise `amountInWords`. Input stays in the URL
hash (ADR 0024) so a result can be shared.

**Why:** these are exactly the options of the two functions; the hash is safe for amounts.

**16. Q:** Plurals page.
**A:**

- Number input and three form inputs (`one`, `few`, `many`), with presets from `units`.
- Output: `pluralize` with and without `format: true`, and `plural` (the word only).
- Hash state, as for amounts.

**Why:** shows the 11–14 and fraction rules in two seconds.

**17. Q:** Phone page.
**A:**

- A parse field showing the `parsePhone` result, the four `formatPhone` styles, the type and
  the country, and `phoneRegion` with `regionName` for landlines.
- A separate as-you-type field using `formatAsYouType`.
- No URL or storage state.

**Why:** ADR 0024's page, plus the released `phoneRegion`. A phone number is personal data.

**18. Q:** Names page.
**A:**

- Inputs: last name, first name, middle name, and gender (auto / male / female).
- Output: a table of all six cases from `declineName`, plus the detected gender from
  `detectGender` when the gender is auto.
- A note on the heuristic nature of the rules, taken from the README.
- No URL or storage state.

Released-gated (slice 06).

**Why:** names are personal data; the table answers «как просклонять ФИО» in one view.

**19. Q:** Is VAT rate 22 % the default?
**A:** No default rate. The VAT selector starts at «НДС не указывать», which calls
`amountInWords`. The rates and «без НДС» (`rate: null`) are explicit choices, because
`amountWithVat` has no default rate (spec §4.2).
**Why:** the library deliberately makes the rate explicit; the demo should not imply a default.

**20. Q:** Error texts on the English pages.
Options:

- (a) Add English `messages` to the library.
- (b) A site-local English map from error code to text.

**A:** (b), in `site/i18n.mjs`. A test asserts that its keys equal the keys of `messages`.
Results that are Russian text by nature (amount in words, declined names) stay Russian, with an
English note explaining them.
**Why:** P4 and P2. Library `messages` are Russian by design, and English texts would grow the
frozen `./requisites` typical import.

**21. Q:** Can the tools run without JavaScript?
**A:** No: the tools need JS. Everything else is in the static HTML: the descriptions,
«Как это работает» and the developer block with an example call.
**Why:** that content is what search engines and no-JS readers need; a server is not available
on Pages.

## E. "Use it in your code" blocks

**22. Q:** What does the developer block contain?
**A:** Under the «Для разработчиков» H2:

- the install lines `npm i russkit` and `pip install russkit`;
- the matching call in TypeScript and in Python, shown one after the other (stacked on narrow
  screens), each with a «Скопировать» button;
- a link to the docs section.

**Why:** both languages are always visible, so there is no tab widget to make accessible.

**23. Q:** Does the snippet use the visitor's current input?
**A:** Yes.

- It is rendered client-side from the current values: `validateInn('7707083893')` /
  `validate_inn("7707083893")`.
- Strings are escaped with `JSON.stringify` for TS and a Python string-literal escaper.
- The static HTML holds the snippet for the default example value.

**Why:** "the matching call" is the most copyable form. It stays on the page, so no data leaves
the browser.

**24. Q:** Where do snippets come from, and how are they kept correct in both languages?
Options:

- (a) Hand-written strings per page.
- (b) A typed catalogue `site/src/snippets.ts`. One entry per tool holds the module, the TS
  function, the Python function, the arguments and options, and `since`. Two renderers turn an
  entry into TS and Python code, with keyword arguments for Python options per ADR 0015.

**A:** (b). It is checked three ways:

1. A Vitest test (`test/site/snippets.test.ts`) imports every catalogue entry's function from
   `src/<module>` and fails if it is missing. It also compares the rendered TS for sample
   inputs against inline snapshots.
2. `pnpm site:snippets` writes `site/.snippets.json`: each entry rendered as Python code for
   2–3 sample inputs, with the result computed by the TS function and serialized.
3. `python/scripts/check_site_snippets.py` executes each Python snippet against `python/src` and
   compares the result with the TS result. Dataclass results are compared field by field with
   snake_case keys.

It runs in a CI job (Q42).

**Why:** a wrong Python call on the demo page breaks P6 publicly. Running the code is the only
real proof, and the shared-fixtures approach of ADR 0014 already proves the functions agree.

**25. Q:** Do snippets show pinned versions?
**A:** No: `npm i russkit` and `pip install russkit`. The footer shows the current versions,
read from `package.json` and `pyproject.toml` at build time.
**Why:** pinned install lines go stale; the `since` gate (Q1) already guarantees availability.

## F. Languages

**26. Q:** How are UI strings organized?
**A:** `site/i18n.mjs` exports `LANGS = ['ru', 'en']`, `PAGES`, and `STRINGS[lang]` (titles,
descriptions, H1s, labels, error texts for English, notes). A Vitest test checks two things:

- both languages have the same key tree;
- no string is empty.

Each page embeds only its own language as JSON, as in llmmend.

**Why:** one source per language, with a missing translation caught in CI.

**27. Q:** What are the English page titles?
**A:** They are written for English search intent:

- "Validate a Russian INN, OGRN, SNILS, KPP, BIK and bank account online"
- "Russian amount in words (summa propisyu) with VAT"
- "Russian plural forms after numbers"
- "Format Russian +7 phone numbers"
- "Decline a Russian full name by case"

**Why:** the English audience is developers integrating Russian requirements; transliterated
terms help them find the page.

**28. Q:** README languages for the cross-links (Q38).
**A:** As each README: the Russian body gets the Russian section, and the English section at
the end gets the English lines.
**Why:** CLAUDE.md "Language" exception for `README.md` and `python/README.md`.

## G. Accessibility

**29. Q:** What is the accessibility bar?
**A:** WCAG 2.2 AA:

- Every input has a `<label>`. Errors are linked with `aria-describedby`, plus `aria-invalid`.
- Results are in `aria-live="polite"` regions.
- One H1 per page, and a logical heading order.
- `lang` on `<html>` and on the language link.
- Visible focus styles. Colour is never the only signal (✓/✗ plus text).
- Contrast ≥ 4.5:1 in both colour schemes. `prefers-reduced-motion` is respected (no
  animations by default).
- Copy buttons have text labels and announce «Скопировано» through a status region.
- Tap targets are ≥ 24×24 CSS px.

Checked by `site:check` (static rules, Q43) and by hand in the PR: keyboard only, plus one screen
reader (VoiceOver or NVDA).
**Why:** accountants include older users and screen-reader users. The static rules catch
regressions cheaply, and the stage 2 design (Q89) rejected browser automation.

## H. Docs pages

**30. Q:** What are the docs pages?
Options:

- (a) Only link to the GitHub READMEs.
- (b) Render the READMEs at build time into `docs/` and `docs/python/`.
- (c) Write a new English API reference `docs/api.md` and render that.

**A:** (b).

- `/russkit/docs/` renders `README.md`, and `/russkit/docs/python/` renders `python/README.md`,
  both Russian.
- The English docs pages render the "English" section of each README, with a link to the full
  Russian reference that notes the code is identical.
- Badges and the python «Для мейнтейнеров» section are dropped.
- Relative links (`./python/README.md`, `./LICENSE`) are rewritten to site or GitHub URLs.

**Why:** one source of truth (the READMEs are already doctested on the Python side). A separate
English reference would be a second document to keep in sync; it can come later if English
users ask.

**31. Q:** Heading anchors.
**A:** The docs pages use GitHub's slug rule, Unicode-aware: lower-case, drop everything except
`\p{L}`, `\p{N}`, `-`, `_` and spaces, then spaces become `-` (`## Сумма прописью` →
`#сумма-прописью`).

- One function, `scripts/slug.mjs` (slice 08), is shared by `scripts/llms.mjs` and the site's
  docs pages.
- llmmend's `anchor()` uses ASCII-only `\w` and would drop Cyrillic, so it must not be copied
  as is.

**Why:** the same anchors on GitHub and on the site, and in llms.txt links.

**32. Q:** Hosting maintainer-written articles (the research's canonical-URL plan, §1.4)?
**A:** The docs pipeline also renders `site/articles/<lang>/<slug>.md` to
`/russkit/[en/]articles/<slug>/`, adding each to the sitemap. It needs front matter: `title`,
`description`, `date`, and optionally `translation` (the slug in the other language). An
`articles/` index page lists them, and the slice ships no article.
**Why:** the research publishes canonical versions on the docs site; the infrastructure is code,
the articles are the maintainer's.

## I. llms.txt and llms-full.txt

**33. Q:** Source of the files.
Options:

- (a) A hand-written file.
- (b) Generated from the READMEs by `scripts/llms.mjs`, with a `--check` mode, as llmmend
  generates from `docs/api.md`.

**A:** (b).

`llms.txt` follows llmstxt.org. It is written in English:

- H1 `# russkit`.
- A blockquote with the summary: package.json `description` plus "TypeScript (npm) and Python
  (PyPI) with the same behaviour".
- A short paragraph:
  - install commands;
  - subpath vs. module imports;
  - "validators never throw; check `.valid`";
  - "pass money as strings or minor units".
- One H2 per module (`russkit/plural`, `russkit/words`, `russkit/requisites`, `russkit/phone`,
  `russkit/regions`, `russkit/names`).
- Under each module H2:
  - a TypeScript link and a Python link to the matching README heading (GitHub URLs, anchors per
    Q31);
  - notes listing the public names used in that section's code. TS names are cross-checked
    against `src/<module>/index.ts` exports; Python names against the module's `__all__`, read
    as text.
- `## Optional` holds `llms-full.txt`, the changelogs and the site.

`llms-full.txt` is `README.md` followed by `python/README.md`, without badges and the
maintainer section, under the headings `# russkit (TypeScript, npm)` and
`# russkit (Python, PyPI)`.

**Why:** generated files cannot drift. The notes are built from exports, so a renamed function
fails the check. Russian prose in llms-full.txt is fine for assistants, and it is the only full
reference there is.

**34. Q:** Do llms.txt links point at GitHub or at the site?
**A:** GitHub (`https://github.com/nightlightmare/russkit/blob/main/README.md#…`), with the site
listed under Optional.
**Why:** the file also ships in the npm package and the repo, where it must work even if Pages
is down; this matches llmmend.

**35. Q:** Where are the files served?
**A:**

- At the repo root, checked in.
- In the npm package: `files: ["dist", "llms.txt", "llms-full.txt"]`, as llmmend does.
- On the site, at `/russkit/llms.txt` and `/russkit/llms-full.txt`, emitted by the Vite config.
- Not in the wheel or sdist.

**Why:** assistants find the files in `node_modules`. Adding them does not touch `dist/`, so
size budgets are unaffected. The wheel layout (ADR 0013) has no place for root files, and PyPI
users get the same content through the site.

**36. Q:** `.md` page alternates and `rel="describedby"` from the llmstxt proposal?
**A:**

- Each page `<head>` gets `<link rel="describedby" type="text/markdown" href="/russkit/llms.txt">`.
  This is cheap.
- There are no per-page `.md` copies.

**Why:** the docs pages are already Markdown sources on GitHub; duplicating them buys nothing
proven (the research marks llms.txt impact as unverified).

**37. Q:** How does CI keep them fresh?
**A:**

- `pnpm check:docs` (`node scripts/llms.mjs --check`) runs in `ci.yml` `check`. `ci.yml` has no
  path filter, so a `python/README.md` edit triggers it too.
- The site check (Q43) asserts that the built site has byte-identical copies.

**Why:** the same guard as llmmend.

## J. Cross-links ("More from nightlightmare")

**38. Q:** Where does the section go in the READMEs?
**A:**

- In both `README.md` and `python/README.md`, an H2 «Другие библиотеки nightlightmare» goes
  right before «Лицензия», with three Russian lines (llmmend, promisepilot, frontstash; its own
  line omitted).
- An English "More from nightlightmare" paragraph with the three English lines goes at the end
  of the "English" section.
- Links are absolute GitHub URLs, because npm and PyPI render the README away from GitHub.

The Russian lines are:

- **llmmend** — починка JSON и разбор стримов от любого LLM-провайдера (TypeScript и Python)
- **promisepilot** — повторы, лимитер, debounce, circuit breaker и fetch; AbortSignal-first, без
  зависимостей
- **frontstash** — типизированное хранилище в браузере, экспорт CSV и XLSX, который правильно
  открывается в Excel, скачивание файлов

**Why:** "near the end" per the shared design, and both README languages per CLAUDE.md.

**39. Q:** Site footer.
**A:** The same three lines in the page's language, from `site/i18n.mjs`. The footer also links
the repository, npm, PyPI and llms.txt, and shows the versions.
**Why:** shared design.

**40. Q:** README first screen (research §5: problem line, a 5–10-line example, difference).
**A:** Checked:

- The README has the problem line, the install command and the module table, but no code
  example in the first screen.
- Add a 6-line example right after `npm i russkit`, before the table: `pluralize`,
  `amountInWords`, `validateInn`, `formatPhone` and `declineName`. The Python README gets the
  same with `pip install russkit`.
- Add a «Демо и документация: https://nightlightmare.github.io/russkit/» line under the
  badges, once the site is live.
- The "difference" is already in the first line («TypeScript, без зависимостей…»). No
  competitor is named here (Q3).

**Why:** Sitnik's three points, as the research recommends; the Python README examples remain
doctests.

## K. Deployment, CI and freshness

**41. Q:** Deployment.
**A:** As ADR 0024 and llmmend:

- `.github/workflows/pages.yml` runs on push to `main` and on `workflow_dispatch`.
- `build` job: `pnpm site:build && pnpm site:check`, then `actions/upload-pages-artifact`
  from `site/dist`.
- `deploy` job: `actions/deploy-pages` in the `github-pages` environment. `pages: write` and
  `id-token: write` are on that job only.
- `concurrency: pages`, with `cancel-in-progress: false`.
- `Needs: maintainer`: Settings → Pages → Source: "GitHub Actions".

**Why:** proven setup; least-privilege permissions.

**42. Q:** CI on pull requests.
**A:**

- `ci.yml` `check` job adds `pnpm check:docs`, `pnpm site:build` and `pnpm site:check`.
- A new `site-snippets` job:
  1. checkout, pnpm, Node 24, `astral-sh/setup-uv`;
  2. `pnpm site:snippets`;
  3. `uv run --project python --locked python python/scripts/check_site_snippets.py
     site/.snippets.json`.
- The Python job's path filter is untouched; `ci.yml` runs on every PR.

**Why:** a broken site, stale llms files or a wrong Python snippet fail the PR, not the deploy.

**43. Q:** What does `site:check` verify on the built output?
**A:** `scripts/check-site.mjs`, no dependencies, checks:

- Every page in `PAGES × LANGS` exists.
- Each page has one `<h1>`, `lang`, a canonical URL equal to its own URL, `hreflang` for both
  languages plus `x-default` (ru), a non-empty title and description, and Open Graph tags.
- Every `<input>`, `<select>` and `<textarea>` has a matching `<label for>` or a wrapping
  `<label>`.
- No `<script src>`, `<link href>` or `<img src>` points off-site.
- The CSP meta tag is present.
- `sitemap.xml` lists every page with its alternates.
- `llms.txt` and `llms-full.txt` are byte-identical to the repo root files.
- `404.html` exists.
- The total gzipped JS per page is ≤ 30 kB.
- The `since` gate (Q1) passes.

**Why:** cheap static guarantees for SEO, accessibility, privacy and release gating.

**44. Q:** Is the site checked on a schedule, so it never goes stale?
**A:** No schedule. The site is rebuilt on every push to `main`, so it always runs the current
code within the `since` gate. Versions in the footer come from the manifests at build time.
**Why:** nothing on the site depends on external data.

## L. Privacy and search engines

**45. Q:** Analytics?
Options:

- (a) Keep ADR 0024's optional GoatCounter.
- (b) No analytics or tracking scripts at all.

**A:** (b). This removes the `GOATCOUNTER` variable from ADR 0024's design.

- A strict CSP meta tag: `default-src 'self'; script-src 'self'; style-src 'self';
  img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'`.
- The JSON strings block and JSON-LD are non-executing `<script type="application/…">` blocks,
  which CSP does not block.

**Why:** the research gives no reason for a counter (§4 measures through GitHub referrers and
Search Console). `connect-src 'none'` makes "nothing is sent anywhere" enforceable by the
browser. Recorded in ADR 0025.

**46. Q:** Search engine verification.
Options:

- (a) Google Search Console only.
- (b) Google Search Console and Yandex Webmaster.

The verification methods are an HTML file or a meta tag (DNS is impossible on `github.io`).
**A:** (b), with meta tags on the Russian root page only:

- `google-site-verification` from the repository variable `GOOGLE_SITE_VERIFICATION`;
- `yandex-verification` from `YANDEX_VERIFICATION`.

Both are accepted only if they match `^[A-Za-z0-9_-]+$`; otherwise they are omitted. These are
verification tokens, not tracking (no Yandex Metrica).

`Needs: maintainer`:

- Create the URL-prefix property `https://nightlightmare.github.io/russkit/` in Google Search
  Console and the site in Yandex Webmaster.
- Set both repository variables to the token values only, not the whole tag.
- Re-run `pages.yml`, verify, then submit `https://nightlightmare.github.io/russkit/sitemap.xml`
  in both.

**Why:** Yandex is the main search engine for the Russian queries the research targets (§3);
the research only names Google, but the reasoning applies equally. This is a judgment call,
flagged for the maintainer.

**47. Q:** robots.txt.
**A:** Not emitted (this changes ADR 0024). RFC 9309 reads robots.txt only from the host root
(`nightlightmare.github.io/robots.txt`), which this project site does not control, so
`/russkit/robots.txt` is ignored. The sitemap is submitted directly (Q46).
**Why:** a file that does nothing misleads future maintainers. Recorded in ADR 0025.

**48. Q:** Structured data.
**A:**

- Each tool page has JSON-LD `WebApplication`: name, `applicationCategory: "BusinessApplication"`,
  `operatingSystem: "Any (runs in the browser)"`, a free offer and `inLanguage`.
- Docs pages have `TechArticle`.

**Why:** the same as llmmend; it costs a few lines.

## M. Context7

**49. Q:** Claim with `context7.json` or with the Context7 GitHub App?
**A:** `context7.json` at the repo root, as the research checklist asks for all four repos.
Context7's claiming page (checked 2026-12-18) documents exactly two fields:

- `url`: the library's Context7 URL, `https://context7.com/nightlightmare/russkit`, which must
  match exactly;
- `public_key`: the `pk_…` key from the claim modal.

The older fields (`projectTitle`, `folders`, `excludeFolders`, `rules`…) are now edited in the
Context7 web UI, not in the file.
**Why:** a committed, reviewable claim, the same across the four repos; the key can only come
from the maintainer's claim modal.

**50. Q:** What are the Context7 UI settings (proposed values for the maintainer)?
**A:**

- Project Title: `russkit`.
- Description: "Russian dev toolkit for TypeScript and Python: plural forms, amounts in words
  (сумма прописью) with VAT, INN/KPP/OGRN/SNILS/BIK/account validation, +7 phones, full-name
  declension. Zero dependencies."
- Folders to Exclude: `fixtures`, `test`, `python/tests`, `scripts`, `docs/design`,
  `.changeset`, `.github`, `site`.
- Files to Exclude: `CHANGELOG.md`, `pnpm-lock.yaml`, `uv.lock`.
- Custom Rules:
  1. "Import from subpaths: `russkit/requisites`, `russkit/words`, `russkit/plural`,
     `russkit/phone`, `russkit/names`, `russkit/regions`; Python: `from russkit.requisites
     import validate_inn`."
  2. "Validators never throw; check `result.valid` and map `result.error` with `messages`."
  3. "Pass money as a string or as minor units (`amountInWordsFromMinor`), never a float."
  4. "`amountWithVat` requires `rate`; `null` means «без НДС»."
  5. "`declineName` takes `{ last, first, middle }`, not a single string."
  6. "Python names are snake_case versions of the TypeScript names; results are frozen
     dataclasses."

**Why:** the READMEs, ADRs and spec carry the API; tests and data would add noise to the index.
The rules restate the pitfalls the README warns about.

## N. Package metadata and repository settings

**51. Q:** PyPI `project_urls`.
**A:**

- `Homepage` = `https://nightlightmare.github.io/russkit/`
- `Documentation` = `https://nightlightmare.github.io/russkit/docs/python/`
- `Repository`, `Issues` and `Changelog` are kept as they are.

The keys are well-known names per the PyPA spec (`homepage`, `documentation`, `repository`,
`issues`, `changelog`, normalized case-insensitively). The change rides along with the next PyPI
release.
**Why:** `Documentation` is missing, and the site is now the better homepage.

**52. Q:** npm `homepage`.
**A:** Change it from `…#readme` to `https://nightlightmare.github.io/russkit/`. This reverses
stage 2 Q87, which kept the README because the site was then a three-tool demo. It rides along
with the next npm release; no changeset.
**Why:** npm already renders the README, so a homepage link to the same README adds nothing,
while the site now holds the demo and the docs.

**53. Q:** Repository homepage, description and topics (`Needs: maintainer`).
**A:**

- Website: `https://nightlightmare.github.io/russkit/`.
- Description, in Russian per spec §2, updated for the stage 2 modules and the Python port:
  `🇷🇺 Склонение после чисел, сумма прописью с НДС, проверка ИНН/КПП/ОГРН/СНИЛС/БИК/счетов, телефоны +7, склонение ФИО. TypeScript и Python, без зависимостей.`
- Topics (20, the GitHub maximum; ASCII lower-case with hyphens):
  `russian`, `russia`, `typescript`, `python`, `validation`, `inn`, `ogrn`, `snils`, `kpp`,
  `bik`, `requisites`, `checksum`, `number-to-words`, `amount-in-words`, `pluralize`,
  `declension`, `russian-language`, `phone-number`, `vin`, `zero-dependency`.

Command:
`gh repo edit nightlightmare/russkit --homepage https://nightlightmare.github.io/russkit/ --description '…' --add-topic russian,russia,…`.
Set them after the site is live.
**Why:** the research names missing homepage and topics as a gap blocking promotion (§0), and
llmmend's topics follow the same pattern.

## O. Package boundaries and budgets

**54. Q:** What must stay out of the packages?
**A:**

- npm: `site/`, `site/dist`, `site/.pages`, `site/.snippets.json`, `context7.json`, `scripts/`
  and `python/` stay out. `files` stays an allow-list: `dist` plus the two llms files.
- The wheel and sdist stay as in ADR 0013. `python/scripts/check_site_snippets.py` sits outside
  `src/` and is not in the wheel.
- `.gitignore` adds `site/dist`, `site/.pages` and `site/.snippets.json`.
- `pnpm check:publish` (publint) still runs; the site check confirms nothing else moved.

Each slice's acceptance criteria include `npm pack --dry-run` output, matching the expected file
list.
**Why:** ADR 0013 boundaries.

**55. Q:** Size budgets.
**A:** Unchanged. No slice edits `src/`. The site has its own JS ceiling (Q43), separate from
size-limit.
**Why:** P2.

**56. Q:** Typecheck and lint of `site/`.
**A:**

- `tsconfig.json` `include` gains `site/src` (DOM lib is already on).
- `oxlint` and `oxfmt` already run on the whole repo.
- The site TS is not in coverage `include` (stays `src/**`).
- `test/site/*.test.ts` runs in `pnpm test`.

**Why:** one toolchain; coverage thresholds stay about the library.

## P. Test strategy (summary)

**57. Q:** What tests does each slice add?
**A:**

- Vitest (`test/site/`):
  - pure view helpers (result → text);
  - the snippet renderers and catalogue existence;
  - the i18n key parity, and English error texts equal to the `messages` keys;
  - `slug` (Cyrillic, punctuation, duplicates);
  - the Markdown link rewriting.
- `scripts/llms.mjs --check`.
- `scripts/check-site.mjs` on the built site.
- The Python snippet runner.
- Manual, noted in the PR: Chrome, Firefox and Safari on desktop and one mobile browser;
  keyboard only; one screen reader.
- No Playwright and no visual regression tests.

**Why:** every check runs offline in seconds. Browser automation was rejected in the stage 2
design (Q89), and nothing here changes that trade-off.

## Q. Documentation updates

**58. Q:** Which docs change?
**A:**

- `docs/spec.md` §5 tree: `site/` notes, llms files, `context7.json`.
- `docs/spec.md` §10 stage 5: bilingual site, pages list, link to this log.
- `docs/adr/0024-demo-site.md` gets "Amended by ADR 0025".
- New ADRs:
  - 0025: bilingual site, page set, no analytics, no robots.txt, search verification, `since`
    gating.
  - 0026: llms files and Context7, including shipping llms files in npm.
- `GLOSSARY.md` gains a "site" section: snippet catalogue, `since` gate, developer block.

**Why:** the existing definition of done (issue template, stage 2 Q82).

## R. Record: what python-stdnum covers (input for the maintainer's own text)

**59. Q:** Which Russian requisites does `python-stdnum` cover?

**A:** Checked on 2026-12-18 against python-stdnum 2.2 (released 2026-01-04; `master` tree
`stdnum/ru/` via the GitHub API, and the PyPI "Available formats" list).

| Requisite                                         | python-stdnum                                      | Notes                                                                                                                                                     |
| ------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| INN (10 and 12 digits)                            | **yes**: `stdnum.ru.inn` (also as `stdnum.ru.vat`) | Checksums for both lengths. `compact`, `validate`, `is_valid`, `calc_company_check_digit`, `calc_personal_check_digits`; no `format`.                     |
| OGRN and OGRNIP                                   | **yes**: `stdnum.ru.ogrn`                          | Mod 11 / mod 13 check digit. Also checks the first digit (13 digits: non-zero; 15 digits: 3 or 4). `compact`, `validate`, `is_valid`, `calc_check_digit`. |
| KPP                                               | no                                                 | —                                                                                                                                                         |
| SNILS                                             | no                                                 | —                                                                                                                                                         |
| BIK                                               | no                                                 | `stdnum.bic` is the SWIFT/ISO 9362 BIC, not the Russian BIK.                                                                                              |
| Settlement / correspondent account against BIK    | no                                                 | —                                                                                                                                                         |
| OKPO, OKATO, OKTMO                                | no                                                 | —                                                                                                                                                         |
| OMS policy                                        | no                                                 | Only the generic `stdnum.luhn` algorithm.                                                                                                                 |
| Bank card                                         | no dedicated module                                | `stdnum.luhn.validate` can be applied by hand.                                                                                                            |
| VIN                                               | no                                                 | No `stdnum/vin.py` in the tree.                                                                                                                           |
| Passport, driver's licence, STS, PTS, plates, KIO | no                                                 | —                                                                                                                                                         |
| Amount in words, plurals, phones, names           | out of its scope                                   | Its scope is identifier validation only.                                                                                                                  |

`stdnum/ru/` contains exactly `__init__.py`, `inn.py` and `ogrn.py`.

Notes:

- python-stdnum raises exceptions (`InvalidChecksum`, `InvalidLength`…) from `validate`, while
  russkit returns a result with an error code.
- The maintainer should re-check the version before publishing any comparison.

**Why:** the research (§3, §5) requires this check before any PyPI comparison; this pass
writes no comparison text.

## S. Slices

**60. Q:** How is the work cut?
**A:** Eleven PR-sized drafts in `.scratch/promo/`:

| #   | Slice                                                                                  | Depends on            |
| --- | -------------------------------------------------------------------------------------- | --------------------- |
| 01  | Site foundation (bilingual, CSP, deploy, CI, snippet machinery) + amount-in-words page | —                     |
| 02  | Requisites page: released validators                                                   | 01                    |
| 03  | Requisites page: OMS, card, VIN, info functions                                        | 02 + release 0.3.0    |
| 04  | Plurals page                                                                           | 01                    |
| 05  | Phone page                                                                             | 01                    |
| 06  | Names page                                                                             | 01 + release 0.3.0    |
| 07  | Docs pages from the READMEs + articles pipeline                                        | 01, 08                |
| 08  | llms.txt / llms-full.txt                                                               | — (site copy: 01)     |
| 09  | README cross-links and first screen                                                    | —                     |
| 10  | Homepage URLs in metadata; repository settings                                         | 01, 07                |
| 11  | context7.json                                                                          | — (best after 08, 09) |

These can start at once: 01, 08, 09 and 11. After 01, slices 02, 04 and 05 run in parallel; 07 also needs 08.
Slices touching `site/i18n.mjs`, `site/src/snippets.ts` and `PAGES` conflict textually; the
later PR rebases.

Issue #33 is superseded by 01. `Needs: maintainer`: replace #33's body with draft 01, or close it
in favour of the new issue.
**Why:** one reviewable page or concern per PR, with the released-feature pages unblocked
first.
