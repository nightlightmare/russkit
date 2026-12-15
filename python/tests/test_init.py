from __future__ import annotations

import importlib
import sys
import types

import russkit

MODULES = tuple(
    importlib.import_module(f"russkit.{name}")
    for name in ("names", "phone", "plural", "regions", "requisites", "words")
)


def test_root_reexports_exactly_the_modules() -> None:
    names = [name for module in MODULES for name in module.__all__]
    # `Case` is the same type in `words` and `names` (one private `_case` module).
    assert russkit.names.Case is russkit.words.Case
    assert len(names) == len(set(names)) + 1, "names collide"
    assert sorted(russkit.__all__) == sorted(set(names))
    for module in MODULES:
        for name in module.__all__:
            assert getattr(russkit, name) is getattr(module, name)


def test_all_lists_every_public_name() -> None:
    for module in MODULES:
        public = {
            name
            for name, value in vars(module).items()
            if not name.startswith("_")
            and getattr(value, "__module__", None) == module.__name__
            and name != "annotations"
            and not isinstance(value, types.ModuleType)
        }
        assert public <= set(module.__all__), module.__name__


def test_root_plural_is_the_function() -> None:
    # The root re-exports the `plural` function, which shadows the `russkit.plural` submodule
    # attribute (ADR 0015). `from russkit.plural import …` still imports the module.
    from russkit.plural import pluralize

    assert callable(russkit.plural)
    assert russkit.plural(5, ("файл", "файла", "файлов")) == "файлов"
    assert sys.modules["russkit.plural"].pluralize is pluralize
