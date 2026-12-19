# Glossary

Terms used in code, tests, docs and issues. Russian originals are given in parentheses.

## plural

- **Forms**: the three word forms used after a number, in the order `[one, few, many]`:
  `['файл', 'файла', 'файлов']`.
- **one / few / many**: the CLDR plural categories for Russian. `one`: integers ending in 1 except
  11 (`1 файл`); `few`: ending in 2–4 except 12–14 (`2 файла`), and every fraction (`1,5 файла`);
  `many`: everything else, including 0, 11–14, `NaN` and `Infinity` (`5 файлов`). With `format`,
  the category comes from the displayed number: `1,0 файла`.
- **units**: ready-made `Forms` for units of time and frequent nouns.

## requisites

- **Requisites** (реквизиты): the identifiers of a company or person used in contracts and
  payments: INN, KPP, OGRN, OGRNIP, SNILS, BIK, bank accounts, OKPO, OKATO, OKTMO, KIO.
- **INN** (ИНН): taxpayer number. 10 digits for a legal entity (`kind: 'legal'`), 12 for an
  individual or sole proprietor (`kind: 'individual'`).
- **KPP** (КПП): tax registration reason code of a legal entity, 9 characters; no control number.
  Tax office code (4 digits), reason code (2 characters), serial number (3 digits).
- **Tax office code** (код налогового органа, СОУН): the first 4 digits of an INN or KPP; its
  first 2 are the subject code. `taxOffice` in `innInfo` and `kppInfo`.
- **Reason code** (код причины постановки на учёт): characters 5–6 of a KPP, 2 digits or Latin
  capitals. `00` does not exist (`wrong_format`); numeric 51–99 belong to foreign organizations,
  01–50 and letter codes to Russian ones. `reason` in `kppInfo`.
- **Foreign organization** (иностранная организация): `foreign: true` in `innInfo` (a 10-digit
  INN starting `9909`) and in `kppInfo` (a numeric reason code 51–99).
- **Info function**: `innInfo`, `ogrnInfo`, `kppInfo`; reads what is written in a valid number
  (region, tax office, kind, year, reason) without registry lookups, `null` when the matching
  validator rejects the input.
- **OGRN** (ОГРН): primary state registration number of a legal entity, 13 digits.
- **OGRNIP** (ОГРНИП): the same for a sole proprietor (ИП), 15 digits.
- **GRN** (ГРН, государственный регистрационный номер записи): the number of a later record in
  the register; same length and check digit as an OGRN or OGRNIP but another first digit (2, 4,
  6–9). `validateOgrn` accepts it, `ogrnInfo` returns `null`. In an OGRN digits 2–3 are the year
  of the record and digits 4–5 the subject code.
- **SNILS** (СНИЛС): individual insurance account number, 11 digits, displayed as
  `XXX-XXX-XXX YY`.
- **BIK** (БИК): bank identification code, 9 digits; the source of the key for account checks.
- **Settlement account** (расчётный счёт): a client's 20-digit bank account; checked with the last
  3 digits of the BIK (`validateAccount`).
- **Correspondent account** (корреспондентский счёт, корр. счёт): the bank's 20-digit account at
  the Bank of Russia; checked with `0` + digits 5–6 of the BIK (`validateCorrAccount`).
- **OKPO** (ОКПО): Rosstat's code of an organization: 8 digits for a legal entity, 10 for a sole
  proprietor, 14 for a separate subdivision. The last digit of 8- and 10-digit codes is a check
  digit (Rosstat method); 14-digit codes are checked by format only.
- **Rosstat method** (методика Росстата): the OKPO check digit. Weights 1, 2, 3… cycling through
  1–10, sum mod 11; on remainder 10 a **second pass** with weights 3, 4, 5…, mod 11 again; still
  10 → 0.
