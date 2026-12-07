#!/usr/bin/env bash
# Run the web API test on every runtime (after build.sh). Client: CPython 3.12. Appends JSON lines to $OUT.
# Usage: OUT=api-run1.json ./run_api.sh      (RPS, DURATION, WARM, WAIT_MS override the defaults)
set -euo pipefail
cd "$(dirname "$0")"
OUT="${OUT:-api.json}"; : > "$OUT"
RPS="${RPS:-100,500,1000}"; DURATION="${DURATION:-20}"; WARM="${WARM:-5}"; WAIT_MS="${WAIT_MS:-5}"
client=".venv-3.12.13/bin/python"
for rt in 3.12.13 3.14.5; do uv pip install -q --python ".venv-$rt/bin/python" orjson==3.13.0; done
api() { "$client" api_test.py "$@" --rps "$RPS" --seconds "$DURATION" --warm "$WARM" --wait-ms "$WAIT_MS" --out "$OUT"; }
api .venv-3.12.13/bin/python
api .venv-3.14.5/bin/python
PYTHON_JIT=1 api .venv-3.14.5/bin/python
api .venv-pypy3.11/bin/python
api .venv-3.14.5t/bin/python
api .venv-3.12.13/bin/python --json orjson
api .venv-3.14.5/bin/python --json orjson
