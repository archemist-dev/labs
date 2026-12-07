#!/usr/bin/env bash
# Follow-up run (2026-12-07): the Rust function with the loop fixed too (rustfast), next to the rows it is compared
# with, on CPython 3.12 and PyPy. Twice. Usage on a fresh Ubuntu LTS VM: copy the folder and run ./run_rust_fast.sh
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

for run in 1 2; do
  out="cpu-rustfast-run$run.json"; : > "$out"
  echo "== cpu rustfast, run $run"
  for rt in 3.12.13 pypy3.11; do
    for v in naive fast rust rustfast; do
      ".venv-$rt/bin/python" cpu_test.py "$v" --repeats 5 --json "$out" >/dev/null; python3 show.py "$out" --last
    done
  done
done
echo "== done"
