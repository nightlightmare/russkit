#!/usr/bin/env bash
# Installs the built wheel into a clean virtual environment and runs the README examples
# against it (python -m doctest), outside the source tree. Run from python/ after `uv build`:
#   scripts/smoke.sh [python-version]
set -euo pipefail

here="$(cd "$(dirname "$0")/.." && pwd)"
wheel="$(ls "$here"/dist/russkit-*.whl | head -n 1)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

uv venv --quiet --no-project --python "${1:-3.11}" "$tmp/venv"
uv pip install --quiet --no-cache --python "$tmp/venv/bin/python" "$wheel"
cp "$here/README.md" "$tmp/README.md"
cd "$tmp"

venv_python="$tmp/venv/bin/python"
"$venv_python" - <<'PY'
import importlib.resources, pathlib, russkit
location = pathlib.Path(russkit.__file__).resolve()
assert "site-packages" in location.parts, location
assert importlib.resources.files("russkit").joinpath("py.typed").is_file(), "py.typed is missing"
print(f"smoke: russkit from {location.parent}")
PY
"$venv_python" -m doctest README.md
echo "smoke ok: $(basename "$wheel") on $("$venv_python" -V)"
