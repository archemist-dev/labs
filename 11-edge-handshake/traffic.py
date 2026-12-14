"""Count the 502s a proxy returns when it reuses a connection the app has already closed, and at peak.

Usage: python3 traffic.py sweep HOST PORT
         One keep-alive connection to the proxy. A pair of requests: the first makes the proxy open (or
         reuse) its connection to the app, then a pause, then the second. The pause is swept in small
         steps around the app's keep-alive timeout, so some second requests arrive just as the app closes
         its side. Per method: how many second requests got which status, and at which pauses.
       python3 traffic.py peak HOST PORT
         CONNS clients in a closed loop for SECONDS, a new connection per request: far more than the
         app can take. Counts the statuses.
Both print how many requests the app itself counted (GET /count) next to what the client saw.
Environment, sweep: TIMEOUT_S (the app's keep-alive timeout, 5), SPAN_MS (sweep this far each side, 10),
STEP_MS (0.5), TRIALS (pairs per pause, 3), METHODS ("POST,GET").
Environment, peak: CONNS (3000), SECONDS (20), COUNT=0 (skip the app's count: it restarts from zero when the
app is killed during the run). Both: JSON (path to write the summary).
Plain HTTP. Standard library only (Python 3.12+).
"""
import asyncio
import http.client
import json
import os
import sys
import time

PATHS = {"POST": "/orders", "GET": "/order"}
BODY = b'{"items":[{"sku":"margherita-12","qty":1}]}'


def app_count(host, port):
    conn = http.client.HTTPConnection(host, port, timeout=30)
    conn.request("GET", "/count")
    r = conn.getresponse()
    body = r.read()
    conn.close()
    if r.status != 200:
        raise RuntimeError(f"GET /count returned {r.status}")
    return int(body)


def send(conn, method):
    """One request on the kept connection; the status, or 'closed' when the proxy dropped the client."""
    try:
        conn.request(method, PATHS[method], body=BODY if method == "POST" else None,
                     headers={"Content-Type": "application/json"} if method == "POST" else {})
        r = conn.getresponse()
        r.read()
        return r.status
    except (http.client.HTTPException, OSError):
        conn.close()
        return "closed"


def sweep(host, port):
    timeout = float(os.environ.get("TIMEOUT_S", 5))
    span = float(os.environ.get("SPAN_MS", 10))
    step = float(os.environ.get("STEP_MS", 0.5))
    trials = int(os.environ.get("TRIALS", 3))
    methods = os.environ.get("METHODS", "POST,GET").split(",")
    steps = round(span / step)
    pauses = [timeout + i * step / 1000 for i in range(-steps, steps + 1)]
    print(f"sweep: pauses {pauses[0]:.4f} to {pauses[-1]:.4f} s, step {step} ms, {trials} pairs per pause, "
          f"about {len(pauses) * trials * timeout * len(methods) / 60:.0f} min")
    out = {}
    for method in methods:
        before = app_count(host, port)
        conn = http.client.HTTPConnection(host, port, timeout=30)
        statuses, bad_pauses, first_failed = {}, [], 0
        for pause in pauses:
            for _ in range(trials):
                if send(conn, method) not in (200, 201):
                    first_failed += 1
                    continue
                done = time.perf_counter()
                time.sleep(max(0.0, pause - (time.perf_counter() - done)))
                status = send(conn, method)
                statuses[str(status)] = statuses.get(str(status), 0) + 1
                if status not in (200, 201):
                    bad_pauses.append(round(pause * 1000, 1))
        conn.close()
        seen = app_count(host, port) - before
        sent = sum(statuses.values()) * 2 + first_failed
        out[method] = {"second_requests": statuses, "failed_at_pause_ms": bad_pauses,
                       "first_requests_failed": first_failed, "sent": sent, "app_counted": seen}
        print(f"{method}: second requests by status {statuses}; first requests failed {first_failed}; "
              f"sent {sent}, app counted {seen}")
        if bad_pauses:
            print(f"  failed at pauses (ms): {bad_pauses}")
    return out


async def peak(host, port):
    conns = int(os.environ.get("CONNS", 3000))
    seconds = float(os.environ.get("SECONDS", 20))
    request = (f"POST /orders HTTP/1.1\r\nHost: {host}\r\nContent-Type: application/json\r\n"
               f"Content-Length: {len(BODY)}\r\nConnection: close\r\n\r\n").encode() + BODY
    statuses = {}
    stop = time.perf_counter() + seconds

    async def client():
        while time.perf_counter() < stop:
            try:
                reader, writer = await asyncio.wait_for(asyncio.open_connection(host, port), 30)
                writer.write(request)
                line = await asyncio.wait_for(reader.readline(), 120)
                await reader.read()
                writer.close()
                status = line.split()[1].decode() if line else "closed"
            except (OSError, asyncio.TimeoutError, IndexError) as e:
                status = type(e).__name__
            statuses[status] = statuses.get(status, 0) + 1

    count = os.environ.get("COUNT", "1") != "0"
    before = app_count(host, port) if count else 0
    await asyncio.gather(*(client() for _ in range(conns)))
    seen = app_count(host, port) - before if count else None
    sent = sum(statuses.values())
    print(f"peak: {conns} clients for {seconds:.0f} s; sent {sent}, by status {dict(sorted(statuses.items()))}; "
          f"app counted {seen if count else 'not read'}")
    return {"conns": conns, "seconds": seconds, "statuses": statuses, "sent": sent, "app_counted": seen}


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in ("sweep", "peak"):
        sys.exit(__doc__)
    mode, host, port = sys.argv[1], sys.argv[2], int(sys.argv[3])
    result = sweep(host, port) if mode == "sweep" else asyncio.run(peak(host, port))
    if os.environ.get("JSON"):
        with open(os.environ["JSON"], "w") as f:
            json.dump({mode: result}, f, indent=1)
