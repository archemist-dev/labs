#!/usr/bin/env bash
# Follow-up run 3 (2026-12-07): the web API as a Rust program (rust_pure/src/bin/pricing_api.rs, standard library
# only, thread per connection, the same 5 ms simulated database call), next to CPython 3.12 and the free-threaded
# 3.14t in the same run, with the same load client. Twice.
# Usage on a fresh Ubuntu LTS VM: copy the folder and run ./run_rust_api.sh
set -euo pipefail
cd "$(dirname "$0")"
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq && sudo apt-get install -y -qq build-essential curl >/dev/null
command -v uv >/dev/null || { curl -LsSf https://astral.sh/uv/install.sh -o /tmp/uv-install.sh && sh /tmp/uv-install.sh -q; }
command -v cargo >/dev/null || { curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs -o /tmp/rustup-init.sh && sh /tmp/rustup-init.sh -y -q --profile minimal; }
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
uv python install -q 3.12.13 3.14.5t
for rt in 3.12.13 3.14.5t; do uv venv -q --allow-existing --python "$rt" ".venv-$rt"; done
(cd rust_pure && cargo build --release -q) && echo "rust_pure ok"

echo "== machine"
. /etc/os-release && echo "$PRETTY_NAME"
lscpu | grep -E "Model name|^CPU\(s\)|Core\(s\)|Thread\(s\)"
free -h | head -2
for rt in 3.12.13 3.14.5t; do ".venv-$rt/bin/python" -c 'import sys; print(sys.version.replace("\n", " "))'; done
echo "rustc: $(rustc --version)"

RPS="${RPS:-100,500,1000}"; DURATION="${DURATION:-20}"; WARM="${WARM:-5}"
client=".venv-3.12.13/bin/python"
api() { "$client" api_test.py "$@" --rps "$RPS" --seconds "$DURATION" --warm "$WARM" --out "$OUT"; }
for run in 1 2; do
  OUT="api-rust-run$run.json"; : > "$OUT"
  echo "== api rust, run $run"
  api .venv-3.12.13/bin/python
  api .venv-3.14.5t/bin/python
  api rust_pure/target/release/pricing_api --binary
done
echo "== done"
