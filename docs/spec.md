# russkit

> Склонение после чисел, сумма прописью, проверка реквизитов (ИНН, КПП, ОГРН, ОГРНИП, СНИЛС, БИК, расчётный и корреспондентский счёт), разбор и форматирование телефонов +7. Без зависимостей, с TypeScript-типами.

## 1. Название и уникальность

- **npm:** `russkit` свободно (проверено 23.10.2026); `russ-kit` и `russ_kit` свободны. Близкое `rukit` занято, но npm сравнивает имена только без учёта пунктуации, а `russkit` и `rukit` отличаются буквами, поэтому конфликта нет.
- **PyPI:** `russkit` свободно. Для Python-порта целесообразность высокая (см. раздел 9).
- Смысл названия: *Russian kit*, набор инструментов для задач, специфичных для России.

### Почему объединены четыре модуля

Аудитория одна: разработчики российских бизнес-приложений (CRM, интернет-магазины, бухгалтерия, формы для юрлиц). Одна и та же форма «Реквизиты контрагента» использует все модули сразу: ИНН, телефон, сумму прописью в счёте, «3 документа». Модули импортируются раздельно (`russkit/plural`, `russkit/words`, `russkit/requisites`, `russkit/phone`).

## 2. Описания для публикации

**npm `description`:**
`Russian dev toolkit: plural forms, amount in words (сумма прописью), INN/OGRN/SNILS/BIK/account validation, +7 phones. Zero deps.`

**GitHub About:**
`🇷🇺 Склонение после чисел, сумма прописью, проверка ИНН/КПП/ОГРН/СНИЛС/БИК/счетов, телефоны +7. TypeScript, без зависимостей.`

**Keywords:** `russian`, `russia`, `pluralize`, `plural`, `склонение`, `сумма-прописью`, `number-to-words`, `inn`, `ogrn`, `snils`, `bik`, `kpp`, `validation`, `phone`, `requisites`, `реквизиты`.

## 3. Полное описание пакета

### Проблема

Функцию «1 файл / 2 файла / 5 файлов» пишет каждый русскоязычный проект, и половина реализаций ошибается на 11–14 («11 файл»), на дробных числах («1,5 файлов» вместо «1,5 файла») или на отрицательных.

Сумму прописью для счетов, актов и договоров пишут заново или берут пакеты, которые давно не обновлялись, без типов и с ошибками в родах («две тысячи», но «два рубля»; «одна тысяча», но «один рубль»).

Проверку ИНН, ОГРН и СНИЛС копируют с форумов. Часто проверяют только длину, а не контрольные суммы. Проверку расчётного счёта по БИК почти никто не делает, хотя она ловит большинство опечаток при вводе реквизитов.

