#!/usr/bin/env bash
# Run the Python runtimes lab on a fresh Ubuntu LTS VM (t3.small: the Rust build and PyPy need more than 1 GB):
# build every variant, then the CPU job, the API test and the compatibility check, twice, and print the machine.
# Usage on the VM: copy the folder and run ./run-on-vm.sh inside it, or
#   curl -fsSL https://raw.githubusercontent.com/archemist-dev/labs/main/10-python-runtimes/run-on-vm.sh | bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq && sudo apt-get install -y -qq git build-essential curl >/dev/null
command -v uv >/dev/null || { curl -LsSf https://astral.sh/uv/install.sh -o /tmp/uv-install.sh && sh /tmp/uv-install.sh -q; }
command -v cargo >/dev/null || { curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs -o /tmp/rustup-init.sh && sh /tmp/rustup-init.sh -y -q --profile minimal; }
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"

if [ ! -f cpu_test.py ]; then
  rm -rf /tmp/labs && git clone -q https://github.com/archemist-dev/labs.git /tmp/labs
  cd /tmp/labs/10-python-runtimes
fi
uv python install -q 3.12.13 3.14.5 3.14.5t pypy@3.11
./build.sh

echo "== machine"
. /etc/os-release && echo "$PRETTY_NAME"
lscpu | grep -E "Model name|^CPU\(s\)"
free -h | head -2
for rt in 3.12.13 3.14.5 3.14.5t pypy3.11; do ".venv-$rt/bin/python" -c 'import sys; print(sys.version.replace("\n", " "))'; done
echo "rustc: $(rustc --version)"

for run in 1 2; do
  echo "== cpu, run $run"; OUT="cpu-run$run.json" THREADS="1 2" ./run_cpu.sh
  echo "== api, run $run"; OUT="api-run$run.json" ./run_api.sh
done
echo "== compat"; OUT=compat.json ./compat.sh
