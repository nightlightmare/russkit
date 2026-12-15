"""Loads the shared reference cases from `fixtures/*.json` (format: fixtures/README.md).

The same files are read by the TypeScript suite in `test/`.
"""

from __future__ import annotations

import dataclasses
import json
import re
from collections.abc import Callable, Mapping
from pathlib import Path
from typing import Any

import pytest

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures"

Case = dict[str, Any]


def load(name: str) -> dict[str, Any]:
    """Parse `fixtures/<name>.json`."""
    data: dict[str, Any] = json.loads((FIXTURES / f"{name}.json").read_text("utf-8"))
    return data


def snake(name: str) -> str:
    """`amountInWords` → `amount_in_words`."""
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


def decode(value: Any) -> Any:
    """Replace `{"$int": …}` with an int and `{"$num": …}` with a float; lists become tuples."""
    if isinstance(value, list):
        return tuple(decode(v) for v in value)
    if isinstance(value, dict):
        if "$int" in value:
            return int(value["$int"])
        if "$num" in value:
            return float(value["$num"])
        return {k: decode(v) for k, v in value.items()}
    return value


def currency(value: Any) -> Any:
    """A currency option: a code as is, a JSON definition as a `CurrencyDef`."""
    from russkit.words import CurrencyDef, CurrencyUnit

    if not isinstance(value, dict):
        return value
    return CurrencyDef(
        major=CurrencyUnit(forms=value["major"]["forms"], gender=value["major"]["gender"]),
        minor=CurrencyUnit(forms=value["minor"]["forms"], gender=value["minor"]["gender"]),
        minor_units=value["minorUnits"],
    )


def kwargs(opts: Mapping[str, Any]) -> dict[str, Any]:
    """Options object → keyword arguments with snake_case names, nested dicts included."""
    out: dict[str, Any] = {}
    for key, value in opts.items():
        if key == "currency":
            out[key] = currency(value)
        elif key == "unit":
            from russkit.words import CurrencyUnit

            out[key] = CurrencyUnit(forms=value["forms"], gender=value["gender"])
        elif isinstance(value, dict):
            out[snake(key)] = {snake(k): v for k, v in value.items()}
        else:
            out[snake(key)] = value
    return out


def plain(result: Any) -> Any:
    """A dataclass result as a dict without `None` fields; tuples as lists."""
    if dataclasses.is_dataclass(result) and not isinstance(result, type):
        return {
            f.name: plain(getattr(result, f.name))
            for f in dataclasses.fields(result)
            if getattr(result, f.name) is not None
        }
    if isinstance(result, tuple):
        return [plain(v) for v in result]
    return result


def title(case: Case) -> str:
    """A readable test id for a case."""
    args = [*case["args"], *([case["opts"]] if "opts" in case else [])]
    return f"{snake(case['call'])}({', '.join(json.dumps(a, ensure_ascii=False) for a in args)})"


def params(cases: list[Case]) -> pytest.MarkDecorator:
    """`pytest.mark.parametrize` arguments for a list of cases."""
    return pytest.mark.parametrize("case", cases, ids=[title(c) for c in cases])


def expected(value: Any) -> Any:
    """Decode an expected value for comparison with `plain(result)`."""
    decoded = decode(value)
    return plain(decoded) if isinstance(decoded, tuple) else _lists(decoded)


def _lists(value: Any) -> Any:
    """Tuples as lists; camelCase keys as the snake_case dataclass fields (`taxOffice`)."""
    if isinstance(value, dict):
        return {snake(k): _lists(v) for k, v in value.items()}
    if isinstance(value, tuple):
        return [_lists(v) for v in value]
    return value


def check(module: Any, case: Case) -> None:
    """Run a case against `module` and check its outcome."""
    fn: Callable[..., Any] = getattr(module, snake(case["call"]))
    args = decode(case["args"])
    opts = kwargs(decode(case["opts"])) if "opts" in case else {}
    if "throws" in case:
        assert case["throws"] == "RangeError"
        with pytest.raises(ValueError):  # noqa: PT011 (any message)
            fn(*args, **opts)
        return
    result = plain(fn(*args, **opts))
    if "returns" in case:
        assert result == expected(case["returns"])
    if "matches" in case:
        pattern = case["matches"]
        if isinstance(pattern, str):
            assert re.search(pattern, result), result
        else:
            want = expected(pattern)
            assert {k: result[k] for k in want} == want
