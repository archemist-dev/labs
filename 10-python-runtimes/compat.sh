#!/usr/bin/env bash
# Does a common package install from a prebuilt wheel and import on each runtime? (No compiler fallback:
# --only-binary, which is what a server without build tools gets.) Prints a table and writes compat.json.
set -uo pipefail
cd "$(dirname "$0")"
RUNTIMES="${RUNTIMES:-3.12.13 3.14.5 3.14.5t pypy3.11}"
PKGS="numpy==2.5.5:numpy pandas==3.1.2:pandas pydantic==2.14.4:pydantic orjson==3.13.0:orjson psycopg[binary]==3.3.9:psycopg uvloop==0.23.0:uvloop cryptography==50.0.2:cryptography lxml==6.2.1:lxml"
OUT="${OUT:-compat.json}"; : > "$OUT"
for rt in $RUNTIMES; do
  venv=".venv-compat-$rt"; rm -rf "$venv"; uv venv -q --python "$rt" "$venv"
  for entry in $PKGS; do
    spec="${entry%%:*}"; mod="${entry##*:}"
    if uv pip install -q --only-binary :all: --python "$venv/bin/python" "$spec" >/dev/null 2>&1; then
      if "$venv/bin/python" -c "import $mod" >/dev/null 2>&1; then r=ok; else r=import-fails; fi
    else r=no-wheel; fi
    printf '%-10s %-28s %s\n' "$rt" "$spec" "$r"
    printf '{"runtime": "%s", "package": "%s", "result": "%s"}\n' "$rt" "$spec" "$r" >> "$OUT"
  done
  rm -rf "$venv"
done
