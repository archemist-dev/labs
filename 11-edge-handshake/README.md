# 11 - Put the handshake near the user: edge vs direct

A server that answers in 5 ms, a user on the other side of the planet, and the connection setup between them. The same request over several paths, timed stage by stage, cheapest change first. Follows [04-response-time](../04-response-time), where Sydney to Frankfurt paid 588 ms of TCP and TLS setup.

**Status: scripts only. Nothing here has run on the reference servers yet, so there are no results.**

- `server.py`: the 04 server (one HTTPS endpoint, about 5 ms of fixed work, the same 462-byte order), now accepting TLS 1.2 and 1.3 and answering `Cache-Control: no-store`, so an edge passes every request through.
- `client.py`: per path, TLS version and connection mode (new, reused): DNS, TCP, TLS, wait and total, the server's own handler time, the negotiated TLS version and the edge location that answered. The first request of every row is also reported on its own.
- `run-on-vm.sh`: sets up the server (Let's Encrypt certificate, port 443) or runs the client twice.
- `app.py`, `traffic.py`, `run-502.sh`: the 502 test (below). `requirements.txt` pins uvicorn, its only dependency.
- `cloudformation/`: `server.yaml` (the server, a CloudFront distribution, a load balancer) and `client.yaml` (one client). Not deployed yet: they parse and their references resolve, but AWS has not validated them.

## Test 1: the edge

Server: Frankfurt (eu-central-1). Clients: Sydney (far) and London (near). All t3.micro.

| Level | Path | What changes |
| --- | --- | --- |
| 1 | direct, new connection | the 04 baseline, re-run |
| 2 | direct, reused connection | keep-alive: no setup at all |
| 3 | direct, TLS 1.2 against TLS 1.3 | one round trip less in the handshake |
| 4 | Cloudflare (free plan) | handshakes end at the nearest Cloudflare location |
| 5 | AWS CloudFront (caching off) | handshakes end at the nearest CloudFront location |
| 6 | HTTP/3 at the edge | TCP and TLS setup in one round trip |

Each level runs as busy traffic (100 requests, 100 ms apart) and as quiet traffic (20 requests, 10 s apart). Quiet traffic matters for an edge: it keeps a connection to the server only for a while, and a request that arrives after it is gone pays the long-distance handshake again, from the edge.

Level 6 is not written yet: `client.py` speaks HTTP/1.1 only. It will use curl if the VM's curl has HTTP/3, with an HTTP/2 run by the same tool next to it, so two tools are never compared with each other.

Not tested: a second copy of the server in the far region.

## Test 2: the 502

A proxy keeps connections to the app open and reuses them. The app closes a connection that has been idle longer than its keep-alive timeout. When the proxy's idle timeout is the longer one, a request can be sent on a connection the app is closing at that moment. The proxy answers 502 and the app never sees the request.

`app.py` is a plain ASGI app on uvicorn (keep-alive timeout 5 s by default). `traffic.py sweep` sends pairs of requests on one connection with a pause between them, and sweeps the pause in 0.5 ms steps from 10 ms below to 10 ms above the app's timeout, 3 pairs per pause, for POST and for GET. It reports the status of every second request, and the app's own count of requests next to the client's.

| Setup | Proxy | App keep-alive timeout |
| --- | --- | --- |
| default | nginx as installed: a new connection to the app per request | 5 s |
| keepalive | nginx with `keepalive 16` (idle connections kept 60 s, its default) | 5 s |
| fixed | the same | 75 s |
| peak | nginx to the app's Unix socket; 3,000 clients in a closed loop for 20 s (`traffic.py peak`) | 5 s |
| load balancer | AWS Application Load Balancer, idle timeout 60 s | 5 s, then 75 s |

After each setup `run-502.sh` counts the causes in nginx's error log and prints one example line per cause, so the two kinds of 502 (a closed idle connection, an app that takes no more connections) can be told apart by their log lines.

Not measured: how often the idle-connection 502 happens under random traffic. The sweep aims at the window on purpose; it shows that the window exists and how wide it is, not a rate per day.

Tried on a laptop only: `app.py` and both `traffic.py` modes straight against uvicorn. `run-502.sh` and everything with nginx or the load balancer has not run yet.

## Setup for the reference run

1. CloudFormation, Frankfurt (eu-central-1): create a stack from `cloudformation/server.yaml`. Parameters: your key pair, your IP as `x.x.x.x/32`, and the DNS name the server will get (step 3). CloudFront takes several minutes.
2. CloudFormation, Sydney (ap-southeast-2) and London (eu-west-2): create a stack from `cloudformation/client.yaml` in each. The key pair must exist in each region.
3. DNS, in the Cloudflare zone, both to the stack's `ServerIp` output: the name from step 1 as DNS only (gray cloud), and a second name proxied (orange cloud). Zone SSL mode: Full (strict). HTTP/3: on.
4. Copy this folder to the three VMs. Server: `./run-on-vm.sh server <DNS-only name>`.
5. Each client: `./run-on-vm.sh client direct=<DNS-only name> cloudflare=<proxied name> cloudfront=<CloudFrontName output>` (about 50 minutes: the quiet runs wait 10 s between requests).
6. Server, the 502 test: `./run-502.sh nginx` (about 2 hours for both runs), then `./run-502.sh alb <BalancerName output>` (about 1.5 hours).
7. Save each output as `results-ec2-t3micro-<region or test>-<date>.txt`. Then delete the three stacks and both DNS records, and check all three regions are empty (instances, volumes, load balancers, Elastic IPs) and CloudFront shows no distribution.

While the test runs, the server answers HTTP and HTTPS from anywhere, and the load balancer answers HTTP from anywhere; SSH is open to one address only. The server holds no secrets and no data. Its certificate is for a throwaway name and expires on its own.

Cost: three t3.micro, one load balancer and a CloudFront distribution for a few hours. An estimate, not a bill: well under one US dollar.
