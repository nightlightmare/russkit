# Docs site: documentation pages from the READMEs, and article pages

Design: `docs/design/promo.md` Q5, Q30–Q32, Q48. ADR 0025.

## What to build

- `marked` as a devDependency, used only in `site/pages.mjs` at build time.
- Heading ids come from `scripts/slug.mjs` (GitHub's Unicode-aware heading slug, added by
  slice 08).
- Docs pages:
  - `docs/` renders `README.md`;
  - `docs/python/` renders `python/README.md`;
  - `en/docs/` and `en/docs/python/` render the "English" section of each README, then link to
    the full Russian page («The code is the same; the explanations are in Russian»).
- Rendering rules:
  - strip the badge block and the python «Для мейнтейнеров» section;
  - rewrite relative links: `./python/README.md` → `docs/python/`, `./LICENSE` → the GitHub
    blob URL;
  - anchors match GitHub (ids from `scripts/slug.mjs`);
  - a table of contents from the H2s;
  - code blocks as `<pre><code class="language-…">` with no client-side highlighter (no extra
    JS);
  - JSON-LD `TechArticle`.
- Article pipeline:
  - `site/articles/<lang>/<slug>.md` with front matter `title`, `description`, `date` (ISO), and
    optionally `translation` (the slug of the other language's version);
  - output to `/russkit/[en/]articles/<slug>/`, with a self-canonical URL, `hreflang` when
    `translation` is set, and an entry in the sitemap;
  - an `articles/` index per language, listed in the tab bar only when it is not empty.
  - No article ships in this slice: articles are written by the maintainer.
- Every tool page's developer block links to the matching docs anchor.

## Acceptance criteria

- [ ] Vitest: link rewriting and section stripping.
- [ ] Vitest: an article fixture in a temp dir renders with front matter, is listed in the
      sitemap, and a missing `title` fails the build.
- [ ] `site:check` extended:
  - [ ] docs pages exist in both languages;
  - [ ] every in-page `#anchor` link resolves to an id on the same page.
- [ ] `pnpm site:build && pnpm site:check` pass.
- [ ] Manual check: the docs pages are readable on mobile; tables scroll horizontally; keyboard
      and screen-reader heading navigation.
- [ ] All `ci.yml` checks pass.
- [ ] `npm pack --dry-run` is unchanged (`marked` is a devDependency).
- [ ] No changeset.

Depends on 01 and 08 (`scripts/slug.mjs`).