- **OKATO** (ОКАТО): classifier code of an administrative-territorial unit, 2, 5, 8 or 11 digits.
- **OKTMO** (ОКТМО): classifier code of a municipal territory, 8 or 11 digits; used in tax
  payment orders. OKATO and OKTMO control numbers are published in a separate column and are not
  written as part of the code, so both are checked by format only.
- **OMS policy** (полис ОМС): compulsory medical insurance policy. Since 2011 it is identified by
  the 16-digit **unified policy number** (единый номер полиса, ЕНП) with a Luhn check digit;
  older series-and-number policies are `wrong_length`.
- **Luhn algorithm** (алгоритм Луна): check digit of card numbers (ISO/IEC 7812-1) and the ЕНП.
  Every second digit from the right is doubled, 9 is subtracted from results above 9, and the
  sum of all digits must be divisible by 10. It catches every single-digit typo and every swap of
  adjacent digits except `09` ↔ `90`.
- **Bank card number** (номер банковской карты, PAN): 13–19 digits with a Luhn check digit; the
  payment system (Mir, Visa…) is not detected.
- **KIO** (КИО, код иностранной организации): 5-digit code of a foreign organization, no check
  digit. Foreign organizations registered since 2011 have an INN starting with `9909` instead.
- **Control number / checksum** (контрольное число): digits computed from the rest of the value;
  a mismatch is the `checksum` error.
- **Known collision**: a single-digit typo that the checksum cannot detect because two remainders
  map to the same control digit (mod 11 → 10 → 0, mod 13 → 10..12 → 0..2, SNILS 100/101 → 00,
  OKPO remainder 10 → second pass).
- **Normalized value**: the input with whitespace and dashes removed and full-width digits mapped
  to ASCII; what a validator returns as `normalized` and what should be stored.
- **Error code**: the machine-readable reason a validator returns (`empty`, `not_digits`,
  `wrong_length`, `checksum`, `wrong_format`, `wrong_prefix`, `invalid_bik`); `messages` maps
  each code to a default Russian text.
- **Licence plate** (государственный регистрационный знак, госномер): the vehicle registration
  plate. `validatePlate` checks type 1 of GOST R 50577 (private cars): letter, 3 digits, 2
  letters, region code: `А123ВС77`, `А123ВС777`.
- **Plate alphabet**: the 12 Cyrillic letters with Latin look-alikes, А В Е К М Н О Р С Т У Х,
  used on plates and in the series of driver's licences, STS and PTS. Their **Latin twins** A B E
  K M H O P C T Y X are accepted as input and mapped to Cyrillic.
- **Passport** (паспорт гражданина РФ): the internal passport; its **series** (серия, 4 digits)
  and **number** (номер, 6 digits) are written `45 09 123456`. `validatePassport` checks the
  format only; the series digits (region, year of the form) are not interpreted.
- **Driver's licence** (водительское удостоверение, ВУ) and **STS** (свидетельство о регистрации
  транспортного средства, СТС): 10 characters: 2 digits, a series of 2 digits or 2 plate letters,
  and a 6-digit number (`99 99 123456`, `77 АВ 123456`).
- **PTS** (паспорт транспортного средства, ПТС): the vehicle passport. **Paper** PTS (`kind:
  'paper'`): 2 digits, 2 plate letters, 6 digits; no longer issued since 2022 but still valid.
  **Electronic** PTS (ЭПТС, `kind: 'electronic'`): a 15-digit number.
- **Plate region code** (код региона на номере): the 2- or 3-digit code on the right of a plate
  (`77`, `177`, `777`). Not a subject code: one subject has several plate codes (77, 97, 99, 177…
  are all Moscow); `validatePlate` returns it as written in `region`.
- **VIN** (идентификационный номер транспортного средства): the 17-character vehicle
  identification number of ISO 3779 (`0-9A-Z` without I, O, Q). Its first three characters are
  the **WMI** (world manufacturer identifier: `XTA` is AvtoVAZ, `1`–`5` start North American
  ones). `validateVin` maps Cyrillic look-alikes (А В Е К М Н О Р С Т У Х) to Latin.
