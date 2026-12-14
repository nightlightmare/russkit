from __future__ import annotations

import calendar
import importlib
from datetime import date, datetime, timedelta, timezone
from typing import Any

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.words import Case, date_to_words, ordinal_to_words

from .fixtures import Case as FixtureCase
from .fixtures import check, load, params

MODULE = importlib.import_module("russkit.words")
FIXTURE = load("words-dates")
DAYS: list[str] = FIXTURE["days"]["values"]
MONTHS: list[str] = FIXTURE["months"]["values"]
YEARS: list[tuple[int, str]] = [(int(y), w) for y, w in FIXTURE["years"]["values"]]
CASES: list[Case] = FIXTURE["paradigms"]["cases"]
PARADIGMS: list[tuple[int, list[str]]] = [
    (int(p["day"]), p["forms"]) for p in FIXTURE["paradigms"]["values"]
]


@params(FIXTURE["cases"])
def test_shared_fixture(case: FixtureCase) -> None:
    check(MODULE, case)


@pytest.mark.parametrize(
    ("y", "year"),
    [(2024, "две тысячи двадцать четвертого года"), (2027, "две тысячи двадцать седьмого года")],
)
def test_every_day_of_the_year(y: int, year: str) -> None:
    count = 0
    for m in range(1, 13):
        last = calendar.monthrange(y, m)[1]
        for d in range(1, 32):
            iso = f"{y:04}-{m:02}-{d:02}"
            if d > last:
                with pytest.raises(ValueError, match="Invalid date"):
                    date_to_words(iso)
                continue
            words = f"{DAYS[d - 1]} {MONTHS[m - 1]} {year}"
            assert date_to_words(iso) == words
            assert date_to_words(date(y, m, d)) == words
            assert (
                date_to_words(iso, day="digits", year="digits") == f"{d} {MONTHS[m - 1]} {y} года"
            )
            count += 1
    assert count == (366 if calendar.isleap(y) else 365)


@pytest.mark.parametrize(("y", "words"), YEARS, ids=[str(y) for y, _ in YEARS])
def test_years(y: int, words: str) -> None:
    assert date_to_words(f"{y:04}-01-01") == f"первое января {words} года"
    assert date_to_words(date(y, 1, 1)) == f"первое января {words} года"


@pytest.mark.parametrize(("d", "forms"), PARADIGMS, ids=[str(d) for d, _ in PARADIGMS])
def test_day_in_every_case(d: int, forms: list[str]) -> None:
    for case, form in zip(CASES, forms, strict=True):
        assert date_to_words(f"2027-05-{d:02}", case=case) == (
            f"{form} мая две тысячи двадцать седьмого года"
        )
        assert date_to_words(f"2027-05-{d:02}", case=case, day="digits") == (
            f"{d} мая две тысячи двадцать седьмого года"
        )


def test_29_february() -> None:
    for y in (4, 400, 1200, 1600, 2000, 2024, 2400, 9996):
        assert date_to_words(f"{y:04}-02-29", year="digits") == f"двадцать девятое февраля {y} года"
    for y in (1, 100, 1000, 1500, 1700, 1900, 2027, 2100, 9999):
        with pytest.raises(ValueError, match="Invalid date"):
            date_to_words(f"{y:04}-02-29")


def test_datetime_uses_its_date_part() -> None:
    late = datetime(2026, 12, 31, 23, 59, 59, tzinfo=timezone(timedelta(hours=-12)))
    assert date_to_words(late, year="digits") == "тридцать первое декабря 2026 года"
    assert date_to_words(datetime(2027, 1, 1)) == date_to_words("2027-01-01")


def test_readme_examples() -> None:
    assert date_to_words("2027-01-01") == "первое января две тысячи двадцать седьмого года"
    assert date_to_words("2027-01-01", year="digits") == "первое января 2027 года"
    assert date_to_words("2027-01-01", day="digits", year="digits") == "1 января 2027 года"
    assert date_to_words(date(2027, 1, 1), case="genitive") == (
        "первого января две тысячи двадцать седьмого года"
    )


def test_invalid_input() -> None:
    with pytest.raises(ValueError, match="Invalid date: 2027-02-30"):
        date_to_words("2027-02-30")
    with pytest.raises(ValueError, match="Invalid case"):
        date_to_words("2027-01-01", case="vocative")  # type: ignore[arg-type]
    with pytest.raises(TypeError):
        date_to_words(20270101)  # type: ignore[arg-type]
    with pytest.raises(TypeError):
        date_to_words(None)  # type: ignore[arg-type]


dates = st.dates(min_value=date(1, 1, 1), max_value=date(9999, 12, 31))
options = st.fixed_dictionaries(
    {},
    optional={
        "day": st.sampled_from(["words", "digits"]),
        "year": st.sampled_from(["words", "digits"]),
        "case": st.sampled_from(CASES),
    },
)


@given(dates, options)
def test_date_and_string_alike(value: date, opts: dict[str, Any]) -> None:
    assert date_to_words(value, **opts) == date_to_words(value.isoformat(), **opts)


@given(dates, options)
def test_composition(value: date, opts: dict[str, Any]) -> None:
    case = opts.get("case", "nominative")
    day = (
        str(value.day)
        if opts.get("day") == "digits"
        else ordinal_to_words(value.day, gender="n", case=case)
    )
    year = (
        str(value.year)
        if opts.get("year") == "digits"
        else ordinal_to_words(value.year, case="genitive")
    )
    assert date_to_words(value, **opts) == f"{day} {MONTHS[value.month - 1]} {year} года"
