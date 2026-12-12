# 🇷🇺 russkit

[![npm](https://img.shields.io/npm/v/russkit)](https://www.npmjs.com/package/russkit)
[![bundle size](https://img.shields.io/bundlephobia/minzip/russkit)](https://bundlephobia.com/package/russkit)
[![CI](https://github.com/nightlightmare/russkit/actions/workflows/ci.yml/badge.svg)](https://github.com/nightlightmare/russkit/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/russkit)](./LICENSE)

**Всё, что каждый российский проект пишет заново.** Склонение после чисел и проверка реквизитов с контрольными суммами. TypeScript, без зависимостей, ESM и CommonJS, Node 20+, Bun, Deno и браузеры.

```bash
npm i russkit
```

| Модуль               | Что внутри                                                             | Размер (min+gzip) |
| -------------------- | ---------------------------------------------------------------------- | ----------------- |
| `russkit/plural`     | склонение после чисел                                                  | ≤ 0,4 КБ          |
| `russkit/requisites` | ИНН, КПП, ОГРН, ОГРНИП, СНИЛС, БИК, расчётный и корреспондентский счёт | ≤ 1,2 КБ          |

Сумма прописью (`russkit/words`) и телефоны +7 (`russkit/phone`) появятся в следующих версиях.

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
files(7, { hideNumber: true }) // 'файлов'
```

- `plural(n, forms)` возвращает только слово; `pluralize(n, forms, opts?)` возвращает число и слово.
- `forms` всегда три формы: для 1, для 2 и для 5 (`['день', 'дня', 'дней']`).
- `opts.format`: `true` форматирует число через `Intl.NumberFormat('ru-RU')` (разряды через неразрывный пробел); объект передаётся в `Intl.NumberFormat` как есть. Без `format` число выводится как есть, дробная часть через запятую.
- `opts.hideNumber`: вернуть только слово.
- `units`: готовые формы `second`, `minute`, `hour`, `day`, `week`, `month`, `year`, `ruble`, `kopeck`, `item`, `person`.

**Правила.** Берётся абсолютное значение (`-2 файла`). Дробные числа получают форму `few` («1,5 файла», «0,5 файла»). Числа на 11–14 получают форму `many` («11 файлов», «112 файлов»). `bigint` обрабатывается точно при любом размере. `NaN` и `Infinity` получают форму `many`.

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

## Интеграция с формами

```ts
import { z } from 'zod'
import { validateInn, messages } from 'russkit/requisites'

const inn = z.string().superRefine((v, ctx) => {
  const r = validateInn(v)
  if (!r.valid) ctx.addIssue({ code: 'custom', message: messages[r.error] })
})
```

## Лицензия

MIT © nightlightmare

---

### English

Russian-specific utilities: plural forms after numbers (`russkit/plural`) and checksum validation of Russian tax and bank identifiers: INN, KPP, OGRN, OGRNIP, SNILS, BIK, settlement and correspondent bank accounts (`russkit/requisites`). Validators return error codes; `messages` holds default Russian texts. Amount in words and +7 phone parsing are planned. TypeScript, zero dependencies, ESM and CommonJS.
