# 11 - Put the handshake near the user: edge vs direct

A server that answers in 5 ms, a user on the other side of the planet, and the connection setup between them. The same request over several paths, timed stage by stage, cheapest change first. Follows [04-response-time](../04-response-time), where Sydney to Frankfurt paid 588 ms of TCP and TLS setup.

**Status: scripts only. Nothing here has run on the reference servers yet, so there are no results.**

- `server.py`: the 04 server (one HTTPS endpoint, about 5 ms of fixed work, the same 462-byte order), now accepting TLS 1.2 and 1.3 and answering `Cache-Control: no-store`, so an edge passes every request through.
- `client.py`: per path, TLS version and connection mode (new, reused): DNS, TCP, TLS, wait and total, the server's own handler time, the negotiated TLS version and the edge location that answered. The first request of every row is also reported on its own.
- `run-on-vm.sh`: sets up the server (Let's Encrypt certificate, port 443) or runs the client twice.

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

Each level runs as busy traffic (100 requests, 100 ms apart) and as quiet traffic (30 requests, 10 s apart). Quiet traffic matters for an edge: it keeps a connection to the server only for a while, and a request that arrives after it is gone pays the long-distance handshake again, from the edge.

Level 6 is not written yet: `client.py` speaks HTTP/1.1 only. It will use curl if the VM's curl has HTTP/3, with an HTTP/2 run by the same tool next to it, so two tools are never compared with each other.

Not tested: a second copy of the server in the far region.

## Test 2: the 502

Not written yet. A proxy (nginx, then an AWS load balancer) in front of an app whose keep-alive timeout is shorter than the proxy's idle timeout: count 502s under light traffic, fix the timeouts, count again. Next to it, the peak case (the app out of workers), with the error-log line each cause leaves.

## Setup for the reference run

1. Launch three t3.micro instances (Ubuntu LTS): Frankfurt (server), Sydney and London (clients). Server security group: SSH from your IP; TCP 80 and 443 from anywhere while the test runs (Let's Encrypt, Cloudflare and CloudFront all need to reach it).
2. DNS, in the Cloudflare zone: one record straight to the server's IP (DNS only, gray cloud), one proxied record to the same IP (orange cloud). Zone SSL mode: Full (strict). HTTP/3: on.
3. Server VM: `./run-on-vm.sh server <the DNS-only name>`.
4. CloudFront distribution: origin = the DNS-only name, HTTPS only; cache policy CachingDisabled; HTTP/2 and HTTP/3 on; **price class "all edge locations"** (check before the run that the chosen class includes Australia, or Sydney is answered from another continent).
5. Each client VM: `./run-on-vm.sh client direct=<DNS-only name> cloudflare=<proxied name> cloudfront=<dxxxx.cloudfront.net>`.
6. Save the output as `results-ec2-t3micro-<region>-<date>.txt`. Then delete the distribution and both DNS records, terminate the three instances, and check all three regions are empty.

The server holds no secrets and no data. Its certificate is for a throwaway name and expires on its own.
