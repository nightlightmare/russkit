# Changelog

The Python package `russkit` is versioned independently of the npm package. Releases are
published to PyPI from `py-v<version>` tags (ADR 0016).

## 0.3.2

- `russkit.requisites`: `validate_account` no longer rejects treasury accounts (starting with
  `0`): they have no control key, so only the format and the BIK are checked.
- `russkit.requisites`: `validate_bik` accepts a first digit of `0`, `1` or `2`, as in Bank of
  Russia Regulation 876-П, instead of only `00`–`04`.

## 0.3.1

- Package metadata: Homepage is the docs site; the Documentation URL is the Python docs page
  (`/russkit/docs/python/`). README updates. No code changes.

## 0.3.0

- `russkit.requisites`: `validate_oms_policy(v)` (16-digit unified OMS policy number, Luhn),
  `validate_card(v)` (13–19 digits, Luhn, no payment-system detection) and `validate_kio(v)`
  (5 digits, format only; error type `FormatError`).
- `russkit.requisites`: `validate_passport(v)` (10 digits: 4-digit series, 6-digit number) and
  `format_passport(v)` (`"4509123456"` → `"45 09 123456"`, other input unchanged);
  `validate_driver_license(v)` and `validate_sts(v)` (2 digits, 2 digits or 2 plate letters, 6
  digits: `77 АВ 123456`); `validate_pts(v)` (paper with a letter series, or a 15-digit
  electronic PTS) returning `PtsResult` with `kind`. Latin twins map to Cyrillic and lower case is
  upper-cased. Formats only, no database lookups. New `DocumentError` and `PtsKind` literal types.
- `russkit.requisites`: `validate_vin(v, *, check_digit=False)` checks a VIN: 17 characters of
  `0-9A-Z` without `I`, `O`, `Q`; lower case is upper-cased, whitespace and dashes are removed,
  Cyrillic look-alikes (А В Е К М Н О Р С Т У Х) are mapped to Latin. `check_digit=True` also
  checks the North American (49 CFR 565) check digit in position 9. New `VinError` literal type.
- `russkit.requisites`: `inn_info(v)`, `ogrn_info(v)` and `kpp_info(v)` read what a valid number
  says: the FNS subject code `region`, the tax office, `kind` (legal entity or individual),
  the registration `year` (OGRN), the KPP `reason` code and `foreign` (an INN starting `9909`,
  a numeric KPP reason 51–99). They return the frozen dataclasses `InnInfo`, `OgrnInfo`,
  `KppInfo`, or `None` when the matching validator rejects the input; `ogrn_info` also returns
  `None` for 13-digit numbers not starting 1 or 5 and 15-digit numbers not starting 3.
- Fix: `validate_kpp` rejects the reason code `00` with `wrong_format`; no such code exists.
- New module `russkit.names`: `decline_name(name, case, /, *, gender=None)` declines a full name
  given as a mapping with the keys `"last"`, `"first"`, `"middle"` and returns a new `dict` with
  the same keys («Иванову Ивану Ивановичу»); `detect_gender(name)` returns `"m"`, `"f"` or
  `None` from the patronymic, the last name or the first name. Unknown gender uses
  gender-neutral rules; rules derived from the MIT-licensed petrovich-rules (third-party notice
  in `LICENSE`). Re-exported from `russkit`.

## 0.2.0

- `russkit.words`: `decline_number(n, case, /, *, gender="m", animate=False)` spells an integer
  in any of the six grammatical cases, declining every word («двух тысяч трехсот сорока пяти»),
  with the animate accusative («двух»). New `Case` literal type.
- `russkit.words`: `decimal_to_words(value, *, unit=None)` and `percent_to_words(value)` write
  decimal fractions and percents in words with the digits as written («двенадцать целых пять
  десятых процента»); a `Decimal` keeps the digits of its exponent.
- `russkit.words`: `ordinal_to_words(n, /, *, gender="m", plural=False, case="nominative",
  animate=False)` spells an ordinal numeral («две тысячи двадцать седьмого»), fusing round
  numbers into one word («двухтысячный», «двадцатиоднотысячный»).
- `russkit.words`: `amount_with_vat(amount, /, *, rate, vat="included", …)` writes the invoice
  line «…, в том числе НДС 22 % — …»: `rate` is required (`int`, `Decimal`, `str`, `float` or
  `None` for «без НДС»), VAT included or added, exact half-up rounding to the kopeck. New
  `VatMode` literal type.
- `russkit.words`: `date_to_words(value, /, *, day="words", year="words", case="nominative")`
  writes a `datetime.date` or a `"YYYY-MM-DD"` string as in contracts («первое января две тысячи
  двадцать седьмого года», «1 января 2027 года»); only the day follows `case`.
- `russkit.requisites`: `validate_okpo(v)` (8 or 10 digits with the Rosstat check digit, 14
  digits by format only), `validate_okato(v)` (2, 5, 8 or 11 digits) and `validate_oktmo(v)` (8
  or 11 digits, format only). New `FormatError` literal type.

- New module `russkit.regions`: `region_name("77")` → «г. Москва»; `regions` is a read-only
  mapping (`MappingProxyType`) from the two-digit FNS subject codes of the 89 federal subjects to
  their official names. Re-exported from `russkit`.
- `russkit.requisites`: `validate_plate(v)` checks a GOST R 50577 type 1 licence plate
  (`А123ВС77`, `А123ВС777`): Latin twins map to Cyrillic, lower case is upper-cased, spaces,
  dashes and `|` are removed. Returns `PlateResult` with the plate `region` code as written.
  New `PlateError` literal type.
- `russkit.phone`: `phone_region(text)` returns the FNS subject code of a Russian landline
  number by its ABC code (`"+7 (495) 123-45-67"` → `"77"`), from the numbering-plan registry of
  the Ministry of Digital Development; `None` for mobile, non-geographic 8xx, Kazakh, shared and
  unparsable numbers. Re-exported from `russkit`.

## 0.1.0

First real release; `0.0.1` only reserved the name on PyPI.

- `russkit.plural`: `plural`, `pluralize` (with `format=True` or a `NumberFormat` dict, and
  `hide_number`), `create_plural` and `units`. Accepts `int`, `float` and `Decimal`.
- `russkit.words`: `number_to_words`, `amount_in_words` (major units as `Decimal`, `int`, `str`
  or `float`), `amount_in_words_from_minor` (an integer count of minor units), `currencies`
  (RUB, USD, EUR, CNY, KZT, BYN) and custom `CurrencyDef`s.
- `russkit.requisites`: `validate_inn`, `validate_kpp`, `validate_ogrn`, `validate_ogrnip`,
  `validate_snils`, `validate_bik`, `validate_account`, `validate_corr_account`,
  `format_snils` and `messages`. Validators return frozen `ValidationResult` dataclasses with the
  same error codes as the TypeScript version.
- `russkit.phone`: `parse_phone`, `format_phone`, `is_valid_phone` and `format_as_you_type` for
  +7 numbers (Russia and Kazakhstan).
- Behaviour matches the TypeScript package: both pass the shared fixtures in `fixtures/`.
- Pure Python 3.11+, zero dependencies, typed (`py.typed`, mypy `--strict`).
