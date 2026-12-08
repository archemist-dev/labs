#!/usr/bin/env bash
# Follow-up run (2026-12-08): Cython with its own types (cythontyped) and numpy, next to the rows they are
# compared with, on CPython 3.12 and PyPy. Twice. Usage on a fresh Ubuntu LTS VM (t3.small): copy the folder
# and run ./run_cython_typed.sh
set -euo pipefail
cd "$(dirname "$0")"
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq && sudo apt-get install -y -qq build-essential curl >/dev/null
command -v uv >/dev/null || { curl -LsSf https://astral.sh/uv/install.sh -o /tmp/uv-install.sh && sh /tmp/uv-install.sh -q; }
command -v cargo >/dev/null || { curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs -o /tmp/rustup-init.sh && sh /tmp/rustup-init.sh -y -q --profile minimal; }
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
uv python install -q 3.12.13 pypy@3.11
RUNTIMES="3.12.13 pypy3.11" ./build.sh

echo "== machine"
. /etc/os-release && echo "$PRETTY_NAME"
lscpu | grep -E "Model name|^CPU\(s\)|Core\(s\)|Thread\(s\)"
free -h | head -2
for rt in 3.12.13 pypy3.11; do ".venv-$rt/bin/python" -c 'import sys; print(sys.version.replace("\n", " "))'; done
echo "rustc: $(rustc --version)"
.venv-3.12.13/bin/python -c 'import numpy, Cython; print("numpy", numpy.__version__, "Cython", Cython.__version__)'

run() { local rt=$1 v=$2; ".venv-$rt/bin/python" cpu_test.py "$v" --repeats 5 --json "$out" >/dev/null; python3 show.py "$out" --last; }
for n in 1 2; do
  out="cpu-cython-run$n.json"; : > "$out"
  echo "== cpu cython typed and numpy, run $n"
  for v in naive fast cython cythontyped mypyc numpy rustfast; do run 3.12.13 "$v"; done
  for v in naive fast; do run pypy3.11 "$v"; done
done
echo "== done"
