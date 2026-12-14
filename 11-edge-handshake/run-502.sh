#!/usr/bin/env bash
# The 502 test, on one fresh Ubuntu LTS VM: the proxy, the app and the traffic all run here.
# Usage, inside the copied folder:
#   ./run-502.sh nginx           nginx in front of uvicorn, four setups, twice:
#                                  default    nginx as installed: a new connection to the app per request
#                                  keepalive  nginx keeps connections to the app (idle up to 60 s, its default);
#                                             uvicorn closes idle ones after 5 s (its default)
#                                  fixed      the same, uvicorn's keep-alive timeout raised to 75 s
#                                  peak       the app on a Unix socket, far more clients than it can take
#   ./run-502.sh peak [TIMES]    the peak setup alone, TIMES in a row (default 5): how often does it overflow?
#   ./run-502.sh kill            the peak load again, and the app process is killed twice during it (after 5 s
#                                and 12 s) and restarted 1 s later, as when the kernel ends a process that
#                                ran out of memory and a supervisor starts it again. A simulated cause.
#   ./run-502.sh alb ALB_NAME    an AWS load balancer (idle timeout 60 s) in front of uvicorn on :8000:
#                                  uvicorn's default 5 s, then 75 s, twice
# After each setup: the client's counts, the app's own count, and the causes found in the proxy's error log.
set -euo pipefail
MODE="${1:?nginx, peak, kill or alb}"
DIR=/tmp/lab11
CONF="$DIR/nginx.conf"
LOG="$DIR/nginx-error.log"
mkdir -p "$DIR" && chmod 755 "$DIR"
ulimit -n 65536

echo "== machine"
. /etc/os-release && echo "$PRETTY_NAME"
lscpu | grep -E "Model name|^CPU\(s\)"
free -h | head -2
python3 --version
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 60" || true)
for k in instance-type placement/availability-zone; do
  echo "$k: $(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" "http://169.254.169.254/latest/meta-data/$k" || echo n/a)"
done

export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq && sudo apt-get install -y -qq python3-venv nginx >/dev/null
sudo systemctl disable --now nginx >/dev/null 2>&1 || true
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r requirements.txt
.venv/bin/uvicorn --version
nginx -v

stop_app() { pkill -f "uvicorn app:app" || true; sleep 1; }
start_app() {  # arguments: uvicorn's listen and timeout options
  stop_app
  rm -f "$DIR/app.sock"
  nohup .venv/bin/uvicorn app:app --log-level warning "$@" > "$DIR/app.log" 2>&1 &
  sleep 2
  if [ -S "$DIR/app.sock" ]; then chmod 666 "$DIR/app.sock"; fi
  pgrep -f "uvicorn app:app" >/dev/null || { echo "uvicorn did not start:" >&2; cat "$DIR/app.log" >&2; exit 1; }
}
stop_nginx() { if [ -f "$DIR/nginx.pid" ]; then sudo nginx -c "$CONF" -s stop || true; sleep 1; fi; }
start_nginx() {  # $1 = the app's address, $2 = extra upstream lines, $3 = extra location lines
  stop_nginx
  sudo rm -f "$LOG"
  cat > "$CONF" <<CONF
worker_processes auto;
worker_rlimit_nofile 65536;
pid $DIR/nginx.pid;
error_log $LOG warn;
events { worker_connections 16384; }
http {
  access_log off;
  upstream app {
    server $1;
    $2
  }
  server {
    listen 8080 backlog=4096;
    location / {
      proxy_pass http://app;
      $3
    }
  }
}
CONF
  sudo nginx -t -q -c "$CONF"
  sudo nginx -c "$CONF"
  sleep 1
}
causes() {  # what the proxy's error log says, one count and one example per cause
  echo "proxy error log:"
  for cause in "prematurely closed connection" "Connection reset by peer" "Resource temporarily unavailable" \
               "Connection refused" "No such file or directory" "timed out" "worker_connections are not enough"; do
    n=$(sudo grep -c "$cause" "$LOG" || true)
    echo "  $n x $cause"
    if [ "$n" -gt 0 ]; then sudo grep -m1 "$cause" "$LOG" | cut -c1-260 | sed 's/^/      /'; fi
  done
}
REUSE='proxy_http_version 1.1; proxy_set_header Connection "";'

