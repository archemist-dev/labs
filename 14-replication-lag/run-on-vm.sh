#!/usr/bin/env bash
# Run the replication-lag lab on a fresh Ubuntu LTS VM (t3.medium), twice, and print the machine.
# Usage on the VM: curl -fsSL https://raw.githubusercontent.com/archemist-dev/labs/main/14-replication-lag/run-on-vm.sh | bash
# Or copy the folder to the VM and run ./run-on-vm.sh inside it (uses the local copy, no clone).
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq && sudo apt-get install -y -qq git docker.io python3-venv >/dev/null
sudo systemctl enable --now docker

if [ ! -f replication_lag_test.py ]; then
  rm -rf /tmp/labs && git clone -q https://github.com/archemist-dev/labs.git /tmp/labs
  cd /tmp/labs/14-replication-lag
fi
python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt
PG_IMAGE="${PG_IMAGE:-postgres:18}"
sudo docker pull -q "$PG_IMAGE" >/dev/null

echo "== machine"
. /etc/os-release && echo "$PRETTY_NAME"
lscpu | grep -E "Model name|^CPU\(s\)"
free -h | head -2
python3 --version
echo "image: $(sudo docker image inspect --format '{{index .RepoDigests 0}}' "$PG_IMAGE")"

if [ "${1:-all}" = "settings" ]; then
  # The long-query condition again, with each of the two replica settings that change it, next to the defaults.
  for run in 1 2; do
    echo "== defaults, run $run"
    sudo env "PATH=$PATH" OUT="summary-report-defaults-run$run.json" .venv/bin/python replication_lag_test.py report replica,any_replica
    echo "== hot_standby_feedback=on, run $run"
    sudo env "PATH=$PATH" HOT_STANDBY_FEEDBACK=on OUT="summary-report-feedback-run$run.json" .venv/bin/python replication_lag_test.py report replica,any_replica
    echo "== max_standby_streaming_delay=5s, run $run"
    sudo env "PATH=$PATH" MAX_STANDBY_STREAMING_DELAY=5s OUT="summary-report-delay5s-run$run.json" .venv/bin/python replication_lag_test.py report replica,any_replica
  done
  exit 0
fi
for run in 1 2; do
  echo "== run $run"
  sudo env "PATH=$PATH" OUT="summary-run$run.json" .venv/bin/python replication_lag_test.py all
done
