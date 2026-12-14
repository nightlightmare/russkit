from __future__ import annotations

import importlib
import re

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.regions import region_name, regions

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.regions")
FIXTURE = load("regions")
TABLE: list[tuple[str, str]] = [(c, n) for c, n in FIXTURE["regions"]["values"]]
UNNAMED: list[str] = FIXTURE["unnamed"]["values"]


def test_lists_exactly_the_fixture_codes_and_names() -> None:
    assert sorted(regions.items()) == TABLE


def test_names_are_unique_non_empty_and_trimmed() -> None:
    names = list(regions.values())
    assert len(names) == 89
    assert len(set(names)) == len(names)
    for name in names:
        assert re.fullmatch(r"\S(.*\S)?", name)


def test_codes() -> None:
    for code in regions:
        assert re.fullmatch(r"0[1-9]|[1-7]\d|8[3679]|9[0-5]", code)


def test_is_read_only() -> None:
    with pytest.raises(TypeError):
        regions["77"] = "Москва"  # type: ignore[index]


@pytest.mark.parametrize(("code", "name"), TABLE, ids=[c for c, _ in TABLE])
def test_region_name(code: str, name: str) -> None:
    assert region_name(code) == name


@pytest.mark.parametrize("code", UNNAMED, ids=[repr(c) for c in UNNAMED])
def test_unnamed(code: str) -> None:
    assert region_name(code) is None


@params(FIXTURE["cases"])
def test_fixture_case(case: Case) -> None:
    check(MODULE, case)


def test_non_string_is_none() -> None:
    assert region_name(77) is None  # type: ignore[arg-type]


@given(st.one_of(st.text(), st.from_regex(r"\A\d{1,3}\Z")))
def test_names_only_the_table_codes(code: str) -> None:
    assert region_name(code) == dict(TABLE).get(code)
