from __future__ import annotations

import importlib
import re
from decimal import Decimal

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit._number import js_string
from russkit.plural import _form_index
from russkit.words import (
    CurrencyUnit,
    Gender,
    amount_in_words,
    decimal_to_words,
    number_to_words,
    percent_to_words,
)

from .fixtures import Case, check, load, params
from .test_words import words_to_number

MODULE = importlib.import_module("russkit.words")
FIXTURE = load("words-decimals")
TON = CurrencyUnit(("тонна", "тонны", "тонн"), "f")
DENOMINATORS = ["десят", "сот", "тысячн", "десятитысячн", "стотысячн", "миллионн"]
LIMIT = 10**21
genders = st.sampled_from(["m", "f", "n"])
forms = st.tuples(st.text(), st.text(), st.text())


@params(FIXTURE["cases"])
def test_shared_fixture(case: Case) -> None:
    check(MODULE, case)


@given(st.integers(min_value=-LIMIT + 1, max_value=LIMIT - 1), genders, forms)
def test_integers_are_number_to_words_and_the_plural_form(
    n: int, gender: Gender, unit_forms: tuple[str, str, str]
) -> None:
    unit = CurrencyUnit(unit_forms, gender)
    expected = f"{number_to_words(n, gender=gender)} {unit_forms[_form_index(n)]}"
    assert decimal_to_words(n, unit=unit) == expected
    assert decimal_to_words(str(n), unit=unit) == expected
    assert decimal_to_words(Decimal(n), unit=unit) == expected
    assert decimal_to_words(n) == number_to_words(n)


@given(
    st.integers(min_value=0, max_value=LIMIT - 1),
    st.from_regex(r"[0-9]{1,6}", fullmatch=True),
    st.booleans(),
)
def test_both_parts_read_back(whole: int, digits: str, negative: bool) -> None:
    text = decimal_to_words(f"{'-' if negative else ''}{whole}.{digits}", unit=TON)
    match = re.fullmatch(r"(минус )?(.+) цел(?:ая|ых) (.+) ([а-я]+)(?:ая|ых) тонны", text)
    assert match
    assert bool(match[1]) == (negative and bool(int(f"{whole}{digits}")))
    assert words_to_number(match[2]) == whole
    assert words_to_number(match[3]) == int(digits)
    assert match[4] == DENOMINATORS[len(digits) - 1]
    assert ("целых" if _form_index(whole) else "целая") in text
    assert "  " not in text


@given(st.floats(min_value=-1e15, max_value=1e15))
def test_float_is_read_by_its_shortest_text(x: float) -> None:
    text = js_string(x)
    if re.search(r"e|\.[0-9]{7}", text):
        with pytest.raises(ValueError, match="Invalid number"):
            decimal_to_words(x)
    else:
        assert decimal_to_words(x) == decimal_to_words(text)


@given(st.from_regex(r"-?[0-9]{1,21}(\.[0-9]{1,6})?", fullmatch=True))
def test_percent_is_decimal_with_the_unit_percent(s: str) -> None:
    unit = CurrencyUnit(("процент", "процента", "процентов"), "m")
    assert percent_to_words(s) == decimal_to_words(s, unit=unit)


def test_decimal_keeps_the_digits_of_its_exponent() -> None:
    assert decimal_to_words(Decimal("5.50")) == "пять целых пятьдесят сотых"
    assert decimal_to_words(Decimal("1.5E+1")) == "пятнадцать"
    assert decimal_to_words(Decimal("1.50E+1")) == "пятнадцать целых ноль десятых"
    assert decimal_to_words(Decimal("1E-6")) == "ноль целых одна миллионная"
    assert decimal_to_words(Decimal("-0.0")) == "ноль целых ноль десятых"
    for bad in (Decimal("1E-7"), Decimal("NaN"), Decimal("-Infinity"), Decimal("1E+21")):
        with pytest.raises(ValueError, match="Invalid number"):
            decimal_to_words(bad)


def test_rejects_other_types() -> None:
    with pytest.raises(TypeError):
        decimal_to_words(True)
    with pytest.raises(TypeError):
        percent_to_words([1])  # type: ignore[arg-type]


def test_amount_in_words_still_rounds() -> None:
    assert amount_in_words("1.125") == "Один рубль 13 копеек"
    with pytest.raises(ValueError, match="Invalid amount"):
        amount_in_words("1.5x")
