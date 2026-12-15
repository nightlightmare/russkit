import { describe, expect, it } from 'vitest'
import * as root from '../src/index'
import * as namesModule from '../src/names/index'
import * as phoneModule from '../src/phone/index'
import * as pluralModule from '../src/plural/index'
import * as regionsModule from '../src/regions/index'
import * as requisitesModule from '../src/requisites/index'
import * as wordsModule from '../src/words/index'

describe('root entry', () => {
  it('re-exports exactly the shipped modules', () => {
    expect({ ...root }).toStrictEqual({
      ...namesModule,
      ...phoneModule,
      ...pluralModule,
      ...regionsModule,
      ...requisitesModule,
      ...wordsModule,
    })
  })
})
