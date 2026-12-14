from __future__ import annotations

import importlib
import re
from decimal import Decimal

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.words import amount_in_words_from_minor, amount_with_vat

from .fixtures import Case, check, load, params
from .test_words import words_to_number

MODULE = importlib.import_module("russkit.words")
FIXTURE = load("words-vat")
NBSP = " "


@params(FIXTURE["cases"])
def test_fixture(case: Case) -> None:
    check(MODULE, case)


def rate_text(hundredths: int) -> str:
    """A rate in hundredths of a percent as the decimal text a caller passes."""
    return f"{hundredths // 100}.{hundredths % 100:02}"


def kopecks(text: str) -> int:
    """Read «… рублей 56 копеек» back into kopecks."""
    match = re.fullmatch(r"(минус )?(.+) рубл(?:ь|я|ей) (\d\d) копе(?:йка|йки|ек)", text, re.I)
    assert match, text
    value = words_to_number(match[2].lower()) * 100 + int(match[3])
    return -value if match[1] else value


def parts(text: str) -> tuple[int, str, int]:
    """Split the result into the amount, the rate text and the VAT."""
    match = re.fullmatch(r"(.+), в том числе НДС (\d+(?:,\d\d?)?)\xa0% — (.+)", text)
    assert match, text
    return kopecks(match[1]), match[2], kopecks(match[3])


amounts = st.integers(min_value=0, max_value=10**16)
rates = st.integers(min_value=0, max_value=10_000)


@given(amounts, rates)
def test_included_vat_is_never_above_the_amount(total: int, rate: int) -> None:
    printed, _, vat = parts(
        amount_with_vat(f"{total // 100}.{total % 100:02}", rate=rate_text(rate))
    )
    assert printed == total
    assert 0 <= vat <= total
    # |vat − total · rate / (100 + rate)| ≤ 1/2 kopeck, ties going up.
    denominator = 10_000 + rate
    assert -denominator < 2 * (vat * denominator - total * rate) <= denominator


@given(amounts, rates)
def test_added_total_minus_vat_is_the_input(net: int, rate: int) -> None:
    text = amount_with_vat(f"{net // 100},{net % 100:02}", rate=rate_text(rate), vat="added")
    total, percent, vat = parts(text)
    assert total - vat == net
    assert -10_000 < 2 * (vat * 10_000 - net * rate) <= 10_000
    # The text is the two amounts of amount_in_words_from_minor on the computed minor units.
    tax = amount_in_words_from_minor(vat, capitalize=False)
    assert text == f"{amount_in_words_from_minor(total)}, в том числе НДС {percent}{NBSP}% — {tax}"
    assert percent == f"{rate / 100:g}".replace(".", ",")


@given(amounts.filter(bool), rates, st.sampled_from(["included", "added"]))
def test_sign_symmetry(minor: int, rate: int, vat: str) -> None:
    amount = f"{minor // 100}.{minor % 100:02}"
    total, percent, tax = parts(amount_with_vat(amount, rate=rate_text(rate), vat=vat))  # type: ignore[arg-type]
    negative = amount_with_vat("-" + amount, rate=rate_text(rate), vat=vat)  # type: ignore[arg-type]
    assert parts(negative) == (-total, percent, -tax)


def test_rate_and_amount_types() -> None:
    expected = amount_with_vat("1075", rate="7.5")
    assert amount_with_vat(Decimal("1075.00"), rate=Decimal("7.50")) == expected
    assert amount_with_vat(1075, rate=7.5) == expected
    assert amount_with_vat(1075.0, rate=Decimal("7.5")) == expected
    assert amount_with_vat(10, rate=Decimal("2.2E+1"), minor="none").endswith(
        "22\xa0% — один рубль"
    )
    for bad in (Decimal("-1"), Decimal("NaN"), Decimal("7.555"), float("inf"), -0.5):
        with pytest.raises(ValueError, match="rate"):
            amount_with_vat(1, rate=bad)
    with pytest.raises(TypeError, match="rate"):
        amount_with_vat(1, rate=True)
    with pytest.raises(TypeError, match="rate"):
        amount_with_vat(1, rate=[22])  # type: ignore[arg-type]
    with pytest.raises(TypeError):
        amount_with_vat(1)  # type: ignore[call-arg]


def test_readme_examples() -> None:
    assert amount_with_vat("12200", rate=22) == (
        f"Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22{NBSP}% — "
        "две тысячи двести рублей 00 копеек"
    )
    assert amount_with_vat(10_000, rate=22, vat="added") == amount_with_vat("12200", rate=22)
    assert amount_with_vat("1000", rate="7.5", minor="words") == (
        f"Одна тысяча рублей ноль копеек, в том числе НДС 7,5{NBSP}% — "
        "шестьдесят девять рублей семьдесят семь копеек"
    )
    assert amount_with_vat("100", rate=None) == "Сто рублей 00 копеек, без НДС"
