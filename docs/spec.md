# russkit

> Plural forms after numbers, amounts in words, validation of requisites (INN, KPP, OGRN, OGRNIP, SNILS, BIK, settlement and correspondent accounts), parsing and formatting of +7 phones. Zero dependencies, with TypeScript types.

## 1. Name and availability

- **npm:** `russkit` is free (checked 23.10.2026); `russ-kit` and `russ_kit` are free. The similar `rukit` is taken, but npm only compares names with punctuation removed, and `russkit` and `rukit` differ in letters, so there is no conflict.
- **PyPI:** `russkit` is free. A Python port is well worth doing (see section 9).
- Meaning of the name: *Russian kit*, a set of tools for Russia-specific tasks.

### Why the four modules are combined

They share one audience: developers of Russian business applications (CRM, online shops, accounting, forms for legal entities). A single "Counterparty requisites" form uses all modules at once: INN, phone, amount in words on the invoice, «3 документа». The modules are imported separately (`russkit/plural`, `russkit/words`, `russkit/requisites`, `russkit/phone`).

## 2. Descriptions for publishing

**npm `description`:**
`Russian dev toolkit: plural forms, amount in words (сумма прописью), INN/OGRN/SNILS/BIK/account validation, +7 phones. Zero deps.`

**GitHub About:**
`🇷🇺 Склонение после чисел, сумма прописью, проверка ИНН/КПП/ОГРН/СНИЛС/БИК/счетов, телефоны +7. TypeScript, без зависимостей.`

**Keywords:** `russian`, `russia`, `pluralize`, `plural`, `склонение`, `сумма-прописью`, `number-to-words`, `inn`, `ogrn`, `snils`, `bik`, `kpp`, `validation`, `phone`, `requisites`, `реквизиты`.

## 3. Full package description

### Problem

Every Russian-language project writes its own «1 файл / 2 файла / 5 файлов» function, and half of the implementations get 11–14 wrong («11 файл»), fractional numbers wrong («1,5 файлов» instead of «1,5 файла»), or negative numbers wrong.

Amounts in words for invoices, acts and contracts are written from scratch, or taken from packages that have not been updated in a long time, have no types and get genders wrong («две тысячи» but «два рубля»; «одна тысяча» but «один рубль»).

INN, OGRN and SNILS validation is copied from forums. Often only the length is checked, not the checksums. Almost nobody checks the settlement account against the BIK, even though that check catches most typos when requisites are entered.

