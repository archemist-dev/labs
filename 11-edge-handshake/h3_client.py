"""The same request over HTTP/3 (QUIC): one handshake instead of TCP then TLS.

Usage: python3 h3_client.py LABEL=HOST [LABEL=HOST ...]
  Only paths that offer HTTP/3 (the edges; the lab server itself speaks HTTP/1.1 only). Per path:
    new      a new QUIC connection per request: DNS, handshake, then the request
    resumed  a new connection that resumes the session of the one before it and sends the request in the
             first flight (0-RTT) when the edge allows it; how many requests the edge accepted as early
             data is printed, and "resumed" means 0-RTT only for those
    reused   one connection kept open
  Stages (p50, p99, max, first): DNS, handshake (new only), wait (request sent to first byte), total.
  For "resumed" the handshake and the request overlap, so only DNS and total are split out.
Environment: N (requests per mode, 100), GAP (seconds between them, 0.1), MODES ("new,resumed,reused"),
JSON (path to write the summary).
aioquic is a QUIC stack written in Python: its own CPU time per handshake is a few milliseconds, which is
small next to a long round trip and large next to a short one. Compare these rows with client.py's rows
only where the round trip is long. Needs aioquic (requirements.txt).
"""
import asyncio
import json
import os
import socket
import sys
import time

from aioquic.asyncio.client import connect
from aioquic.asyncio.protocol import QuicConnectionProtocol
from aioquic.h3.connection import H3_ALPN, H3Connection
from aioquic.h3.events import DataReceived, HeadersReceived
from aioquic.quic.configuration import QuicConfiguration

N = int(os.environ.get("N", 100))
GAP = float(os.environ.get("GAP", 0.1))
MODES = os.environ.get("MODES", "new,resumed,reused").split(",")
STAGES = ("dns", "handshake", "wait", "total", "app")
TIMEOUT = 15


def pct(values, p):
    """Nearest-rank percentile."""
    s = sorted(values)
    return s[min(len(s) - 1, max(0, round(p / 100 * len(s)) - 1))]


def edge_location(headers):
    if "cf-ray" in headers:
        return "cloudflare " + headers["cf-ray"].rpartition("-")[2]
    if "x-amz-cf-pop" in headers:
        return "cloudfront " + headers["x-amz-cf-pop"]
    return "none"


class Client(QuicConnectionProtocol):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.h3 = H3Connection(self._quic)
        self.first = None
        self.headers = {}
        self.done = None

    def quic_event_received(self, event):
        for e in self.h3.handle_event(event):
            if isinstance(e, HeadersReceived):
                if self.first is None:
                    self.first = time.perf_counter()
                self.headers = {}
                for k, v in e.headers:  # a name may come more than once (Cloudflare adds its own server-timing)
                    k, v = k.decode(), v.decode()
                    self.headers[k] = f"{self.headers[k]}, {v}" if k in self.headers else v
            if isinstance(e, (HeadersReceived, DataReceived)) and e.stream_ended and not self.done.done():
                self.done.set_result(None)

    async def get(self, host):
        """Send GET /order; return (time sent, time of first byte, app seconds, edge location)."""
        self.first, self.done = None, asyncio.get_running_loop().create_future()
        stream = self._quic.get_next_available_stream_id()
        sent = time.perf_counter()
        self.h3.send_headers(stream, [(b":method", b"GET"), (b":scheme", b"https"),
                                      (b":authority", host.encode()), (b":path", b"/order")], end_stream=True)
        self.transmit()
        await asyncio.wait_for(self.done, TIMEOUT)
        if self.headers.get(":status") != "200":
            raise RuntimeError(f"HTTP {self.headers.get(':status')}")
        timing = self.headers.get("server-timing", "")
        if "app;dur=" not in timing:
            raise RuntimeError("no Server-Timing header, so the response did not come from the lab server")
        app = float(timing.split("app;dur=")[1].split(",")[0].split(";")[0]) / 1000
        return sent, self.first, app, edge_location(self.headers)


def resolve(host):
    t0 = time.perf_counter()
    addr = socket.getaddrinfo(host, 443, socket.AF_INET, socket.SOCK_DGRAM)[0][4][0]
    return addr, time.perf_counter() - t0


