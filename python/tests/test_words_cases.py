from __future__ import annotations

import importlib
import re
from decimal import Decimal
from typing import Any, get_args

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.words import Case, Gender, decline_number, number_to_words

from .fixtures import Case as FixtureCase
from .fixtures import check, load, params

MODULE = importlib.import_module("russkit.words")
FIXTURE = load("words-cases")
CASES: list[Case] = FIXTURE["numbers"]["cases"]
VALUES: dict[str, int] = FIXTURE["dictionary"]["values"]
SCALES: dict[str, int] = FIXTURE["dictionary"]["scales"]
SAFE = 2**53
LIMIT = 10**21 - 1

REFERENCES = [
    (int(ref["n"]), ref.get("gender", "m"), case, ref["forms"][i])
    for ref in FIXTURE["numbers"]["values"]
    for i, case in enumerate(CASES)
]


def read(text: str) -> int:
    """Read a declined numeral back with the fixture's case dictionary."""
    words = text.split(" ")
    negative = words[0] == "минус"
    if negative:
        words.pop(0)
    total = group = 0
    for word in words:
        if word in VALUES:
            group += VALUES[word]
        else:
            assert word in SCALES, f"unknown word: {word} in {text}"
            assert group, f"misplaced scale: {text}"
            total += group * 1000 ** SCALES[word]
            group = 0
    total += group
    return -total if negative else total


@pytest.mark.parametrize(
    ("n", "gender", "case", "words"), REFERENCES, ids=[f"{r[0]} {r[1]} {r[2]}" for r in REFERENCES]
)
def test_reference_declension(n: int, gender: Any, case: Case, words: str) -> None:
    assert decline_number(n, case, gender=gender) == words
    if abs(n) <= SAFE:
        assert decline_number(float(n), case, gender=gender) == words
        assert decline_number(Decimal(n), case, gender=gender) == words


@params(FIXTURE["cases"])
def test_shared_fixture(case: FixtureCase) -> None:
    check(MODULE, case)


def test_covers_0_to_30() -> None:
    assert set(range(31)) <= {n for n, *_ in REFERENCES}


def test_case_type() -> None:
    assert list(get_args(Case)) == CASES


def test_invalid_input() -> None:
    with pytest.raises(ValueError, match="Invalid case"):
        decline_number(5, "vocative")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="Invalid number"):
        decline_number(Decimal("1.5"), "genitive")
    with pytest.raises(TypeError):
        decline_number("5", "genitive")  # type: ignore[arg-type]


genders = st.sampled_from(["m", "f", "n"])
cases = st.sampled_from(CASES)
numbers = st.integers(min_value=-LIMIT, max_value=LIMIT)


@given(numbers, genders, st.booleans())
def test_nominative_equals_number_to_words(n: int, gender: Gender, animate: bool) -> None:
    assert decline_number(n, "nominative", gender=gender, animate=animate) == number_to_words(
        n, gender=gender
    )


@given(numbers, cases, genders, st.booleans())
def test_dictionary_words_only_and_reads_back(
    n: int, case: Case, gender: Gender, animate: bool
) -> None:
    words = decline_number(n, case, gender=gender, animate=animate)
    assert not re.search(r" {2}|^ | $|ё", words)
    assert read(words) == n


@given(st.integers(min_value=0, max_value=10**9).filter(lambda n: not 1 <= n <= 4), genders)
def test_animate_changes_only_a_final_one(n: int, gender: Gender) -> None:
    inanimate = decline_number(n, "accusative", gender=gender)
    animate = decline_number(n, "accusative", gender=gender, animate=True)
    assert animate == re.sub(r"(^| )один$", r"\1одного", inanimate)
