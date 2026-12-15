import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text', 'lcov', 'json-summary'],
      thresholds: {
        lines: 90,
        branches: 90,
        functions: 90,
        statements: 90,
        // docs/spec.md §6.5: 100% lines for plural and requisites.
        'src/plural/**': { lines: 100 },
        'src/requisites/**': { lines: 100 },
        // §6.5: ≥ 95% for the other modules.
        'src/names/**': { lines: 95, branches: 95, functions: 95, statements: 95 },
        'src/phone/**': { lines: 95, branches: 95, functions: 95, statements: 95 },
        'src/regions/**': { lines: 95, branches: 95, functions: 95, statements: 95 },
        'src/words/**': { lines: 95, branches: 95, functions: 95, statements: 95 },
      },
    },
  },
})
