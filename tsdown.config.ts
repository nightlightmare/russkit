import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    plural: 'src/plural/index.ts',
    words: 'src/words/index.ts',
    requisites: 'src/requisites/index.ts',
    phone: 'src/phone/index.ts',
    names: 'src/names/index.ts',
    regions: 'src/regions/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  platform: 'neutral',
  target: 'es2022',
  clean: true,
})
