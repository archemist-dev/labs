# 11 - Put the handshake near the user: edge vs direct

A server that answers in 5 ms, a user on the other side of the planet, and the connection setup between them. The same request over several paths, timed stage by stage, cheapest change first. Follows [04-response-time](../04-response-time), where Sydney to Frankfurt paid 588 ms of TCP and TLS setup.

Reference run: 2026-12-14, results below. Raw logs and summaries: [raw/](raw/).

- `server.py`: the 04 server (one HTTPS endpoint, about 5 ms of fixed work, the same 462-byte order), now accepting TLS 1.2 and 1.3 and answering `Cache-Control: no-store`, so an edge passes every request through.
- `client.py`: per path, TLS version and connection mode (new, reused): DNS, TCP, TLS, wait and total, the server's own handler time, the negotiated TLS version and the edge location that answered. The first request of every row is also reported on its own.
- `run-on-vm.sh`: sets up the server (Let's Encrypt certificate, port 443) or runs the client twice.
- `app.py`, `traffic.py`, `run-502.sh`: the 502 test (below). `requirements.txt` pins uvicorn, its only dependency.
- `h3_client.py`: the same request over HTTP/3 (aioquic): new, resumed (0-RTT where the edge accepts it) and reused connections.
- `video_data.py`: writes the Short's numbers from `raw/` and asserts that they match the results below.
- `cloudformation/`: `server.yaml` (the server, a CloudFront distribution, a load balancer) and `client.yaml` (one client). Both were deployed for the reference run.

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

Level 6 uses `h3_client.py`, because the VM's curl (8.18.0) has no HTTP/3. aioquic is a QUIC stack written in Python, so its own CPU time (about 15 ms per handshake on a t3.micro) is small next to Sydney's round trip and large next to London's: the London HTTP/3 rows are not compared with the HTTP/1.1 rows.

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

## Results (2026-12-14)

Server: AWS EC2 t3.micro, eu-central-1a (Frankfurt), Intel Xeon Platinum 8259CL @ 2.50GHz. Clients: t3.micro in ap-southeast-2b (Sydney, Intel Xeon Platinum 8175M @ 2.50GHz) and eu-west-2a (London, Xeon Platinum 8259CL). All 2 vCPU, 1 GB, Ubuntu 26.04.1 LTS, Python 3.14.4, unlimited CPU credits. Server work per request: 4.8 ms (p50, every row). Edge locations that answered: Cloudflare SYD and LHR, CloudFront SYD3-P3 and LHR50-P6. Cloudflare: free plan, SSL mode Full, HTTP/3 on, 0-RTT on for the HTTP/3 rows. CloudFront: caching off, all edge locations.

Every row ran twice; both runs are shown as run 1 / run 2. Rows are p50 of the total (DNS + TCP + TLS + wait) in ms. HTTP/1.1 from the client unless the row says HTTP/3.

### Test 1, Sydney to Frankfurt (far)

Busy traffic (100 requests, 100 ms apart):

| Path | New connection | Reused connection |
| --- | --- | --- |
| direct, TLS 1.2 | 1,052.7 / 1,053.2 | 263.2 / 266.5 |
| direct, TLS 1.3 | 792.6 / 790.1 | 266.8 / 253.7 |
| Cloudflare, TLS 1.3 | 355.1 / 348.2 (re-run: 358.4 / 357.5) | 334.8 / 320.7 (re-run: 340.3 / 327.4) |
| CloudFront, TLS 1.3 | 260.7 / 260.0 | 256.1 / 256.0 |
| Cloudflare, HTTP/3 | 372.1 / 359.2 | 327.4 / 345.1 |
| Cloudflare, HTTP/3 resumed, 0-RTT accepted on 100 of 100 | 351.4 / 343.7 | |
| CloudFront, HTTP/3 | 272.5 / 271.9 | 257.2 / 260.3 |
| CloudFront, HTTP/3 resumed, 0-RTT accepted on 0 of 100 | 271.7 / 271.1 | |

- Stages of a new direct connection (TLS 1.3, run 1, p50): TCP 261.0, TLS 264.9, wait 266.1. One round trip is about 261 ms; TLS 1.2 adds one more (TLS 525.5).
- Through an edge the setup is short (Cloudflare: TCP 1.1, TLS 8.4; CloudFront: TCP 0.6, TLS 3.0) and the wait is the long part: 344.7 ms through Cloudflare, 256.3 ms through CloudFront, against 266.1 ms direct.
- The first request of a CloudFront row took 765 to 785 ms where the edge had no connection to the server yet.
- p99 of a new connection: direct 833 / 831, CloudFront 363 / 294, Cloudflare 1,333 / 1,685. One reused HTTP/3 request through Cloudflare took 4,893 ms (quiet, run 1).

Quiet traffic (20 requests, 10 s apart), TLS 1.3:

| Path | New connection | Reused connection |
| --- | --- | --- |
| direct | 792.1 / 792.2 | 253.6 / 266.5 |
| Cloudflare | 352.6 / 347.2 | 330.4 / 339.0 |
| CloudFront, origin keep-alive 5 s (its default) | 760.7 / 759.2 | 753.1 / 753.7 |
| CloudFront, origin keep-alive 60 s | 272.8 / 272.8 | 268.4 / 268.5 |
| CloudFront, HTTP/3, origin keep-alive 5 s | 772.1 / 771.2 | 755.6 / 755.4 |

### Test 1, London to Frankfurt (near)

Busy traffic:

| Path | New connection | Reused connection |
| --- | --- | --- |
| direct, TLS 1.2 | 58.9 / 58.6 | 17.7 / 17.4 |
| direct, TLS 1.3 | 47.3 / 47.0 | 17.1 / 17.2 |
| Cloudflare, TLS 1.3 | 78.8 / 61.2 (re-run: 60.7 / 59.8) | 34.0 / 32.2 (re-run: 26.9 / 43.7) |
| CloudFront, TLS 1.3 | 24.7 / 23.4 | 19.4 / 17.7 |

Quiet traffic, TLS 1.3:

| Path | New connection | Reused connection |
| --- | --- | --- |
| direct | 46.3 / 47.1 | 18.0 / 17.3 |
| Cloudflare | 66.5 / 59.5 | 37.9 / 46.6 |
| CloudFront, origin keep-alive 5 s | 50.4 / 50.1 | 42.9 / 42.9 |
| CloudFront, origin keep-alive 60 s | 23.0 / 24.7 | 18.4 / 19.3 |

- Cloudflare's rows from London do not agree within 5% between runs (reused: 26.9 to 43.7 busy); they are published as a range.
- The London rows at 60 s came from a second t3.micro of the same type, CPU model and zone, launched later the same day.
- London HTTP/3 rows are in `raw/results-edge-london-h3.txt`; see the note on aioquic above.

Notes on the logs: in `raw/results-edge-sydney.txt` the "app" column of the Cloudflare rows is wrong (Cloudflare adds its own `server-timing` header and the first parser read that one). The stages are not affected. The parser was fixed and the Cloudflare rows ran again (`*-cloudflare-rerun.txt`), where the column reads 4.8 ms. The nginx 502 run on the server overlapped Sydney's first run; its two 20 s peak phases are the likely cause of single slow samples there (direct p99 app up to 18.7 ms), and no p50 moved.

### Test 2, the 502 (nginx 1.28.3, uvicorn 0.56.0, on the Frankfurt server)

Sweep: 123 request pairs per method and run, the pause between the two requests swept from 4,990 to 5,010 ms. Counted: second requests that returned 502.

| Setup | POST, run 1 / run 2 | GET, run 1 / run 2 |
| --- | --- | --- |
| nginx default (a new connection to the app per request), app timeout 5 s | 0 / 0 | 0 / 0 |
| nginx `keepalive 16` (idle 60 s), app timeout 5 s | 2 / 2 | 0 / 0 |
| nginx `keepalive 16`, app timeout 75 s | 0 / 0 | 0 / 0 |
| AWS load balancer (idle 60 s), app timeout 5 s | 9 / 9 | 7 / 4 |
| AWS load balancer, app timeout 75 s | 0 / 0 | 0 / 0 |

- Every 502 came at a pause between 4,995 and 5,001 ms. In every row the app's own count was short by exactly the number of 502s: it never saw those requests.
- nginx log lines for these: `upstream prematurely closed connection while reading response header from upstream` and `recv() failed (104: Connection reset by peer)`.
- nginx retried the failed GETs on a new connection; the load balancer did not.

Peak: 3,000 clients in a closed loop for 20 s, nginx to the app's Unix socket, seven attempts with the same settings.

| Attempt | Requests | 502 | Answered (201) |
| --- | --- | --- | --- |
| nginx run 1 | 6,547 | 0 | 6,547 |
| nginx run 2 | 26,822 | 21,756 | 5,066 |
| repeat 1 | 26,205 | 20,599 | 5,606 |
| repeat 2 | 7,354 | 827 | 6,527 |
| repeat 3 | 6,330 | 0 | 6,330 |
| repeat 4 | 6,481 | 0 | 6,481 |
| repeat 5 | 26,287 | 20,415 | 5,872 |

- 502s in 4 of 7 attempts. The attempts do not agree, so no rate is published; the count of attempts is.
- Every 502 has one log line: `connect() to unix:... failed (11: Resource temporarily unavailable) while connecting to upstream`.

App killed under the same load (after 5 s and 12 s, restarted 1 s later; a simulated cause, nginx to 127.0.0.1:8000): 12,046 of 17,710 requests returned 502 (run 1) and 12,127 of 17,920 (run 2). Log lines: `connect() failed (111: Connection refused)` 6,045 / 6,117 times, `recv() failed (104: Connection reset by peer)` 4,682 / 2,792, `upstream prematurely closed connection` 1,319 / 3,218.

Not measured: how often the idle-connection 502 happens under random traffic (the sweep aims at the window on purpose), HTTP/3 or 0-RTT on the direct path (the lab server speaks HTTP/1.1 only), HTTP/3 with the 60 s keep-alive, paid Cloudflare plans, other regions, why the peak load overflows in some attempts and not in others.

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
