"""Where does connection setup go when the server is far away? The same request over several paths, stage by stage.

Usage: python3 client.py LABEL=HOST[:PORT] [LABEL=HOST[:PORT] ...]
  Each LABEL is one path to the same server: the server's own name (direct), a Cloudflare-proxied name,
  a CloudFront distribution name. For every path and every TLS version in TLS, two connection modes:
    new     a new connection per request: DNS, TCP connect, TLS handshake, then the request
    reused  one keep-alive connection
  Per stage (p50, p99, max, and the first request on its own): DNS, TCP, TLS, wait (request sent to first
  byte), total, next to the server's own handler time from its Server-Timing header. The first request is
  reported on its own because an edge may have to open its connection to the server for it.
  Also recorded: the TLS version that was negotiated and which edge location answered
  (Cloudflare: the `cf-ray` suffix; CloudFront: `x-amz-cf-pop`).
Environment: N (requests per mode, 100), GAP (seconds between them, 0.1), TLS (versions to try, "1.3,1.2"),
MODES ("new,reused"), JSON (path to write the summary), INSECURE=1 (skip certificate checks; local tries only).
HTTP/1.1 from the client on every path. Standard library only (Python 3.12+).
"""
import json
import os
import socket
import ssl
import sys
import time

N = int(os.environ.get("N", 100))
GAP = float(os.environ.get("GAP", 0.1))
TLS = os.environ.get("TLS", "1.3,1.2").split(",")
MODES = os.environ.get("MODES", "new,reused").split(",")
VERSIONS = {"1.2": ssl.TLSVersion.TLSv1_2, "1.3": ssl.TLSVersion.TLSv1_3}
STAGES = ("dns", "tcp", "tls", "wait", "total", "app")
TIMEOUT = 15


def context(version):
    ctx = ssl.create_default_context()
    if os.environ.get("INSECURE") == "1":
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    ctx.minimum_version = ctx.maximum_version = VERSIONS[version]
    return ctx


def pct(values, p):
    """Nearest-rank percentile."""
    s = sorted(values)
    return s[min(len(s) - 1, max(0, round(p / 100 * len(s)) - 1))]


def parse_head(head):
    lines = head.split(b"\r\n")
    status = int(lines[0].split()[1])
    headers = {}
    for line in lines[1:]:
        name, _, value = line.partition(b":")
        name, value = name.strip().lower().decode(), value.strip().decode()
        # a name may come more than once (Cloudflare adds its own server-timing): keep every value
        headers[name] = f"{headers[name]}, {value}" if name in headers else value
    return status, headers


def edge_location(headers):
    if "cf-ray" in headers:
        return "cloudflare " + headers["cf-ray"].rpartition("-")[2]
    if "x-amz-cf-pop" in headers:
        return "cloudfront " + headers["x-amz-cf-pop"]
    return "none"


def recv(sock):
    chunk = sock.recv(65536)
    if not chunk:
        raise ConnectionError("connection closed inside a response")
    return chunk


def connect(host, port, ctx):
    t0 = time.perf_counter()
    addr = socket.getaddrinfo(host, port, socket.AF_INET, socket.SOCK_STREAM)[0][4]
    t1 = time.perf_counter()
    raw = socket.create_connection(addr, timeout=TIMEOUT)
    raw.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
    t2 = time.perf_counter()
    sock = ctx.wrap_socket(raw, server_hostname=host)  # handshake happens here
    t3 = time.perf_counter()
    return sock, {"dns": t1 - t0, "tcp": t2 - t1, "tls": t3 - t2}


def one_request(sock, host):
    t0 = time.perf_counter()
    sock.sendall(f"GET /order HTTP/1.1\r\nHost: {host}\r\nConnection: keep-alive\r\n\r\n".encode())
    buf = recv(sock)
    first = time.perf_counter()
    while b"\r\n\r\n" not in buf:
        buf += recv(sock)
    head, _, body = buf.partition(b"\r\n\r\n")
    status, headers = parse_head(head)
    if headers.get("transfer-encoding", "").lower() == "chunked":
        while not body.endswith(b"0\r\n\r\n"):
            body += recv(sock)
    else:
        length = int(headers.get("content-length", 0))
        while len(body) < length:
            body += recv(sock)
    if status != 200:
        raise RuntimeError(f"HTTP {status}")
    timing = headers.get("server-timing", "")
    if "app;dur=" not in timing:
        raise RuntimeError("no Server-Timing header, so the response did not come from the lab server")
    app = float(timing.split("app;dur=")[1].split(",")[0].split(";")[0])
    return {"wait": first - t0, "app": app / 1000}, edge_location(headers)


def measure(host, port, version, mode):
    ctx = context(version)
    rows, edges, negotiated, sock = [], {}, None, None
    try:
        if mode == "reused":
            sock, _ = connect(host, port, ctx)
            negotiated = sock.version()
            one_request(sock, host)  # opens the connection; not counted
        for _ in range(N):
            time.sleep(GAP)
            if mode == "reused":
                setup = {"dns": 0.0, "tcp": 0.0, "tls": 0.0}
            else:
                sock, setup = connect(host, port, ctx)
                negotiated = sock.version()
            r, edge = one_request(sock, host)
            r |= setup
            r["total"] = r["dns"] + r["tcp"] + r["tls"] + r["wait"]
            rows.append(r)
            edges[edge] = edges.get(edge, 0) + 1
            if mode != "reused":
                sock.close()
    finally:
        if sock:
            sock.close()
    stats = {k: {"p50": pct([r[k] * 1000 for r in rows], 50), "p99": pct([r[k] * 1000 for r in rows], 99),
                 "max": max(r[k] for r in rows) * 1000, "first": rows[0][k] * 1000} for k in STAGES}
    return {"tls_version": negotiated, "edges": edges, "stages": stats}


def main(targets):
    out, failed = {}, 0
    print(f"{N} requests per row, {GAP * 1000:.0f} ms apart (ms; p50 / p99)")
    print(f"{'path':<12}{'tls':<9}{'mode':<8}" + "".join(f"{k:>18}" for k in STAGES) + f"{'first total':>13}  edge")
    for target in targets:
        label, _, hostport = target.partition("=")
        host, _, port = hostport.partition(":")
        for version in TLS:
            for mode in MODES:
                key = f"{label}/tls{version}/{mode}"
                try:
                    m = measure(host, int(port or 443), version, mode)
                except (OSError, RuntimeError) as e:  # a path may refuse a TLS version; the row is reported, not hidden
                    failed += 1
                    out[key] = {"error": f"{type(e).__name__}: {e}"}
                    print(f"{label:<12}{'TLS ' + version:<9}{mode:<8}  FAILED: {out[key]['error']}")
                    continue
                out[key] = m
                s = m["stages"]
                cells = "".join(f"{s[k]['p50']:9.2f} /{s[k]['p99']:7.2f}" for k in STAGES)
                edges = ", ".join(f"{e} x{c}" for e, c in sorted(m["edges"].items()))
                print(f"{label:<12}{m['tls_version']:<9}{mode:<8}{cells}{s['total']['first']:13.2f}  {edges}")
    if os.environ.get("JSON"):
        with open(os.environ["JSON"], "w") as f:
            json.dump({"n": N, "gap_s": GAP, "rows": out}, f, indent=1)
    return failed


if __name__ == "__main__":
    if len(sys.argv) < 2 or any("=" not in a for a in sys.argv[1:]):
        sys.exit(__doc__)
    sys.exit(1 if main(sys.argv[1:]) else 0)
