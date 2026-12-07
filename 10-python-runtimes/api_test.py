"""Web API test: start api_server.py on one runtime, send an open-loop load, report latency and server CPU.

Usage: python api_test.py <server python> [--json json|orjson] [--rps 100,500,1000] [--seconds 20] [--out api.json]
       python api_test.py rust_pure/target/release/pricing_api --binary   (the same API as a Rust program)
The load client runs on the interpreter that runs this script (CPython 3.12 in run_api.sh), the server on <server python>.
Open loop: requests go out on schedule whether or not earlier ones came back; latency counts from the scheduled
time, so queueing is not hidden. Each request is a new connection (the server closes it).
"""
import argparse
import asyncio
import json
import os
import subprocess
import sys
import time
import urllib.request

from orders import make_orders

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = 8090
TIMEOUT = 5.0


def pct(values, p):
    if not values:
        return None
    values = sorted(values)
    return round(values[min(len(values) - 1, int(p / 100 * len(values)))], 2)


def cpu_seconds(pid):
    """utime + stime of a process, from ps (works on Linux and macOS)."""
    out = subprocess.run(["ps", "-o", "time=", "-p", str(pid)], capture_output=True, text=True).stdout.strip()
    days, _, rest = out.rpartition("-")
    parts = [float(x) for x in rest.split(":")]
    while len(parts) < 3:
        parts.insert(0, 0.0)
    return (float(days) if days else 0) * 86400 + parts[0] * 3600 + parts[1] * 60 + parts[2]


async def one(body, scheduled, recs):
    rec = {"ok": False}
    lag = time.perf_counter() - scheduled
    try:
        async def go():
            r, w = await asyncio.open_connection("127.0.0.1", PORT)
            w.write(b"POST /price HTTP/1.1\r\nHost: lab\r\nContent-Type: application/json\r\nContent-Length: "
                    + str(len(body)).encode() + b"\r\n\r\n" + body)
            await w.drain()
            data = await r.read()
            w.close()
            return data
        data = await asyncio.wait_for(go(), TIMEOUT)
        rec["ok"] = data.startswith(b"HTTP/1.1 200") or data.startswith(b"HTTP/1.0 200")
    except (asyncio.TimeoutError, OSError):
        pass
    rec["ms"] = (time.perf_counter() - scheduled) * 1000
    rec["lag_ms"] = lag * 1000
    recs.append(rec)


async def load(bodies, rps, seconds):
    recs, tasks = [], []
    start = time.perf_counter() + 0.2
    n = int(rps * seconds)
    for k in range(n):
        at = start + k / rps
        delay = at - time.perf_counter()
        if delay > 0:
            await asyncio.sleep(delay)
        tasks.append(asyncio.create_task(one(bodies[k % len(bodies)], at, recs)))
    await asyncio.gather(*tasks)
    return recs


def wait_ready():
    for _ in range(100):
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{PORT}/", timeout=1).read()
            return
        except OSError:
            time.sleep(0.1)
    sys.exit("server did not start")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("server_python")
    ap.add_argument("--json", default="json")
    ap.add_argument("--rps", default="100,500,1000")
    ap.add_argument("--seconds", type=float, default=20)
    ap.add_argument("--warm", type=float, default=5)
    ap.add_argument("--wait-ms", default="5")
    ap.add_argument("--out")
    ap.add_argument("--binary", action="store_true", help="the first argument is a server program (the Rust API), not a Python")
    args = ap.parse_args()

    bodies = [json.dumps(o, separators=(",", ":")).encode() for o in make_orders(2000, seed=99)]
    env = {**os.environ, "PORT": str(PORT), "JSON": args.json, "WAIT_MS": args.wait_ms}
    info = ["rust", "False"] if args.binary else subprocess.run([args.server_python, "-c", "import sys,platform;g=getattr(sys,'_is_gil_enabled',lambda:True)();"
                           "j=getattr(sys,'_jit',None);"
                           "print(platform.python_implementation().lower()+'%d.%d'%sys.version_info[:2]+('' if g else 't'),"
                           "platform.python_implementation()=='PyPy' or bool(j and j.is_enabled()))"],
                          capture_output=True, text=True, env=env).stdout.split()
    command = [args.server_python] if args.binary else [args.server_python, os.path.join(HERE, "api_server.py")]
    server = subprocess.Popen(command, env=env, cwd=HERE)
    try:
        wait_ready()
        for rps in [int(x) for x in args.rps.split(",")]:
            asyncio.run(load(bodies, rps, args.warm))  # warm-up (PyPy's JIT), not measured
            c0 = cpu_seconds(server.pid)
            recs = asyncio.run(load(bodies, rps, args.seconds))
            cpu = (cpu_seconds(server.pid) - c0) / args.seconds * 100
            ok = [r["ms"] for r in recs if r["ok"]]
            row = {
                "runtime": info[0], "jit": info[1] == "True", "json": args.json, "wait_ms": float(args.wait_ms),
                "rps": rps, "requests": len(recs), "errors": len(recs) - len(ok),
                "p50_ms": pct(ok, 50), "p95_ms": pct(ok, 95), "p99_ms": pct(ok, 99),
                "server_cpu_pct": round(cpu), "client_lag_p95_ms": pct([r["lag_ms"] for r in recs], 95),
            }
            print(json.dumps(row), flush=True)
            if args.out:
                with open(args.out, "a") as f:
                    f.write(json.dumps(row) + "\n")
    finally:
        server.terminate()
        server.wait()


if __name__ == "__main__":
    main()