Phones: `libphonenumber-js` weighs tens of kilobytes for the sake of one country, and hand-written masks do not handle a leading "8", spaces, parentheses, or «+7 (8…» with an extra eight.

### Solution

Four modules with types, exhaustive tests and clear error codes that are easy to turn into form messages.

## 4. API

### 4.1 `russkit/plural`

```ts
type Forms = readonly [one: string, few: string, many: string]; // ['файл', 'файла', 'файлов']

function plural(n: number | bigint, forms: Forms): string;          // → 'файлов'
function pluralize(n: number | bigint, forms: Forms, opts?: {
  format?: boolean | Intl.NumberFormatOptions;  // true: «1 234 файла» with a non-breaking space
  hideNumber?: boolean;
}): string;                                     // → '5 файлов'

// Factory for frequent words
function createPlural(forms: Forms): (n: number | bigint, opts?: Parameters<typeof pluralize>[2]) => string;

// Ready-made forms for time units and frequent words
const units: {
  second: Forms; minute: Forms; hour: Forms; day: Forms; week: Forms; month: Forms; year: Forms;
  ruble: Forms; kopeck: Forms; item: Forms; person: Forms;
};
```

**Rules:** the absolute value is used; fractional numbers take the `few` form («1,5 файла», «0,5 файла»), which matches the norm; 11–14 take the `many` form; `bigint` is handled without loss of precision. If `format` is set, the form is chosen by the printed number: `pluralize(1, forms, { format: { minimumFractionDigits: 1 } })` → «1,0 файла».

### 4.2 `russkit/words`

```ts
type Gender = 'm' | 'f' | 'n';

function numberToWords(n: number | bigint, opts?: { gender?: Gender }): string;
// numberToWords(2, { gender: 'f' }) → 'две'
// numberToWords(1_000_001n) → 'один миллион один'

interface CurrencyDef { major: { forms: Forms; gender: Gender }; minor: { forms: Forms; gender: Gender }; minorUnits: number }
const currencies: Record<'RUB' | 'USD' | 'EUR' | 'CNY' | 'KZT' | 'BYN', CurrencyDef>;

interface AmountOptions {
  currency?: keyof typeof currencies | CurrencyDef;  // default 'RUB'
  minor?: 'digits' | 'words' | 'none';              // default 'digits': «56 копеек»
  capitalize?: boolean;                             // default true
  zeroMinor?: boolean;                              // show «00 копеек»; default true
}

function amountInWords(amount: number | string | bigint, opts?: AmountOptions): string;
// amountInWords(1234.56) → 'Одна тысяча двести тридцать четыре рубля 56 копеек'
// amountInWords('1000000.00', { minor: 'words' }) → 'Один миллион рублей ноль копеек'
// amountInWords(100n) → 'Сто рублей 00 копеек'

function amountInWordsFromMinor(minor: bigint | number | string, opts?: AmountOptions): string;
// amountInWordsFromMinor(123456n) → 'Одна тысяча двести тридцать четыре рубля 56 копеек'
```

An input string (`'1234.56'`, `'1 234,56'`) is parsed without loss to avoid floating-point errors. For money, pass a string, or kopecks to `amountInWordsFromMinor`; the README gives this recommendation.

Note (maintainer decision, PR #9): `amount` in `amountInWords` is always in major units (rubles), `bigint` included. A whole number of minor units (kopecks) is passed to `amountInWordsFromMinor`, and the number of digits comes from the currency's `minorUnits`; a non-integer value gives a `RangeError`. `minor: 'none'` drops the kopecks without rounding. A number is read through `String(n)` with round half up; exponential notation gives a `RangeError`. Range: up to quintillions (less than 10^21).

### 4.3 `russkit/requisites`

```ts
type ValidationResult<E extends string> =
  | { valid: true; normalized: string }
  | { valid: false; error: E };

type CommonError = 'empty' | 'not_digits' | 'wrong_length' | 'checksum';

function validateInn(v: string): ValidationResult<CommonError> & { kind?: 'legal' | 'individual' };
function validateKpp(v: string): ValidationResult<'empty' | 'wrong_format'>;
function validateOgrn(v: string): ValidationResult<CommonError>;    // 13 digits
function validateOgrnip(v: string): ValidationResult<CommonError>;  // 15 digits
function validateSnils(v: string): ValidationResult<CommonError>;   // accepts '112-233-445 95'
function validateBik(v: string): ValidationResult<'empty' | 'not_digits' | 'wrong_length' | 'wrong_prefix'>;
function validateAccount(account: string, bik: string): ValidationResult<CommonError | 'invalid_bik'>;         // settlement
function validateCorrAccount(account: string, bik: string): ValidationResult<CommonError | 'invalid_bik'>;     // correspondent

// Formatting for display
function formatSnils(v: string): string;   // '11223344595' → '112-233-445 95'

// Default error texts (can be replaced with your own)
const messages: Record<string, string>;    // { checksum: 'Неверное контрольное число', ... }
```

`normalized` holds the value without spaces or hyphens, ready to be stored in the database.

### 4.4 `russkit/phone`

```ts
interface ParsedPhone {
  e164: string;               // '+79123456789'
  national: string;           // '8 (912) 345-67-89'
  international: string;      // '+7 912 345-67-89'
  type: 'mobile' | 'landline' | 'unknown';
  country: 'RU' | 'KZ';       // +7 6xx/7xx → Kazakhstan
}

function parsePhone(input: string): ParsedPhone | null;
function formatPhone(input: string, style?: 'e164' | 'national' | 'international' | 'mask'): string | null;
function isValidPhone(input: string, opts?: { country?: 'RU' | 'KZ' | 'any'; type?: 'mobile' | 'any' }): boolean;

// "As you type" formatting for an input
function formatAsYouType(partial: string): { value: string; digits: string; complete: boolean };
```

Accepted formats are `8 912 345 67 89`, `+7(912)3456789`, `79123456789`, `9123456789`, `+7 8 912…` (extra eight), as well as letters and other junk characters, which are dropped.

## 5. Architecture

```
russkit/
├─ src/
│  ├─ plural/
│  │  ├─ rule.ts           # pure form selection function, number and bigint
│  │  ├─ units.ts
│  │  └─ index.ts
│  ├─ words/
│  │  ├─ dictionary.ts     # units, tens, hundreds; genders for 1 and 2
│  │  ├─ scales.ts         # тысяча (fem.), миллион, миллиард, триллион… (masc.)
│  │  ├─ decimal.ts        # exact parsing of string amounts without float
│  │  ├─ currencies.ts
│  │  └─ index.ts          # depends on plural
│  ├─ requisites/
│  │  ├─ checksum.ts       # shared weighted sum function
│  │  ├─ inn.ts  kpp.ts  ogrn.ts  snils.ts  bik.ts  account.ts
│  │  ├─ messages.ts
│  │  └─ index.ts
│  ├─ phone/
│  │  ├─ normalize.ts      # cleanup, handling of 8/7/+7
│  │  ├─ ranges.ts         # codes: 9xx — RU mobile, 3xx/4xx/8xx — landline, 6xx/7xx — KZ
│  │  ├─ format.ts
│  │  └─ index.ts
│  └─ index.ts
└─ package.json            # exports: ".", "./plural", "./words", "./requisites", "./phone"
```

**Checksum algorithms** (implemented and verified against reference values):

| Requisite | Algorithm |
|---|---|
| INN 10 | weights 2,4,10,3,5,9,4,6,8; sum mod 11 mod 10 = 10th digit |
| INN 12 | 11th: weights 7,2,4,10,3,5,9,4,6,8; 12th: weights 3,7,2,4,10,3,5,9,4,6,8; both mod 11 mod 10 |
| OGRN | first 12 digits as a number mod 11 mod 10 = 13th |
| OGRNIP | first 14 digits as a number mod 13 mod 10 = 15th |
| SNILS | weights 9…1 on the first 9 digits; < 100 → the sum; 100 or 101 → 00; > 101 → mod 101, and 100 → 00. The check applies only to numbers greater than 001-001-998 |
| Settlement account | last 3 digits of the BIK + 20 digits of the account; weights 7,1,3 cyclically; sum of the last digits of the products mod 10 = 0 |
| Corr. account | "0" + 5th and 6th digits of the BIK + 20 digits of the account; same algorithm |

Reference values for tests (verified): INN `7707083893` and `500100732259`, OGRN `1027700132195`, OGRNIP `304500116000157`, SNILS `112-233-445 95`, BIK `044525225` with correspondent account `30101810400000000225` and settlement account `40702810078000000000`.

For OGRN and OGRNIP, division of large numbers is done with `BigInt` or a digit-by-digit remainder, not with `Number`, otherwise precision is lost.

**Other decisions:**

- The `words` module depends on `plural`; the other modules are independent.
- Error texts are separate from codes: validators return codes, and `messages` gives default Russian texts. This helps with i18n and with forms that have their own wording.
- Phone code ranges are stored as a compact prefix table; data about specific operators is not part of the core (it changes because of number porting and inflates the size).
- **Size budget:** plural ≤ 0.4 KB, words ≤ 1.5 KB, requisites ≤ 1.2 KB, phone ≤ 1 KB min+gzip. A module's budget applies to its typical import (for example, `plural` without `units`, `words` as `{ amountInWords, numberToWords }`); the full subpath with all exports has its own limit in `size-limit`.

## 6. Test plan

### 6.1 plural

- A table for 0–200 is compared with a reference built with `Intl.PluralRules('ru')`. For integers the rules match, so it is an independent oracle.
- Fractions (0.5; 1.5; 2.25), negative numbers, `bigint` greater than 2^53, `NaN` and `Infinity` (documented behaviour: the `many` form).
- Formatting with a non-breaking space between digit groups.

### 6.2 words

- A table of hand-written reference values for 300+ numbers: 0, 1, 2 in all genders, 11–19, round tens and hundreds, 1000/2000/5000 (тысяча, тысячи, тысяч), 21 000 («двадцать одна тысяча»), 1 000 000, 1 001 001, the maximum (trillions and beyond).
- Amounts: kopecks 0, 1, 2, 5, 11, 21; `'0.1'` → 10 kopecks; string inputs with spaces and a comma; the floating-point number `0.1 + 0.2` (documented: a string is recommended).
- Every currency: correct genders (euro is neuter and indeclinable, yuan, tenge).
- Property-based: for any integer n in the range 0–10^12 the result is not empty, has no double spaces, and all words come from the dictionary. A reverse parser `wordsToNumber` in the test dev dependencies makes it possible to check the round trip n → words → n.

### 6.3 requisites

- The valid reference values from the table above, plus a sample of real requisites of large public organizations (from open sources, 50+ for each type).
- Invalid: changing any digit in any position of a valid value must break the checksum (except the known mod 11 → 10 → 0 collisions, which are documented by a separate test).
- Normalization: spaces, hyphens, non-breaking spaces, full-width digits.
- SNILS edge cases: sums of exactly 99, 100, 101, 102; numbers up to 001-001-998 (the check does not apply).
- Property-based: a valid INN generator (computes the check digits) → `validateInn` is always `valid`; a valid account generator for a random BIK → `validateAccount` is always `valid`.

### 6.4 phone

- 100+ input formats of the same number give one `e164`.
- Mobile and landline numbers, Kazakhstan numbers, incomplete numbers (return `null`), extra digits, international numbers of other countries (`null` with `country: 'RU'`).
- `formatAsYouType`: every input prefix sequence gives a correct partial mask, and deleting characters does not break the mask.

### 6.5 General

- Matrix: Vitest on Node 22/24, a `dist` smoke test on Node 20, Bun and Deno, browsers.
- 100 % line coverage for `requisites` and `plural`, ≥ 95 % for the rest.
- `publint`, `attw`, `size-limit`.

## 7. README for GitHub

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

## 8. npm specifics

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

npm also searches by Cyrillic keywords, so they are worth keeping. The English section at the end of the README is for foreign developers who work with Russian clients.

## 9. PyPI: Python port

High value: Django and FastAPI backends also validate requisites and generate invoices with amounts in words (PDF, 1C exports). The name `russkit` is free on PyPI.

**PyPI summary:** `Russian dev toolkit: plural forms, amount in words, INN/OGRN/SNILS/BIK/account validation, +7 phones. Pure Python, typed.`

**Classifiers:** `Natural Language :: Russian`, `Programming Language :: Python :: 3.11`…`3.15` (versions ≥ 3.11 are supported, see ADR 0013 and issue #4), `License :: OSI Approved :: MIT License`, `Typing :: Typed`, `Framework :: Django`, `Framework :: Pydantic :: 2` (once the integrations exist).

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

Shared test fixtures (JSON with reference values for all modules) live in one repository and are used by both implementations.

## 10. Expansion plan

### Stage 1: MVP (v0.1–v0.4)

1. **v0.1:** `plural` and `requisites`: the most common tasks.
2. **v0.2:** `words` (amount in words, currencies).
3. **v0.3:** `phone` with `formatAsYouType`.
4. **v0.4:** Python port with shared fixtures.

### Stage 2: deepening the modules

- **`russkit/words`:**
  - declension of numerals by case (`numberToWords(5, { case: 'genitive' })` → «пяти»), needed for legal texts («в течение тридцати дней»);
  - ordinal numerals («двадцать первое мая»);
  - dates in words for contracts («первое января две тысячи двадцать седьмого года»);
  - percentages and fractions in words («двенадцать целых пять десятых процента»);
  - amount in words with VAT in one function («…, в том числе НДС 20 % …»).
- **`russkit/requisites`:**
  - OKPO, OKTMO, OKATO: formats, and check digits for those that have them;
  - OMS medical insurance policy (16 digits, Luhn algorithm), bank card number (Luhn) and non-resident INN (KIO);
  - Russian passport number (series and number format, without database lookups), driver's licence, STS and PTS vehicle documents (formats);
  - car licence plate (allowed letters with Latin look-alikes, region);
  - VIN (optional check digit for North American VINs);
  - KPP validation that takes the registration reason code into account;
  - detecting the region from INN, OGRN and KPP (the first digits are the tax office code) and the organization type from OGRN (1/5 — legal entity, 3 — sole proprietor).
- **`russkit/phone`:**
  - detecting the region from the code for landline numbers (a compact code table);
  - an optional `russkit/phone-operators` module with ranges from the Ministry of Digital Development registry. A separate subpath, because the data is heavy and goes stale, plus a script that updates it from the open registry in CI once a month.
- **`russkit/plural`:** declension of full names by case (`declineName({ last, first, middle }, 'dative')`, «Иванову Ивану Ивановичу»). A very common task for documents and mailings; it needs a dictionary of exceptions, so it will probably be a separate subpath `russkit/names`.

### Stage 3: new modules

- **`russkit/text`:**
  - transliteration per GOST 7.79-2000, ICAO (as in international passports) and for URL slugs;
  - typographer: non-breaking spaces after prepositions, guillemet quotes («»), dashes, ₽;
  - keyboard layout conversion («ghbdtn» → «привет») for search fields.
- **`russkit/money`:** formatting amounts by Bank of Russia rules («1 234,56 ₽»), safe arithmetic in kopecks, splitting an amount across line items without losing a kopeck.
- **`russkit/calendar`:** the production calendar (working days, transferred days off, holidays) with data for several years and the functions `addBusinessDays`, `isWorkday`. In very high demand (contract deadlines, SLAs), but the data needs a yearly update, hence a subpath and automated updates.
- **`russkit/address`:** postal code normalization, abbreviations («ул.», «пр-кт», «д.», «корп.») and heuristic parsing of an address into components (without FIAS, which is huge; integration with FIAS and DaData as optional adapters).

### Stage 4: integrations

- `russkit/zod` and `russkit/valibot`: ready-made schemas (`zInn()`, `zSnils()`, `zRuPhone()`) with Russian messages.
- A React hook `usePhoneMask` and a mask component for popular UI libraries in a separate `@russkit/react` package.
- Python: `russkit.contrib.django` (validators and form fields), `russkit.contrib.pydantic` (types), DRF serializers.
- A test data generator: `fake.inn()`, `fake.snils()`, `fake.account(bik)` with correct checksums for tests and seeds. Users often search for this themselves, and it brings its own traffic.

### Stage 5: promotion

- An article on Habr: «Как правильно проверять реквизиты в формах: контрольные суммы, о которых вы не знали» ("How to validate requisites in forms properly: checksums you did not know about").
- An online demo on GitHub Pages: requisites validation and amounts in words (an SEO page in its own right, with traffic from search).
- Posts in Russian-language Telegram channels for frontend and backend developers.

### Metrics

npm and PyPI downloads, the number of issues reporting errors in reference values (goal: zero), and requests for new requisites as a signal for stage 2 priorities.
