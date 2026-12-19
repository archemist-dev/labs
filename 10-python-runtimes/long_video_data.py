"""Write the scene data for the Python Runtimes long video (16:9) from the published result files.

Usage: python3 long_video_data.py ../shorts/src/long/10-python-runtimes/logs.json
Every bar is the average of the two EC2 runs of its own server, and its multiple is against the start (CPython
3.12, as first written) of the same two runs, as in diagrams.py. Every number the script speaks about the
pricing job is asserted here, so the video never shows or says a number the lab didn't measure.
Standard library only.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))


def rows(name):
    return [json.loads(line) for line in (HERE / name).read_text().splitlines() if line.strip()]


def pick(run, runtime, variant, jit=None, threads=1):
    """The first matching row of a run file (the later rows of cpu-run*.json are the thread tests)."""
    for r in run:
        if r["runtime"] == runtime and r["variant"] == variant and r["threads"] == threads and (jit is None or bool(r.get("jit")) == jit):
            return r
    raise KeyError((runtime, variant, jit))


class Server:
    """Two runs on one server, and their start."""

    def __init__(self, pattern):
        self.runs = [rows(pattern.format(i)) for i in (1, 2)]
        self.start = self.avg("cpython3.12", "naive")

    def both(self, runtime, variant, jit=None, key="median_s"):
        return [pick(run, runtime, variant, jit)[key] for run in self.runs]

    def avg(self, runtime, variant, jit=None, key="median_s"):
        v = self.both(runtime, variant, jit, key)
        return sum(v) / len(v)

    def bar(self, label, runtime, variant, jit=None, note="", run1=False):
        """`run1`: the multiple is run 1's time against run 1's start, the way the README's Follow-up 4 table
        gives it (28x and 11x), not the two runs' averages (28.5 would round to 29)."""
        s = self.avg(runtime, variant, jit)
        x = self.both("cpython3.12", "naive")[0] / self.both(runtime, variant, jit)[0] if run1 else self.start / s
        return {"label": label, "note": note, "s": round(s, 3), "x": round(x, 2)}


MAIN = Server("cpu-run{}.json")  # 2026-12-02
FAST = Server("cpu-rustfast-run{}.json")  # 2026-12-07, the Rust function with the loop fix
PURE = Server("cpu-rustpure-run{}.json")  # 2026-12-07, the Rust program
CY = Server("cpu-cython-run{}.json")  # 2026-12-09, Cython with its types, numpy

bars = {
    "start": MAIN.bar("CPython 3.12", "cpython3.12", "naive", note="the start"),
    "py314": MAIN.bar("CPython 3.14", "cpython3.14", "naive", jit=False),
    "jit": MAIN.bar("3.14 + JIT", "cpython3.14", "naive", jit=True),
    "pypy": MAIN.bar("PyPy", "pypy3.11", "naive"),
    "fixed": MAIN.bar("loop fixed", "cpython3.12", "fast"),
    "jit_fixed": MAIN.bar("3.14 + JIT, loop fixed", "cpython3.14", "fast", jit=True),
    "mypyc": MAIN.bar("mypyc", "cpython3.12", "mypyc", note="type hints"),
    "cython": MAIN.bar("Cython", "cpython3.12", "cython", note="file as it was"),
    "cython_typed": CY.bar("Cython", "cpython3.12", "cythontyped", note="with its types", run1=True),
    "numpy": CY.bar("numpy", "cpython3.12", "numpy", run1=True),
    "pypy_fixed": FAST.bar("PyPy", "pypy3.11", "fast", note="loop fixed"),  # the follow-up run, as in diagrams.py
    "rust_port": MAIN.bar("one function in Rust", "cpython3.12", "rust", note="direct port"),
    "rust_fn": FAST.bar("one function in Rust", "cpython3.12", "rustfast", note="loop fixed"),
    "rust_on_pypy": FAST.bar("Rust module on PyPy", "pypy3.11", "rustfast"),
    "rust_program_port": PURE.bar("Rust program", "rust-pure", "naive", note="first version of the loop"),
    "rust_program": PURE.bar("everything in Rust", "rust-pure", "fast"),
}
B = bars