- **VIN check digit** (контрольный знак VIN): position 9 of a North American VIN (49 CFR 565):
  characters are transliterated to numbers (A=1…H=8, J=1…R=9, S=2…Z=9), weighted 8 7 6 5 4 3 2
  10 0 9 8 7 6 5 4 3 2, summed mod 11, 10 written as `X`. Checked only with `{ checkDigit: true }`;
  replacing a character with another of the same value (`1`, `A`, `J`) is its known collision.

## words

- **Amount in words** (сумма прописью): a money amount written out in words, as required on
  invoices, acts and contracts: «Одна тысяча двести тридцать четыре рубля 56 копеек».
- **Gender** (род): `'m'` masculine, `'f'` feminine, `'n'` neuter. Numerals 1 and 2 agree with the
  noun they count: один рубль, одна копейка, одно евро; два рубля, две копейки.
- **Group** (класс, триада): three digits counted by one scale word: units, thousands, millions…
  The gender of the counted noun applies only to the last (units) group.
- **Scale word**: тысяча (feminine), миллион, миллиард, триллион, квадриллион, квинтиллион
  (masculine; short scale, each 1000 times the previous one).
- **Major unit**: the main currency unit (рубль, доллар США, евро).
- **Minor unit**: the fractional unit (копейка, цент); `minorUnits` is how many decimal digits it
  takes (2 for every built-in currency). `amountInWords` takes major units, whatever the type
  (`100n` is 100 rubles); `amountInWordsFromMinor` takes an integer count of minor units.
- **Indeclinable** (несклоняемое): a noun with one form for every number: евро, тенге.
- **Round half up**: extra fraction digits are rounded away from zero when the first dropped
  digit is 5 or more (`1.005` → 1.01).
- **Case** (падеж): `'nominative'` (именительный), `'genitive'` (родительный), `'dative'`
  (дательный), `'accusative'` (винительный), `'instrumental'` (творительный), `'prepositional'`
  (предложный). The `Case` type of `declineNumber`, shared with `russkit/names`.
- **Oblique case** (косвенный падеж): any case but the nominative and the accusative that equals it;
  in an oblique case every word of a numeral declines: «двух тысяч трехсот сорока пяти».
- **Animate** (одушевлённое): a noun naming a living being (студент); in the accusative it takes
  the genitive form of simple 1–4 and of a final один («вижу двух студентов», «двадцать одного
  студента»), while composites ending in 2–4 keep the nominative («двадцать два студента»).
- **Simple / composite numeral** (простое / составное числительное): one word (два, сорок) or
  several (двадцать два, сто один).
- **Decimal in words** (десятичная дробь прописью): a decimal written out digit-exact, as in
  legal texts: «двенадцать целых пять десятых»; trailing zeros of the written figure are kept,
  nothing is rounded (`decimalToWords`).
- **Whole part** (целая часть): the integer part of a decimal in words, feminine and followed by
  целая/целых: «одна целая», «две целых», «ноль целых».
- **Denominator** (знаменатель): the word naming the fraction's digit count, feminine:
  десятая, сотая, тысячная, десятитысячная, стотысячная, миллионная (1–6 digits).
- **Unit** (единица): the counted noun after a decimal (`{ forms, gender }`): процент, тонна. After
  a fraction it takes its `few` form, the genitive singular («процента»); after an integer, the
  plural rule.
- **Ordinal numeral** (порядковое числительное): first, second…: первый, двадцать первое, две
  тысячи двадцать седьмого. Only the last word is ordinal and declines like an adjective
  (`ordinalToWords`); the words before it are nominative cardinals.
- **Fused ordinal** (сложное порядковое числительное): the ordinal of a round number, one word made
  of the last group in the genitive and the scale word: двухтысячный, двадцатиоднотысячный,
  стотысячный, миллионный (1 alone adds nothing; inside a compound it is `одно`).
