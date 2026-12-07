#!/usr/bin/env bash
# Run the CPU job matrix (after build.sh). Appends one JSON line per run to $OUT.
# Usage: OUT=cpu-run1.json THREADS="1 2" ./run_cpu.sh
set -euo pipefail
cd "$(dirname "$0")"
OUT="${OUT:-cpu.json}"
THREADS="${THREADS:-1 2}"
REPEATS="${REPEATS:-5}"
: > "$OUT"
run() { local rt=$1; shift; ".venv-$rt/bin/python" cpu_test.py "$@" --repeats "$REPEATS" --json "$OUT" >/dev/null; python3 show.py "$OUT" --last; }

for rt in 3.12.13 3.14.5 pypy3.11 3.14.5t; do
  for v in naive fast; do run "$rt" "$v"; done
done
PYTHON_JIT=1 run 3.14.5 naive
PYTHON_JIT=1 run 3.14.5 fast
for rt in 3.12.13 3.14.5; do run "$rt" mypyc; run "$rt" cython; done
for rt in 3.12.13 3.14.5 pypy3.11; do run "$rt" rust; run "$rt" rustfast; done
# threads: the GIL build against the free-threaded build, same code
for rt in 3.14.5 3.14.5t; do
  for t in $THREADS; do run "$rt" fast --threads "$t"; done
done
for t in $THREADS; do run 3.14.5t rust --threads "$t"; done