# ---- the hook: "23 times faster", "19 times faster", "A full rewrite reached 53" ----
assert round(B["rust_fn"]["x"]) == 23, B["rust_fn"]
assert round(B["pypy_fixed"]["x"]) == 19, B["pypy_fixed"]
assert round(B["rust_program"]["x"]) == 53, B["rust_program"]
# ---- scene 3: "it took 4 seconds" (every server's start) ----
for srv in (MAIN, FAST, PURE, CY):
    assert all(3.8 < v < 4.1 for v in srv.both("cpython3.12", "naive")), srv.both("cpython3.12", "naive")
# ---- scene 4: "4.1 seconds", "1.1 times faster", "0.6 seconds ... 6.6 times faster" ----
assert round(B["py314"]["s"], 1) == 4.1
assert round(B["jit"]["x"], 1) == 1.1
assert round(B["pypy"]["s"], 1) == 0.6 and round(B["pypy"]["x"], 1) == 6.6
# ---- scene 5: the loop fix and what compiles it ----
assert round(B["fixed"]["s"], 1) == 2.0 and round(B["fixed"]["x"], 1) == 1.9  # "2 seconds ... 1.9 times faster"
assert abs(B["jit_fixed"]["s"] - MAIN.avg("cpython3.14", "fast", jit=False)) < 0.05  # "the JIT added nothing on the fixed loop"
assert round(B["mypyc"]["s"], 1) == 1.2 and round(B["mypyc"]["x"], 1) == 3.4  # "1.2 seconds, 3.4 times"
assert round(B["cython"]["s"], 1) == 1.8  # "it reached 1.8 seconds"
assert all(round(v, 2) == 0.14 for v in CY.both("cpython3.12", "cythontyped"))  # "0.14 seconds"
assert 28.0 <= B["cython_typed"]["x"] < 28.5  # shown as 28x (run 1: 28.3; run 2: 28.7)  # "28 times faster than the start"
assert round(B["numpy"]["x"]) == 11 and round(B["numpy"]["s"], 2) == 0.36  # "11 times faster"
assert B["numpy"]["s"] > B["cython_typed"]["s"]  # "slower than the typed Cython"
assert round(B["pypy_fixed"]["s"], 2) == 0.20  # "0.2 seconds"; shown as 0.20 s
assert all(0.24 < v < 0.26 for v in MAIN.both("pypy3.11", "fast", key="first_s"))  # "the first run took 0.25 seconds"
# ---- scene 6: one function in Rust; the three compared bars come from one run (2026-12-09) ----
assert round(B["rust_port"]["s"], 2) in (0.26, 0.27) and round(B["rust_port"]["x"]) == 15  # "0.26 seconds, 15 times"
assert all(round(v, 2) == 0.17 for v in FAST.both("cpython3.12", "rustfast"))  # "0.17 seconds"
same_run = {k: CY.avg(rt, v) for k, rt, v in (("pypy", "pypy3.11", "fast"), ("rust", "cpython3.12", "rustfast"), ("cython", "cpython3.12", "cythontyped"))}
assert same_run["cython"] < same_run["rust"] < same_run["pypy"]  # "the typed Cython is ahead of the Rust function"
assert 1.15 < same_run["pypy"] / same_run["rust"] < 1.25  # "PyPy ... about 20 percent behind"
assert 1.3 < B["rust_on_pypy"]["s"] < 1.5  # "1.4 seconds"
# ---- scene 7: everything in Rust ----
assert round(B["rust_program"]["s"], 2) in (0.07, 0.08)  # "0.07 seconds" (0.075 and 0.074)
assert round(PURE.avg("cpython3.12", "rustfast") / B["rust_program"]["s"], 1) in (2.3, 2.4)  # "2.3 times faster than the same Rust code called from Python"
assert round(B["cython_typed"]["s"] / B["rust_program"]["s"], 1) in (1.8, 1.9)  # "about 1.8 times faster than the typed Cython" (another server)
assert round(B["rust_program_port"]["s"], 2) == 0.16 and round(B["rust_program_port"]["x"]) == 24  # "0.16 seconds ... 24 times"

# ---- the map of scene 5: the real stores and the first order of the lab's generator ----
from math import cos, radians  # noqa: E402

from orders import make_orders, make_stores  # noqa: E402
from pricing_fast import price_all  # noqa: E402

from orders import STORE_LAT, STORE_LON  # noqa: E402

