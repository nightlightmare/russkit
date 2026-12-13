from __future__ import annotations

import dataclasses
import importlib
import re
from decimal import Decimal
from typing import Any

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.words import (
    CurrencyDef,
    CurrencyUnit,
    Gender,
    amount_in_words,
    amount_in_words_from_minor,
    currencies,
    number_to_words,
)

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.words")
FIXTURE = load("words")
REFERENCES: list[dict[str, str]] = FIXTURE["numbers"]["values"]
SAFE = 2**53 - 1

# Test-only reverse parser (docs/spec.md §6.2), written independently of russkit.words. It knows
# every word the spelling may contain, so it doubles as the dictionary check.
VALUES: dict[str, int] = FIXTURE["dictionary"]["values"]
SCALES: dict[str, int] = {}
for i, stem in enumerate(FIXTURE["dictionary"]["scaleStems"]):
    for ending in ("а", "и", "") if i == 0 else ("", "а", "ов"):
        SCALES[stem + ending] = 1000 ** (i + 1)
DICTIONARY = {"минус", *VALUES, *SCALES}


def words_to_number(text: str) -> int:
    words = text.split(" ")
    negative = words[0] == "минус"
    if negative:
        words.pop(0)
    total = group = 0
    last_scale: float = float("inf")
    for word in words:
        if word in VALUES:
            group += VALUES[word]
            continue
        scale = SCALES[word]
        assert group, f"misplaced scale: {text}"
        assert scale < last_scale, f"misplaced scale: {text}"
        total += group * scale
        group = 0
        last_scale = scale
    total += group
    return -total if negative else total


def reference_id(ref: dict[str, str]) -> str:
    return f"{ref['n']} {ref.get('gender', '')}".strip()


def test_has_300_plus_references() -> None:
    assert len(REFERENCES) >= 300


@pytest.mark.parametrize("ref", REFERENCES, ids=reference_id)
def test_reference_spelling(ref: dict[str, str]) -> None:
    n = int(ref["n"])
    gender: Any = ref.get("gender", "m")
    assert number_to_words(n, gender=gender) == ref["words"]
    if abs(n) <= SAFE:
        assert number_to_words(float(n), gender=gender) == ref["words"]
        assert number_to_words(Decimal(n), gender=gender) == ref["words"]


@params(FIXTURE["cases"])
def test_shared_fixture(case: Case) -> None:
    check(MODULE, case)


def test_number_types() -> None:
    assert number_to_words(2**60) == number_to_words(float(2**60))
    assert number_to_words(Decimal("1E+3")) == "одна тысяча"
    assert number_to_words(Decimal("5.000")) == "пять"
    for bad in (Decimal("1.5"), Decimal("NaN"), Decimal("Infinity"), float("nan")):
        with pytest.raises(ValueError, match="Invalid number"):
            number_to_words(bad)
    with pytest.raises(TypeError):
        number_to_words("5")  # type: ignore[arg-type]


def test_unknown_gender_falls_back_to_masculine() -> None:
    assert number_to_words(2, gender="x") == "два"  # type: ignore[arg-type]


def test_amount_types() -> None:
    expected = "Одна тысяча двести тридцать четыре рубля 56 копеек"
    assert amount_in_words(Decimal("1234.56")) == expected
    assert amount_in_words(Decimal("1234.555")) == expected
    assert amount_in_words(Decimal("1.23456E+3")) == expected
    assert amount_in_words(Decimal("-0.00")) == "Ноль рублей 00 копеек"
    assert amount_in_words(10**20, minor="none") == "Сто квинтиллионов рублей"
    for bad in (Decimal("NaN"), Decimal("-Infinity"), Decimal("1E+21")):
        with pytest.raises(ValueError, match="Invalid"):
            amount_in_words(bad)
    with pytest.raises(TypeError):
        amount_in_words(True)
    with pytest.raises(TypeError):
        amount_in_words([1])  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="currency"):
        amount_in_words(1, currency=None)  # type: ignore[arg-type]


def test_currencies_equal_the_fixture() -> None:
    def as_json(d: CurrencyDef) -> dict[str, Any]:
        out = dataclasses.asdict(d)
        out["minorUnits"] = out.pop("minor_units")
        for unit in ("major", "minor"):
            out[unit]["forms"] = list(out[unit]["forms"])
        return out

    assert {code: as_json(d) for code, d in currencies.items()} == FIXTURE["currencies"]
    with pytest.raises(TypeError):
        currencies["RUB"] = currencies["USD"]  # type: ignore[index]


def test_custom_currency_built_from_a_builtin() -> None:
    usd = dataclasses.replace(
        currencies["USD"], major=CurrencyUnit(("доллар", "доллара", "долларов"), "m")
    )
    assert amount_in_words(2, currency=usd, minor="none") == "Два доллара"


genders = st.sampled_from(["m", "f", "n"])


@given(st.integers(min_value=0, max_value=10**12), genders)
def test_round_trip_with_dictionary_words_only(n: int, gender: Gender) -> None:
    words = number_to_words(n, gender=gender)
    assert words
    assert not re.search(r" {2}|^ | $", words)
    assert set(words.split(" ")) <= DICTIONARY
    assert words_to_number(words) == n


@given(st.integers(min_value=-(10**21) + 1, max_value=10**21 - 1))
def test_round_trip_for_the_whole_range(n: int) -> None:
    assert words_to_number(number_to_words(n)) == n


@given(st.integers(min_value=-SAFE, max_value=SAFE))
def test_round_trip_for_safe_floats(n: int) -> None:
    assert words_to_number(number_to_words(float(n))) == n


@given(st.integers(min_value=0, max_value=10**14))
def test_amount_reads_back(kopecks: int) -> None:
    text = amount_in_words_from_minor(kopecks, minor="words", capitalize=False)
    match = re.fullmatch(r"(.+) рубл(?:ь|я|ей) (.+) копе(?:йка|йки|ек)", text)
    assert match
    assert words_to_number(match[1]) == kopecks // 100
    assert words_to_number(match[2]) == kopecks % 100


@given(st.integers(min_value=-(10**23) + 1, max_value=10**23 - 1))
def test_string_and_minor_units_agree(kopecks: int) -> None:
    sign = "-" if kopecks < 0 else ""
    major, rest = divmod(abs(kopecks), 100)
    text = f"{sign}{major},{rest:02}"
    assert amount_in_words(text) == amount_in_words_from_minor(kopecks)
    assert amount_in_words(Decimal(text.replace(",", "."))) == amount_in_words_from_minor(kopecks)


@given(st.integers(min_value=-SAFE, max_value=SAFE))
def test_int_float_and_minor_agree(n: int) -> None:
    assert amount_in_words(n) == amount_in_words(float(n))
    assert amount_in_words(n) == amount_in_words_from_minor(n * 100)


@given(st.floats(min_value=-1e15, max_value=1e15).filter(lambda x: x == 0 or abs(x) >= 1e-6))
def test_float_is_read_by_its_shortest_text(x: float) -> None:
    assert amount_in_words(x) == amount_in_words(Decimal(repr(x)))
