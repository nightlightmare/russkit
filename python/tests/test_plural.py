from __future__ import annotations

import dataclasses
import importlib
from decimal import Decimal
from typing import cast

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.plural import NumberFormat, create_plural, plural, pluralize, units

from .fixtures import Case, check, load, params

# `russkit.plural` as an attribute may be the re-exported function (ADR 0015); use the module.
MODULE = importlib.import_module("russkit.plural")
FIXTURE = load("plural")
FILE = ("файл", "файла", "файлов")
NBSP = "\u00a0"
INDEX = {"one": 0, "few": 1, "many": 2}


@params(FIXTURE["cases"])
def test_shared_fixture(case: Case) -> None:
    check(MODULE, case)


def test_fixture_uses_the_same_forms() -> None:
    assert tuple(FIXTURE["forms"]) == FILE


def test_integer_categories_0_to_200() -> None:
    for n, category in enumerate(FIXTURE["integerCategories"]["categories"]):
        assert (n, plural(n, FILE)) == (n, FILE[INDEX[category]])
        assert (n, plural(float(n), FILE)) == (n, FILE[INDEX[category]])
        assert (n, plural(Decimal(n), FILE)) == (n, FILE[INDEX[category]])


def cldr(n: int) -> str:
    """Independent oracle: the CLDR rule for Russian integers."""
    n = abs(n)
    if n % 10 == 1 and n % 100 != 11:
        return FILE[0]
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        return FILE[1]
    return FILE[2]


@given(st.integers())
def test_matches_the_cldr_rule_for_any_integer(n: int) -> None:
    assert plural(n, FILE) == cldr(n)


@given(st.integers(min_value=-(2**53) + 1, max_value=2**53 - 1))
def test_int_and_float_agree(n: int) -> None:
    assert plural(n, FILE) == plural(float(n), FILE)
    assert pluralize(n, FILE) == pluralize(float(n), FILE)


@given(st.floats(allow_nan=False, allow_infinity=False).filter(lambda x: not x.is_integer()))
def test_fractions_take_few(x: float) -> None:
    assert plural(x, FILE) == "файла"


def test_decimal_counts_fraction_digits() -> None:
    assert plural(Decimal("1"), FILE) == "файл"
    assert plural(Decimal("1.0"), FILE) == "файла"
    assert plural(Decimal("1E+2"), FILE) == "файлов"
    assert plural(Decimal("-21"), FILE) == "файл"
    assert plural(Decimal("NaN"), FILE) == "файлов"
    assert plural(Decimal("-Infinity"), FILE) == "файлов"
    assert pluralize(Decimal("1.50"), FILE) == "1,50 файла"
    assert pluralize(Decimal("1E+2"), FILE) == "100 файлов"
    assert pluralize(Decimal("-0"), FILE) == "0 файлов"
    assert pluralize(Decimal("NaN"), FILE) == "NaN файлов"
    assert pluralize(Decimal("1.0004"), FILE, format=True) == "1 файл"
    assert pluralize(Decimal("1234.5"), FILE, format=True) == f"1{NBSP}234,5 файла"
    assert pluralize(Decimal("1E+30"), FILE, format=True).endswith("000 файлов")
    assert pluralize(Decimal("NaN"), FILE, format=True) == f"не{NBSP}число файлов"
    assert pluralize(Decimal("-Infinity"), FILE, format=True) == "-∞ файлов"


def test_format_options() -> None:
    options: NumberFormat = {"maximum_fraction_digits": 1}
    assert pluralize(2.25, FILE, format=options) == "2,3 файла"
    assert pluralize(0.0001, FILE, format={}) == "0 файлов"
    with pytest.raises(ValueError, match="out of range"):
        pluralize(1, FILE, format={"maximum_fraction_digits": 101})
    with pytest.raises(TypeError, match="notation"):
        pluralize(1, FILE, format=cast(NumberFormat, {"notation": "compact"}))


@given(
    st.floats(min_value=-1e6, max_value=1e6, allow_nan=False),
    st.integers(min_value=0, max_value=3),
    st.integers(min_value=3, max_value=5),
)
def test_formatted_form_follows_the_display(x: float, low: int, high: int) -> None:
    options: NumberFormat = {"minimum_fraction_digits": low, "maximum_fraction_digits": high}
    text = pluralize(x, FILE, format=options, hide_number=True)
    shown = pluralize(x, FILE, format=options).rsplit(" ", 1)[0]
    if "," in shown:
        assert text == "файла"
    else:
        assert text == cldr(int(shown.replace(NBSP, "")))


def test_create_plural_binds_the_forms() -> None:
    files = create_plural(FILE)
    assert files(2) == "2 файла"
    assert files(1234, format=True) == f"1{NBSP}234 файла"
    assert files(7, hide_number=True) == "файлов"
    assert files(1, format={"minimum_fraction_digits": 1}) == "1,0 файла"


def test_units_equal_the_fixture() -> None:
    assert {k: list(v) for k, v in dataclasses.asdict(units).items()} == FIXTURE["units"]
    for forms in dataclasses.astuple(units):
        assert pluralize(1, forms) == f"1 {forms[0]}"
        assert pluralize(2, forms) == f"2 {forms[1]}"
        assert pluralize(5, forms) == f"5 {forms[2]}"


def test_units_are_frozen() -> None:
    with pytest.raises(dataclasses.FrozenInstanceError):
        units.day = FILE  # type: ignore[misc]