if [ "$MODE" = nginx ]; then
  for run in 1 2; do
    echo "== run $run: default (a new connection to the app per request)"
    start_app --host 127.0.0.1 --port 8000
    start_nginx 127.0.0.1:8000 "" ""
    JSON="summary-502-default-run$run.json" python3 traffic.py sweep 127.0.0.1 8080; causes

    echo "== run $run: keepalive (nginx keeps idle connections 60 s, the app closes them after 5 s)"
    start_app --host 127.0.0.1 --port 8000
    start_nginx 127.0.0.1:8000 "keepalive 16;" "$REUSE"
    JSON="summary-502-keepalive-run$run.json" python3 traffic.py sweep 127.0.0.1 8080; causes

    echo "== run $run: fixed (the app's keep-alive timeout 75 s, above nginx's 60 s)"
    start_app --host 127.0.0.1 --port 8000 --timeout-keep-alive 75
    start_nginx 127.0.0.1:8000 "keepalive 16;" "$REUSE"
    JSON="summary-502-fixed-run$run.json" python3 traffic.py sweep 127.0.0.1 8080; causes

    echo "== run $run: peak (the app on a Unix socket, more clients than it can take)"
    start_app --uds "$DIR/app.sock"
    start_nginx "unix:$DIR/app.sock" "" ""
    JSON="summary-502-peak-run$run.json" python3 traffic.py peak 127.0.0.1 8080; causes
  done
  stop_nginx; stop_app
elif [ "$MODE" = peak ]; then
  for run in $(seq 1 "${2:-5}"); do
    echo "== peak $run (the app on a Unix socket, more clients than it can take)"
    start_app --uds "$DIR/app.sock"
    start_nginx "unix:$DIR/app.sock" "" ""
    JSON="summary-502-peak-repeat$run.json" python3 traffic.py peak 127.0.0.1 8080; causes
  done
  stop_nginx; stop_app
elif [ "$MODE" = kill ]; then
  supervise() {  # start the app again 1 s after it dies
    while true; do
      .venv/bin/uvicorn app:app --log-level warning --host 127.0.0.1 --port 8000 >> "$DIR/app.log" 2>&1 || true
      sleep 1
    done
  }
  for run in 1 2; do
    echo "== run $run: killed (peak load; the app is killed after 5 s and 12 s, restarted 1 s later)"
    stop_app
    supervise &
    SUPERVISOR=$!
    sleep 3
    start_nginx 127.0.0.1:8000 "" ""
    (sleep 5; pkill -9 -f "uvicorn app:app" || true; sleep 7; pkill -9 -f "uvicorn app:app" || true) &
    COUNT=0 JSON="summary-502-killed-run$run.json" python3 traffic.py peak 127.0.0.1 8080; causes
    wait $! || true
    kill "$SUPERVISOR" || true
    stop_app
  done
  stop_nginx
elif [ "$MODE" = alb ]; then
  ALB="${2:?DNS name of the load balancer}"
  for run in 1 2; do
    echo "== run $run: load balancer idle timeout 60 s, the app closes idle connections after 5 s"
    start_app --host 0.0.0.0 --port 8000
    echo "waiting 90 s for the load balancer's health check" && sleep 90
    JSON="summary-502-alb-default-run$run.json" python3 traffic.py sweep "$ALB" 80

    echo "== run $run: fixed (the app's keep-alive timeout 75 s)"
    start_app --host 0.0.0.0 --port 8000 --timeout-keep-alive 75
    echo "waiting 90 s for the load balancer's health check" && sleep 90
    JSON="summary-502-alb-fixed-run$run.json" python3 traffic.py sweep "$ALB" 80
  done
  stop_app
else
  echo "nginx, peak, kill or alb" >&2; exit 1
fi
