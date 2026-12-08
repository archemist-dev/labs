#!/usr/bin/env bash
# Create one venv per runtime (uv) and build the compiled variants of pricing_fast.py and the Rust module.
# Usage: ./build.sh            (needs uv and, for Rust, cargo on PATH)
set -euo pipefail
cd "$(dirname "$0")"
RUNTIMES="${RUNTIMES:-3.12.13 3.14.5 3.14.5t pypy3.11}"

tag() { .venv-"$1"/bin/python -c 'import platform,sys; t="t" if not getattr(sys,"_is_gil_enabled",lambda:True)() else ""; print(f"{platform.python_implementation().lower()}{sys.version_info[0]}.{sys.version_info[1]}{t}")'; }

for rt in $RUNTIMES; do
  uv venv -q --allow-existing --python "$rt" ".venv-$rt"
  py="$PWD/.venv-$rt/bin/python"
  uv pip install -q --python "$py" -r requirements-build.txt
  t=$(tag "$rt")
  echo "== $rt ($t)"

  if [[ "$t" == cpython* ]]; then
    # mypyc: CPython only; compiles the type-hinted module unchanged
    out="build/mypyc/$t"; rm -rf "$out" && mkdir -p "$out" && cp pricing_fast.py "$out/"
    (cd "$out" && "$py" -m mypyc pricing_fast.py >/dev/null && rm -rf build pricing_fast.py)
    echo "mypyc ok"
  fi

  # Cython: compiles the same .py unchanged (pure Python mode); skipped on PyPy, where it is slower by design
  if [[ "$t" != pypy* ]]; then
    out="build/cython/$t"; rm -rf "$out" && mkdir -p "$out" && cp pricing_fast.py "$out/"
    (cd "$out" && "$py" -m cython -3 pricing_fast.py -o pricing_fast.c >/dev/null \
      && "$py" - >/dev/null 2>&1 <<'PY'
from setuptools import Extension, setup
setup(name="pricing_fast", ext_modules=[Extension("pricing_fast", ["pricing_fast.c"], extra_compile_args=["-O3"])],
      script_args=["build_ext", "--inplace", "-q"])
PY
    rm -rf build pricing_fast.py pricing_fast.c)
    echo "cython ok"

    # Cython with its own types (pricing_cy.py, pure Python mode with cython.double and libc's sin/cos).
    # -ffp-contract=off: no fused multiply-add, so the doubles match the Python arithmetic bit for bit.
    out="build/cythontyped/$t"; rm -rf "$out" && mkdir -p "$out" && cp pricing_cy.py "$out/"
    (cd "$out" && "$py" -m cython -3 pricing_cy.py -o pricing_cy.c >/dev/null       && "$py" - >/dev/null 2>&1 <<'PY'
from setuptools import Extension, setup
setup(name="pricing_cy", ext_modules=[Extension("pricing_cy", ["pricing_cy.c"], extra_compile_args=["-O3", "-ffp-contract=off"])],
      script_args=["build_ext", "--inplace", "-q"])
PY
    rm -rf build pricing_cy.py pricing_cy.c)
    ls "$out"/pricing_cy*.so >/dev/null && echo "cython typed ok"
  fi

  # numpy: prebuilt wheel only, CPython with the GIL (no PyPy wheel; the free-threaded build is not part of this row)
  if [[ "$t" == cpython* && "$t" != *t ]]; then
    uv pip install -q --python "$py" --only-binary :all: -r requirements-numpy.txt && echo "numpy ok"
  fi

  # Rust (PyO3): built for this interpreter and installed into its venv
  (cd rust_pricing && VIRTUAL_ENV="$PWD/../.venv-$rt" "$py" -m maturin develop --release -q >/dev/null 2>&1) \
    && echo "rust ok" || echo "rust FAILED on $rt"
done
