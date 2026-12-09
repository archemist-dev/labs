"""CPU job: price 100,000 orders (nearest of 50 stores, discount, delivery fee, VAT) on the current runtime.

Usage: python cpu_test.py <variant> [--threads N] [--orders N] [--repeats N] [--json out.json]
Variants: naive, fast, mypyc, cython, cythontyped (Cython with its own types), numpy, rust, rustfast (the loop
fixed in Rust too)  (mypyc/cython/cythontyped/numpy/rust need build.sh first)
Prints one JSON line: runtime, variant, threads, first run, median of the warm runs, checksum, peak RSS.
"""
import argparse
import hashlib
import importlib
import json
import os
import platform
import resource
import statistics
import sys
import time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))


def load_variant(name):
    if name in ("naive", "fast"):
        return importlib.import_module(f"pricing_{name}").price_all
    if name in ("mypyc", "cython"):
        sys.path.insert(0, os.path.join(HERE, "build", name, runtime_tag()))
        mod = importlib.import_module("pricing_fast")
        if not mod.__file__.endswith((".so", ".pyd")):
            sys.exit(f"{name}: compiled module not found, run build.sh (got {mod.__file__})")
        return mod.price_all
    if name == "cythontyped":  # pricing_cy.py: the fixed loop with Cython's own types
        sys.path.insert(0, os.path.join(HERE, "build", name, runtime_tag()))
        mod = importlib.import_module("pricing_cy")
        if not mod.__file__.endswith((".so", ".pyd")):
            sys.exit(f"{name}: compiled module not found, run build.sh (got {mod.__file__})")
        return mod.price_all
    if name == "numpy":
        return importlib.import_module("pricing_numpy").price_all
    if name == "rust":
        return importlib.import_module("pricing_rust").price_all
    if name == "rustfast":
        return importlib.import_module("pricing_rust").price_all_fast
    sys.exit(f"unknown variant {name}")


def runtime_tag():
    impl = platform.python_implementation().lower()
    ft = "t" if not getattr(sys, "_is_gil_enabled", lambda: True)() else ""
    return f"{impl}{sys.version_info[0]}.{sys.version_info[1]}{ft}"


def runtime_info():
    jit = getattr(sys, "_jit", None)
    return {
        "runtime": runtime_tag(),
        "version": sys.version.split()[0],
        "implementation": platform.python_implementation(),
        "jit": bool(jit and jit.is_enabled()) if platform.python_implementation() == "CPython" else platform.python_implementation() == "PyPy",
        "gil": getattr(sys, "_is_gil_enabled", lambda: True)(),
    }


def checksum(results):
    h = hashlib.sha256()
    for total, vat, store in results:
        h.update(f"{total},{vat},{store};".encode())
    return h.hexdigest()[:16]


def run_once(price_all, orders, stores, threads):
    t0 = time.perf_counter()
    if threads == 1:
        results = price_all(orders, stores)
    else:
        size = (len(orders) + threads - 1) // threads
        chunks = [orders[i:i + size] for i in range(0, len(orders), size)]
        with ThreadPoolExecutor(threads) as pool:
            parts = list(pool.map(lambda c: price_all(c, stores), chunks))
        results = [r for part in parts for r in part]
    return time.perf_counter() - t0, results


def peak_rss_mb():
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return round(rss / (1024 * 1024 if sys.platform == "darwin" else 1024), 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("variant")
    ap.add_argument("--threads", type=int, default=1)
    ap.add_argument("--orders", type=int, default=100_000)
    ap.add_argument("--repeats", type=int, default=5)
    ap.add_argument("--json")
    args = ap.parse_args()

    from orders import make_orders, make_stores

    price_all = load_variant(args.variant)
    stores = make_stores()
    orders = make_orders(args.orders)

    first, results = run_once(price_all, orders, stores, args.threads)
    expected = checksum(results)
    warm = []
    for _ in range(args.repeats):
        t, results = run_once(price_all, orders, stores, args.threads)
        if checksum(results) != expected:
            sys.exit("results changed between runs")
        warm.append(t)

    out = {
        **runtime_info(),
        "variant": args.variant,
        "threads": args.threads,
        "orders": args.orders,
        "first_s": round(first, 4),
        "median_s": round(statistics.median(warm), 4),
        "min_s": round(min(warm), 4),
        "max_s": round(max(warm), 4),
        "checksum": expected,
        "revenue_pence": sum(r[0] for r in results),
        "peak_rss_mb": peak_rss_mb(),
    }
    line = json.dumps(out)
    print(line)
    if args.json:
        with open(args.json, "a") as f:
            f.write(line + "\n")


if __name__ == "__main__":
    main()