stores = make_stores()
KM_LAT = 111.19  # km per degree of latitude; the picture only needs the shape
KM_LON = KM_LAT * cos(radians(STORE_LAT))
km = lambda lat, lon: (round((lon - STORE_LON) * KM_LON, 2), round((lat - STORE_LAT) * KM_LAT, 2))
pins = [{"id": sid, "x": km(lat, lon)[0], "y": km(lat, lon)[1]} for sid, lat, lon in stores]
# the order on the map: the first of the lab's orders whose nearest store is 2 to 3 km away, so the one full
# line is long enough to see
for order in make_orders(200):
    best = price_all([order], stores)[0][2]
    ox, oy = km(order["lat"], order["lon"])
    bx, by = next((p["x"], p["y"]) for p in pins if p["id"] == best)
    if 2.0 < ((ox - bx) ** 2 + (oy - by) ** 2) ** 0.5 < 3.0 and abs(ox) < 4 and abs(oy) < 4:
        break
else:
    raise SystemExit("no order fits the map")

# ---- the order ticket of scene 3: the same order, priced the way the job prices it ----
from pricing_fast import delivery_fee, _haversine_km  # noqa: E402

slat, slon = next((lat, lon) for sid, lat, lon in stores if sid == best)
dist_km = _haversine_km(slat, slon, order["lat"], order["lon"])
subtotal = sum(i["unit_pence"] * i["qty"] for i in order["items"])
discount = subtotal * 10 // 100 if order["promo"] == "WELCOME10" else 0
fee = 0 if order["promo"] == "FREEDEL" else delivery_fee(dist_km)
total = subtotal - discount + fee
ticket = {"items": [{"sku": i["sku"], "qty": i["qty"], "pence": i["unit_pence"]} for i in order["items"]], "promo": order["promo"],
          "subtotal": subtotal, "discount": discount, "fee": fee, "km": round(dist_km, 1), "total": total, "vat": total * 20 // 120}
assert price_all([order], stores)[0][:2] == (ticket["total"], ticket["vat"])

# ---- scenes 8 and 9: the API test (run 1 / run 2 of each server) ----
API = [rows(f"api-run{i}.json") for i in (1, 2)]  # 2026-12-02
RAPI = [rows(f"api-rust-run{i}.json") for i in (1, 2)]  # 2026-12-07, with the Rust API


def api(runs, runtime, rps, key, jit=False, lib="json"):
    return [next(r[key] for r in run if r["runtime"] == runtime and r["rps"] == rps and bool(r["jit"]) == jit and r["json"] == lib) for run in runs]


PY_ROWS = [("CPython 3.12", "cpython3.12", False, "json"), ("CPython 3.14", "cpython3.14", False, "json"),
           ("3.14 + JIT", "cpython3.14", True, "json"), ("PyPy", "pypy3.11", True, "json"), ("3.12 + orjson", "cpython3.12", False, "orjson")]
api_rows = []
for label, rt, jit, lib in PY_ROWS:
    p50 = api(API, rt, 1000, "p50_ms", jit, lib)
    assert all(6.45 <= v <= 7.25 for v in p50), (label, p50)  # "6.5 to 7.2 milliseconds on every Python runtime"
    api_rows.append({"label": label, "p50": round(sum(p50) / 2, 1), "cpu": api(API, rt, 1000, "server_cpu_pct", jit, lib)})
rust_p50, py_same = api(RAPI, "rust", 1000, "p50_ms"), api(RAPI, "cpython3.12", 1000, "p50_ms")
assert all(round(v, 1) in (6.2, 6.3) for v in rust_p50) and all(round(v, 1) == 6.5 for v in py_same)  # "6.3 ... 6.5"
assert all(0.15 < b - a < 0.25 for a, b in zip(rust_p50, py_same))  # "saved 0.2 milliseconds per request"
cpu312 = api(API, "cpython3.12", 1000, "server_cpu_pct") + api(RAPI, "cpython3.12", 1000, "server_cpu_pct")
assert min(cpu312) == 55 and max(cpu312) == 60, cpu312  # "55 to 60 percent"
cpu_pypy, cpu_rust = api(API, "pypy3.11", 1000, "server_cpu_pct", True), api(RAPI, "rust", 1000, "server_cpu_pct")
assert sorted(cpu_pypy) == [35, 40] and set(cpu_rust) == {20}, (cpu_pypy, cpu_rust)  # "35 to 40, and Rust 20"
assert all(abs(a - b) < 0.2 for a, b in zip(api(API, "cpython3.12", 1000, "p50_ms", lib="orjson"), api(API, "cpython3.12", 1000, "p50_ms")))  # orjson: 6.7 against 6.6 ms, "nothing changed"
# no GIL
nogil = {str(rps): {"t": api(API, "cpython3.14t", rps, "server_cpu_pct") + api(RAPI, "cpython3.14t", rps, "server_cpu_pct"),
                    "py": api(API, "cpython3.12", rps, "server_cpu_pct") + api(RAPI, "cpython3.12", rps, "server_cpu_pct")} for rps in (100, 500, 1000)}
assert all(1.9 <= t / p for t, p in zip(nogil["500"]["t"], nogil["500"]["py"]))  # "about twice the CPU for the same work"
errs = api(API, "cpython3.14t", 1000, "errors")
assert errs == [1616, 1949] and all(8 <= 100 * e / 20000 <= 10 for e in errs)  # "8 to 10 percent of the requests failed"
assert api(RAPI, "cpython3.14t", 1000, "errors") == [0, 0]  # "On a second server ... none failed"
t_p50 = api(RAPI, "cpython3.14t", 1000, "p50_ms")
assert sorted(round(v / 1000, 2) for v in t_p50) == [0.12, 0.16], t_p50  # "0.12 to 0.16 seconds"
one_t = [pick(run, "cpython3.14t", "fast")["median_s"] / pick(run, "cpython3.14", "fast", False)["median_s"] for run in MAIN.runs]
assert all(1.11 < v < 1.18 for v in one_t), one_t  # "12 to 17 percent slower than normal 3.14"

# ---- scene 10: packages and memory ----
compat = rows("compat.json")
RT = [("CPython 3.12", "3.12.13"), ("CPython 3.14", "3.14.5"), ("no GIL", "3.14.5t"), ("PyPy", "pypy3.11")]
names = [r["package"].split("==")[0].split("[")[0] for r in compat if r["runtime"] == "3.12.13"]
grid = [{"label": label, "ok": [next(r["result"] == "ok" for r in compat if r["runtime"] == rt and r["package"].split("==")[0].split("[")[0] == n) for n in names]} for label, rt in RT]
assert [sum(g["ok"]) for g in grid] == [8, 8, 6, 1], [sum(g["ok"]) for g in grid]  # "all eight ... six ... one"
mem_c, mem_p = MAIN.avg("cpython3.12", "fast", key="peak_rss_mb"), MAIN.avg("pypy3.11", "fast", key="peak_rss_mb")
assert mem_p / mem_c > 2  # "more than twice the memory"

out = {
    "ticket": ticket,
    "api": {"rows": api_rows, "rust_p50": round(sum(rust_p50) / 2, 1), "py_same_run_p50": round(sum(py_same) / 2, 1), "cpu312": [min(cpu312), max(cpu312)],
            "cpu_pypy": sorted(cpu_pypy), "cpu_rust": cpu_rust[0], "nogil": nogil, "nogil_failed_pct": [round(100 * e / 20000) for e in errs],
            "nogil_p50_s": sorted(round(v / 1000, 2) for v in t_p50)},
    "packages": {"names": names, "grid": grid}, "memory_mb": {"cpython": round(mem_c), "pypy": round(mem_p)},
    "bars": bars,
    "same_run": {k: round(v, 3) for k, v in same_run.items()},
    "start_s": round(MAIN.start, 2),
    "pypy_first_s": round(sum(MAIN.both("pypy3.11", "fast", key="first_s")) / 2, 2),
    "orders": 100_000,
    "stores": pins,
    "nearest": best,
    "order_at": {"x": ox, "y": oy},
    "order": {"items": [{"sku": i["sku"], "qty": i["qty"], "pence": i["unit_pence"]} for i in order["items"]], "promo": order["promo"]},
}
Path(sys.argv[1]).parent.mkdir(parents=True, exist_ok=True)
Path(sys.argv[1]).write_text(json.dumps(out, indent=1) + "\n")
print("ok:", ", ".join(f"{k} {v['s']}s {v['x']}x" for k, v in bars.items()))
