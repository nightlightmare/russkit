# 🇷🇺 russkit

[![PyPI](https://img.shields.io/pypi/v/russkit)](https://pypi.org/project/russkit/)
[![Python](https://img.shields.io/pypi/pyversions/russkit)](https://pypi.org/project/russkit/)
[![CI](https://github.com/nightlightmare/russkit/actions/workflows/python.yml/badge.svg)](https://github.com/nightlightmare/russkit/actions/workflows/python.yml)
[![license](https://img.shields.io/pypi/l/russkit)](https://github.com/nightlightmare/russkit/blob/main/LICENSE)

**Всё, что каждый российский проект пишет заново.** Склонение после чисел, сумма прописью, проверка реквизитов с контрольными суммами и телефоны +7. Чистый Python 3.11+, без зависимостей, с типами (`py.typed`, mypy `--strict`).

```bash
pip install russkit
```

```pycon
>>> from russkit import amount_in_words, decline_name, format_phone, pluralize, validate_inn
>>> pluralize(12, ("файл", "файла", "файлов"))
'12 файлов'
>>> amount_in_words("1234.56")
'Одна тысяча двести тридцать четыре рубля 56 копеек'
>>> validate_inn("7707083893").valid
True
>>> format_phone("79123456789", "national")
'8 (912) 345-67-89'
>>> decline_name({"last": "Иванов", "first": "Иван", "middle": "Иванович"}, "dative")
{'last': 'Иванову', 'first': 'Ивану', 'middle': 'Ивановичу'}

```

Это Python-порт [npm-пакета `russkit`](https://github.com/nightlightmare/russkit#readme) с тем же поведением: обе реализации проходят один набор эталонных тестов (`fixtures/` в репозитории).

| Модуль               | Что внутри                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `russkit.plural`     | склонение после чисел                                                                                                                                                                                         |
| `russkit.words`      | число, сумма, дроби и проценты прописью, числительные в падежах, число и сумма прописью, порядковые                                                                                                           |
| `russkit.requisites` | ИНН, КПП, ОГРН, ОГРНИП, СНИЛС, БИК, расчётный и корреспондентский счёт, ОКПО, ОКАТО, ОКТМО, паспорт, ВУ, СТС, ПТС, полис ОМС, банковская карта, КИО, номера автомобилей, VIN; регион и тип по ИНН, ОГРН и КПП |
| `russkit.phone`      | разбор, проверка и форматирование телефонов +7, маска при вводе, регион стационарного номера                                                                                                                  |
| `russkit.regions`    | названия субъектов РФ по коду                                                                                                                                                                                 |
| `russkit.names`      | склонение ФИО по падежам, определение рода                                                                                                                                                                    |

Все функции доступны и из корня (`from russkit import pluralize`), но рекомендуется импорт из модуля: `from russkit.plural import pluralize`. Обратите внимание: `russkit.plural` как атрибут корневого пакета — это функция `plural`, а не модуль, поэтому пишите `from russkit.plural import …`, а не `import russkit.plural`.

Примеры ниже проверяются при каждой сборке (`python -m doctest README.md`).

## Склонение после чисел

```pycon
>>> from russkit.plural import create_plural, plural, pluralize, units
>>> pluralize(1, ("файл", "файла", "файлов"))
'1 файл'
>>> pluralize(12, ("файл", "файла", "файлов"))
'12 файлов'
>>> pluralize(1.5, ("файл", "файла", "файлов"))
'1,5 файла'
>>> pluralize(3, units.day)
'3 дня'
>>> plural(5, ("файл", "файла", "файлов"))
'файлов'
>>> files = create_plural(("файл", "файла", "файлов"))
>>> files(1234, format=True)  # разряды через неразрывный пробел
'1\xa0234 файла'
>>> files(1, format={"minimum_fraction_digits": 1})
'1,0 файла'
>>> files(7, hide_number=True)
'файлов'

```

- `plural(n, forms)` возвращает только слово; `pluralize(n, forms, *, format=False, hide_number=False)` возвращает число и слово. `n` может быть `int`, `float` или `Decimal`.
- `forms` всегда три формы: для 1, для 2 и для 5 (`("день", "дня", "дней")`).
- `format=True` форматирует число как `Intl.NumberFormat("ru-RU")`: разряды через неразрывный пробел, не больше трёх знаков после запятой. Словарь `NumberFormat` задаёт `minimum_fraction_digits`, `maximum_fraction_digits` и `use_grouping`. Форма слова согласуется с выведенным числом: «1,0 файла», «1 файл» для 1,0004. Без `format` число выводится как есть, дробная часть через запятую.
- `units`: готовые формы `second`, `minute`, `hour`, `day`, `week`, `month`, `year`, `ruble`, `kopeck`, `item`, `person`.

**Правила.** Берётся абсолютное значение (`-2 файла`). Дробные числа получают форму `few` («1,5 файла»). Числа на 11–14 получают форму `many` («11 файлов»). `int` обрабатывается точно при любом размере. `nan` и `inf` получают форму `many`. `Decimal` с дробной частью в записи считается дробным: `Decimal("1.0")` — «1,0 файла».

## Сумма прописью

```pycon
>>> from decimal import Decimal
>>> from russkit.words import amount_in_words, amount_in_words_from_minor, number_to_words
>>> amount_in_words(Decimal("1234.56"))
'Одна тысяча двести тридцать четыре рубля 56 копеек'
>>> amount_in_words("2000000", currency="USD", minor="none")
'Два миллиона долларов США'
>>> amount_in_words("1 000 000,00", minor="words")
'Один миллион рублей ноль копеек'
>>> amount_in_words(100)  # int — это рубли
'Сто рублей 00 копеек'
>>> amount_in_words_from_minor(123456)  # сумма в копейках
'Одна тысяча двести тридцать четыре рубля 56 копеек'
>>> amount_in_words_from_minor(2100, currency="EUR", zero_minor=False)
'Двадцать одно евро'
>>> number_to_words(2, gender="f")
'две'
>>> number_to_words(21_000)
'двадцать одна тысяча'
>>> number_to_words(1_000_001)
'один миллион один'

```

**Передавайте суммы как `Decimal`, строку или в копейках через `amount_in_words_from_minor`, чтобы избежать ошибок плавающей точки.**

`amount_in_words` принимает сумму в рублях (основных единицах валюты): `Decimal`, `int`, `str` или `float`. Строка разбирается точно: пробелы (в том числе неразрывные) убираются, дробная часть отделяется точкой или запятой (`"1 234,56"`, `"1234.56"`, `"-5.30"`). `float` читается по кратчайшей записи, как `String(n)` в JavaScript, поэтому `0.1 + 0.2` даёт 30 копеек, а числа, которые JavaScript пишет в экспоненциальной форме (`1e21`, `1e-7`), дают `ValueError`. Лишние знаки дробной части округляются: 5 и больше — вверх (от нуля) (`"1.005"` → 1 рубль 01 копейка).

`amount_in_words_from_minor(amount)` принимает целое количество копеек (центов, вообще дробных единиц валюты) как `int` или строку. Число знаков дробной части берётся из `minor_units` валюты. Дробное значение даёт `ValueError`.

Обе функции поддерживают суммы по модулю меньше 10²¹ рублей (до квинтиллионов) и принимают одни и те же именованные аргументы:

| Аргумент     | По умолчанию | Что делает                                                                       |
| ------------ | ------------ | -------------------------------------------------------------------------------- |
| `currency`   | `"RUB"`      | код из `currencies` (`RUB`, `USD`, `EUR`, `CNY`, `KZT`, `BYN`) или `CurrencyDef` |
| `minor`      | `"digits"`   | копейки цифрами (`56 копеек`), словами (`"words"`) или без них (`"none"`)¹       |
| `capitalize` | `True`       | первая буква заглавная                                                           |
| `zero_minor` | `True`       | показывать «00 копеек»; `False` убирает нулевые копейки                          |

¹ `minor="none"` просто отбрасывает копейки, без округления: `amount_in_words("5.99", minor="none")` — «Пять рублей».

`number_to_words(n, *, gender="m")` пишет целое число прописью; `gender` — род существительного (`"m"`, `"f"`, `"n"`), он влияет на «один/одна/одно» и «два/две». «Тысяча» всегда женского рода, «миллион» и дальше — мужского. Отрицательные числа начинаются с «минус». Поддерживаются числа по модулю меньше 10²¹; дробные числа, `nan`, `inf` и слишком большие значения дают `ValueError`.

Своя валюта:

```pycon
>>> from russkit.words import CurrencyDef, CurrencyUnit
>>> pound = CurrencyDef(
...     major=CurrencyUnit(("фунт", "фунта", "фунтов"), "m"),
...     minor=CurrencyUnit(("пенни", "пенни", "пенни"), "n"),
...     minor_units=2,
... )
>>> amount_in_words("2.01", currency=pound, minor="words")
'Два фунта одно пенни'

```

### Числительные в падежах

```pycon
>>> from russkit.words import decline_number
>>> decline_number(30, "genitive")  # в течение тридцати дней
'тридцати'
>>> decline_number(2345, "instrumental", gender="f")
'двумя тысячами тремястами сорока пятью'
>>> decline_number(5000, "dative")
'пяти тысячам'
>>> decline_number(21, "prepositional", gender="f")
'двадцати одной'
>>> decline_number(2, "accusative", animate=True)  # вижу двух студентов
'двух'
>>> decline_number(22, "accusative", animate=True)  # вижу двадцать два студента
'двадцать два'
>>> decline_number(-3, "genitive")
'минус трех'

```

`decline_number(n, case, /, *, gender="m", animate=False)` пишет целое число прописью в нужном падеже: `"nominative"`, `"genitive"`, `"dative"`, `"accusative"`, `"instrumental"`, `"prepositional"` (тип `Case`). Склоняется каждое слово, как требует литературная норма: «двух тысяч трехсот сорока пяти». В именительном падеже результат совпадает с `number_to_words`.

- `gender` — род существительного, как у `number_to_words`.
- `animate=True` — для одушевлённых существительных в винительном падеже: «один», «два», «три», «четыре» становятся «одного», «двух», «трех», «четырех», если число состоит только из них. В составных числительных на 2–4 остаётся именительный падеж («вижу двадцать два студента»), а «один» в конце меняется на «одного» («двадцать одного студента»). В других падежах аргумент ни на что не влияет.
- «Минус» не склоняется, ограничения и ошибки те же, что у `number_to_words`; неизвестный падеж даёт `ValueError`.
- Пишется «е», а не «ё» («трех», «четырехсот»), как в бухгалтерских и юридических документах. Если нужна «ё», замените `трех|четырех` сами.

### Дроби и проценты прописью

```pycon
>>> from decimal import Decimal
>>> from russkit.words import CurrencyUnit, decimal_to_words, percent_to_words
>>> percent_to_words("12.5")
'двенадцать целых пять десятых процента'
>>> percent_to_words(22)
'двадцать два процента'
>>> decimal_to_words("0.25")
'ноль целых двадцать пять сотых'
>>> decimal_to_words(Decimal("5.50"))  # нули сохраняются
'пять целых пятьдесят сотых'
>>> ton = CurrencyUnit(("тонна", "тонны", "тонн"), "f")
>>> decimal_to_words("1,5", unit=ton)
'одна целая пять десятых тонны'
>>> decimal_to_words(2, unit=ton)
'две тонны'

```

`decimal_to_words(value, *, unit=None)` пишет десятичную дробь так, как она записана: знаки дробной части не округляются, нули в конце строки или `Decimal` сохраняются (`Decimal("5.50")` — «пятьдесят сотых», а `float` `5.50` — это `5.5`, «пять десятых»). Значение читается как сумма в `amount_in_words`: `Decimal`, `int`, `str` (с пробелами, точкой или запятой и знаком) или `float` по кратчайшей записи. Целая часть — женского рода с «целая/целых», дробная — со знаменателем от «десятой» до «миллионной»; больше 6 знаков после запятой, экспоненциальная запись `float` и |значение| ≥ 10²¹ дают `ValueError`. У целого числа нет «целых»: оно пишется в роде `unit` (`CurrencyUnit`: формы и род), а `unit` согласуется по правилу `plural` («две тонны»). После дроби `unit` всегда во второй форме («тонны», «процента»). `percent_to_words(value)` — то же с единицей «процент».

### Порядковые числительные

```pycon
>>> from russkit.words import ordinal_to_words
>>> ordinal_to_words(21, gender="n")
'двадцать первое'
>>> ordinal_to_words(2027, case="genitive")  # года
'две тысячи двадцать седьмого'
>>> ordinal_to_words(2000, case="genitive")
'двухтысячного'
>>> ordinal_to_words(21_000)
'двадцатиоднотысячный'
>>> ordinal_to_words(1_500_000)
'один миллион пятисоттысячный'
>>> ordinal_to_words(3, gender="f", case="prepositional")
'третьей'
>>> ordinal_to_words(1, plural=True, case="accusative", animate=True)  # вижу первых
'первых'
>>> ordinal_to_words(0)
'нулевой'

```

`ordinal_to_words(n, /, *, gender="m", plural=False, case="nominative", animate=False)` пишет порядковое числительное.

- Порядковым становится только последнее слово, остальные остаются количественными в именительном падеже: «две тысячи двадцать седьмой», «сто первый».
- Круглое число сливается с названием разряда в одно слово, множитель стоит в родительном падеже: «тысячный», «двухтысячный», «двадцатиоднотысячный», «стотысячный», «миллионный». Сливается только последняя группа: «один миллион пятисоттысячный».
- `plural=True` — множественное число (род тогда не важен), `case` — падеж (тип `Case`). `animate=True` меняет только винительный падеж мужского рода и множественного числа: «вижу первого», «вижу первых».
- Целые от 0 до 10^21 − 1; отрицательные, дробные, NaN и неизвестный падеж дают `ValueError`. Пишется «е», а не «ё» («четвертый», «трехсотый»).

### Сумма прописью с НДС

```python
>>> from russkit.words import amount_with_vat
>>> amount_with_vat("12200", rate=22)
'Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22\xa0% — две тысячи двести рублей 00 копеек'
>>> amount_with_vat(10_000, rate=22, vat="added")  # НДС начисляется сверху
'Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22\xa0% — две тысячи двести рублей 00 копеек'
>>> amount_with_vat("1000", rate=Decimal("7.5"), minor="words")
'Одна тысяча рублей ноль копеек, в том числе НДС 7,5\xa0% — шестьдесят девять рублей семьдесят семь копеек'
>>> amount_with_vat("100", rate=None)
'Сто рублей 00 копеек, без НДС'

```

`amount_with_vat(amount, /, *, rate, vat="included", currency="RUB", minor="digits", capitalize=True, zero_minor=True)` пишет сумму прописью и выделенный из неё НДС одной строкой, как в счёте: «{сумма}, в том числе НДС {ставка} % — {НДС}» (`\xa0` — неразрывный пробел перед «%»).

- `rate` обязателен и не имеет значения по умолчанию: ставка зависит от товара и меняется (22 % с 1 января 2026 года, 10 %, 0 %, 5 % и 7 % на УСН). Это неотрицательное число процентов с не более чем двумя знаками после запятой: `22`, `Decimal("7.5")`, `"7,5"`. `None` — «без НДС». Остальное даёт `ValueError`.
- `vat="included"` (по умолчанию) — НДС уже в сумме: `сумма × ставка / (100 + ставка)`. `vat="added"` — НДС начисляется сверху: `сумма × ставка / 100`, в тексте стоит сумма вместе с НДС.
- НДС считается точно, в копейках, и округляется до копейки: 5 и больше — вверх (от нуля). Отрицательная сумма даёт отрицательный НДС.
- Обе суммы пишутся с одними и теми же аргументами `amount_in_words`; заглавной становится только первая буква всей строки. Ставка пишется с десятичной запятой и без лишних нулей (`"7.50"` → «7,5 %»).

### Даты прописью

```pycon
>>> from datetime import date, datetime
>>> from russkit.words import date_to_words
>>> date_to_words("2027-01-01")
'первое января две тысячи двадцать седьмого года'
>>> date_to_words("2027-01-01", year="digits")
'первое января 2027 года'
>>> date_to_words("2027-01-01", day="digits", year="digits")
'1 января 2027 года'
>>> date_to_words(date(2027, 1, 1), case="genitive")
'первого января две тысячи двадцать седьмого года'
>>> date_to_words("2027-03-08", case="dative", year="digits")  # к восьмому марта
'восьмому марта 2027 года'
>>> date_to_words(datetime(2000, 2, 29, 23, 59))
'двадцать девятое февраля двухтысячного года'

```

`date_to_words(value, /, *, day="words", year="words", case="nominative")` пишет дату так, как её пишут в договорах и доверенностях. `day="digits"` и `year="digits"` оставляют цифры.

- По падежам (`case`, тип `Case`) склоняется только число месяца: «к первому января». Месяц всегда в родительном падеже, год — порядковое числительное в родительном падеже со словом «года». Первая буква не делается заглавной.
- Принимается `datetime.date` или строка ровно `"YYYY-MM-DD"`. У `datetime` берётся его дата как есть, без перевода в другой часовой пояс.
- Несуществующая дата (`"2027-02-30"`, 29 февраля не високосного года), год `0000`, другой формат строки и неизвестный падеж дают `ValueError`, другие типы — `TypeError`. Високосные годы — по григорианскому календарю, как в `datetime`.

## Проверка реквизитов

```pycon
>>> from russkit.requisites import messages, validate_account, validate_inn
>>> validate_inn("7707083893")
InnResult(valid=True, normalized='7707083893', error=None, kind='legal')
>>> r = validate_account("40702810078000000001", "044525225")
>>> r.valid, r.error, messages[r.error]
(False, 'checksum', 'Неверное контрольное число')

```

| Функция                                  | Что проверяет                                                                                    | Коды ошибок                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `validate_inn(v)`                        | ИНН юрлица (10) и физлица/ИП (12), контрольные цифры; `kind`: `legal` или `individual`           | `empty`, `not_digits`, `wrong_length`, `checksum`                |
| `validate_kpp(v)`                        | формат КПП: 4 цифры, причина (2 цифры или латинские буквы, не `00`), 3 цифры                     | `empty`, `wrong_format`                                          |
| `validate_ogrn(v)`, `validate_ogrnip(v)` | ОГРН (13) и ОГРНИП (15), контрольная цифра                                                       | `empty`, `not_digits`, `wrong_length`, `checksum`                |
| `validate_snils(v)`                      | СНИЛС, контрольное число (принимает `112-233-445 95`)                                            | `empty`, `not_digits`, `wrong_length`, `checksum`                |
| `validate_bik(v)`                        | БИК: 9 цифр, первая `0`, `1` или `2`                                                             | `empty`, `not_digits`, `wrong_length`, `wrong_prefix`            |
| `validate_account(account, bik)`         | расчётный счёт по БИК; у казначейских счетов (на `0`) контрольного ключа нет, проверяется формат | `empty`, `not_digits`, `wrong_length`, `invalid_bik`, `checksum` |
| `validate_corr_account(account, bik)`    | корреспондентский счёт по БИК                                                                    | `empty`, `not_digits`, `wrong_length`, `invalid_bik`, `checksum` |
| `format_snils(v)`                        | `"11223344595"` → `"112-233-445 95"`                                                             | —                                                                |

Валидаторы не бросают исключений и возвращают неизменяемый dataclass `ValidationResult`: `valid`, `normalized` (значение без пробелов и дефисов, готовое для сохранения в БД) и `error` (код ошибки; тип `Literal`). Пробелы, неразрывные пробелы, дефисы и тире, а также полноширинные цифры (`０-９`) при вводе допускаются.

`messages` содержит русские тексты по умолчанию (неизменяемый словарь). Свои формулировки: `{**messages, "checksum": "Проверьте номер: в нём опечатка"}`.

### Номера автомобилей

```pycon
>>> from russkit.requisites import validate_plate
>>> validate_plate("А123ВС77")
PlateResult(valid=True, normalized='А123ВС77', error=None, region='77')
>>> validate_plate("a123bc 777")
PlateResult(valid=True, normalized='А123ВС777', error=None, region='777')
>>> validate_plate("Е 777 КХ | 102").normalized
'Е777КХ102'
>>> validate_plate("А000ВС77").error
'wrong_format'
>>> validate_plate("АА12377").error
'wrong_format'

```

`validate_plate(v)` проверяет номер легкового автомобиля по ГОСТ Р 50577, тип 1: буква, три цифры (не `000`), две буквы и код региона — две цифры или три цифры, первая из которых 1–9. Допустимы только 12 кириллических букв, у которых есть латинские двойники: А В Е К М Н О Р С Т У Х. Латинские двойники заменяются на кириллические, строчные буквы — на заглавные; пробелы, дефисы и разделитель `|` удаляются.

Результат — неизменяемый dataclass `PlateResult` с полем `region`: код региона так, как он написан на номере (`"77"`, `"777"`), а не код субъекта (77, 97, 99, 177, 777 — все Москва). Коды ошибок: `empty` и `wrong_format`. Другие типы номеров (такси, прицепы, мотоциклы, дипломатические, военные, транзитные) не поддерживаются и дают `wrong_format`.

### VIN

```pycon
>>> from russkit.requisites import validate_vin
>>> validate_vin("XTA21099043583142")
ValidationResult(valid=True, normalized='XTA21099043583142', error=None)
>>> validate_vin("хта 21099-043583142").normalized
'XTA21099043583142'
>>> validate_vin("XTA21099043583142", check_digit=True).error
'checksum'
>>> validate_vin("1M8GDM9AXKP042788", check_digit=True).valid
True
>>> validate_vin("XTA2109904358314").error
'wrong_format'
>>> validate_vin("XTA21099O43583142").error
'wrong_format'

```

`validate_vin(v, *, check_digit=False)` проверяет VIN по ISO 3779: 17 символов из цифр и латинских букв, кроме `I`, `O` и `Q`. Строчные буквы заменяются на заглавные, пробелы и дефисы удаляются, кириллические буквы, похожие на латинские (А В Е К М Н О Р С Т У Х), заменяются на латинские; кириллическая `О` становится `O` и даёт `wrong_format`.

`check_digit=True` дополнительно проверяет контрольную цифру (9-й символ) по 49 CFR 565. Она обязательна только для машин, выпущенных для Северной Америки; у европейских и российских VIN её обычно нет, поэтому по умолчанию проверка выключена. Замену символа на другой с тем же числовым значением (например, `1`, `A` и `J`) контрольная цифра не ловит. Коды ошибок: `empty`, `wrong_format` и `checksum` (только с `check_digit=True`).

### Паспорт, водительское удостоверение, СТС и ПТС

```pycon
>>> from russkit.requisites import (
...     format_passport,
...     validate_driver_license,
...     validate_passport,
...     validate_pts,
...     validate_sts,
... )
>>> validate_passport("45 09 123456")
ValidationResult(valid=True, normalized='4509123456', error=None)
>>> validate_passport("45 09 12345").error
'wrong_length'
>>> format_passport("4509123456")
'45 09 123456'
>>> format_passport("45 09 12")
'45 09 12'
>>> validate_driver_license("77 ab 123456").normalized
'77АВ123456'
>>> validate_driver_license("77 БЯ 123456").error
'wrong_format'
>>> validate_sts("78 ох 000001").normalized
'78ОХ000001'
>>> validate_pts("77 АВ 123456")
PtsResult(valid=True, normalized='77АВ123456', error=None, kind='paper')
>>> validate_pts("164301000123456").kind
'electronic'
>>> validate_pts("9999123456").error
'wrong_format'

```

| Функция                      | Что проверяет                                                      | Коды ошибок                           |
| ---------------------------- | ------------------------------------------------------------------ | ------------------------------------- |
| `validate_passport(v)`       | паспорт гражданина РФ: 10 цифр (серия 4 + номер 6)                 | `empty`, `not_digits`, `wrong_length` |
| `validate_driver_license(v)` | водительское удостоверение: 2 цифры, 2 цифры или 2 буквы, 6 цифр   | `empty`, `wrong_format`               |
| `validate_sts(v)`            | свидетельство о регистрации ТС (СТС): тот же формат                | `empty`, `wrong_format`               |
| `validate_pts(v)`            | ПТС: бумажный (2 цифры, 2 буквы, 6 цифр) или электронный (15 цифр) | `empty`, `wrong_format`               |

Проверяется только формат, без обращения к базам. `format_passport(v)` печатает серию и номер как `45 09 123456`, если ввод сводится к 10 цифрам, иначе возвращает его без изменений. В сериях ВУ, СТС и ПТС допустимы только буквы, как на номерах автомобилей (А В Е К М Н О Р С Т У Х); латинские двойники заменяются на кириллические, строчные буквы — на заглавные, пробелы и дефисы удаляются. `validate_pts` возвращает `PtsResult` с полем `kind`: `"paper"` или `"electronic"`. Типы кодов ошибок: `FormatError` у паспорта, `DocumentError` у ВУ, СТС и ПТС.

### Коды ОКПО, ОКАТО и ОКТМО

```pycon
>>> from russkit.requisites import validate_okato, validate_okpo, validate_oktmo
>>> validate_okpo("47296611")
ValidationResult(valid=True, normalized='47296611', error=None)
>>> validate_okpo("4729 6612").error
'checksum'
>>> validate_okpo("12345678901234").valid  # 14 цифр — только формат
True
>>> validate_okato("45 286 560 000").normalized
'45286560000'
>>> validate_oktmo("453820").error
'wrong_length'

```

| Функция             | Что проверяет                                                                                                | Коды ошибок                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `validate_okpo(v)`  | ОКПО: 8 цифр (юрлицо) или 10 (ИП) с контрольной цифрой; 14 цифр (обособленное подразделение) — только формат | `empty`, `not_digits`, `wrong_length`, `checksum` |
| `validate_okato(v)` | ОКАТО: 2, 5, 8 или 11 цифр, только формат                                                                    | `empty`, `not_digits`, `wrong_length`             |
| `validate_oktmo(v)` | ОКТМО: 8 или 11 цифр, только формат                                                                          | `empty`, `not_digits`, `wrong_length`             |

Контрольная цифра ОКПО считается по методике Росстата: цифры перед ней умножаются на веса 1, 2, 3… (после 10 снова 1), сумма делится на 11; при остатке 10 веса 3, 4, 5… и снова остаток от деления на 11; если опять 10, цифра 0. Из-за второго прохода часть одиночных опечаток не ловится (например, `47296611` и `46296611` обе верны). Правило для 14-значных кодов не опубликовано, поэтому они проверяются только по формату. Контрольные числа ОКАТО и ОКТМО в документах не пишут, поэтому проверяется только количество цифр. Тип кодов ошибок `validate_okato` и `validate_oktmo` — `FormatError`.

### Регион и тип по ИНН, ОГРН и КПП

```pycon
>>> from russkit.requisites import inn_info, kpp_info, ogrn_info
>>> inn_info("7707083893")
InnInfo(kind='legal', region='77', tax_office='7707', foreign=False)
>>> inn_info("9909123454").foreign
True
>>> inn_info("7707083894") is None
True
>>> ogrn_info("1027700132195")
OgrnInfo(kind='legal', region='77', year=2002)
>>> ogrn_info("304500116000157")
OgrnInfo(kind='individual', region='50', year=2004)
>>> ogrn_info("2107700123452") is None
True
>>> kpp_info("773601001")
KppInfo(region='77', tax_office='7736', reason='01', foreign=False)
>>> kpp_info("773651001").foreign
True
>>> kpp_info("773600001") is None
True

```

Функции читают то, что записано в самом номере, без обращения к реестрам. Сначала они вызывают соответствующий валидатор и возвращают `None`, если он отклонил значение; результаты валидаторов не меняются. Результаты — неизменяемые dataclass `InnInfo`, `OgrnInfo`, `KppInfo`.

| Функция        | Что возвращает                                                                                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `inn_info(v)`  | `kind` (как у `validate_inn`), `region` — цифры 1–2, `tax_office` — код налоговой, цифры 1–4; `foreign=True` для 10-значного ИНН на `9909` (иностранная организация)               |
| `ogrn_info(v)` | ОГРН из 13 цифр на 1 или 5 — `legal`, ОГРНИП из 15 цифр на 3 — `individual`; `region` — цифры 4–5, `year` — 2000 + цифры 2–3. Другие первые цифры (номера записей ГРН) дают `None` |
| `kpp_info(v)`  | `region` — цифры 1–2, `tax_office` — цифры 1–4, `reason` — код причины постановки на учёт (символы 5–6); `foreign=True` для числовых причин 51–99 (иностранная организация)        |

`region` — двузначный код субъекта ФНС строкой (`"77"`, `"02"`), как он записан; служебные коды вроде `99` (межрегиональные инспекции) возвращаются как есть. Название региона даёт `region_name` из `russkit.regions`. `validate_kpp` отклоняет причину `00` с `wrong_format`: такого кода нет.

### Полис ОМС, банковская карта и КИО

```pycon
>>> from russkit.requisites import validate_card, validate_kio, validate_oms_policy
>>> validate_oms_policy("7700 0000 0000 0008")
ValidationResult(valid=True, normalized='7700000000000008', error=None)
>>> validate_oms_policy("7700000000000009").error
'checksum'
>>> validate_card("4111 1111 1111 1111").normalized
'4111111111111111'
>>> validate_card("4111 1111 1111 1112").error
'checksum'
>>> validate_card("3782 822463 10005").valid  # 15 цифр
True
>>> validate_kio("12345").valid
True
>>> validate_kio("1234").error
'wrong_length'

```

| Функция                  | Что проверяет                                                    | Коды ошибок                                       |
| ------------------------ | ---------------------------------------------------------------- | ------------------------------------------------- |
| `validate_oms_policy(v)` | полис ОМС: единый номер полиса (ЕНП), 16 цифр, алгоритм Луна     | `empty`, `not_digits`, `wrong_length`, `checksum` |
| `validate_card(v)`       | номер банковской карты: 13–19 цифр, алгоритм Луна                | `empty`, `not_digits`, `wrong_length`, `checksum` |
| `validate_kio(v)`        | КИО (код иностранной организации): 5 цифр, контрольной цифры нет | `empty`, `not_digits`, `wrong_length`             |

Контрольная цифра ЕНП по правилу ФФОМС считается так же, как по алгоритму Луна: каждая вторая цифра справа удваивается (из результата больше 9 вычитается 9), сумма всех цифр должна делиться на 10. Алгоритм ловит любую опечатку в одной цифре и любую перестановку соседних цифр, кроме `09` ↔ `90`. Полисы старого образца дают `wrong_length`. Платёжная система карты не определяется. Иностранные организации с ИНН на `9909` проверяет `validate_inn`. Тип кодов ошибок `validate_kio` — `FormatError`.

## Телефоны

```pycon
>>> from russkit.phone import format_as_you_type, format_phone, is_valid_phone, parse_phone
>>> parse_phone("8 (912) 345-67-89")
ParsedPhone(e164='+79123456789', national='8 (912) 345-67-89', international='+7 912 345-67-89', type='mobile', country='RU')
>>> format_phone("79123456789", "national")
'8 (912) 345-67-89'
>>> format_phone("79123456789")
'+79123456789'
>>> is_valid_phone("+7 701 123 45 67", country="RU")  # это Казахстан
False
>>> format_as_you_type("+7912345").value
'+7 (912) 345'

```

**Что принимается.** `8 912 345 67 89`, `+7(912)3456789`, `79123456789`, `9123456789`, `+7 8 912 345 67 89` (лишняя восьмёрка), буквы и прочий мусор вокруг цифр, полноширинные цифры. Неполные номера, лишние цифры (в том числе добавочный номер) и номера других стран дают `None`.

| Функция                                  | Что делает                                                                                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parse_phone(text)`                      | `ParsedPhone` или `None`                                                                                                                                    |
| `format_phone(text, style="e164")`       | `"e164"` `+79123456789`, `"national"` `8 (912) 345-67-89`, `"international"` `+7 912 345-67-89`, `"mask"` `+7 (912) 345-67-89`; `None` для неверного номера |
| `is_valid_phone(text, *, country, type)` | `country`: `"RU"`, `"KZ"` или `"any"` (по умолчанию); `type`: `"mobile"` или `"any"` (по умолчанию)                                                         |
| `format_as_you_type(partial)`            | `AsYouType(value, digits, complete)` для поля ввода                                                                                                         |

**Страна и тип** определяются по коду: 9xx — мобильные РФ; 3xx, 4xx, 8xx — стационарные РФ; 6xx и 7xx — Казахстан (70x, 747, 77x — мобильные; 71x, 72x — стационарные; остальные — `unknown`). Данных об операторах нет.

### Регион стационарного номера

```pycon
>>> from russkit.phone import phone_region
>>> from russkit.regions import region_name
>>> phone_region("+7 (495) 123-45-67")
'77'
>>> phone_region("8 812 123-45-67")
'78'
>>> region_name(phone_region("+7 343 123-45-67"))
'Свердловская область'
>>> phone_region("+7 912 345-67-89") is None  # мобильный
True
>>> phone_region("8 800 555-35-35") is None
True

```

`phone_region(text)` возвращает код субъекта (как в `russkit.regions` и в начале ИНН) по коду ABC стационарного номера РФ, или `None`: для мобильных (9xx) и непривязанных к территории (800 и другие 80x) номеров, для Казахстана, для кодов, которые делят несколько субъектов, и для всего, что не принимает `parse_phone`. Таблица кодов собрана из реестра российской системы и плана нумерации Минцифры. Код относится к субъекту, которому принадлежат не меньше двух третей его номеров, поэтому часть номеров может оказаться в соседнем регионе: в коде 495 есть номера Московской области, в коде 818 — Ненецкого автономного округа. Мобильные номера не поддерживаются: они переносятся между регионами.

## Регионы

```pycon
>>> from russkit.regions import region_name, regions
>>> region_name("77")
'г. Москва'
>>> region_name("02")
'Республика Башкортостан'
>>> region_name("99") is None
True
>>> regions["86"]
'Ханты-Мансийский автономный округ — Югра'
>>> len(regions)
89

```

`regions` — неизменяемый словарь (`MappingProxyType`) «код субъекта → официальное название», `region_name(code)` возвращает название или `None`. Код субъекта — две цифры, которыми начинаются ИНН и КПП. В таблице 89 субъектов из статьи 65 Конституции под их кодами ФНС: 01–79, 83, 86, 87, 89, 90 (Запорожская область) и 91–95. Нет названий у служебных кодов (`99`) и у кодов бывших автономных округов (80–82, 84, 85, 88). Код передаётся строкой ровно из двух цифр: `"7"` и `"077"` дают `None`.

## Склонение ФИО

```pycon
>>> from russkit.names import decline_name, detect_gender
>>> decline_name({"last": "Иванов", "first": "Иван", "middle": "Иванович"}, "dative")
{'last': 'Иванову', 'first': 'Ивану', 'middle': 'Ивановичу'}
>>> decline_name({"last": "Иванова", "first": "Мария", "middle": "Ивановна"}, "instrumental")
{'last': 'Ивановой', 'first': 'Марией', 'middle': 'Ивановной'}
>>> decline_name({"last": "Шмидт", "first": "Анна"}, "dative")
{'last': 'Шмидт', 'first': 'Анне'}
>>> decline_name({"last": "Шмидт"}, "genitive")
{'last': 'Шмидт'}
>>> decline_name({"last": "Шмидт"}, "genitive", gender="m")
{'last': 'Шмидта'}
>>> decline_name({"last": "Мамедов", "first": "Ахмед", "middle": "Гусейн оглы"}, "dative")
{'last': 'Мамедову', 'first': 'Ахмеду', 'middle': 'Гусейн оглы'}
>>> decline_name({"last": "Римский-Корсаков", "first": "Николай"}, "genitive")
{'last': 'Римского-Корсакова', 'first': 'Николая'}
>>> decline_name({"last": "ПЕТРОВ", "first": "Пётр"}, "prepositional")
{'last': 'ПЕТРОВЕ', 'first': 'Петре'}
>>> detect_gender({"last": "Иванова"})
'f'
>>> detect_gender({"first": "Женя"}) is None
True

```

`decline_name(name, case, /, *, gender=None)` склоняет фамилию, имя и отчество (ключи `"last"`, `"first"`, `"middle"` любого `Mapping`) в один из шести падежей (`Case`: `"nominative"`, `"genitive"`, `"dative"`, `"accusative"`, `"instrumental"`, `"prepositional"`) и возвращает новый `dict` с теми же ключами. Строку «Фамилия Имя Отчество» разбейте сами, если порядок слов известен.

Род берётся из `gender`, иначе его определяет `detect_gender` (`"m"`, `"f"` или `None`): по отчеству, затем по фамилии, затем по имени. Если род не определился, применяются только правила, не зависящие от рода: фамилии на согласный (Шмидт, Гусь) остаются как есть. Несклоняемые фамилии (`-ых`, `-ко`, гласные на конце), частицы двойных фамилий и тюркские отчества с `оглы`/`кызы` не меняются; регистр каждой части и `ё` сохраняются. Неизвестный падеж или род — `ValueError`. Правила — сокращённый набор из [petrovich-rules](https://github.com/petrovich/petrovich-rules) (MIT), те же, что в npm-пакете.

## Для мейнтейнеров

Пакет версионируется отдельно от npm (`python/CHANGELOG.md`). Публикация на PyPI запускается тегом `py-v<версия>` (например, `py-v0.1.0`) через workflow `release-python.yml` с PyPI Trusted Publishing (OIDC, без токенов) и аттестациями. Перед первым релизом мейнтейнер один раз настраивает trusted publisher на pypi.org: проект `russkit`, владелец `nightlightmare`, репозиторий `russkit`, workflow `release-python.yml`, окружение `pypi` (подробнее в `docs/adr/0016-python-release-flow.md`).

## Другие библиотеки nightlightmare

- [llmmend](https://github.com/nightlightmare/llmmend) — починка JSON и разбор стримов от любого LLM-провайдера (TypeScript и Python)
- [promisepilot](https://github.com/nightlightmare/promisepilot) — повторы, лимитер, debounce, circuit breaker и fetch; AbortSignal-first, без зависимостей
- [frontstash](https://github.com/nightlightmare/frontstash) — типизированное хранилище в браузере, экспорт CSV и XLSX, который правильно открывается в Excel, скачивание файлов

## Лицензия

MIT © nightlightmare

---

### English

Python port of the `russkit` npm package, with the same behaviour (both pass the shared fixtures in the repository): plural forms after numbers (`russkit.plural`), numbers and money amounts in words for invoices (`russkit.words`: `amount_in_words(Decimal("1234.56"))` → «Одна тысяча двести тридцать четыре рубля 56 копеек», RUB, USD, EUR, CNY, KZT, BYN or a custom `CurrencyDef`; pass `Decimal`, `str` or minor units to `amount_in_words_from_minor` to avoid float errors; numerals in all six grammatical cases with `decline_number(2345, "genitive")` → «двух тысяч трехсот сорока пяти»; decimal fractions and percents as written: `percent_to_words("12.5")` → «двенадцать целых пять десятых процента»; ordinals with `ordinal_to_words(2027, case="genitive")` → «две тысячи двадцать седьмого»; the invoice line with VAT, `amount_with_vat("12200", rate=22)`, with a required rate, VAT included or added and exact half-up rounding to the kopeck; dates for contracts with `date_to_words("2027-01-01")` → «первое января две тысячи двадцать седьмого года»), checksum validation of Russian tax and bank identifiers: INN, KPP, OGRN, OGRNIP, SNILS, BIK, settlement and correspondent accounts, statistics classifier codes (OKPO with its Rosstat check digit, OKATO and OKTMO by format) format), identity and vehicle document numbers by format (`validate_passport`, `format_passport`, `validate_driver_license`, `validate_sts`, `validate_pts` with `kind`), OMS policy and bank card numbers (Luhn), the KIO and GOST R 50577 type 1 licence plates with `validate_plate`, and VINs with `validate_vin(v, check_digit=...)` (Cyrillic look-alikes mapped to Latin; the North American check digit only on request); region, tax office, entity kind and registration year read from INN, OGRN and KPP with `inn_info`, `ogrn_info` and `kpp_info` (`russkit.requisites`; validators return frozen dataclasses with error codes, `messages` holds default Russian texts), and +7 phones for Russia and Kazakhstan (`russkit.phone`: `parse_phone`, `format_phone`, `is_valid_phone`, `format_as_you_type`, and `phone_region` for the subject code of a landline number). Pure Python 3.11+, zero dependencies, typed.

Subject names (`russkit.regions`): `region_name("77")` → «г. Москва»; `regions` is a read-only mapping from the two-digit FNS subject codes of the 89 federal subjects to their official names.

Full-name declension (`russkit.names`): `decline_name({"last": "Иванов", "first": "Иван"}, "dative")` → `{'last': 'Иванову', 'first': 'Ивану'}`, with the gender from `gender=` or `detect_gender(name)` and gender-neutral rules when it is unknown; rules derived from the MIT-licensed petrovich-rules.

More from nightlightmare:

- [llmmend](https://github.com/nightlightmare/llmmend) — repair JSON and parse streams from any LLM provider (TypeScript and Python)
- [promisepilot](https://github.com/nightlightmare/promisepilot) — retry, limiter, debounce, circuit breaker and fetch, AbortSignal-first, zero dependencies
- [frontstash](https://github.com/nightlightmare/frontstash) — typed browser storage, CSV and XLSX export that opens correctly in Excel, downloads
