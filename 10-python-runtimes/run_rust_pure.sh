#!/usr/bin/env bash
# Follow-up run 2 (2026-12-07): the whole job as a standalone Rust program (rust_pure, no Python in the process),
# next to the rows it is compared with, in the same run. Twice.
# Usage on a fresh Ubuntu LTS VM: copy the folder and run ./run_rust_pure.sh
set -euo pipefail
cd "$(dirname "$0")"
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq && sudo apt-get install -y -qq build-essential curl >/dev/null
command -v uv >/dev/null || { curl -LsSf https://astral.sh/uv/install.sh -o /tmp/uv-install.sh && sh /tmp/uv-install.sh -q; }
command -v cargo >/dev/null || { curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs -o /tmp/rustup-init.sh && sh /tmp/rustup-init.sh -y -q --profile minimal; }
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
uv python install -q 3.12.13 pypy@3.11
RUNTIMES="3.12.13 pypy3.11" ./build.sh
(cd rust_pure && cargo build --release -q) && echo "rust_pure ok"

echo "== machine"
. /etc/os-release && echo "$PRETTY_NAME"
lscpu | grep -E "Model name|^CPU\(s\)|Core\(s\)|Thread\(s\)"
free -h | head -2
for rt in 3.12.13 pypy3.11; do ".venv-$rt/bin/python" -c 'import sys; print(sys.version.replace("\n", " "))'; done
echo "rustc: $(rustc --version)"

for run in 1 2; do
  out="cpu-rustpure-run$run.json"; : > "$out"
  echo "== cpu rust pure, run $run"
  ".venv-3.12.13/bin/python" cpu_test.py naive --repeats 5 --json "$out" >/dev/null; python3 show.py "$out" --last
  ".venv-3.12.13/bin/python" cpu_test.py rustfast --repeats 5 --json "$out" >/dev/null; python3 show.py "$out" --last
  ".venv-pypy3.11/bin/python" cpu_test.py fast --repeats 5 --json "$out" >/dev/null; python3 show.py "$out" --last
  for v in naive fast; do
    python3 pure_test.py "$v" --repeats 5 --json "$out" >/dev/null; python3 show.py "$out" --last
  done
done
echo "== done"
