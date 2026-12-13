# 14. Shared fixtures: one JSON file per module, read by both suites

Date: 2026-12-14. Status: accepted.

## Context

Issue #4 moves the TypeScript reference tables (`test/**/references.ts`, the helpers' tables
and the literal expectations in the tests) into `fixtures/{plural,requisites,words,phone}.json`,
read by both Vitest and pytest. The format of these files was left open. JSON has no `bigint`,
`NaN`, `Infinity` or `-0`, the two languages name functions and options differently, and the
APIs return different result types (plain objects in TypeScript, dataclasses in Python).

## Decision

- **Calls.** Each file has `cases`: `{ "call", "args", "opts"?, outcome }`. `call` is the
  TypeScript name; Python converts it to snake_case. `opts` is the options object: the last
  argument in TypeScript, keyword arguments with snake_case names in Python (nested keys too,
  e.g. `format: { minimumFractionDigits }`). A custom currency in `opts.currency` becomes a
  `CurrencyDef` in Python.
- **Outcomes.** `returns` (deep equality; Python compares a dataclass by its fields and leaves
  out `None` fields, so `{ valid: false, error }` matches an invalid `ValidationResult`),
  `matches` (object subset, or a regular expression for a string) or `throws: "RangeError"`
  (Python: `ValueError`).
- **Numbers.** A JSON integer is a `number`/`int`, a JSON fraction a `number`/`float`.
  `{ "$int": "…" }` is a `bigint`/`int` of any size; `{ "$num": "NaN" | "Infinity" |
  "-Infinity" | "-0" }` is a special `number`/`float`. A `bigint` and a `number` give the same
  result everywhere, so `$int` is used where the value does not fit a double or where the
  `bigint` path is the point of the case.
- **Reference tables** that are not single calls are top-level keys with a `description`: the
  hand-written spellings (`words.numbers`), the reverse parser's dictionary, the currency
  table, `messages`, the valid reference requisites from which each suite derives the
  mutation, normalization and error-code tests, the known collisions, the generator weights,
  the phone input formats (prefixes × bodies), the Kazakhstan code blocks, the partial-mask
  regular expression (valid in both JavaScript and Python), and the as-you-type sequences.
- **Independent oracle.** The plural categories of 0..200 come from `Intl.PluralRules('ru')`;
  the TypeScript suite re-checks the fixture against `Intl`, the Python suite uses the
  fixture and its own CLDR rule.
- **What stays per language:** property-based tests (fast-check and hypothesis mirror each
  other), type-level tests, `Intl.NumberFormatOptions` beyond the shared subset (compact
  notation, percent), `Decimal` inputs, and API-shape tests (frozen dataclasses, read-only
  mappings).
- **Readability.** Invisible and look-alike characters (NBSP, narrow NBSP, U+FEFF, dashes,
  non-ASCII digits) are written as `\uXXXX` escapes. Files are formatted by `oxfmt`.
- **Parity cases.** JavaScript's `\s` and `\d` differ from Python's (`\s` in Python also matches
  U+001C–U+001F and U+0085 and misses U+FEFF; `\d` matches every Unicode digit). The fixtures
  pin the TypeScript behaviour with such inputs, and the Python code spells the classes out.
- TypeScript reads the files with JSON imports (`resolveJsonModule`), so no Node typings are
  needed; `test/fixtures.ts` decodes the tags and runs the cases. Python reads them with
  `json` in `python/tests/fixtures.py`. `fixtures/README.md` documents the format.

## Consequences

Adding a reference case is a one-line change that both implementations must pass. A case that
is valid in only one language cannot go into the shared files; it stays in that suite with a
comment.
