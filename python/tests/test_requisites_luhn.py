from __future__ import annotations

import importlib
from collections.abc import Callable
from typing import Any

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st

from russkit.requisites import (
    ValidationResult,
    messages,
    validate_card,
    validate_kio,
    validate_oms_policy,
)

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.requisites")
FIXTURE = load("requisites-luhn")
OMS: list[str] = FIXTURE["references"]["omsPolicy"]
CARDS: list[str] = FIXTURE["references"]["card"]
TRANSPOSITIONS: list[dict[str, str]] = FIXTURE["transpositions"]["values"]

Validator = Callable[[str], ValidationResult[Any]]
REFERENCES: list[tuple[Validator, str]] = [
    *((validate_oms_policy, v) for v in OMS),
    *((validate_card, v) for v in CARDS),
]


# Independent reference implementation used to build valid values (it does not use russkit).
def luhn_remainder(digits: str) -> int:
    """Luhn sum mod 10: every second digit from the right doubled (0 for a valid value)."""
    total = 0
    for i, c in enumerate(reversed(digits)):
        d = int(c) * 2 if i % 2 else int(c)
        total += d // 10 + d % 10
    return total % 10


def make_luhn(base: str) -> str:
    return base + str((10 - luhn_remainder(base + "0")) % 10)


def mutations(v: str) -> list[str]:
    """Every value that differs from `v` in exactly one digit."""
    return [v[:i] + d + v[i + 1 :] for i in range(len(v)) for d in "0123456789" if d != v[i]]


def transpositions(v: str) -> list[tuple[str, str]]:
    """Every value with two different adjacent digits swapped, with the swapped pair."""
    return [
        (v[:i] + v[i + 1] + v[i] + v[i + 2 :], v[i : i + 2])
        for i in range(len(v) - 1)
        if v[i] != v[i + 1]
    ]


def undetectable(pair: str) -> bool:
    """The 0 ↔ 9 swap is the only adjacent transposition Luhn cannot detect."""
    return pair in ("09", "90")


def full_width(s: str) -> str:
    return s.translate(str.maketrans("0123456789", "０１２３４５６７８９"))


def digits(min_size: int, max_size: int | None = None) -> st.SearchStrategy[str]:
    return st.text(alphabet="0123456789", min_size=min_size, max_size=max_size or min_size)


def ok(v: str) -> ValidationResult[str]:
    return ValidationResult(True, normalized=v)


def err(code: str) -> ValidationResult[str]:
    return ValidationResult(False, error=code)


@params(FIXTURE["cases"])
def test_shared_fixture(case: Case) -> None:
    check(MODULE, case)


@pytest.mark.parametrize(("fn", "v"), REFERENCES)
def test_references_are_valid(fn: Validator, v: str) -> None:
    assert luhn_remainder(v) == 0
    assert fn(v) == ok(v)


@pytest.mark.parametrize(("fn", "v"), REFERENCES)
def test_every_single_digit_change_breaks_the_checksum(fn: Validator, v: str) -> None:
    for m in mutations(v):
        assert (m, fn(m)) == (m, err("checksum"))


@pytest.mark.parametrize(("fn", "v"), REFERENCES)
def test_every_adjacent_transposition_but_09_breaks_the_checksum(fn: Validator, v: str) -> None:
    for t, pair in transpositions(v):
        assert (t, fn(t)) == (t, ok(t) if undetectable(pair) else err("checksum"))


@pytest.mark.parametrize("c", TRANSPOSITIONS, ids=lambda c: c["note"])
def test_undetected_transpositions(c: dict[str, str]) -> None:
    fn = validate_oms_policy if len(c["original"]) == 16 else validate_card
    assert fn(c["original"]) == ok(c["original"])
    assert fn(c["typo"]) == ok(c["typo"])
    pairs = [pair for t, pair in transpositions(c["original"]) if t == c["typo"]]
    assert len(pairs) == 1
    assert undetectable(pairs[0])


@given(digits(15))
def test_generated_oms_policy_is_valid(base: str) -> None:
    v = make_luhn(base)
    assert validate_oms_policy(v) == ok(v)


@given(digits(12, 18))
def test_generated_card_is_valid(base: str) -> None:
    v = make_luhn(base)
    assert validate_card(v) == ok(v)


@settings(max_examples=200)
@given(digits(12, 18))
def test_changes_of_a_generated_card_are_rejected(base: str) -> None:
    v = make_luhn(base)
    for m in mutations(v):
        assert (m, validate_card(m).valid) == (m, False)
    for t, pair in transpositions(v):
        assert (t, validate_card(t).valid) == (t, undetectable(pair))


@given(digits(1, 24))
def test_valid_exactly_with_luhn_and_the_right_length(v: str) -> None:
    r = err("checksum") if luhn_remainder(v) else ok(v)
    assert validate_oms_policy(v) == (r if len(v) == 16 else err("wrong_length"))
    assert validate_card(v) == (r if 13 <= len(v) <= 19 else err("wrong_length"))


@given(digits(1, 10))
def test_kio_accepts_exactly_5_digits(v: str) -> None:
    assert validate_kio(v) == (ok(v) if len(v) == 5 else err("wrong_length"))


VALUES: list[tuple[Validator, str]] = [
    (validate_oms_policy, "7700000000000008"),
    (validate_card, "4111111111111111"),
    (validate_card, "2200123456789012341"),
    (validate_kio, "12345"),
]


@pytest.mark.parametrize(("fn", "v"), VALUES)
def test_normalization(fn: Validator, v: str) -> None:
    assert fn(f"{v[:2]} {v[2:4]}-{v[4:]}") == ok(v)
    assert fn(f"{v[:2]} {v[2:4]}–{v[4:]}\t") == ok(v)
    assert fn(f"−{full_width(v)}　") == ok(v)


@pytest.mark.parametrize(("fn", "v"), VALUES)
def test_error_precedence(fn: Validator, v: str) -> None:
    assert fn("") == err("empty")
    assert fn("  - ") == err("empty")
    assert fn(f"{v}x") == err("not_digits")
    assert fn(f"{v[1:]}.") == err("not_digits")
    assert fn(f"{v}0000") == err("wrong_length")


@given(st.text())
def test_validators_never_raise_and_return_known_codes(a: str) -> None:
    for r in (validate_oms_policy(a), validate_card(a), validate_kio(a)):
        if r.valid:
            assert r.normalized is not None
            assert r.normalized.isascii()
            assert r.normalized.isdigit()
        else:
            assert r.error in messages