- **Hard / soft ordinal**: endings of a hard stem (первый, первого; stressed -ой in второй, шестой,
  седьмой, восьмой, сороковой, нулевой) or of третий, the only soft one (третьего, третья, третьи).
- **VAT** (НДС, налог на добавленную стоимость): the tax shown on an invoice line. Its **rate**
  (ставка) is a percentage: 22 % (the general rate since 2026-01-01), 10 %, 0 %, and 5 % or 7 %
  for simplified-tax payers. «Без НДС» means the seller does not charge VAT, which differs from
  a 0 % rate.
- **VAT included** (НДС в том числе): the amount already contains the VAT, which is extracted
  with the **calculated rate** (расчетная ставка) rate / (100 + rate), such as 22/122. **VAT
  added** (НДС сверху): the VAT is charged on a net amount, net × rate / 100, and the invoice
  shows net + VAT.
- **Date in words** (дата прописью): a date as written in contracts and powers of attorney: the day
  as a neuter ordinal (первое), the month in the genitive (января), the year as a genitive ordinal
  with «года»: «первое января две тысячи двадцать седьмого года» (`dateToWords`). Only the day
  declines: «к первому января».
- **Calendar date** (календарная дата): a day of the proleptic Gregorian calendar without a time or a
  time zone; the `YYYY-MM-DD` string `dateToWords` accepts. A `Date` is turned into one through its
  local getters.

## phone

- **+7 plan**: the numbering plan shared by Russia and Kazakhstan under country code 7. Codes
  3xx, 4xx, 8xx, 9xx are Russian; 6xx and 7xx are Kazakh.
- **National number**: the 10 digits after the country code: a 3-digit code and a 7-digit
  subscriber number (`912 345-67-89`). What `formatAsYouType` returns as `digits`.
- **Code** (код оператора или города): the first 3 digits of the national number. Its first
  digits give the country and type (`mobile`, `landline`, `unknown`); no operator data.
- **Trunk prefix** (префикс выхода на междугороднюю связь): the `8` dialled before the national
  number inside Russia and Kazakhstan: `8 (912) 345-67-89`, the `national` style.
- **Extra eight**: a trunk `8` written after `+7` by mistake: `+7 8 912 345 67 89`. Dropped when
  the number has 12 digits.
- **E.164**: the international format with `+`, country code and no separators:
  `+79123456789`. The form to store.
- **Mask**: the `+7 (912) 345-67-89` layout of an input field; a **partial mask** is a prefix of
  it that ends with a digit (`+7 (912) 3`).
- **Numbering-plan registry** (реестр российской системы и плана нумерации): the open data set of
  the Ministry of Digital Development (formerly Rossvyaz) listing every allocated number range
  with its operator and region. Published as `ABC-3xx.csv`, `ABC-4xx.csv`, `ABC-8xx.csv`
  (geographic codes) and `DEF-9xx.csv` (mobile codes); `scripts/phone-data.mjs` reads the ABC
  files.
- **ABC code** (код ABC): the code of a geographic (landline) number, 3xx, 4xx or 8xx;
  **DEF code** (код DEF): the code of a non-geographic number, 9xx mobile. 80x codes are in the
  ABC files but are not tied to a territory (800 is toll-free).
- **Capacity** (ёмкость): the count of numbers in a registry range, `До − От + 1`.
- **Landline region**: the subject code `phoneRegion` returns for an ABC code: the subject that
  holds at least two thirds of the code's capacity (ADR 0021). A **shared code** has no such
  subject and gives `null`.

## regions

- **Subject** (субъект РФ): one of the 89 federal subjects listed in Article 65 of the
  Constitution: republics, krais, oblasts, cities of federal significance, the autonomous oblast
  and autonomous okrugs.
- **Subject code** (код субъекта РФ): the two digits the FNS uses for a subject, the first two
  digits of an INN or KPP and of a tax office code (`'77'` Москва, `'90'` Запорожская область).
  What every stage 2 function means by **region**.
- **Service code**: a two-digit FNS code that is not a subject (`99`, interregional inspections);
  `regionName` returns `undefined` for it.
