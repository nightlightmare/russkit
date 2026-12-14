from __future__ import annotations

import importlib
import re
from decimal import Decimal
from typing import Any

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.words import Case, Gender, number_to_words, ordinal_to_words

from .fixtures import Case as FixtureCase
from .fixtures import check, load, params

MODULE = importlib.import_module("russkit.words")
FIXTURE = load("words-ordinals")
CASES: list[Case] = FIXTURE["paradigms"]["cases"]
NOMINATIVE: list[tuple[int, str]] = [(int(n), w) for n, w in FIXTURE["nominative"]["values"]]
SAFE = 2**53
LIMIT = 10**21 - 1


def kind_kwargs(kind: str) -> dict[str, Any]:
    return {"plural": True} if kind == "plural" else {"gender": kind}


REFERENCES = [
    (int(p["n"]), f"{kind} {case}", {**kind_kwargs(kind), "case": case}, p["forms"][kind][i])
    for p in FIXTURE["paradigms"]["values"]
    for kind in ("m", "f", "n", "plural")
    for i, case in enumerate(CASES)
] + [
    (
        int(p["n"]),
        f"{kind} animate accusative",
        {**kind_kwargs(kind), "case": "accusative", "animate": True},
        p["forms"]["animate"][kind],
    )
    for p in FIXTURE["paradigms"]["values"]
    for kind in ("m", "plural")
]


@pytest.mark.parametrize(("n", "words"), NOMINATIVE, ids=[str(n) for n, _ in NOMINATIVE])
def test_nominative(n: int, words: str) -> None:
    assert ordinal_to_words(n) == words
    if n <= SAFE:
        assert ordinal_to_words(float(n)) == words
        assert ordinal_to_words(Decimal(n)) == words


@pytest.mark.parametrize(
    ("n", "title", "kwargs", "words"), REFERENCES, ids=[f"{r[0]} {r[1]}" for r in REFERENCES]
)
def test_paradigm(n: int, title: str, kwargs: dict[str, Any], words: str) -> None:
    assert ordinal_to_words(n, **kwargs) == words


@params(FIXTURE["cases"])
def test_shared_fixture(case: FixtureCase) -> None:
    check(MODULE, case)


def test_coverage_of_the_fixture() -> None:
    covered = {n for n, _ in NOMINATIVE}
    assert set(range(121)) <= covered
    assert {10**p for p in range(3, 19, 3)} <= covered
    assert "3" in {p["n"] for p in FIXTURE["paradigms"]["values"]}


def test_readme_examples() -> None:
    assert ordinal_to_words(21_000) == "двадцатиоднотысячный"
    assert ordinal_to_words(1_500_000) == "один миллион пятисоттысячный"
    assert ordinal_to_words(3, gender="f", case="prepositional") == "третьей"
    assert ordinal_to_words(1, plural=True, case="accusative", animate=True) == "первых"


def test_invalid_input() -> None:
    with pytest.raises(ValueError, match="Invalid case"):
        ordinal_to_words(5, case="vocative")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="Invalid number"):
        ordinal_to_words(-1)
    with pytest.raises(ValueError, match="Invalid number"):
        ordinal_to_words(10**21)
    with pytest.raises(ValueError, match="Invalid number"):
        ordinal_to_words(Decimal("1.5"))
    with pytest.raises(TypeError):
        ordinal_to_words("5")  # type: ignore[arg-type]


genders = st.sampled_from(["m", "f", "n"])
cases = st.sampled_from(CASES)
options = st.fixed_dictionaries(
    {},
    optional={"gender": genders, "plural": st.booleans(), "case": cases, "animate": st.booleans()},
)


@given(st.integers(min_value=0, max_value=LIMIT).filter(lambda n: n % 1000 != 0), options)
def test_differs_from_number_to_words_only_in_the_last_word(n: int, opts: dict[str, Any]) -> None:
    cardinal = number_to_words(n).split(" ")
    ordinal = ordinal_to_words(n, **opts).split(" ")
    assert len(ordinal) == len(cardinal)
    assert ordinal[:-1] == cardinal[:-1]
    assert ordinal[-1] != cardinal[-1]


@given(
    st.integers(min_value=1, max_value=10**18).filter(lambda m: m % 1000 != 0),
    st.integers(min_value=1, max_value=6),
)
def test_fuses_only_the_last_group(m: int, scale: int) -> None:
    n = m * 1000**scale
    if n > LIMIT:
        return
    head = n - m % 1000 * 1000**scale
    words = ordinal_to_words(n)
    assert re.fullmatch(r"([а-я]+ )*[а-я]*(тысяч|ион|иард)ный", words)
    assert " ".join(words.split(" ")[:-1]) == (number_to_words(head) if head else "")


@given(st.integers(min_value=0, max_value=LIMIT), genders, cases)
def test_gender_ignored_in_the_plural(n: int, gender: Gender, case: Case) -> None:
    assert ordinal_to_words(n, gender=gender, plural=True, case=case) == ordinal_to_words(
        n, plural=True, case=case
    )


@given(
    st.integers(min_value=0, max_value=LIMIT),
    st.tuples(genders, cases).filter(lambda t: t[1] != "accusative" or t[0] != "m"),
)
def test_animate_only_in_masculine_accusative(n: int, gender_case: tuple[Gender, Case]) -> None:
    gender, case = gender_case
    assert ordinal_to_words(n, gender=gender, case=case, animate=True) == ordinal_to_words(
        n, gender=gender, case=case
    )
