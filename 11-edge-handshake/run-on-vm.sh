#!/usr/bin/env bash
# Run the edge lab on fresh Ubuntu LTS VMs: one server, and one client per region.
# Usage, copy the folder to each VM, then inside it:
#   server VM: ./run-on-vm.sh server NAME
#       NAME = the DNS name that points straight at this VM (not proxied). Gets a Let's Encrypt
#       certificate for it (port 80 must be open for the check) and starts the server on :443.
#   client VM: ./run-on-vm.sh client LABEL=HOST [LABEL=HOST ...]
#       e.g. direct=NAME cloudflare=PROXIED_NAME cloudfront=dxxxx.cloudfront.net
#       Runs twice: busy traffic (100 requests, 100 ms apart), then quiet traffic
#       (20 requests, 10 s apart), where an edge may have let its connection to the server go.
set -euo pipefail
ROLE="${1:?server or client}"
shift

echo "== machine ($ROLE)"
. /etc/os-release && echo "$PRETTY_NAME"
lscpu | grep -E "Model name|^CPU\(s\)"
free -h | head -2
python3 --version
curl --version | head -1
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 60" || true)
for k in instance-type placement/availability-zone; do
  echo "$k: $(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" "http://169.254.169.254/latest/meta-data/$k" || echo n/a)"
done

if [ "$ROLE" = server ]; then
  NAME="${1:?DNS name pointing at this VM}"
  export DEBIAN_FRONTEND=noninteractive
  sudo apt-get update -qq && sudo apt-get install -y -qq certbot >/dev/null
  sudo certbot certonly --standalone -n --agree-tos --register-unsafely-without-email -d "$NAME"
  LIVE="/etc/letsencrypt/live/$NAME"
  sudo pkill -f "server.py $LIVE" || true
  sudo sh -c "nohup python3 server.py $LIVE/fullchain.pem $LIVE/privkey.pem 443 > server.log 2>&1 &"
  sleep 2 && cat server.log
else
  [ "$#" -ge 1 ] || { echo "give at least one LABEL=HOST" >&2; exit 1; }
  ZONE=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/placement/availability-zone || echo local)
  for target in "$@"; do
    host="${target#*=}"
    echo "ping ${target%%=*}:" && ping -c 5 -q "${host%%:*}" | tail -1 || true
  done
  for run in 1 2; do
    echo "== run $run, busy (100 requests, 100 ms apart)"
    N=100 GAP=0.1 JSON="summary-$ZONE-busy-run$run.json" python3 client.py "$@"
    echo "== run $run, quiet (20 requests, 10 s apart)"
    N=20 GAP=10 TLS=1.3 JSON="summary-$ZONE-quiet-run$run.json" python3 client.py "$@"
  done
fi
