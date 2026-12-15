// Runtime smoke test against the built `dist`, without a test framework.
// Runs on every supported runtime (Node 20+, Bun, Deno): `node scripts/smoke.mjs`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

// One check per subpath; keep in sync with `exports`.
const plural = (m) => {
  assert.equal(m.pluralize(12, ['файл', 'файла', 'файлов']), '12 файлов')
  assert.equal(m.plural(10n ** 17n + 1n, m.units.day), 'день')
  assert.equal(m.createPlural(m.units.year)(1234, { format: true }), '1\u00a0234 года')
  assert.equal(m.pluralize(1n, m.units.day, { format: { minimumFractionDigits: 1 } }), '1,0 дня')
}
const requisites = (m) => {
  assert.deepEqual(m.validateInn('7707083893'), {
    valid: true,
    normalized: '7707083893',
    kind: 'legal',
  })
  assert.equal(m.validateOgrnip('304500116000157').valid, true)
  assert.equal(m.validateAccount('40702810078000000000', '044525225').valid, true)
  const r = m.validateCorrAccount('30101810400000000226', '044525225')
  assert.equal(m.messages[r.error], 'Неверное контрольное число')
  assert.equal(m.formatSnils('11223344595'), '112-233-445 95')
  assert.deepEqual(m.validatePlate('a123bc 777'), {
    valid: true,
    normalized: 'А123ВС777',
    region: '777',
  })
  assert.equal(m.validatePlate('А000ВС77').error, 'wrong_format')
  assert.deepEqual(m.validateVin('хта 21099-043583142'), {
    valid: true,
    normalized: 'XTA21099043583142',
  })
  assert.equal(m.validateVin('XTA21099043583142', { checkDigit: true }).error, 'checksum')
  assert.equal(m.validateVin('1M8GDM9AXKP042788', { checkDigit: true }).valid, true)
  assert.deepEqual(m.validateOkpo('4729 6611'), { valid: true, normalized: '47296611' })
  assert.equal(m.validateOkpo('47296612').error, 'checksum')
  assert.equal(m.validateOkpo('12345678901234').valid, true)
  assert.equal(m.validateOkato('45 286 560 000').normalized, '45286560000')
  assert.equal(m.validateOktmo('453820').error, 'wrong_length')
  assert.deepEqual(m.validateCard('4111 1111 1111 1111'), {
    valid: true,
    normalized: '4111111111111111',
  })
  assert.equal(m.validateCard('4111111111111112').error, 'checksum')
  assert.equal(m.validateOmsPolicy('7700 0000 0000 0008').valid, true)
  assert.equal(m.validateOmsPolicy('770000000000008').error, 'wrong_length')
  assert.equal(m.validateKio('12345').normalized, '12345')
  assert.deepEqual(m.validatePassport('45 09 123456'), { valid: true, normalized: '4509123456' })
  assert.equal(m.formatPassport('4509123456'), '45 09 123456')
  assert.equal(m.formatPassport('45 09 12'), '45 09 12')
  assert.equal(m.validateDriverLicense('77 ab 123456').normalized, '77АВ123456')
  assert.equal(m.validateSts('77 БЯ 123456').error, 'wrong_format')
  assert.deepEqual(m.validatePts('164301000123456'), {
    valid: true,
    normalized: '164301000123456',
    kind: 'electronic',
  })
  assert.equal(m.validatePts('77 ав 123456').kind, 'paper')
  assert.equal(m.validateKpp('773600001').error, 'wrong_format')
  assert.deepEqual(m.innInfo('7707083893'), {
    kind: 'legal',
    region: '77',
    taxOffice: '7707',
    foreign: false,
  })
  assert.deepEqual(m.ogrnInfo('1027700132195'), { kind: 'legal', region: '77', year: 2002 })
  assert.equal(m.ogrnInfo('304500116000157').kind, 'individual')
  assert.equal(m.kppInfo('773651001').foreign, true)
  assert.equal(m.innInfo('7707083894'), null)
}
const words = (m) => {
  assert.equal(m.numberToWords(21_000n), 'двадцать одна тысяча')
  assert.equal(m.numberToWords(2, { gender: 'f' }), 'две')
  assert.equal(m.amountInWords('1 234,56'), 'Одна тысяча двести тридцать четыре рубля 56 копеек')
  assert.equal(
    m.amountInWordsFromMinor(1n, { currency: 'EUR', minor: 'words', capitalize: false }),
    'ноль евро один цент',
  )
  assert.equal(m.amountInWords(100n), 'Сто рублей 00 копеек')
  assert.equal(m.currencies.EUR.major.gender, 'n')
  assert.equal(m.declineNumber(2345n, 'genitive'), 'двух тысяч трехсот сорока пяти')
  assert.equal(m.declineNumber(1, 'accusative', { gender: 'f' }), 'одну')
  assert.equal(m.declineNumber(2, 'accusative', { animate: true }), 'двух')
  assert.equal(m.percentToWords('12.5'), 'двенадцать целых пять десятых процента')
  assert.equal(m.percentToWords(22n), 'двадцать два процента')
  assert.equal(
    m.decimalToWords('5,50', { unit: { forms: ['тонна', 'тонны', 'тонн'], gender: 'f' } }),
    'пять целых пятьдесят сотых тонны',
  )
  assert.equal(m.ordinalToWords(2027, { case: 'genitive' }), 'две тысячи двадцать седьмого')
  assert.equal(m.ordinalToWords(21_000n), 'двадцатиоднотысячный')
  assert.equal(m.ordinalToWords(3, { gender: 'f', case: 'dative' }), 'третьей')
  assert.equal(
    m.amountWithVat('12200', { rate: 22 }),
    'Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22\u00a0% — две тысячи двести рублей 00 копеек',
  )
  assert.equal(
    m.amountWithVat(10n, { rate: '7.5', vat: 'added', currency: 'EUR', capitalize: false }),
    'десять евро 75 центов, в том числе НДС 7,5\u00a0% — ноль евро 75 центов',
  )
  assert.equal(m.amountWithVat('100', { rate: null }), 'Сто рублей 00 копеек, без НДС')
  assert.equal(m.dateToWords('2027-01-01'), 'первое января две тысячи двадцать седьмого года')
  assert.equal(
    m.dateToWords(new Date(2027, 0, 1), { day: 'digits', year: 'digits', case: 'genitive' }),
    '1 января 2027 года',
  )
}
const phone = (m) => {
  assert.equal(m.parsePhone('8 (912) 345-67-89')?.e164, '+79123456789')
  assert.equal(m.parsePhone('+7 701 123 45 67')?.country, 'KZ')
  assert.equal(m.formatPhone('79123456789', 'national'), '8 (912) 345-67-89')
  assert.equal(m.isValidPhone('+7 495 123-45-67', { country: 'RU', type: 'mobile' }), false)
  assert.deepEqual(m.formatAsYouType('+7912345'), {
    value: '+7 (912) 345',
    digits: '912345',
    complete: false,
  })
  assert.equal(m.phoneRegion('+7 (495) 123-45-67'), '77')
  assert.equal(m.phoneRegion('8 812 123-45-67'), '78')
  assert.equal(m.phoneRegion('+7 912 345-67-89'), null)
  assert.equal(m.phoneRegion('8 800 555-35-35'), null)
}
const regions = (m) => {
  assert.equal(m.regionName('77'), 'г. Москва')
  assert.equal(m.regionName('02'), 'Республика Башкортостан')
  assert.equal(m.regionName('99'), undefined)
  assert.equal(m.regions['90'], 'Запорожская область')
  assert.ok(Object.isFrozen(m.regions))
}
const names = (m) => {
  assert.deepEqual(m.declineName({ last: 'Иванов', first: 'Иван', middle: 'Иванович' }, 'dative'), {
    last: 'Иванову',
    first: 'Ивану',
    middle: 'Ивановичу',
  })
  assert.deepEqual(m.declineName({ last: 'Шмидт', first: 'Анна' }, 'dative'), {
    last: 'Шмидт',
    first: 'Анне',
  })
  assert.deepEqual(m.declineName({ last: 'Шмидт' }, 'genitive', { gender: 'm' }), {
    last: 'Шмидта',
  })
  assert.equal(m.detectGender({ middle: 'Гусейн кызы' }), 'f')
  assert.equal(m.detectGender({ last: 'Шмидт' }), null)
  assert.throws(() => m.declineName({}, 'locative'), RangeError)
}
const checks = {
  '.': (m) => {
    plural(m)
    words(m)
    requisites(m)
    phone(m)
    regions(m)
    names(m)
  },
  './plural': plural,
  './words': words,
  './requisites': requisites,
  './phone': phone,
  './names': names,
  './regions': regions,
}

for (const [subpath, target] of Object.entries(pkg.exports)) {
  if (subpath === './package.json') continue
  const check = checks[subpath]
  assert.ok(check, `no smoke check for "${subpath}"`)
  check(await import(new URL(`../${target.import.default}`, import.meta.url).href))
  check(require(`../${target.require.default}`))
}

console.log(`smoke ok: ${Object.keys(checks).join(', ')}`)