- **Former okrug code**: 80–82, 84, 85, 88, codes of autonomous okrugs merged into neighbouring
  subjects in 2005–2008; they have no name in `regions`.

## names

- **Full name** (ФИО, `FullName`): фамилия (`last`), имя (`first`) and отчество (`middle`) as
  separate strings; any of them may be missing.
- **Patronymic** (отчество): the `middle` part, `-ович/-евич/-ич` for men and `-овна/-евна/-ична`
  for women. A **Turkic patronymic** is the father's name followed by the particle `оглы`/`улы`
  (son) or `кызы`/`гызы` (daughter): «Гусейн оглы»; it does not decline.
- **Declension** (склонение): putting a word in one of the six grammatical cases (`Case`).
- **Indeclinable** (несклоняемая): a name that keeps its nominative form in every case (Седых,
  Шевченко, Гёте).
- **Gender-neutral rules**: the rules used when the gender is unknown: only those that decline a
  name the same way for men and women (Глинка → Глинке); a consonant-final last name (Шмидт) stays
  unchanged, because it declines only for men.
- **Double last name**: a last name of two parts joined by a hyphen (Римский-Корсаков); each part
  declines. A **particle** (ван, фон, де, тер, Бонч-) before the last word does not.
- **petrovich-rules**: the MIT-licensed rule data the names rules are derived from (ADR 0023).

## shared fixtures and the Python port

- **Shared fixture**: a JSON file in `fixtures/` (one per module) with reference cases that
  both the TypeScript and the Python test suites run (ADR 0014).
- **Case**: one entry of a fixture's `cases`: a call of a public function (`call`, `args`,
  `opts`) and its expected outcome (`returns`, `matches` or `throws`).
- **Reference table**: a fixture entry that is not a single call, such as the hand-written
  spellings or the valid reference requisites; each suite derives its own tests from it.
- **Port** (порт): the Python package in `python/`, the same API in snake_case with the same
  behaviour (ADR 0015). The TypeScript implementation is the reference; a behaviour change
  updates the fixtures and both implementations together.
- **`$int` / `$num`**: the fixture tags for numbers JSON cannot hold: a `bigint`/`int` of any
  size, and `NaN`, `±Infinity`, `-0`.

## site

- **Docs site** (сайт): the bilingual site built from `site/` and deployed to
  https://nightlightmare.github.io/russkit/ (ADR 0024, 0025). Russian at the base, English under
  `en/`, with the same slugs.
- **Tool page**: a site page with one tool (amounts in words, requisites…): the tool, then
  «Как это работает», then the developer block.
- **Snippet catalogue**: `site/src/snippets.ts`, one entry per library function the site shows:
  the module, the TypeScript and Python names, the option names in both languages, `since` and
  sample calls. The TypeScript and Python renderers turn an entry and a call into code.
- **`since` gate**: each catalogue entry's `since: { npm, pypi }`, the first releases that have
  the function. `pnpm site:check` fails when either is newer than the version in `package.json`
  or `python/pyproject.toml`, so the site never shows a function `npm i` / `pip install` lacks.
- **Developer block** («Для разработчиков»): the always-visible section of a tool page with the
  install lines and the matching TypeScript and Python call for the visitor's input, each with a
  copy button. Its Python snippets are run against `python/src` in CI. Its docs links point to
  the matching heading of the Russian docs pages. A page with several tools (the requisites page)
  has one block with a snippet pair per group of fields.
- **Docs page**: `docs/` and `docs/python/`, rendered at build time from `README.md` and
  `python/README.md` (without badges and the Python maintainer section), with GitHub's heading
  ids. The English docs pages render only each README's English section.
- **Article**: a Markdown file the maintainer adds as `site/articles/<lang>/<slug>.md`, with
  front matter `title`, `description`, `date` and optionally `translation`; built to
  `[en/]articles/<slug>/` and listed on that language's `articles/` index.