Телефоны: `libphonenumber-js` весит десятки килобайт ради одной страны, а самописные маски не обрабатывают «8» в начале, пробелы, скобки и «+7 (8…» с лишней восьмёркой.

### Решение

Четыре модуля с типами, исчерпывающими тестами и понятными кодами ошибок, которые легко перевести в сообщения формы.

## 4. API

### 4.1 `russkit/plural`

```ts
type Forms = readonly [one: string, few: string, many: string]; // ['файл', 'файла', 'файлов']

function plural(n: number | bigint, forms: Forms): string;          // → 'файлов'
function pluralize(n: number | bigint, forms: Forms, opts?: {
  format?: boolean | Intl.NumberFormatOptions;  // true: «1 234 файла» с неразрывным пробелом
  hideNumber?: boolean;
}): string;                                     // → '5 файлов'

// Фабрика для частых слов
function createPlural(forms: Forms): (n: number | bigint, opts?: Parameters<typeof pluralize>[2]) => string;

// Готовые формы для единиц времени и частых слов
const units: {
  second: Forms; minute: Forms; hour: Forms; day: Forms; week: Forms; month: Forms; year: Forms;
  ruble: Forms; kopeck: Forms; item: Forms; person: Forms;
};
```

**Правила:** берётся абсолютное значение; для дробных используется форма `few` («1,5 файла», «0,5 файла»), что соответствует норме; 11–14 дают форму `many`; для `bigint` расчёт идёт без потери точности. Если задан `format`, форма выбирается по выведенному числу: `pluralize(1, forms, { format: { minimumFractionDigits: 1 } })` → «1,0 файла».

### 4.2 `russkit/words`

```ts
type Gender = 'm' | 'f' | 'n';

function numberToWords(n: number | bigint, opts?: { gender?: Gender }): string;
// numberToWords(2, { gender: 'f' }) → 'две'
// numberToWords(1_000_001n) → 'один миллион один'

interface CurrencyDef { major: { forms: Forms; gender: Gender }; minor: { forms: Forms; gender: Gender }; minorUnits: number }
const currencies: Record<'RUB' | 'USD' | 'EUR' | 'CNY' | 'KZT' | 'BYN', CurrencyDef>;

interface AmountOptions {
  currency?: keyof typeof currencies | CurrencyDef;  // по умолчанию 'RUB'
  minor?: 'digits' | 'words' | 'none';              // по умолчанию 'digits': «56 копеек»
  capitalize?: boolean;                             // по умолчанию true
  zeroMinor?: boolean;                              // показывать «00 копеек»; по умолчанию true
}

function amountInWords(amount: number | string | bigint, opts?: AmountOptions): string;
// amountInWords(1234.56) → 'Одна тысяча двести тридцать четыре рубля 56 копеек'
// amountInWords('1000000.00', { minor: 'words' }) → 'Один миллион рублей ноль копеек'
// amountInWords(100n) → 'Сто рублей 00 копеек'

function amountInWordsFromMinor(minor: bigint | number | string, opts?: AmountOptions): string;
// amountInWordsFromMinor(123456n) → 'Одна тысяча двести тридцать четыре рубля 56 копеек'
```

Входная строка (`'1234.56'`, `'1 234,56'`) парсится без потерь, чтобы избежать ошибок плавающей точки. Для денег рекомендуется передавать строку или копейки в `amountInWordsFromMinor`, и это рекомендация в README.

Примечание (решение мейнтейнера, PR #9): `amount` в `amountInWords` всегда в основных единицах (рублях), в том числе `bigint`. Целое количество дробных единиц (копеек) передаётся в `amountInWordsFromMinor`, число знаков берётся из `minorUnits` валюты; нецелое значение даёт `RangeError`. `minor: 'none'` отбрасывает копейки без округления. Число читается через `String(n)` с округлением половины вверх; экспоненциальная запись даёт `RangeError`. Диапазон: до квинтиллионов (меньше 10^21).

### 4.3 `russkit/requisites`

```ts
type ValidationResult<E extends string> =
  | { valid: true; normalized: string }
  | { valid: false; error: E };

type CommonError = 'empty' | 'not_digits' | 'wrong_length' | 'checksum';

function validateInn(v: string): ValidationResult<CommonError> & { kind?: 'legal' | 'individual' };
function validateKpp(v: string): ValidationResult<'empty' | 'wrong_format'>;
function validateOgrn(v: string): ValidationResult<CommonError>;    // 13 цифр
function validateOgrnip(v: string): ValidationResult<CommonError>;  // 15 цифр
function validateSnils(v: string): ValidationResult<CommonError>;   // принимает '112-233-445 95'
function validateBik(v: string): ValidationResult<'empty' | 'not_digits' | 'wrong_length' | 'wrong_prefix'>;
function validateAccount(account: string, bik: string): ValidationResult<CommonError | 'invalid_bik'>;         // расчётный
function validateCorrAccount(account: string, bik: string): ValidationResult<CommonError | 'invalid_bik'>;     // корреспондентский

// Форматирование для отображения
function formatSnils(v: string): string;   // '11223344595' → '112-233-445 95'

// Тексты ошибок по умолчанию (можно заменить своими)
const messages: Record<string, string>;    // { checksum: 'Неверное контрольное число', ... }
```

`normalized` содержит значение без пробелов и дефисов, готовое для сохранения в БД.

### 4.4 `russkit/phone`

```ts
interface ParsedPhone {
  e164: string;               // '+79123456789'
  national: string;           // '8 (912) 345-67-89'
  international: string;      // '+7 912 345-67-89'
  type: 'mobile' | 'landline' | 'unknown';
  country: 'RU' | 'KZ';       // +7 6xx/7xx → Казахстан
}

function parsePhone(input: string): ParsedPhone | null;
function formatPhone(input: string, style?: 'e164' | 'national' | 'international' | 'mask'): string | null;
function isValidPhone(input: string, opts?: { country?: 'RU' | 'KZ' | 'any'; type?: 'mobile' | 'any' }): boolean;

// Форматирование «по мере ввода» для input
function formatAsYouType(partial: string): { value: string; digits: string; complete: boolean };
```

Принимаются форматы `8 912 345 67 89`, `+7(912)3456789`, `79123456789`, `9123456789`, `+7 8 912…` (лишняя восьмёрка), а также буквенные и иные мусорные символы, которые отбрасываются.

## 5. Архитектура

```
russkit/
├─ src/
│  ├─ plural/
│  │  ├─ rule.ts           # чистая функция выбора формы, number и bigint
│  │  ├─ units.ts
│  │  └─ index.ts
│  ├─ words/
│  │  ├─ dictionary.ts     # единицы, десятки, сотни; рода для 1 и 2
│  │  ├─ scales.ts         # тысяча (ж. р.), миллион, миллиард, триллион… (м. р.)
│  │  ├─ decimal.ts        # точный разбор строковых сумм без float
│  │  ├─ currencies.ts
│  │  └─ index.ts          # зависит от plural
│  ├─ requisites/
│  │  ├─ checksum.ts       # общая функция взвешенной суммы
│  │  ├─ inn.ts  kpp.ts  ogrn.ts  snils.ts  bik.ts  account.ts
│  │  ├─ messages.ts
│  │  └─ index.ts
│  ├─ phone/
│  │  ├─ normalize.ts      # очистка, обработка 8/7/+7
│  │  ├─ ranges.ts         # коды: 9xx — мобильные РФ, 3xx/4xx/8xx — стационарные, 6xx/7xx — KZ
│  │  ├─ format.ts
│  │  └─ index.ts
│  └─ index.ts
└─ package.json            # exports: ".", "./plural", "./words", "./requisites", "./phone"
```

**Алгоритмы контрольных сумм** (реализованы и проверены на эталонных значениях):

| Реквизит | Алгоритм |
|---|---|
| ИНН 10 | веса 2,4,10,3,5,9,4,6,8; сумма mod 11 mod 10 = 10-я цифра |
| ИНН 12 | 11-я: веса 7,2,4,10,3,5,9,4,6,8; 12-я: веса 3,7,2,4,10,3,5,9,4,6,8; обе mod 11 mod 10 |
| ОГРН | первые 12 цифр как число mod 11 mod 10 = 13-я |
| ОГРНИП | первые 14 цифр как число mod 13 mod 10 = 15-я |
| СНИЛС | веса 9…1 на первые 9 цифр; < 100 → сумма; 100 или 101 → 00; > 101 → mod 101, и 100 → 00. Проверка выполняется только для номеров больше 001-001-998 |
| Расчётный счёт | 3 последние цифры БИК + 20 цифр счёта; веса 7,1,3 циклично; сумма младших разрядов произведений mod 10 = 0 |
| Корр. счёт | «0» + 5-я и 6-я цифры БИК + 20 цифр счёта; тот же алгоритм |

Эталоны для тестов (проверены): ИНН `7707083893` и `500100732259`, ОГРН `1027700132195`, ОГРНИП `304500116000157`, СНИЛС `112-233-445 95`, БИК `044525225` с корр. счётом `30101810400000000225` и расчётным счётом `40702810078000000000`.

Для ОГРН и ОГРНИП деление больших чисел выполняется через `BigInt` или поразрядный остаток, а не через `Number`, иначе теряется точность.

**Прочие решения:**

- Модуль `words` зависит от `plural`; остальные модули независимы.
- Тексты ошибок отделены от кодов: валидаторы возвращают коды, а `messages` даёт русские тексты по умолчанию. Это удобно для i18n и для форм с собственными формулировками.
- Диапазоны телефонных кодов хранятся компактной таблицей префиксов; данные о конкретных операторах в ядро не входят (они меняются из-за переноса номеров и раздувают размер).
- **Бюджет размера:** plural ≤ 0,4 КБ, words ≤ 1,5 КБ, requisites ≤ 1,2 КБ, phone ≤ 1 КБ min+gzip. Бюджет модуля относится к типичному импорту (например, `plural` без `units`, `words` как `{ amountInWords, numberToWords }`); у полного subpath со всеми экспортами свой лимит в `size-limit`.

## 6. Тест-план

### 6.1 plural

- Таблица 0–200 сверяется с эталоном, построенным через `Intl.PluralRules('ru')`. Для целых чисел правила совпадают, и это независимый оракул.
- Дроби (0,5; 1,5; 2,25), отрицательные числа, `bigint` больше 2^53, `NaN` и `Infinity` (документированное поведение: форма `many`).
- Форматирование с неразрывным пробелом в разрядах.

### 6.2 words

- Таблица ручных эталонов на 300+ чисел: 0, 1, 2 во всех родах, 11–19, круглые десятки и сотни, 1000/2000/5000 (тысяча, тысячи, тысяч), 21 000 («двадцать одна тысяча»), 1 000 000, 1 001 001, максимум (триллионы и выше).
- Суммы: копейки 0, 1, 2, 5, 11, 21; `'0.1'` → 10 копеек; строковые входы с пробелами и запятой; число с плавающей точкой `0.1 + 0.2` (документировано: рекомендуется строка).
- Каждая валюта: правильные рода (евро — средний род без склонения, юань, тенге).
- Property-based: для любого целого n в диапазоне 0–10^12 результат не пустой, без двойных пробелов, все слова из словаря. Обратный парсер `wordsToNumber` в dev-зависимостях тестов позволяет проверить круг n → words → n.

### 6.3 requisites

- Эталонные валидные значения из таблицы выше, плюс выборка реальных реквизитов крупных публичных организаций (из открытых источников, 50+ на каждый тип).
- Невалидные: изменение каждой цифры в каждой позиции валидного значения должно ломать контрольную сумму (кроме известных коллизий mod 11 → 10 → 0, которые документируются отдельным тестом).
- Нормализация: пробелы, дефисы, неразрывные пробелы, полноширинные цифры.
- Граничные случаи СНИЛС: суммы ровно 99, 100, 101, 102; номера до 001-001-998 (проверка не применяется).
- Property-based: генератор валидного ИНН (вычисляет контрольные цифры) → `validateInn` всегда `valid`; генератор валидного счёта для случайного БИК → `validateAccount` всегда `valid`.

### 6.4 phone

- 100+ форматов ввода одного и того же номера дают один `e164`.
- Мобильные и стационарные номера, номера Казахстана, неполные номера (возврат `null`), лишние цифры, международные номера других стран (`null` при `country: 'RU'`).
- `formatAsYouType`: каждая префиксная последовательность ввода даёт корректную частичную маску, удаление символов не ломает маску.

### 6.5 Общее

- Матрица: Vitest на Node 22/24, smoke-тест `dist` на Node 20, Bun и Deno, браузеры.
- Покрытие 100 % строк для `requisites` и `plural`, ≥ 95 % для остальных.
- `publint`, `attw`, `size-limit`.

## 7. README для GitHub

````markdown
# 🇷🇺 russkit

[![npm](https://img.shields.io/npm/v/russkit)](https://www.npmjs.com/package/russkit)
[![bundle size](https://img.shields.io/bundlephobia/minzip/russkit)](https://bundlephobia.com/package/russkit)
[![license](https://img.shields.io/npm/l/russkit)](./LICENSE)

**Всё, что каждый российский проект пишет заново.** Склонение после чисел, сумма прописью, проверка реквизитов с контрольными суммами, телефоны +7. TypeScript, без зависимостей, ~4 КБ на всё.

```bash
npm i russkit
```

## Склонение после чисел

```ts
import { pluralize, units } from 'russkit/plural';

pluralize(1, ['файл', 'файла', 'файлов']);   // '1 файл'
pluralize(12, ['файл', 'файла', 'файлов']);  // '12 файлов'
pluralize(1.5, ['файл', 'файла', 'файлов']); // '1,5 файла'
pluralize(3, units.day);                      // '3 дня'
```

## Сумма прописью

```ts
import { amountInWords } from 'russkit/words';

amountInWords('1234.56');
// 'Одна тысяча двести тридцать четыре рубля 56 копеек'

amountInWords('2000000', { currency: 'USD', minor: 'none' });
// 'Два миллиона долларов США'
```

Передавайте суммы строкой или в копейках через `amountInWordsFromMinor`, чтобы избежать ошибок плавающей точки.

## Проверка реквизитов

```ts
import { validateInn, validateAccount, messages } from 'russkit/requisites';

validateInn('7707083893');
// { valid: true, normalized: '7707083893', kind: 'legal' }

const r = validateAccount('40702810078000000001', '044525225');
if (!r.valid) showError(messages[r.error]); // 'Неверное контрольное число'
```

| Функция | Что проверяет |
|---|---|
| `validateInn` | ИНН юрлица (10) и физлица/ИП (12), контрольные цифры |
| `validateKpp` | формат КПП |
| `validateOgrn`, `validateOgrnip` | ОГРН (13) и ОГРНИП (15), контрольная цифра |
| `validateSnils` | СНИЛС, контрольное число |
| `validateBik` | формат БИК |
| `validateAccount` | расчётный счёт по БИК |
| `validateCorrAccount` | корреспондентский счёт по БИК |

Проверка счёта по БИК ловит большинство опечаток при вводе реквизитов: одну неверную цифру или перестановку соседних.

## Телефоны

```ts
import { parsePhone, formatPhone, formatAsYouType } from 'russkit/phone';

parsePhone('8 (912) 345-67-89')?.e164;           // '+79123456789'
formatPhone('79123456789', 'national');          // '8 (912) 345-67-89'
formatAsYouType('+7912345').value;               // '+7 (912) 345'
```

Без `libphonenumber-js` и его 100+ КБ, если вам нужен только +7.

## Интеграция с формами

```ts
import { z } from 'zod';
import { validateInn, messages } from 'russkit/requisites';

const inn = z.string().superRefine((v, ctx) => {
  const r = validateInn(v);
  if (!r.valid) ctx.addIssue({ code: 'custom', message: messages[r.error] });
});
```

## Лицензия

MIT © Your Name

---

### English

Russian-specific utilities: plural forms, amount in words for invoices, checksum validation of Russian tax and bank identifiers (INN, OGRN, SNILS, BIK, bank accounts), and +7 phone parsing. TypeScript, zero dependencies.
````

## 8. Особенности для npm

```json
{
  "name": "russkit",
  "description": "Russian dev toolkit: plural forms, amount in words (сумма прописью), INN/OGRN/SNILS/BIK/account validation, +7 phones. Zero deps.",
  "keywords": ["russian", "pluralize", "plural", "склонение", "сумма-прописью", "number-to-words", "inn", "ogrn", "snils", "bik", "kpp", "validation", "phone", "реквизиты"],
  "sideEffects": false,
  "exports": {
    ".":             { "types": "./dist/index.d.ts",      "import": "./dist/index.js",      "require": "./dist/index.cjs" },
    "./plural":      { "types": "./dist/plural.d.ts",     "import": "./dist/plural.js",     "require": "./dist/plural.cjs" },
    "./words":       { "types": "./dist/words.d.ts",      "import": "./dist/words.js",      "require": "./dist/words.cjs" },
    "./requisites":  { "types": "./dist/requisites.d.ts", "import": "./dist/requisites.js", "require": "./dist/requisites.cjs" },
    "./phone":       { "types": "./dist/phone.d.ts",      "import": "./dist/phone.js",      "require": "./dist/phone.cjs" }
  }
}
```

npm ищет и по кириллическим ключевым словам, поэтому их стоит сохранить. Английская секция в конце README нужна иностранным разработчикам, работающим с российскими клиентами.

## 9. PyPI: Python-порт

Высокая ценность: бэкенды на Django и FastAPI тоже валидируют реквизиты и генерируют счета с суммой прописью (PDF, 1С-выгрузки). Имя `russkit` на PyPI свободно.

**PyPI summary:** `Russian dev toolkit: plural forms, amount in words, INN/OGRN/SNILS/BIK/account validation, +7 phones. Pure Python, typed.`

**Классификаторы:** `Natural Language :: Russian`, `Programming Language :: Python :: 3.11`…`3.15` (поддерживаются версии ≥ 3.11, см. ADR 0013 и issue #4), `License :: OSI Approved :: MIT License`, `Typing :: Typed`, `Framework :: Django`, `Framework :: Pydantic :: 2` (после появления интеграций).

````markdown
# 🇷🇺 russkit

Склонение после чисел, сумма прописью, проверка реквизитов с контрольными суммами и телефоны +7. Чистый Python, без зависимостей, с типами.

```bash
pip install russkit
```

```python
from russkit.plural import pluralize
from russkit.words import amount_in_words
from russkit.requisites import validate_inn, validate_account
from russkit.phone import parse_phone
from decimal import Decimal

pluralize(5, ("файл", "файла", "файлов"))      # '5 файлов'
amount_in_words(Decimal("1234.56"))            # 'Одна тысяча двести тридцать четыре рубля 56 копеек'
validate_inn("7707083893").valid               # True
validate_account("40702810078000000000", "044525225").valid  # True
parse_phone("8 (912) 345-67-89").e164          # '+79123456789'
```

### Pydantic

```python
from typing import Annotated
from pydantic import BaseModel, AfterValidator
from russkit.contrib.pydantic import Inn, Snils, RuPhone

class Company(BaseModel):
    inn: Inn
    phone: RuPhone
```

### Django

```python
from russkit.contrib.django import InnValidator

inn = models.CharField(max_length=12, validators=[InnValidator()])
```

MIT © Your Name
````

Общие тестовые фикстуры (JSON с эталонами для всех модулей) хранятся в одном репозитории и используются обеими реализациями.

## 10. План расширения

### Этап 1: MVP (v0.1–v0.4)

1. **v0.1:** `plural` и `requisites`: самые массовые задачи.
2. **v0.2:** `words` (сумма прописью, валюты).
3. **v0.3:** `phone` с `formatAsYouType`.
4. **v0.4:** Python-порт с общими фикстурами.

### Этап 2: углубление модулей

- **`russkit/words`:**
  - склонение числительных по падежам (`numberToWords(5, { case: 'genitive' })` → «пяти»), нужно для юридических текстов («в течение тридцати дней»);
  - порядковые числительные («двадцать первое мая»);
  - дата прописью для договоров («первое января две тысячи двадцать седьмого года»);
  - проценты и доли прописью («двенадцать целых пять десятых процента»);
  - сумма прописью с НДС одной функцией («…, в том числе НДС 20 % …»).
- **`russkit/requisites`:**
  - ОКПО, ОКТМО, ОКАТО: форматы и контрольные числа для тех, у кого они есть;
  - полис ОМС (16 цифр, алгоритм Луна), номер банковской карты (Луна) и ИНН нерезидента (КИО);
  - номер паспорта РФ (формат серии и номера, без проверки по базам), водительского удостоверения, СТС и ПТС (форматы);
  - госномер автомобиля (допустимые буквы с латинскими двойниками, регион);
  - VIN (контрольная цифра для североамериканских VIN опционально);
  - валидация КПП с учётом кода причины постановки на учёт;
  - определение региона по ИНН, ОГРН и КПП (первые цифры — код налоговой) и типа организации по ОГРН (1/5 — юрлицо, 3 — ИП).
- **`russkit/phone`:**
  - определение региона по коду для стационарных номеров (компактная таблица кодов);
  - опционально модуль `russkit/phone-operators` с диапазонами из реестра Минцифры. Отдельный subpath, так как данные тяжёлые и устаревают, плюс скрипт обновления из открытого реестра в CI раз в месяц.
- **`russkit/plural`:** склонение ФИО по падежам (`declineName({ last, first, middle }, 'dative')`, «Иванову Ивану Ивановичу»). Очень частая задача для документов и рассылок; требует словаря исключений, поэтому вероятно отдельный subpath `russkit/names`.

### Этап 3: новые модули

- **`russkit/text`:**
  - транслитерация по ГОСТ 7.79-2000, ICAO (как в загранпаспорте) и для URL-slug;
  - типограф: неразрывные пробелы после предлогов, кавычки-ёлочки, тире, ₽;
  - конвертация раскладки («ghbdtn» → «привет») для поисковых полей.
- **`russkit/money`:** форматирование сумм по правилам Банка России («1 234,56 ₽»), безопасная арифметика в копейках, распределение суммы по позициям без потери копейки.
- **`russkit/calendar`:** производственный календарь (рабочие дни, переносы, праздники) с данными на несколько лет и функциями `addBusinessDays`, `isWorkday`. Очень востребовано (сроки по договорам, SLA), но данные требуют ежегодного обновления, поэтому subpath и автоматизированное обновление.
- **`russkit/address`:** нормализация почтового индекса, сокращения («ул.», «пр-кт», «д.», «корп.») и разбор адреса на компоненты эвристиками (без ФИАС, он огромен; интеграция с ФИАС и DaData как опциональные адаптеры).

### Этап 4: интеграции

- `russkit/zod` и `russkit/valibot`: готовые схемы (`zInn()`, `zSnils()`, `zRuPhone()`) с русскими сообщениями.
- React-хук `usePhoneMask` и компонент-маска для популярных UI-библиотек в отдельном пакете `@russkit/react`.
- Python: `russkit.contrib.django` (валидаторы и поля форм), `russkit.contrib.pydantic` (типы), DRF-сериализаторы.
- Генератор тестовых данных: `fake.inn()`, `fake.snils()`, `fake.account(bik)` с корректными контрольными суммами для тестов и сидов. Сами пользователи это часто ищут, и это даёт отдельный трафик.

### Этап 5: продвижение

- Статья на Хабре «Как правильно проверять реквизиты в формах: контрольные суммы, о которых вы не знали».
- Онлайн-демо на GitHub Pages: проверка реквизитов и сумма прописью (сама по себе SEO-страница с трафиком из поиска).
- Публикация в русскоязычных Telegram-каналах для фронтенд- и бэкенд-разработчиков.

### Метрики

Загрузки npm и PyPI, количество issues с найденными ошибками в эталонах (цель: ноль), запросы новых реквизитов как сигнал приоритетов этапа 2.
