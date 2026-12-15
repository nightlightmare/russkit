# 🇷🇺 russkit

[![npm](https://img.shields.io/npm/v/russkit)](https://www.npmjs.com/package/russkit)
[![PyPI](https://img.shields.io/pypi/v/russkit)](https://pypi.org/project/russkit/)
[![downloads](https://img.shields.io/npm/dm/russkit)](https://www.npmjs.com/package/russkit)
[![GitHub stars](https://img.shields.io/github/stars/nightlightmare/russkit)](https://github.com/nightlightmare/russkit/stargazers)
[![bundle size](https://img.shields.io/bundlejs/size/russkit)](https://bundlejs.com/?q=russkit)
[![CI](https://github.com/nightlightmare/russkit/actions/workflows/ci.yml/badge.svg)](https://github.com/nightlightmare/russkit/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fnightlightmare%2Frusskit%2Fbadges%2Fcoverage.json)](https://github.com/nightlightmare/russkit/actions/workflows/ci.yml)
[![provenance](https://img.shields.io/badge/npm-provenance-blue)](https://www.npmjs.com/package/russkit#provenance)
[![zero deps](https://img.shields.io/badge/dependencies-0-brightgreen)](https://www.npmjs.com/package/russkit?activeTab=dependencies)
[![license](https://img.shields.io/npm/l/russkit)](https://github.com/nightlightmare/russkit/blob/main/LICENSE)

**Всё, что каждый российский проект пишет заново.** Склонение после чисел, сумма прописью, проверка реквизитов с контрольными суммами и телефоны +7. TypeScript, без зависимостей, ESM и CommonJS, Node 20+, Bun, Deno и браузеры.

```bash
npm i russkit
```

| Модуль               | Что внутри                                                                                                                                                                   | Размер (min+gzip) |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `russkit/plural`     | склонение после чисел                                                                                                                                                        | ≤ 0,4 КБ          |
| `russkit/words`      | число и сумма прописью, дроби и проценты, числительные в падежах, порядковые, НДС и даты прописью                                                                            | ≤ 1,5 КБ          |
| `russkit/requisites` | ИНН, КПП, ОГРН, ОГРНИП, СНИЛС, БИК, расчётный и корреспондентский счёт, ОКПО, ОКАТО, ОКТМО, паспорт, ВУ, СТС, ПТС, полис ОМС, банковская карта, КИО, номера автомобилей, VIN | ≤ 1,2 КБ          |
| `russkit/phone`      | разбор, проверка и форматирование телефонов +7, маска при вводе, регион стационарного номера                                                                                 | ≤ 1 КБ            |
| `russkit/regions`    | названия субъектов РФ по коду                                                                                                                                                | ≤ 1,6 КБ          |

Размер указан для типичного импорта (например, `plural` без `units`); полный модуль со всеми экспортами немного больше.

## Склонение после чисел

```ts
import { pluralize, plural, createPlural, units } from 'russkit/plural'

pluralize(1, ['файл', 'файла', 'файлов']) // '1 файл'
pluralize(12, ['файл', 'файла', 'файлов']) // '12 файлов'
pluralize(1.5, ['файл', 'файла', 'файлов']) // '1,5 файла'
pluralize(3, units.day) // '3 дня'

plural(5, ['файл', 'файла', 'файлов']) // 'файлов'

const files = createPlural(['файл', 'файла', 'файлов'])
files(1234, { format: true }) // '1 234 файла' (неразрывный пробел)
files(1, { format: { minimumFractionDigits: 1 } }) // '1,0 файла'
files(7, { hideNumber: true }) // 'файлов'
```

- `plural(n, forms)` возвращает только слово; `pluralize(n, forms, opts?)` возвращает число и слово.
- `forms` всегда три формы: для 1, для 2 и для 5 (`['день', 'дня', 'дней']`).
- `opts.format`: `true` форматирует число через `Intl.NumberFormat('ru-RU')` (разряды через неразрывный пробел); объект передаётся в `Intl.NumberFormat` как есть. Форма слова согласуется с выведенным числом: «1,0 файла» при `minimumFractionDigits: 1`, «1 файл» для 1,0004 (по умолчанию не больше трёх знаков после запятой). Без `format` число выводится как есть, дробная часть через запятую.
- `opts.hideNumber`: вернуть только слово.
- `units`: готовые формы `second`, `minute`, `hour`, `day`, `week`, `month`, `year`, `ruble`, `kopeck`, `item`, `person`.

**Правила.** Берётся абсолютное значение (`-2 файла`). Дробные числа получают форму `few` («1,5 файла», «0,5 файла»). Числа на 11–14 получают форму `many` («11 файлов», «112 файлов»). `bigint` обрабатывается точно при любом размере. `NaN` и `Infinity` получают форму `many`.

## Сумма прописью

```ts
import { amountInWords, amountInWordsFromMinor, numberToWords } from 'russkit/words'

amountInWords('1234.56')
// 'Одна тысяча двести тридцать четыре рубля 56 копеек'

amountInWords('2000000', { currency: 'USD', minor: 'none' })
// 'Два миллиона долларов США'

amountInWords('1 000 000,00', { minor: 'words' })
// 'Один миллион рублей ноль копеек'

amountInWords(100n) // 'Сто рублей 00 копеек' (bigint — это рубли, как и number)

amountInWordsFromMinor(123456n) // сумма в копейках
// 'Одна тысяча двести тридцать четыре рубля 56 копеек'

amountInWordsFromMinor(2100n, { currency: 'EUR', zeroMinor: false })
// 'Двадцать одно евро'

numberToWords(2, { gender: 'f' }) // 'две'
numberToWords(21_000) // 'двадцать одна тысяча'
numberToWords(1_000_001n) // 'один миллион один'
```

**Передавайте суммы строкой или в копейках через `amountInWordsFromMinor`, чтобы избежать ошибок плавающей точки.**

`amountInWords` принимает сумму в рублях (основных единицах валюты) любого типа: `100`, `100n` и `'100'` — это сто рублей. Строка разбирается точно: пробелы (в том числе неразрывные) убираются, дробная часть отделяется точкой или запятой (`'1 234,56'`, `'1234.56'`, `'-5.30'`). Число читается по его записи `String(n)`, поэтому `0.1 + 0.2` даёт 30 копеек, а числа в экспоненциальной записи (`1e21`) дают `RangeError`: такие суммы передавайте строкой или `bigint`. Лишние знаки дробной части округляются: 5 и больше — вверх (от нуля) (`'1.005'` → 1 рубль 01 копейка).

`amountInWordsFromMinor(minor, opts?)` принимает целое количество копеек (центов, вообще дробных единиц валюты) как `bigint`, `number` или строку: `123456n` — 1234 рубля 56 копеек. Число знаков дробной части берётся из `minorUnits` валюты. Дробное значение даёт `RangeError`. Опции те же, что у `amountInWords`.

Обе функции поддерживают суммы по модулю меньше 10²¹ рублей (до квинтиллионов).

`amountInWords(amount, opts?)`:

| Опция        | По умолчанию | Что делает                                                                     |
| ------------ | ------------ | ------------------------------------------------------------------------------ |
| `currency`   | `'RUB'`      | код из `currencies` (`RUB`, `USD`, `EUR`, `CNY`, `KZT`, `BYN`) или своя валюта |
| `minor`      | `'digits'`   | копейки цифрами (`'56 копеек'`), словами (`'words'`) или без них (`'none'`)¹   |
| `capitalize` | `true`       | первая буква заглавная                                                         |
| `zeroMinor`  | `true`       | показывать «00 копеек»; `false` убирает нулевые копейки                        |

¹ `minor: 'none'` просто отбрасывает копейки, без округления: `amountInWords('5.99', { minor: 'none' })` — «Пять рублей». Если нужно округлить до рублей, округлите сумму до вызова.

`numberToWords(n, { gender? })` пишет целое число прописью; `gender` — род существительного (`'m'` по умолчанию, `'f'`, `'n'`), он влияет на «один/одна/одно» и «два/две». «Тысяча» всегда женского рода, «миллион» и дальше — мужского. Отрицательные числа начинаются с «минус». Поддерживаются числа по модулю меньше 10²¹ (до квинтиллионов), то есть любой 64-битный `bigint`; дробные числа, `NaN`, `Infinity` и слишком большие значения дают `RangeError`.

Своя валюта:

```ts
import type { CurrencyDef } from 'russkit/words'

const pound: CurrencyDef = {
  major: { forms: ['фунт', 'фунта', 'фунтов'], gender: 'm' },
  minor: { forms: ['пенни', 'пенни', 'пенни'], gender: 'n' },
  minorUnits: 2,
}
amountInWords('2.01', { currency: pound, minor: 'words' }) // 'Два фунта одно пенни'
```

### Числительные в падежах

```ts
import { declineNumber } from 'russkit/words'

declineNumber(30, 'genitive') // 'тридцати' (в течение тридцати дней)
declineNumber(2345, 'instrumental', { gender: 'f' }) // 'двумя тысячами тремястами сорока пятью'
declineNumber(5000, 'dative') // 'пяти тысячам'
declineNumber(21n, 'prepositional', { gender: 'f' }) // 'двадцати одной'
declineNumber(2, 'accusative', { animate: true }) // 'двух' (вижу двух студентов)
declineNumber(22, 'accusative', { animate: true }) // 'двадцать два' (вижу двадцать два студента)
declineNumber(-3, 'genitive') // 'минус трех'
```

`declineNumber(n, grammaticalCase, { gender?, animate? })` пишет целое число прописью в нужном падеже: `'nominative'`, `'genitive'`, `'dative'`, `'accusative'`, `'instrumental'`, `'prepositional'` (тип `Case`). Склоняется каждое слово, как требует литературная норма: «двух тысяч трехсот сорока пяти», а не «две тысячи триста сорок пяти». В именительном падеже результат совпадает с `numberToWords`.

- `gender` — род существительного, как у `numberToWords`.
- `animate: true` — для одушевлённых существительных в винительном падеже: «один», «два», «три», «четыре» становятся «одного», «двух», «трех», «четырех», если число состоит только из них. В составных числительных на 2–4 остаётся именительный падеж («вижу двадцать два студента»), а «один» в конце меняется на «одного» («двадцать одного студента»). В других падежах опция ни на что не влияет.
- «Минус» не склоняется, ограничения и ошибки те же, что у `numberToWords`; неизвестный падеж даёт `RangeError`.
- Пишется «е», а не «ё» («трех», «четырехсот»), как в бухгалтерских и юридических документах. Если нужна «ё», замените `/трех|четырех/` сами.

### Дроби и проценты прописью

```ts
import { decimalToWords, percentToWords } from 'russkit/words'

percentToWords('12.5') // 'двенадцать целых пять десятых процента'
percentToWords(22) // 'двадцать два процента'
decimalToWords('0.25') // 'ноль целых двадцать пять сотых'
decimalToWords('5.50') // 'пять целых пятьдесят сотых' (нули в строке сохраняются)

const ton = { forms: ['тонна', 'тонны', 'тонн'], gender: 'f' } as const
decimalToWords('1,5', { unit: ton }) // 'одна целая пять десятых тонны'
decimalToWords(2, { unit: ton }) // 'две тонны'
```

`decimalToWords(value, { unit? })` пишет десятичную дробь так, как она записана: знаки дробной части не округляются, нули в конце строки сохраняются (`'5.50'` — «пятьдесят сотых», а число `5.50` — это `5.5`, «пять десятых»). Значение читается как сумма в `amountInWords`: строка — точно, с пробелами, точкой или запятой и знаком, число — по записи `String(n)`. Целая часть — женского рода с «целая/целых», дробная — со знаменателем от «десятой» до «миллионной»; больше 6 знаков после запятой, экспоненциальная запись и |значение| ≥ 10²¹ дают `RangeError`. У целого числа нет «целых»: оно пишется в роде `unit`, а `unit` согласуется по правилу `plural` («две тонны»). После дроби `unit` всегда в форме `few` («тонны», «процента»). `percentToWords(value)` — то же с единицей «процент».

### Порядковые числительные

```ts
import { ordinalToWords } from 'russkit/words'

ordinalToWords(21, { gender: 'n' }) // 'двадцать первое'
ordinalToWords(2027, { case: 'genitive' }) // 'две тысячи двадцать седьмого' (года)
ordinalToWords(2000, { case: 'genitive' }) // 'двухтысячного'
ordinalToWords(21_000) // 'двадцатиоднотысячный'
ordinalToWords(1_500_000n) // 'один миллион пятисоттысячный'
ordinalToWords(3, { gender: 'f', case: 'prepositional' }) // 'третьей'
ordinalToWords(1, { plural: true, case: 'accusative', animate: true }) // 'первых' (вижу первых)
ordinalToWords(0) // 'нулевой'
```

`ordinalToWords(n, { gender?, plural?, case?, animate? })` пишет порядковое числительное. По умолчанию мужской род, единственное число, именительный падеж.

- Порядковым становится только последнее слово, остальные остаются количественными в именительном падеже: «две тысячи двадцать седьмой», «сто первый».
- Круглое число сливается с названием разряда в одно слово, множитель стоит в родительном падеже: «тысячный», «двухтысячный», «двадцатиоднотысячный», «стотысячный», «миллионный». Сливается только последняя группа: «один миллион пятисоттысячный».
- `gender` — род, `plural: true` — множественное число (род тогда не важен), `case` — падеж (тип `Case`, как у `declineNumber`). `animate: true` меняет только винительный падеж мужского рода и множественного числа: «вижу первого», «вижу первых».
- Целые от 0 до 10^21 − 1 (`number` или `bigint`); отрицательные, дробные, `NaN` и неизвестный падеж дают `RangeError`. Пишется «е», а не «ё» («четвертый», «трехсотый»).

### Сумма прописью с НДС

```ts
import { amountWithVat } from 'russkit/words'

amountWithVat('12200', { rate: 22 })
// 'Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22 % — две тысячи двести рублей 00 копеек'

amountWithVat(10_000, { rate: 22, vat: 'added' }) // НДС начисляется сверху
// 'Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22 % — две тысячи двести рублей 00 копеек'

amountWithVat('1000', { rate: '7.5', minor: 'words' })
// 'Одна тысяча рублей ноль копеек, в том числе НДС 7,5 % — шестьдесят девять рублей семьдесят семь копеек'

amountWithVat('100', { rate: null }) // 'Сто рублей 00 копеек, без НДС'
```

`amountWithVat(amount, { rate, vat?, ...AmountOptions })` пишет сумму прописью и выделенный из неё НДС одной строкой, как в счёте: «{сумма}, в том числе НДС {ставка} % — {НДС}».

- `rate` обязателен и не имеет значения по умолчанию: ставка зависит от товара и меняется (22 % с 1 января 2026 года, 10 %, 0 %, 5 % и 7 % на УСН). Это неотрицательное число процентов с не более чем двумя знаками после запятой: `22`, `7.5`, `'7.5'`, `'7,5'`. `null` — «без НДС». Остальное даёт `RangeError`.
- `vat: 'included'` (по умолчанию) — НДС уже в сумме: `сумма × ставка / (100 + ставка)`. `vat: 'added'` — НДС начисляется сверху: `сумма × ставка / 100`, в тексте стоит сумма вместе с НДС.
- НДС считается точно, в копейках, без плавающей точки, и округляется до копейки: 5 и больше — вверх (от нуля). Отрицательная сумма даёт отрицательный НДС.
- Обе суммы пишутся с одними и теми же опциями `amountInWords` (`currency`, `minor`, `zeroMinor`); заглавной становится только первая буква всей строки. Ставка пишется с десятичной запятой и без лишних нулей (`'7.50'` → «7,5 %»), между числом и «%» стоит неразрывный пробел.

### Даты прописью

```ts
import { dateToWords } from 'russkit/words'

dateToWords('2027-01-01') // 'первое января две тысячи двадцать седьмого года'
dateToWords('2027-01-01', { year: 'digits' }) // 'первое января 2027 года'
dateToWords('2027-01-01', { day: 'digits', year: 'digits' }) // '1 января 2027 года'
dateToWords('2027-01-01', { case: 'genitive' }) // 'первого января две тысячи двадцать седьмого года'
dateToWords('2027-03-08', { case: 'dative', year: 'digits' }) // 'восьмому марта 2027 года' (к восьмому марта)
dateToWords('2000-02-29') // 'двадцать девятое февраля двухтысячного года'
dateToWords(new Date(2027, 0, 1)) // 'первое января две тысячи двадцать седьмого года'
```

`dateToWords(date, { day?, year?, case? })` пишет дату так, как её пишут в договорах и доверенностях. День и год по умолчанию прописью (`'words'`), `'digits'` оставляет цифры («1 января 2027 года»).

- По падежам (`case`, тип `Case`) склоняется только число месяца: «к первому января». Месяц всегда в родительном падеже, год — порядковое числительное в родительном падеже со словом «года» (не «г.»). Первая буква не делается заглавной: дата обычно стоит в середине предложения.
- Строка — ровно `'YYYY-MM-DD'`, без времени и часового пояса: это календарная дата. `Date` читается в местном времени (`getFullYear`, `getMonth`, `getDate`), то есть как дату видит пользователь.
- **SSR:** на сервере местное время — часовой пояс сервера, и `new Date('2027-01-01T00:00:00+03:00')` в UTC превратится в 31 декабря. Передавайте на сервере строку `'YYYY-MM-DD'`.
- Несуществующая дата (`'2027-02-30'`, 29 февраля не високосного года), год вне 1–9999, недействительный `Date`, другой формат строки и неизвестный падеж дают `RangeError`. Високосные годы — по григорианскому календарю, в том числе до 1582 года.

## Проверка реквизитов

```ts
import { validateInn, validateAccount, messages } from 'russkit/requisites'

validateInn('7707083893')
// { valid: true, normalized: '7707083893', kind: 'legal' }

const r = validateAccount('40702810078000000001', '044525225')
if (!r.valid) showError(messages[r.error]) // 'Неверное контрольное число'
```

| Функция                                | Что проверяет                                                                         | Коды ошибок                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `validateInn(v)`                       | ИНН юрлица (10) и физлица/ИП (12), контрольные цифры; `kind: 'legal' \| 'individual'` | `empty`, `not_digits`, `wrong_length`, `checksum`                |
| `validateKpp(v)`                       | формат КПП: 4 цифры, 2 цифры или латинские буквы, 3 цифры                             | `empty`, `wrong_format`                                          |
| `validateOgrn(v)`, `validateOgrnip(v)` | ОГРН (13) и ОГРНИП (15), контрольная цифра                                            | `empty`, `not_digits`, `wrong_length`, `checksum`                |
| `validateSnils(v)`                     | СНИЛС, контрольное число (принимает `112-233-445 95`)                                 | `empty`, `not_digits`, `wrong_length`, `checksum`                |
| `validateBik(v)`                       | БИК: 9 цифр, начинается с `00`–`04`                                                   | `empty`, `not_digits`, `wrong_length`, `wrong_prefix`            |
| `validateAccount(account, bik)`        | расчётный счёт по БИК                                                                 | `empty`, `not_digits`, `wrong_length`, `invalid_bik`, `checksum` |
| `validateCorrAccount(account, bik)`    | корреспондентский счёт по БИК                                                         | `empty`, `not_digits`, `wrong_length`, `invalid_bik`, `checksum` |
| `formatSnils(v)`                       | `'11223344595'` → `'112-233-445 95'`                                                  | —                                                                |

Каждый валидатор возвращает `{ valid: true, normalized }` или `{ valid: false, error }`. `normalized` содержит значение без пробелов и дефисов, готовое для сохранения в БД. Пробелы, неразрывные пробелы, дефисы и тире, а также полноширинные цифры (`０-９`) при вводе допускаются.

Валидаторы возвращают коды ошибок, а `messages` содержит русские тексты по умолчанию. Свои формулировки:

```ts
const myMessages = { ...messages, checksum: 'Проверьте номер: в нём опечатка' }
```

Проверка счёта по БИК ловит большинство опечаток при вводе реквизитов: одну неверную цифру или перестановку соседних. Контрольные числа ИНН, ОГРН, ОГРНИП и СНИЛС не ловят часть опечаток, при которых остаток меняется, а контрольная цифра нет (например, остатки 10 и 0 по модулю 11 дают одну цифру 0). Номера СНИЛС до 001-001-998 выданы до введения контрольного числа и проверяются только по формату.

### Номера автомобилей

```ts
import { validatePlate } from 'russkit/requisites'

validatePlate('А123ВС77') // { valid: true, normalized: 'А123ВС77', region: '77' }
validatePlate('a123bc 777') // { valid: true, normalized: 'А123ВС777', region: '777' }
validatePlate('Е 777 КХ | 102') // { valid: true, normalized: 'Е777КХ102', region: '102' }
validatePlate('А000ВС77') // { valid: false, error: 'wrong_format' }
validatePlate('АА12377') // { valid: false, error: 'wrong_format' }
```

`validatePlate(v)` проверяет номер легкового автомобиля по ГОСТ Р 50577, тип 1: буква, три цифры (не `000`), две буквы и код региона — две цифры или три цифры, первая из которых 1–9. Допустимы только 12 кириллических букв, у которых есть латинские двойники: А В Е К М Н О Р С Т У Х.

- Латинские A B E K M H O P C T Y X заменяются на кириллические, строчные буквы — на заглавные; пробелы, дефисы и разделитель `|` удаляются. `normalized` — `А123ВС77`.
- `region` — код региона так, как он написан на номере (`'77'`, `'777'`), а не код субъекта: 77, 97, 99, 177, 777 и другие — все Москва. Таблицы «код на номере → субъект» в библиотеке нет.
- Коды ошибок: `empty` и `wrong_format`.
- Другие типы номеров (такси, прицепы, мотоциклы, дипломатические, военные, транзитные) не поддерживаются и дают `wrong_format`.

### VIN

```ts
import { validateVin } from 'russkit/requisites'

validateVin('XTA21099043583142') // { valid: true, normalized: 'XTA21099043583142' }
validateVin('xta 21099-043583142') // { valid: true, normalized: 'XTA21099043583142' }
validateVin('ХТА21099043583142') // { valid: true, normalized: 'XTA21099043583142' }
validateVin('XTA21099043583142', { checkDigit: true }) // { valid: false, error: 'checksum' }
validateVin('1M8GDM9AXKP042788', { checkDigit: true }) // { valid: true, normalized: '1M8GDM9AXKP042788' }
validateVin('XTA2109904358314') // { valid: false, error: 'wrong_format' }
validateVin('XTA21099O43583142') // { valid: false, error: 'wrong_format' }
```

`validateVin(v, opts?)` проверяет VIN по ISO 3779: 17 символов из цифр и латинских букв, кроме `I`, `O` и `Q` (их легко спутать с `1` и `0`).

- Строчные буквы заменяются на заглавные, пробелы и дефисы удаляются. Кириллические буквы, похожие на латинские (А В Е К М Н О Р С Т У Х), заменяются на латинские: VIN часто набирают в русской раскладке. Кириллическая `О` становится латинской `O` и даёт `wrong_format`, как и сама `O`.
- `{ checkDigit: true }` дополнительно проверяет контрольную цифру — 9-й символ по 49 CFR 565: буквы переводятся в числа (A=1…H=8, J=1…R=9, S=2…Z=9), умножаются на веса 8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2, остаток от деления суммы на 11 — контрольная цифра, 10 записывается как `X`. Контрольная цифра обязательна только для машин, выпущенных для Северной Америки; у европейских, российских и японских VIN её обычно нет, поэтому по умолчанию проверка выключена.
- Контрольная цифра не ловит замену символа на другой с тем же числом (например, `1`, `A` и `J`), остальные одиночные опечатки ловит.
- Коды ошибок: `empty`, `wrong_format` (не 17 символов или недопустимый символ) и `checksum` (только с `checkDigit: true`).

### Паспорт, водительское удостоверение, СТС и ПТС

```ts
import {
  validatePassport,
  formatPassport,
  validateDriverLicense,
  validateSts,
  validatePts,
} from 'russkit/requisites'

validatePassport('45 09 123456') // { valid: true, normalized: '4509123456' }
validatePassport('45 09 12345') // { valid: false, error: 'wrong_length' }
formatPassport('4509123456') // '45 09 123456'
formatPassport('45 09 12') // '45 09 12'
validateDriverLicense('99 99 123456') // { valid: true, normalized: '9999123456' }
validateDriverLicense('77 ab 123456') // { valid: true, normalized: '77АВ123456' }
validateDriverLicense('77 БЯ 123456') // { valid: false, error: 'wrong_format' }
validateSts('78 ох 000001') // { valid: true, normalized: '78ОХ000001' }
validatePts('77 АВ 123456') // { valid: true, normalized: '77АВ123456', kind: 'paper' }
validatePts('164301000123456') // { valid: true, normalized: '164301000123456', kind: 'electronic' }
validatePts('9999123456') // { valid: false, error: 'wrong_format' }
```

| Функция                    | Что проверяет                                                                           | Коды ошибок                           |
| -------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------- |
| `validatePassport(v)`      | паспорт гражданина РФ: 10 цифр (серия 4 + номер 6)                                      | `empty`, `not_digits`, `wrong_length` |
| `validateDriverLicense(v)` | водительское удостоверение: 2 цифры, 2 цифры или 2 буквы, 6 цифр                        | `empty`, `wrong_format`               |
| `validateSts(v)`           | свидетельство о регистрации ТС (СТС): тот же формат                                     | `empty`, `wrong_format`               |
| `validatePts(v)`           | ПТС: бумажный (2 цифры, 2 буквы, 6 цифр) или электронный (15 цифр); в результате `kind` | `empty`, `wrong_format`               |

Проверяется только формат: серия паспорта не сверяется с регионом и годом выдачи, базы недействительных паспортов и выданных документов не запрашиваются. `formatPassport(v)` печатает серию и номер как `45 09 123456`, если ввод сводится к 10 цифрам, иначе возвращает его без изменений (удобно для частично набранного значения).

В сериях ВУ, СТС и ПТС допустимы только буквы, как на номерах автомобилей: А В Е К М Н О Р С Т У Х. Латинские двойники заменяются на кириллические, строчные буквы — на заглавные, пробелы и дефисы удаляются; `normalized` — то, что стоит хранить (`77АВ123456`). Любое другое несоответствие, в том числе лишние или недостающие символы, — `wrong_format`. Бумажные ПТС с 2022 года не выдают, но выданные остаются действительными, поэтому `validatePts` принимает оба вида и сообщает, какой из них: `kind: 'paper' | 'electronic'`.

### Коды ОКПО, ОКАТО и ОКТМО

```ts
import { validateOkpo, validateOkato, validateOktmo } from 'russkit/requisites'

validateOkpo('47296611') // { valid: true, normalized: '47296611' }
validateOkpo('4729 6612') // { valid: false, error: 'checksum' }
validateOkpo('1234567890') // { valid: true, normalized: '1234567890' }
validateOkpo('12345678901234') // { valid: true, normalized: '12345678901234' }
validateOkato('45 286 560 000') // { valid: true, normalized: '45286560000' }
validateOktmo('45382000') // { valid: true, normalized: '45382000' }
validateOktmo('453820') // { valid: false, error: 'wrong_length' }
```

| Функция            | Что проверяет                                                                                                | Коды ошибок                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `validateOkpo(v)`  | ОКПО: 8 цифр (юрлицо) или 10 (ИП) с контрольной цифрой; 14 цифр (обособленное подразделение) — только формат | `empty`, `not_digits`, `wrong_length`, `checksum` |
| `validateOkato(v)` | ОКАТО: 2, 5, 8 или 11 цифр, только формат                                                                    | `empty`, `not_digits`, `wrong_length`             |
| `validateOktmo(v)` | ОКТМО: 8 или 11 цифр, только формат                                                                          | `empty`, `not_digits`, `wrong_length`             |

Контрольная цифра ОКПО считается по методике Росстата: цифры перед ней умножаются на веса 1, 2, 3… (после 10 снова 1), сумма делится на 11; при остатке 10 веса 3, 4, 5… и снова остаток от деления на 11; если опять 10, цифра 0. Из-за второго прохода часть одиночных опечаток не ловится (например, `47296611` и `46296611` обе верны). Правило для 14-значных кодов не опубликовано, поэтому они проверяются только по формату. У ОКАТО и ОКТМО контрольное число есть в классификаторе, но в документах и платёжках его не пишут, поэтому проверяется только количество цифр. Нормализация и коды ошибок те же, что у остальных валидаторов.

### Полис ОМС, банковская карта и КИО

```ts
import { validateCard, validateKio, validateOmsPolicy } from 'russkit/requisites'

validateOmsPolicy('7700 0000 0000 0008') // { valid: true, normalized: '7700000000000008' }
validateOmsPolicy('7700000000000009') // { valid: false, error: 'checksum' }
validateOmsPolicy('ЕП 123456') // { valid: false, error: 'not_digits' }
validateCard('4111 1111 1111 1111') // { valid: true, normalized: '4111111111111111' }
validateCard('4111 1111 1111 1112') // { valid: false, error: 'checksum' }
validateCard('3782 822463 10005') // { valid: true, normalized: '378282246310005' }
validateKio('12345') // { valid: true, normalized: '12345' }
validateKio('1234') // { valid: false, error: 'wrong_length' }
```

| Функция                | Что проверяет                                                    | Коды ошибок                                       |
| ---------------------- | ---------------------------------------------------------------- | ------------------------------------------------- |
| `validateOmsPolicy(v)` | полис ОМС: единый номер полиса (ЕНП), 16 цифр, алгоритм Луна     | `empty`, `not_digits`, `wrong_length`, `checksum` |
| `validateCard(v)`      | номер банковской карты: 13–19 цифр, алгоритм Луна                | `empty`, `not_digits`, `wrong_length`, `checksum` |
| `validateKio(v)`       | КИО (код иностранной организации): 5 цифр, контрольной цифры нет | `empty`, `not_digits`, `wrong_length`             |

Контрольная цифра ЕНП по правилу ФФОМС считается так же, как по алгоритму Луна: каждая вторая цифра справа удваивается (из результата больше 9 вычитается 9), сумма всех цифр должна делиться на 10. Алгоритм ловит любую опечатку в одной цифре и любую перестановку соседних цифр, кроме `09` ↔ `90`. Полисы старого образца (серия и номер, временное свидетельство) дают `wrong_length`. Платёжная система карты (Мир, Visa и т. д.) не определяется. У иностранных организаций, вставших на учёт с 2011 года, есть ИНН, начинающийся на `9909`; его проверяет `validateInn`. Нормализация и коды ошибок те же, что у остальных валидаторов.

## Телефоны

```ts
import { parsePhone, formatPhone, isValidPhone, formatAsYouType } from 'russkit/phone'

parsePhone('8 (912) 345-67-89')
// { e164: '+79123456789', national: '8 (912) 345-67-89',
//   international: '+7 912 345-67-89', type: 'mobile', country: 'RU' }

formatPhone('79123456789', 'national') // '8 (912) 345-67-89'
formatPhone('79123456789') // '+79123456789'
isValidPhone('+7 701 123 45 67', { country: 'RU' }) // false: это Казахстан
formatAsYouType('+7912345').value // '+7 (912) 345'
```

Без `libphonenumber-js` и его 100+ КБ, если вам нужен только +7.

**Что принимается.** `8 912 345 67 89`, `+7(912)3456789`, `79123456789`, `9123456789`, `+7 8 912 345 67 89` (лишняя восьмёрка), буквы и прочий мусор вокруг цифр (`тел.: +7 912…`), полноширинные цифры. Неполные номера, лишние цифры (в том числе добавочный номер) и номера других стран (`+380…`, `+1…`) дают `null`. Десять цифр без префикса читаются как номер без кода страны, поэтому `8 912 345 67 8` с потерянной цифрой станет `+7 891 234-56-78`; если это важно, требуйте 11 цифр.

| Функция                      | Что делает                                                                                                                                                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parsePhone(input)`          | `ParsedPhone` или `null`                                                                                                                                                   |
| `formatPhone(input, style?)` | `'e164'` (по умолчанию) `+79123456789`, `'national'` `8 (912) 345-67-89`, `'international'` `+7 912 345-67-89`, `'mask'` `+7 (912) 345-67-89`; `null` для неверного номера |
| `isValidPhone(input, opts?)` | `opts.country`: `'RU'`, `'KZ'` или `'any'` (по умолчанию); `opts.type`: `'mobile'` или `'any'` (по умолчанию)                                                              |
| `formatAsYouType(partial)`   | `{ value, digits, complete }` для поля ввода                                                                                                                               |

**Страна и тип** определяются по коду: 9xx — мобильные РФ; 3xx, 4xx, 8xx — стационарные РФ (8xx включает 800); 6xx и 7xx — Казахстан (70x, 747, 77x — мобильные; 71x, 72x — стационарные; остальные — `unknown`). Коды на 0, 1, 2 и 5 недействительны. Данных об операторах нет: номера переносятся между операторами, а таблицы устаревают.

**Маска при вводе.** `formatAsYouType` вызывается на каждое изменение поля: `input.value = formatAsYouType(input.value).value`. Ведущая `8` остаётся префиксом (`8 (912) 3`), остальное получает `+7` (`9` → `+7 (9`). Разделители пишутся только перед цифрой, поэтому Backspace всегда удаляет цифру, а удаление любого символа оставляет корректную маску. `digits` — введённые цифры номера без `7`/`8` (до 10), `complete` — номер введён полностью и код действителен. Лишние цифры после полной маски отбрасываются; номер другой страны (`+380…`) возвращается без форматирования. Положение курсора остаётся за UI.

### Регион стационарного номера

```ts
import { phoneRegion } from 'russkit/phone'
import { regionName } from 'russkit/regions'

phoneRegion('+7 (495) 123-45-67') // '77'
phoneRegion('8 812 123-45-67') // '78'
phoneRegion('+7 343 123-45-67') // '66'
regionName(phoneRegion('+7 343 123-45-67')) // 'Свердловская область'
phoneRegion('+7 912 345-67-89') // null
phoneRegion('8 800 555-35-35') // null
```

`phoneRegion(input)` возвращает код субъекта (как в `russkit/regions` и в начале ИНН) по коду ABC стационарного номера РФ, или `null`: для мобильных (9xx) и непривязанных к территории (800 и другие 80x) номеров, для Казахстана, для кодов, которые делят несколько субъектов, и для всего, что не принимает `parsePhone`. Таблица кодов собрана из реестра российской системы и плана нумерации Минцифры (`pnpm data:phone`, ADR 0021). Код относится к субъекту, которому принадлежат не меньше двух третей его номеров, поэтому часть номеров может оказаться в соседнем регионе: в коде 495 есть номера Московской области, в коде 818 — Ненецкого автономного округа. Мобильные номера не поддерживаются: они переносятся между регионами. `phoneRegion` с таблицей весит около 0,5 КБ; `parsePhone` и остальные функции её не подключают.

## Регионы

```ts
import { regionName, regions } from 'russkit/regions'

regionName('77') // 'г. Москва'
regionName('02') // 'Республика Башкортостан'
regionName('99') // undefined
regionName('7') // undefined
regions['86'] // 'Ханты-Мансийский автономный округ — Югра'
Object.keys(regions).length // 89
```

`regions` — неизменяемая таблица «код субъекта → официальное название», `regionName(code)` возвращает название или `undefined`. Код субъекта — две цифры, которыми начинаются ИНН и КПП (коды налоговых органов ФНС). В таблице 89 субъектов из статьи 65 Конституции под их кодами ФНС: 01–79, 83, 86, 87, 89, 90 (Запорожская область) и 91–95. Нет названий у служебных кодов (`99` — межрегиональные инспекции) и у кодов бывших автономных округов, объединённых с соседними регионами в 2005–2008 годах (80–82, 84, 85, 88). Код передаётся строкой ровно из двух цифр: `'7'` и `'077'` дают `undefined`. Коды регионов на автомобильных номерах (`177`, `777`) — другая система и здесь не поддерживаются.

Модуль не зависит от остальных: валидаторы реквизитов и телефонов возвращают код, а названия подключаются только там, где они нужны.

## Интеграция с формами

```ts
import { z } from 'zod'
import { validateInn, messages } from 'russkit/requisites'

const inn = z.string().superRefine((v, ctx) => {
  const r = validateInn(v)
  if (!r.valid) ctx.addIssue({ code: 'custom', message: messages[r.error] })
})
```

## Python

Тот же набор функций с тем же поведением есть для Python 3.11+: `pip install russkit`, импорт `from russkit.words import amount_in_words`. Имена в snake_case, результаты — неизменяемые dataclass, обе реализации проходят общие эталонные тесты из `fixtures/`. Подробнее в [python/README.md](./python/README.md).

## Лицензия

MIT © nightlightmare

---

### English

Russian-specific utilities: plural forms after numbers (`russkit/plural`), numbers and money amounts in words for invoices (`russkit/words`: `amountInWords('1234.56')` → «Одна тысяча двести тридцать четыре рубля 56 копеек», RUB, USD, EUR, CNY, KZT, BYN or a custom currency; pass amounts as strings, or as minor units to `amountInWordsFromMinor`, to avoid float errors; a `bigint` given to `amountInWords` counts rubles; numerals in all six grammatical cases with `declineNumber(2345, 'genitive')` → «двух тысяч трехсот сорока пяти»; decimal fractions and percents as written: `percentToWords('12.5')` → «двенадцать целых пять десятых процента»; ordinals with `ordinalToWords(2027, { case: 'genitive' })` → «две тысячи двадцать седьмого»; the invoice line with VAT, `amountWithVat('12200', { rate: 22 })` → «…, в том числе НДС 22 % — две тысячи двести рублей 00 копеек», with a required rate, VAT included or added and exact half-up rounding to the kopeck; dates for contracts with `dateToWords('2027-01-01')` → «первое января две тысячи двадцать седьмого года», pass `'YYYY-MM-DD'` strings on servers since a `Date` is read in local time), checksum validation of Russian tax and bank identifiers: INN, KPP, OGRN, OGRNIP, SNILS, BIK, settlement and correspondent bank accounts, statistics classifier codes (OKPO with its Rosstat check digit, OKATO and OKTMO by format) format), identity and vehicle document numbers by format (passport with `formatPassport('4509123456')` → `'45 09 123456'`, driver's licence, STS, and PTS with `kind: 'paper' | 'electronic'`), OMS policy and bank card numbers (Luhn), the KIO and GOST R 50577 type 1 licence plates with `validatePlate('a123bc 777')` → `{ valid: true, normalized: 'А123ВС777', region: '777' }`, and VINs with `validateVin(v, { checkDigit })` (17 characters without I, O, Q, Cyrillic look-alikes mapped to Latin; the North American check digit only on request) (`russkit/requisites`; validators return error codes, `messages` holds default Russian texts), and +7 phones for Russia and Kazakhstan (`russkit/phone`: `parsePhone('8 (912) 345-67-89')?.e164` → `'+79123456789'`, `formatPhone(input, 'e164' | 'national' | 'international' | 'mask')`, `isValidPhone(input, { country, type })`, `formatAsYouType(partial)` for input masks, and `phoneRegion(input)` for the subject code of a landline number; country and line type come from a compact prefix table, without operator data). TypeScript, zero dependencies, ESM and CommonJS. A Python port with the same behaviour lives in [`python/`](./python/README.md) (`pip install russkit`).

Subject names (`russkit/regions`): `regionName('77')` → «г. Москва», `regions` maps the two-digit FNS subject codes of the 89 federal subjects (Article 65 of the Constitution) to their official names; service codes such as `99` have none.
