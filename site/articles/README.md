# Articles

Articles for the docs site (docs/design/promo.md Q32, ADR 0025). Each is one Markdown file:

- `site/articles/ru/<slug>.md` → `https://nightlightmare.github.io/russkit/articles/<slug>/`
- `site/articles/en/<slug>.md` → `https://nightlightmare.github.io/russkit/en/articles/<slug>/`

The slug is lower-case `a-z`, `0-9` and `-`. Each file starts with front matter:

```md
---
title: Сумма прописью в счёте
description: One or two sentences for search results and the article list.
date: 2027-01-15
translation: amount-in-words
---

## First section

Text…
```

- `title`, `description` and `date` (ISO `YYYY-MM-DD`) are required. A missing one fails
  `pnpm site:build`.
- `translation` is optional: the slug of the same article in the other language. It must exist;
  both pages then link to each other with `hreflang`.
- The title is the page's H1, so the body starts at `##`. An H1 in the body fails the build.
- Each article gets a self-canonical URL and a sitemap entry. The language's `articles/` index
  and its tab appear once the language has at least one article.

This README is not an article: only files under `ru/` and `en/` are read.
