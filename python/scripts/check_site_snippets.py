"""Run the site's Python snippets against python/src and compare them with the TypeScript results.

Reads the file `pnpm site:snippets` writes (site/.snippets.json): for each sample call of the
site's snippet catalogue, the Python import and call and the result of the same call in
TypeScript. Dataclass results are compared field by field with their snake_case names; fields
that are `None` count as absent, as in a TypeScript result. Exits
non-zero with a diff when a snippet fails or differs (docs/design/promo.md Q24).

    pnpm site:snippets
    uv run --project python --locked python \
        python/scripts/check_site_snippets.py site/.snippets.json
"""

from __future__ import annotations

import dataclasses
import difflib
import json
import sys
from pathlib import Path
from typing import Any

# The snippets run against the source tree, not an installed wheel.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))


def serialize(value: Any) -> Any:
    """Return a Python result as the JSON the TypeScript result was written as.

    Dataclass fields that are `None` are left out: they are the optional fields a TypeScript
    result does not have (`error` of a valid result, `kind` of an invalid `validate_inn` one).
    """
    if dataclasses.is_dataclass(value) and not isinstance(value, type):
        return {
            field.name: serialize(item)
            for field in dataclasses.fields(value)
            if (item := getattr(value, field.name)) is not None
        }
    if isinstance(value, list | tuple):
        return [serialize(item) for item in value]
    if isinstance(value, dict):
        return {key: serialize(item) for key, item in value.items()}
    return value


def check(snippet: dict[str, Any]) -> str | None:
    """Run one snippet; return a description of the mismatch, or None."""
    namespace: dict[str, Any] = {}
    try:
        exec(snippet["import"], namespace)
        actual = serialize(eval(snippet["call"], namespace))
    except Exception as error:  # any failure is a broken snippet
        return f"{snippet['call']} raised {type(error).__name__}: {error}"
    if actual == snippet["result"]:
        return None
    diff = difflib.unified_diff(
        json.dumps(snippet["result"], ensure_ascii=False, indent=2).splitlines(),
        json.dumps(actual, ensure_ascii=False, indent=2).splitlines(),
        f"TypeScript: {snippet['ts']}",
        f"Python: {snippet['call']}",
        lineterm="",
    )
    return "\n".join(diff)


def main(argv: list[str]) -> int:
    """Check every snippet in the file named by the only argument."""
    if len(argv) != 2:
        print(__doc__, file=sys.stderr)
        return 2
    snippets = json.loads(Path(argv[1]).read_text(encoding="utf-8"))
    failures = [problem for snippet in snippets if (problem := check(snippet))]
    for problem in failures:
        print(problem, file=sys.stderr)
    if failures:
        print(f"{len(failures)} of {len(snippets)} site snippets failed", file=sys.stderr)
        return 1
    print(f"{len(snippets)} site snippets match TypeScript")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
