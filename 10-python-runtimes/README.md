# 10 - Faster Python without a rewrite

Article: (pending)

One Python job, made faster step by step, cheapest first: upgrade CPython, fix the hot loop, switch the runtime (PyPy, CPython's JIT, the free-threaded build), compile the module (mypyc, Cython), and move only the hot function to Rust (PyO3). Then the same steps on a small web API, and whether common packages even install on each runtime.

## The tests

**1. CPU job** (`cpu_test.py`, `run_cpu.sh`): price 100,000 typical orders (1 to 5 lines, 3 on average, GBP in integer pence): the nearest of 50 stores by haversine distance, a 10% promo, a delivery fee by distance band, 20% VAT. Inputs come from a small fixed generator (`orders.py`), so every runtime and Rust see identical orders; every variant must return the same results (a checksum over all 100,000 totals). One cold run, then 5 warm runs; the median is reported.

| Variant | What changes |
| --- | --- |
| `naive` | the job as usually first written (`pricing_naive.py`) |
| `fast` | the hot loop fixed, still plain Python with type hints (`pricing_fast.py`): store maths done once, compare stores without the final sin/asin, locals |
| `mypyc` | `pricing_fast.py` compiled by mypyc, unchanged (CPython only) |
| `cython` | `pricing_fast.py` compiled by Cython, unchanged (pure Python mode) |
| `cythontyped` | the fixed loop with Cython's own types (`pricing_cy.py`: C doubles, libc `sin`/`cos`, store data in C arrays); added 2026-12-08, run with `run_cython_typed.sh` (Follow-up 4) |
| `numpy` | the fixed loop's arithmetic as numpy array operations (`pricing_numpy.py`); the orders are still read from the list of dicts inside the timing; CPython only; added 2026-12-08 (Follow-up 4) |
| `rust` | the naive logic in Rust (`rust_pricing/`, PyO3), called from the same Python with the same list of dicts; the timing includes reading the Python objects |

Runtimes: CPython 3.12, CPython 3.14 (JIT off, and on with `PYTHON_JIT=1`), PyPy 3.11, CPython 3.14 free-threaded (`3.14t`, no GIL). Threads: the same job split across 1, 2 (and 4 on the laptop) threads on 3.14 and 3.14t.

**2. Web API** (`api_server.py`, `api_test.py`, `run_api.sh`): one `POST /price` endpoint on the standard library's threaded HTTP server (so it runs on every runtime), with a simulated 5 ms database call per request (`time.sleep`, `WAIT_MS`). Open-loop load at 100, 500 and 1,000 requests a second, a new connection per request, 5 s warm-up then 20 s measured; latency counts from each request's scheduled send time. The client runs on CPython 3.12 on the same machine. Also: stdlib `json` against `orjson` (a JSON library written in Rust).

**3. Compatibility** (`compat.sh`): does each of 8 common packages install from a prebuilt wheel (`--only-binary`, as on a server without build tools) and import, on each runtime.

## Run it

```bash
./build.sh                                   # needs uv and cargo; one venv per runtime, builds mypyc, Cython, Rust
OUT=cpu.json ./run_cpu.sh                    # CPU matrix
OUT=api.json ./run_api.sh                    # API matrix (about 9 min)
./compat.sh                                  # wheel table
python3 show.py cpu.json                     # print CPU results
```

On a VM: `./run-on-vm.sh` (installs uv, Rust and the runtimes, builds, runs everything twice).

## Laptop preview (2026-12-01, not the reference)

MacBook, Apple M4 Pro (arm64), macOS. Not published: the reference run is on EC2 (below). Raw: `cpu-mac-m4pro.json`, `api-mac-m4pro.json`, `compat-mac.json`.

CPU job, median of 5 warm runs, all checksums equal:

| Runtime | naive | fast | mypyc | Cython | Rust |
| --- | --- | --- | --- | --- | --- |
| CPython 3.12 | 1.27 s | 0.68 s | 0.40 s | 0.61 s | 0.075 s |
| CPython 3.14 | 1.42 s | 0.77 s | 0.45 s | 0.70 s | 0.076 s |
| CPython 3.14 + JIT | 1.30 s | 0.78 s | | | |
| CPython 3.14t (no GIL) | 1.52 s | 0.81 s | | | 0.072 s |
| PyPy 3.11 | 0.19 s | 0.065 s | | | 0.44 s (722 MB) |

Threads (`fast`): 3.14 with the GIL 0.77 / 1.08 / 0.76 s on 1 / 2 / 4 threads; 3.14t 0.78 / 0.41 / 0.33 s. Rust on 3.14t: 0.072 / 0.042 / 0.024 s.

On EC2 (x86) 3.14 and 3.12 are within a few percent, so the laptop's 3.14 gap is the arm64 build, not the version.

API: every runtime gave p50 about 6.4 ms and p95 about 7.1 ms at 1,000 requests a second (5 ms of it is the simulated database call); orjson changed nothing at this payload size. Server CPU at 1,000 requests a second: CPython 3.12 and 3.14 26%, PyPy 15%, 3.14t 68%. The laptop has 14 cores, so nothing saturated; EC2 has 2.

Compatibility (macOS arm64 wheels): all 8 install on 3.12 and 3.14; 3.14t lacks orjson and psycopg-binary; PyPy installs only pydantic (numpy, pandas, orjson, uvloop, cryptography, lxml have no PyPy wheel; psycopg installs without its binary part and fails to import).

## Results (EC2, 2026-12-02)

AWS EC2 t3.small (unlimited credits on), eu-central-1, Intel Xeon Platinum 8259CL @ 2.50GHz, 2 vCPU = 1 physical core with 2 hyperthreads (`lscpu`: 1 core, 2 threads per core), 2 GB, Ubuntu 26.04.1 LTS. CPython 3.12.13, 3.14.5 and 3.14.5t (uv's python-build-standalone builds), PyPy 3.11.17 (PyPy 8.0.1), rustc 1.100.1, PyO3 0.30.1, mypy 2.4.1, Cython 3.3.2, orjson 3.13.0, uv 0.13.12. Raw log: [results-ec2-t3small-2026-12-02.txt](results-ec2-t3small-2026-12-02.txt) (the first API attempt in it ran 0 s because of a script bug, `SECONDS` is a bash built-in; fixed and re-run from the second "== api, run 1" line on). Results: `cpu-run1.json`, `cpu-run2.json`, `api-run1.json`, `api-run2.json`, `compat.json`.

### CPU job (median of 5 warm runs; range = run 1 and run 2; every result identical by checksum)

| Runtime | naive | fast (loop fixed) | mypyc | Cython | Rust |
| --- | --- | --- | --- | --- | --- |
| CPython 3.12 | 3.90 to 4.04 s | 2.04 to 2.05 s | 1.15 to 1.17 s | 1.82 to 1.83 s | 0.25 to 0.27 s |
| CPython 3.14 | 4.06 to 4.09 s | 2.06 to 2.09 s | 1.26 to 1.27 s | 1.88 to 1.96 s | 0.26 s |
| CPython 3.14 + JIT | 3.61 to 3.66 s | 2.09 to 2.10 s | | | |
| CPython 3.14t (no GIL) | 4.41 to 4.45 s | 2.34 to 2.42 s | | | 0.26 to 0.27 s |
| PyPy 3.11 | 0.56 to 0.64 s | 0.20 to 0.21 s | | | 1.32 to 1.50 s |

Against CPython 3.12 naive (about 4.0 s): the loop fix 1.9x, the fixed file compiled with mypyc 3.4x and with Cython 2.2x (both include the loop fix; on top of it they add 1.8x and 1.1x), the 3.14 JIT 1.1x on naive and nothing on the fixed loop, Rust 15x, PyPy 6.6x on naive and 19x on the fixed loop. PyPy's first (cold) run of the fixed loop: 0.25 s. Runs agree within 5% except PyPy naive (14%), PyPy + Rust (14%) and Rust on 3.12 (7%): quote those as ranges.

Memory (peak RSS, includes the 100,000 orders): CPython 135 to 142 MB, 3.14t 157 MB, PyPy 314 to 325 MB, PyPy calling the Rust module 757 MB (PyPy emulates CPython's C API for extensions: slower and much bigger).

Threads (`fast`): 3.14 2.09 to 2.15 s on 1 thread, 2.11 to 2.13 s on 2 (the GIL). 3.14t 2.35 to 2.38 s on 1, 2.39 to 2.41 s on 2: no gain, because the 2 vCPUs are one physical core. Rust on 3.14t: 0.26 s on 1 and on 2 threads. (On the laptop, 14 cores, the same code on 3.14t ran 1.9x faster on 2 threads.)

### Follow-up: the loop fixed in Rust too (EC2, 2026-12-07)

The Rust function above is a direct port of `pricing_naive.py`, so comparing it with PyPy on the fixed loop is not like for like. `price_all_fast` in `rust_pricing/src/lib.rs` (variant `rustfast`) applies the same loop fix. Run with `./run_rust_fast.sh` on a second t3.small (eu-central-1, same CPU model, Ubuntu 26.04.1, same versions); raw log [results-ec2-t3small-rustfast-2026-12-07.txt](results-ec2-t3small-rustfast-2026-12-07.txt), results `cpu-rustfast-run1.json`, `cpu-rustfast-run2.json`. Run 1 / run 2, same checksum:

| Runtime | naive | fast | Rust | Rust, loop fixed |
| --- | --- | --- | --- | --- |
| CPython 3.12 | 3.83 / 3.86 s | 2.02 / 2.04 s | 0.27 / 0.26 s | 0.168 / 0.169 s |
| PyPy 3.11 | 0.54 / 0.55 s | 0.20 / 0.20 s | 1.31 / 1.48 s | 1.39 / 1.39 s |

Rust with the loop fixed is 23x against this run's naive and about 1.2x faster than PyPy on the fixed loop. The fix gains less in Rust (1.6x) than in Python (1.9x) because reading the Python dicts is most of what is left.

### Follow-up 2: the whole job in Rust, no Python (EC2, 2026-12-07)

Both Rust rows above are one function called from CPython (PyO3): the timing includes reading 100,000 Python dicts and building the Python result list. `rust_pure/` is the same job as a standalone Rust program with no dependencies: the same order generator (same LCG, same numbers) fills Rust structs, and only the pricing is timed, as in `cpu_test.py`. `pure_test.py` runs it and hashes its results; the checksum is the same as every Python variant. Run with `./run_rust_pure.sh` on a third t3.small (eu-central-1, same CPU model, Ubuntu 26.04.1, rustc 1.100.1); raw log [results-ec2-t3small-rustpure-2026-12-07.txt](results-ec2-t3small-rustpure-2026-12-07.txt), results `cpu-rustpure-run1.json`, `cpu-rustpure-run2.json`. Run 1 / run 2:

| Variant | Time | Against this run's start |
| --- | --- | --- |
| CPython 3.12, naive (the start) | 4.08 / 3.86 s | 1x |
| PyPy 3.11, loop fixed | 0.200 / 0.207 s | 20x |
| Rust function from CPython, loop fixed | 0.180 / 0.168 s | 23x |
| Rust program, direct port | 0.165 / 0.163 s | 24x |
| Rust program, loop fixed | 0.075 / 0.074 s | 53x |

The standalone program with the loop fixed is 2.3x faster than the same Rust called from Python and 2.7x faster than PyPy on the fixed loop. About 0.10 s of the Rust function's 0.17 s is the Python boundary (reading the dicts, building the result list), not the pricing. PyPy on the fixed loop is 20x in this run and 19x in the two earlier ones.

### Web API (5 ms simulated database call; run 1 / run 2)

| Runtime | p50 at 100 / 500 / 1,000 req/s | Server CPU at 100 / 500 / 1,000 | Errors at 1,000 |
| --- | --- | --- | --- |
| CPython 3.12 | 7.1 / 6.6-6.7 / 6.6 ms | 15 / 35 / 60% | 0 |
| CPython 3.14 | 7.2 / 6.6-6.8 / 6.8-7.2 ms | 10-15 / 35-40 / 70-75% | 0 |
| CPython 3.14 + JIT | 7.1 / 6.7-6.9 / 6.7-6.8 ms | 10 / 45 / 65-70% | 0 |
| PyPy 3.11 | 7.9 / 6.6-6.8 / 6.5 ms | 15-20 / 25-30 / 35-40% | 0 |
| CPython 3.14t | 7.4-7.5 / 7.2 / **1,025-1,121 ms** | 30 / 85 / **150%** | **1,616 / 1,949 of 20,000** |
| CPython 3.12 + orjson | 6.9-7.0 / 6.6 / 6.7 ms | 10 / 30 / 60-65% | 0 |
| CPython 3.14 + orjson | 7.0 / 6.7-6.8 / 6.7 ms | 10 / 40 / 60-65% | 0 |

p95 and p99 are in the JSON files but not compared: on this burstable instance, single 20 s windows spiked to 20 to 780 ms at random, on every runtime (3.12 + orjson at 1,000 req/s: 8.7 ms in run 1, 81 ms in run 2), while the medians agreed. The 3.14t collapse repeated in both runs with errors and both hyperthreads full; the load client stayed on time (send lag p95 7 to 8 ms), so the server caused it.

### Follow-up 3: the API as a Rust program (EC2, 2026-12-07)

`rust_pure/src/bin/pricing_api.rs` is `api_server.py` in Rust, built the same way: standard library only, a thread per connection, a blocking 5 ms sleep as the database call, the connection closed after each response (Rust's standard library has no JSON, so the file holds a small parser). Its responses are byte-identical to the Python server's (checked on 300 orders). `api_test.py <program> --binary` drives it with the same load client. Run with `./run_rust_api.sh` on a fourth t3.small (eu-central-1, same CPU model, Ubuntu 26.04.1), next to CPython 3.12 and 3.14t in the same run; raw log [results-ec2-t3small-rustapi-2026-12-07.txt](results-ec2-t3small-rustapi-2026-12-07.txt), results `api-rust-run1.json`, `api-rust-run2.json`. Run 1 / run 2:

| Server | p50 at 100 / 500 / 1,000 req/s | Server CPU at 100 / 500 / 1,000 | Errors at 1,000 |
| --- | --- | --- | --- |
| CPython 3.12 | 6.7-6.8 / 6.4 / 6.5 ms | 10 / 30 / 55% | 0 |
| CPython 3.14t | 6.9-7.1 / 6.9-7.0 / **122-160 ms** | 15-20 / 70-75 / **145-150%** | 0 |
| Rust | 6.4-6.6 / 6.1-6.2 / 6.2-6.3 ms | under 5 / 10 / 20% | 0 |

- Rust answers in 6.2 to 6.3 ms at 1,000 requests a second against 6.5 ms for CPython 3.12: 5 ms of both is the wait. It needs about a third of the CPU (20% against 55%). Server CPU is read from `ps` in whole seconds over 20 s, so it moves in 5% steps.
- **The free-threaded failures did not repeat.** On 2026-12-02 the 3.14t server failed 1,616 and 1,949 of 20,000 requests at 1,000 requests a second with a median above one second. On this server (same instance type, same versions) no request failed in either run; the median was 122 to 160 ms, about 20 times the normal 6.5 ms, with the same 145 to 150% CPU. Both servers show the build cannot keep up at this load on one physical core; how badly it fails differs between instances. Published text says "could not keep up" and gives both results.

### Follow-up 4: Cython with its own types, and numpy (EC2, 2026-12-09)

The Cython row above compiles `pricing_fast.py` unchanged, which is not how Cython's docs say to use it. `pricing_cy.py` (variant `cythontyped`) is the same fixed loop with Cython's own types: C doubles, libc `sin`/`cos`, the store data in C arrays, the orders still Python dicts (as for the Rust function). `pricing_numpy.py` (variant `numpy`) is the fixed loop's arithmetic as numpy array operations, the orders read from the same list of dicts inside the timing. Run with `./run_cython_typed.sh` on a fifth t3.small (eu-central-1, same CPU model, Ubuntu 26.04.1, CPython 3.12.13, PyPy 3.11.17, Cython 3.3.2, numpy 2.5.5, rustc 1.100.1), next to the rows they are compared with; raw log [results-ec2-t3small-cython-2026-12-09.txt](results-ec2-t3small-cython-2026-12-09.txt), results `cpu-cython-run1.json`, `cpu-cython-run2.json`. Same checksum on every row. Median of 5 warm runs, run 1 / run 2:

| Variant | Time | Against run 1's naive | Peak memory |
| --- | --- | --- | --- |
| CPython 3.12, naive (the start) | 3.89 / 4.04 s | 1x | 136 MB |
| CPython 3.12, fast (loop fixed) | 2.03 / 2.65 s | 1.9x | 136 MB |
| Cython, `pricing_fast.py` unchanged | 1.84 / 1.83 s | 2.1x | 136 MB |
| mypyc | 1.17 / 1.17 s | 3.3x | 136 MB |
| numpy | 0.359 / 0.366 s | 11x | 182 MB |
| PyPy 3.11, loop fixed | 0.207 / 0.206 s | 19x | 327 MB |
| Rust function from CPython, loop fixed | 0.172 / 0.175 s | 23x | 138 MB |
| **Cython with its own types** | **0.138 / 0.141 s** | **28x** | 136 MB |

- Typed Cython is the fastest variant called from Python in this lab: 1.25x faster than the Rust function (same loop fix, same dicts read inside the timing) and 1.5x faster than PyPy on the fixed loop. The standalone Rust program (Follow-up 2, 0.075 s) is still 1.8x faster, as it reads no Python objects.
- numpy is 5.6x faster than the fixed loop but slower than typed Cython, Rust and PyPy here: with 50 stores per order the arrays are small, and turning the dicts into arrays stays inside the timing. It uses about 46 MB more memory. No PyPy wheel (Compatibility).
- Run 2's CPython fast median (2.65 s) has one slow sample (max 4.38 s); its run 1 (2.03 s) matches the three earlier servers (2.02 to 2.05 s), so quote 2.0 s. All other rows agree within 4% between runs.

### Compatibility (Linux x86-64 wheels, `--only-binary`)

All 8 packages install and import on CPython 3.12 and 3.14. 3.14t: no wheel for orjson 3.13.0 (its build says it does not support free-threaded Python) and psycopg-binary 3.3.9. PyPy 3.11: only pydantic 2.14.4; numpy 2.5.5, pandas 3.1.2, orjson 3.13.0, uvloop 0.23.0, cryptography 50.0.2 and lxml 6.2.1 have no PyPy wheel, and psycopg installs without its binary part and fails to import. Same on the laptop (macOS arm64).
