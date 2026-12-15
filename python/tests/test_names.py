from __future__ import annotations

import importlib
import re
from typing import Any

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.names import decline_name, detect_gender

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.names")
FIXTURE = load("names")
CASES = ("nominative", "genitive", "dative", "accusative", "instrumental", "prepositional")
ROWS: list[tuple[dict[str, str], str | None, list[str]]] = [
    (name, gender, forms) for name, gender, forms in FIXTURE["declensions"]["values"]
]


def join(name: dict[str, Any]) -> str:
    return " ".join(name[k] for k in ("last", "first", "middle") if name.get(k) is not None)


DECLENSIONS = [(name, c, forms[i]) for name, _, forms in ROWS for i, c in enumerate(CASES)]


def test_has_500_cases_of_80_names() -> None:
    assert len(ROWS) >= 80
    assert len(DECLENSIONS) >= 500


@pytest.mark.parametrize(
    ("name", "case", "form"), DECLENSIONS, ids=[f"{join(n)}-{c}" for n, c, _ in DECLENSIONS]
)
def test_declension(name: dict[str, str], case: Any, form: str) -> None:
    result = decline_name(name, case)
    assert list(result) == list(name)
    assert join(result) == form


@pytest.mark.parametrize(
    ("name", "gender"), [(n, g) for n, g, _ in ROWS], ids=[join(n) for n, _, _ in ROWS]
)
def test_detect_gender(name: dict[str, str], gender: str | None) -> None:
    assert detect_gender(name) == gender


@params(FIXTURE["cases"])
def test_fixture_case(case: Case) -> None:
    check(MODULE, case)


def test_returns_a_new_dict_and_keeps_extra_keys() -> None:
    name: dict[str, Any] = {"last": "Иванов", "id": 7}
    result = decline_name(name, "nominative")
    assert result is not name
    assert result == {"last": "Иванов", "id": 7}
    assert decline_name(name, "dative") == {"last": "Иванову", "id": 7}


def test_non_string_parts_as_given() -> None:
    name: dict[str, Any] = {"last": "Иванов", "first": None, "middle": 5}
    assert decline_name(name, "dative") == {"last": "Иванову", "first": None, "middle": 5}
    assert detect_gender({"middle": 5, "first": "Иван"}) == "m"  # type: ignore[dict-item]


def test_positional_and_keyword_only() -> None:
    with pytest.raises(TypeError):
        decline_name({"last": "Иванов"}, "dative", "m")  # type: ignore[call-arg]
    with pytest.raises(TypeError):
        decline_name(name={"last": "Иванов"}, case="dative")  # type: ignore[call-arg]


WORD = st.from_regex(r"\A[А-ЯЁ]?[а-яё]{1,10}\Z")
NAME = st.fixed_dictionaries(
    {},
    optional={
        "last": st.one_of(WORD, st.tuples(WORD, WORD).map(lambda p: f"{p[0]}-{p[1]}")),
        "first": WORD,
        "middle": st.one_of(WORD, WORD.map(lambda w: f"{w} оглы")),
    },
)
GENDER = st.sampled_from(["m", "f", None])


@given(NAME, GENDER)
def test_nominative_is_the_identity(name: dict[str, str], gender: Any) -> None:
    assert decline_name(name, "nominative", gender=gender) == name


def shape(s: str) -> str:
    s = re.sub(r"[А-ЯЁ]+", "A", s)
    s = re.sub(r"[а-яё]+", "a", s)
    return re.sub(r"(\s|-)+", r"\1", s).replace("Aa", "A")


@given(NAME, st.sampled_from(CASES), GENDER)
def test_preserves_capitalization_and_separators(
    name: dict[str, str], case: Any, gender: Any
) -> None:
    result = decline_name(name, case, gender=gender)
    for k, before in name.items():
        after = result[k]
        assert shape(after) == shape(before)
        assert len(re.split(r"[\s-]", after)) == len(re.split(r"[\s-]", before))
    upper = {k: v.upper() for k, v in name.items()}
    assert decline_name(upper, case, gender=gender) == {k: v.upper() for k, v in result.items()}


@given(st.text(), st.text(), st.text(), st.sampled_from(CASES))
def test_never_raises_for_strings(last: str, first: str, middle: str, case: Any) -> None:
    result = decline_name({"last": last, "first": first, "middle": middle}, case)
    assert list(result) == ["last", "first", "middle"]