async def measure(host, mode):
    rows, edges, early, tickets = [], {}, 0, []

    def config(resume):
        cfg = QuicConfiguration(is_client=True, alpn_protocols=H3_ALPN, server_name=host)
        if resume and tickets:
            cfg.session_ticket = tickets[-1]
        return cfg

    def record(row, edge):
        rows.append(row)
        edges[edge] = edges.get(edge, 0) + 1

    if mode == "reused":
        addr, _ = resolve(host)
        async with connect(addr, 443, configuration=config(False), create_protocol=Client) as c:
            await c.get(host)  # opens the connection; not counted
            for _ in range(N):
                await asyncio.sleep(GAP)
                sent, first, app, edge = await c.get(host)
                record({"dns": 0.0, "handshake": 0.0, "wait": first - sent, "total": first - sent, "app": app}, edge)
    else:
        if mode == "resumed":  # one connection first, only to get a session ticket
            addr, _ = resolve(host)
            async with connect(addr, 443, configuration=config(False), create_protocol=Client,
                               session_ticket_handler=tickets.append) as c:
                await c.get(host)
                await asyncio.sleep(0.2)  # the ticket arrives after the handshake
        for _ in range(N):
            await asyncio.sleep(GAP)
            addr, dns = resolve(host)
            t0 = time.perf_counter()
            async with connect(addr, 443, configuration=config(mode == "resumed"), create_protocol=Client,
                               session_ticket_handler=tickets.append,
                               wait_connected=mode != "resumed") as c:
                t1 = time.perf_counter()
                sent, first, app, edge = await c.get(host)
                if mode == "resumed":
                    accepted = bool(c._quic.tls.early_data_accepted)
                    early += accepted
                    row = {"dns": dns, "handshake": 0.0, "wait": first - t0, "total": dns + first - t0, "app": app,
                           "early": accepted}
                else:
                    row = {"dns": dns, "handshake": t1 - t0, "wait": first - sent, "total": dns + first - t0, "app": app}
                record(row, edge)
                if mode == "resumed":
                    await asyncio.sleep(0.2)  # let the next ticket arrive before closing
    stats = {k: {"p50": pct([r[k] * 1000 for r in rows], 50), "p99": pct([r[k] * 1000 for r in rows], 99),
                 "max": max(r[k] for r in rows) * 1000, "first": rows[0][k] * 1000} for k in STAGES}
    out = {"edges": edges, "stages": stats}
    if mode == "resumed":  # the two kinds of resumed request apart: sent as early data, or after the handshake
        out["early_data_accepted"] = early
        for name, kind in (("total_p50_early", True), ("total_p50_not_early", False)):
            totals = [r["total"] * 1000 for r in rows if r["early"] is kind]
            out[name] = pct(totals, 50) if totals else None
    return out


async def main(targets):
    out, failed = {}, 0
    print(f"HTTP/3, {N} requests per row, {GAP * 1000:.0f} ms apart (ms; p50 / p99)")
    print(f"{'path':<12}{'mode':<9}" + "".join(f"{k:>18}" for k in STAGES) + f"{'first total':>13}  edge")
    for target in targets:
        label, _, host = target.partition("=")
        for mode in MODES:
            key = f"{label}/h3/{mode}"
            try:
                m = await measure(host, mode)
            except (OSError, RuntimeError, ConnectionError, asyncio.TimeoutError) as e:
                failed += 1
                out[key] = {"error": f"{type(e).__name__}: {e}"}
                print(f"{label:<12}{mode:<9}  FAILED: {out[key]['error']}")
                continue
            out[key] = m
            s = m["stages"]
            cells = "".join(f"{s[k]['p50']:9.2f} /{s[k]['p99']:7.2f}" for k in STAGES)
            edges = ", ".join(f"{e} x{c}" for e, c in sorted(m["edges"].items()))
            note = ""
            if mode == "resumed":
                p50 = [f"{v:.2f}" if v is not None else "-" for v in (m["total_p50_early"], m["total_p50_not_early"])]
                note = (f"; early data accepted {m['early_data_accepted']} of {N}, "
                        f"total p50 with it {p50[0]}, without {p50[1]}")
            print(f"{label:<12}{mode:<9}{cells}{s['total']['first']:13.2f}  {edges}{note}")
    if os.environ.get("JSON"):
        with open(os.environ["JSON"], "w") as f:
            json.dump({"n": N, "gap_s": GAP, "rows": out}, f, indent=1)
    return failed


if __name__ == "__main__":
    if len(sys.argv) < 2 or any("=" not in a for a in sys.argv[1:]):
        sys.exit(__doc__)
    sys.exit(1 if asyncio.run(main(sys.argv[1:])) else 0)
