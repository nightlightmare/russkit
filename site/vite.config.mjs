// The docs site: static pages from pages.mjs, scripts from site/src, the library from src/ (so the
// site always shows the current code). Deployed to GitHub Pages by .github/workflows/pages.yml.
//
//   pnpm site:dev     serve at http://localhost:5173/russkit/
//   pnpm site:build   build into site/dist; GOOGLE_SITE_VERIFICATION and YANDEX_VERIFICATION
//                     add the search engines' verification tags to the Russian root page
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, runnerImport } from 'vite'
import { BASE } from './i18n.mjs'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const { version } = JSON.parse(readFileSync(here('../package.json'), 'utf8'))
const pyVersion = /^version = "([^"]+)"/m.exec(
  readFileSync(here('../python/pyproject.toml'), 'utf8'),
)[1]
// llms.txt and llms-full.txt are copied when they exist at the repo root.
const LLMS = ['llms.txt', 'llms-full.txt'].filter((name) => existsSync(here(`../${name}`)))

export default defineConfig(async ({ command }) => {
  // pages.mjs renders library calls and imports TypeScript from src/: Vite's module runner loads it.
  const { loadArticles, sitemap, writePages } = (await runnerImport(here('pages.mjs'))).module
  // Read once: a bad front matter fails here, before anything is built.
  const articles = loadArticles()
  const input = writePages(here('.pages'), {
    articles,
    version,
    pyVersion,
    llms: LLMS.includes('llms.txt'),
    csp: command === 'build',
    google: process.env.GOOGLE_SITE_VERIFICATION,
    yandex: process.env.YANDEX_VERIFICATION,
  })
  return {
    root: here('.pages'),
    base: BASE,
    resolve: {
      alias: [
        {
          find: /^russkit\/(plural|words|requisites|phone|regions|names)$/,
          replacement: here('../src/$1/index.ts'),
        },
      ],
    },
    build: {
      outDir: here('dist'),
      emptyOutDir: true,
      rollupOptions: { input },
    },
    plugins: [
      {
        name: 'russkit-site-files',
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(articles) })
          for (const name of LLMS)
            this.emitFile({
              type: 'asset',
              fileName: name,
              source: readFileSync(here(`../${name}`)),
            })
        },
      },
    ],
  }
})
