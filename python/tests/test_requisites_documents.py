from __future__ import annotations

import importlib
from collections.abc import Callable

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.requisites import (
    PtsResult,
    ValidationResult,
    format_passport,
    messages,
    validate_driver_license,
    validate_passport,
    validate_pts,
    validate_sts,
)

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.requisites")
FIXTURE = load("requisites-documents")
CYRILLIC: str = FIXTURE["letters"]["cyrillic"]
LATIN: str = FIXTURE["letters"]["latin"]
OTHERS = "БГДЁЖЗИЙЛПФЦЧШЩЪЫЬЭЮЯDFGIJLNQRSUVWZ"
SERIES_VALIDATORS = [validate_driver_license, validate_sts]

digit = st.sampled_from("0123456789")


def digits(n: int, m: int | None = None) -> st.SearchStrategy[str]:
    return st.text(digit, min_size=n, max_size=n if m is None else m)


letter = st.integers(0, len(CYRILLIC) - 1)
spelling = st.tuples(st.booleans(), st.booleans())  # (latin, lower)


def typed(i: int, s: tuple[bool, bool]) -> str:
    c = (LATIN if s[0] else CYRILLIC)[i]
    return c.lower() if s[1] else c


# A letter series as typed and as normalized.
letter_series = st.tuples(letter, letter, spelling, spelling).map(
    lambda t: (typed(t[0], t[2]) + typed(t[1], t[3]), CYRILLIC[t[0]] + CYRILLIC[t[1]])
)
other = st.sampled_from(OTHERS + OTHERS.lower())
WRONG_FORMAT: ValidationResult[str] = ValidationResult(False, error="wrong_format")


@params(FIXTURE["cases"])
def test_fixture_case(case: Case) -> None:
    check(MODULE, case)


def test_alphabet() -> None:
    assert CYRILLIC == "АВЕКМНОРСТУХ"
    assert LATIN == "ABEKMHOPCTYX"


@given(digits(10), st.sampled_from(["", " ", "-"]))
def test_passport_accepts_any_10_digits(d: str, sep: str) -> None:
    value = f"{d[:2]}{sep}{d[2:4]}{sep}{d[4:]}"
    assert validate_passport(value) == ValidationResult(True, normalized=d)


@given(digits(1, 20).filter(lambda d: len(d) != 10))
def test_passport_rejects_other_lengths(d: str) -> None:
    assert validate_passport(d).error == "wrong_length"


@given(digits(10))
def test_format_passport_round_trips(d: str) -> None:
    f = format_passport(d)
    assert f == f"{d[:2]} {d[2:4]} {d[4:]}"
    assert format_passport(f) == f
    assert validate_passport(f).normalized == d


@given(st.text().filter(lambda s: not validate_passport(s).valid))
def test_format_passport_returns_other_input_unchanged(s: str) -> None:
    assert format_passport(s) == s


def test_passport_rejects_unicode_digits() -> None:
    assert validate_passport("١٢٣٤٥٦٧٨٩٠").error == "not_digits"


@pytest.mark.parametrize("validate", SERIES_VALIDATORS)
@given(digits(4), digits(6), st.sampled_from(["", " ", "-"]))
def test_series_accepts_digit_series(
    validate: Callable[[str], ValidationResult[str]], s: str, n: str, sep: str
) -> None:
    assert validate(f"{s[:2]}{sep}{s[2:]}{sep}{n}") == ValidationResult(True, normalized=s + n)


@pytest.mark.parametrize("validate", SERIES_VALIDATORS)
@given(digits(2), letter_series, digits(6))
def test_series_accepts_letter_series_in_any_spelling(
    validate: Callable[[str], ValidationResult[str]], r: str, ls: tuple[str, str], n: str
) -> None:
    typed_series, series = ls
    assert validate(f"{r} {typed_series} {n}") == ValidationResult(True, normalized=r + series + n)


@pytest.mark.parametrize("validate", SERIES_VALIDATORS)
@given(digits(2), letter_series, other, st.booleans(), digits(6))
def test_series_rejects_letters_outside_the_alphabet(
    validate: Callable[[str], ValidationResult[str]],
    r: str,
    ls: tuple[str, str],
    o: str,
    second: bool,
    n: str,
) -> None:
    series = ls[1][0] + o if second else o + ls[1][1]
    assert validate(r + series + n) == WRONG_FORMAT


@pytest.mark.parametrize("validate", SERIES_VALIDATORS)
@given(digits(2), letter_series, digits(0, 12).filter(lambda n: len(n) != 6))
def test_series_rejects_numbers_of_other_lengths(
    validate: Callable[[str], ValidationResult[str]], r: str, ls: tuple[str, str], n: str
) -> None:
    assert validate(r + ls[1] + n) == WRONG_FORMAT


@pytest.mark.parametrize("validate", [*SERIES_VALIDATORS, validate_pts])
def test_series_rejects_unicode_digits(validate: Callable[[str], ValidationResult[str]]) -> None:
    assert validate("٧٧АВ١٢٣٤٥٦").error == "wrong_format"


@given(digits(2), letter_series, digits(6))
def test_pts_accepts_paper(r: str, ls: tuple[str, str], n: str) -> None:
    assert validate_pts(f"{r} {ls[0]} {n}") == PtsResult(
        True, normalized=r + ls[1] + n, kind="paper"
    )


@given(digits(15))
def test_pts_accepts_electronic(d: str) -> None:
    assert validate_pts(f"{d[:5]} {d[5:]}") == PtsResult(True, normalized=d, kind="electronic")


@given(digits(1, 20).filter(lambda d: len(d) != 15))
def test_pts_rejects_other_digit_strings(d: str) -> None:
    assert validate_pts(d) == PtsResult(False, error="wrong_format")


@given(digits(2), letter_series, other, digits(6))
def test_pts_rejects_letters_outside_the_alphabet(
    r: str, ls: tuple[str, str], o: str, n: str
) -> None:
    assert validate_pts(r + ls[1][0] + o + n) == PtsResult(False, error="wrong_format")


def test_messages() -> None:
    for code in ("empty", "not_digits", "wrong_length", "wrong_format"):
        assert messages[code]
