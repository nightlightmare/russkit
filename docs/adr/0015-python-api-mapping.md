# 15. Python API: how the TypeScript API maps to Python

Date: 2026-12-14. Status: accepted.

## Context

Issue #4 fixes the style of the Python port: snake_case names, frozen dataclass results, the
same error codes typed as `Literal`, amounts as `Decimal | int | str` (a `float` read like
`String(n)` in TypeScript, an `int` meaning whole rubles), and `amount_in_words_from_minor`
taking an integer count of minor units. Several details were left open: options, exceptions,
constants, the `Intl.NumberFormat` options of `pluralize`, `Decimal` in `plural`, and how a
`float` is printed.

## Decision

- **Options are keyword-only arguments** with snake_case names and the TypeScript defaults:
  `pluralize(n, forms, *, format=False, hide_number=False)`,
  `number_to_words(n, *, gender="m")`,
  `amount_in_words(amount, /, *, currency="RUB", minor="digits", capitalize=True,
  zero_minor=True)`, `is_valid_phone(text, *, country="any", type="any")`. The amount is
  positional-only, so `amount_in_words_from_minor(amount, /, *, minor=…)` can keep the option
  name `minor`. `format_phone(text, style="e164")` keeps `style` positional as in TypeScript.
- **Exceptions.** Where TypeScript throws `RangeError`, Python raises `ValueError`; an
  argument of the wrong type raises `TypeError` (a `bool` amount included). Validators and
  `parse_phone` never raise. `format_phone` with an unknown style raises `ValueError`
  (TypeScript returns `undefined` for untyped callers).
- **Results** are frozen dataclasses: `ValidationResult(valid, normalized, error)` (generic
  in the error `Literal`; `normalized` is `None` when invalid and `error` is `None` when
  valid), `InnResult` adds `kind`, `ParsedPhone(e164, national, international, type,
  country)`, `AsYouType(value, digits, complete)`.
- **Constants.** `units` is a frozen `Units` dataclass instance (`units.day`, as in
  TypeScript). `messages` and `currencies` are read-only mappings (`MappingProxyType`); copy
  and override with `{**messages, "checksum": "…"}`. A currency is
  `CurrencyDef(major, minor, minor_units)` with `CurrencyUnit(forms, gender)` units; `Forms`
  is `tuple[str, str, str]`.
- **Extra type exports:** `NumberFormat`, `Pluralizer`, `Units`; `Gender`, `CurrencyCode`,
  `MinorStyle`; `CommonError`, `KppError`, `BikError`, `AccountError`, `RequisitesError`,
  `InnKind`; `PhoneStyle`, `PhoneCountry`, `PhoneType`.
- **`pluralize(format=…)`.** `Intl.NumberFormat` does not exist in Python, so `format` is
  `True` or a `NumberFormat` dict with the subset russkit can reproduce exactly:
  `minimum_fraction_digits`, `maximum_fraction_digits` (0–100, defaults 0 and
  `max(minimum, 3)`) and `use_grouping` (default `True`). The output is that of
  `Intl.NumberFormat('ru-RU', …)`: thousands grouped with U+00A0 from four digits, a decimal
  comma, a hyphen-minus sign (`-0` for a negative value rounded to zero), rounding half away
  from zero on the shortest decimal text of a float (as V8 does: `1.0005` → `1,001`),
  `не число` (with U+00A0) for NaN and `∞` for infinity. Unknown keys raise `TypeError`; a
  minimum above the maximum or a value outside 0–100 raises `ValueError`. The form follows the
  displayed number (ADR 0003).
- **Number types.** `plural`/`pluralize` take `int`, `float` or `Decimal`;
  `number_to_words` takes an `int`, or an integral `float` or `Decimal`. A `Decimal` with
  fraction digits in its exponent counts as a fraction: `Decimal("1.0")` takes "few" and prints
  as «1,0 файла», like `Intl.PluralRules` with visible fraction digits. Without `format`, a
  float is printed as JavaScript's `String(n)` (`2.0` → `2`, `1e21` → `1e+21`, NaN → `NaN`).
- **Reading a float amount.** The issue's "`str(x)`, the same as `String(n)` in TypeScript" is
  implemented as the JavaScript text: the shortest round-trip digits (`repr`, identical in both
  languages) laid out as `String(n)` does. Python's `str` switches to exponent form at 1e16 and
  1e-4, JavaScript at 1e21 and 1e-6; following JavaScript keeps the results identical
  (`amount_in_words(1e16)` works, `1e21` and `1e-7` raise `ValueError`). A `Decimal` is read
  exactly from its plain text whatever its exponent.
- **Character classes** follow JavaScript: whitespace is JavaScript's `\s`, digits are ASCII
  only (plus the full-width digits mapped explicitly), so inputs behave identically.
- **Root package.** `russkit` re-exports every module's `__all__`. The function `plural`
  therefore shadows the submodule attribute `russkit.plural`: `import russkit.plural` followed
  by `russkit.plural.pluralize` does not work, while `from russkit.plural import pluralize` and
  `from russkit import plural` do. The READMEs recommend the `from russkit.<module> import …`
  form.
- A gender outside `m`, `f`, `n` falls back to masculine, as in TypeScript (ADR 0007).

## Consequences

Code ported from TypeScript reads the same apart from naming. Only the shared subset of number
formatting exists in Python; a caller who needs other layouts formats the number and calls
`plural` for the word.
