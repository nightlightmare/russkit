# Shared test fixtures

Reference cases shared by the TypeScript suite (`test/`, Vitest) and the Python suite
(`python/tests/`, pytest). One file per module: `plural.json`, `requisites.json`, `words.json`,
`phone.json`; stage 2 features get their own file, `fixtures/<module>-<feature>.json`
(`words-cases.json`, `words-decimals.json`, `words-ordinals.json`, `words-dates.json`, ADR 0017), and new modules get `fixtures/<module>.json` (`regions.json`). Both implementations must pass every case; a
behaviour change updates the fixture and both implementations in the same pull request. See ADR
0014 for the design.
`phone.json`, plus one file per stage 2 feature (`words-cases.json`, `words-ordinals.json`, ADR 0017). Both implementations must pass every case; a behaviour change updates the fixture
`phone.json`, plus one file per stage 2 feature (`words-cases.json`, `words-vat.json`, ADR 0017). Both implementations must pass every case; a behaviour change updates the fixture
and both implementations in the same pull request. See ADR 0014 for the design.

Neither the npm package nor the Python wheel ships this directory.

## Format

Each file is a JSON object. `cases` is a list of calls of the public API:

```json
{ "call": "pluralize", "args": [1.5, ["файл", "файла", "файлов"]], "returns": "1,5 файла" }
{ "call": "pluralize", "args": [1, ["файл", "файла", "файлов"]], "opts": { "format": true }, "returns": "1 файл" }
{ "call": "amountInWords", "args": ["1e5"], "throws": "RangeError" }
{ "call": "parsePhone", "args": ["+7 495 123-45-67"], "matches": { "type": "landline" } }
```

- `call` is the TypeScript name; the Python suite converts it to snake_case
  (`amountInWords` → `amount_in_words`).
- `args` are the positional arguments. `opts`, when present, is the options object: TypeScript
  passes it as the last argument, Python as keyword arguments with snake_case names
  (`hideNumber` → `hide_number`, `minimumFractionDigits` → `minimum_fraction_digits`).
- Exactly one outcome:
  - `returns`: the result, compared for deep equality. Python compares a dataclass result with
    its fields, leaving out fields that are `None` (an invalid `ValidationResult` has no
    `normalized`, a non-INN result has no `kind`).
  - `matches`: for an object result, the listed properties; for a string result, a regular
    expression the string must match.
  - `throws`: `"RangeError"`. Python raises `ValueError` instead.
- Numbers:
  - a JSON integer is a `number` in TypeScript and an `int` in Python; a JSON fraction is a
    `number` and a `float`;
  - `{ "$int": "18446744073709551616" }` is a `bigint` in TypeScript and an `int` in Python
    (any size);
  - `{ "$num": "NaN" }` (also `"Infinity"`, `"-Infinity"`, `"-0"`) is a `number` and a `float`
    that JSON cannot write.

Other top-level keys hold reference tables that the suites use directly (word spellings,
reference requisites, currency definitions, phone input formats); each file describes them in its
`description` fields.

Cases that only make sense in one language stay in that suite: `Intl.NumberFormatOptions` beyond
the shared subset, `bigint`/`number` equivalence and `Decimal` inputs, type-level tests, and the
property-based tests (fast-check, hypothesis), which mirror each other.
