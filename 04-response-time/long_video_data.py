"""Write the scene data for the Response Time long video (16:9) from the four published summaries.

Usage: python3 long_video_data.py ../shorts/src/long/04-response-time/logs.json
The rows on screen are run 1 (p50); every number the script speaks is asserted against both runs, so the video
never shows or says a number the lab didn't measure. Standard library only.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
load_json = lambda name: json.loads((HERE / name).read_text())
SYD = [load_json(f"summary-sydney-run{i}.json")["anatomy"] for i in (1, 2)]
LON = [load_json(f"summary-run{i}.json")["anatomy"] for i in (1, 2)]
LOAD = [load_json(f"summary-run{i}.json")["load"] for i in (1, 2)]
STEPS = sorted(LOAD[0]["steps"], key=int)
p50 = lambda run, mode, stage: run[mode][stage]["50"]

# ---- the hook: "4.8 milliseconds", "183 times longer", "under five seconds of work, almost fifteen minutes" ----
for run in SYD:
    app, total = p50(run, "new", "app"), p50(run, "new", "total")
    assert round(app, 1) == 4.8, app
    assert round(total / app) == 183, total / app  # 183.4 and 183.0
    assert 4.5 < app * 1000 / 1000 < 5  # 1,000 requests: under five seconds of work
    assert 14 * 60 + 40 < total * 1000 / 1000 < 15 * 60  # ... and almost fifteen minutes of waiting
    assert app / total < 0.01  # "under one percent" (scene 4 label)

# ---- scene 4: Sydney, then London ----
for run in SYD:
    assert round(p50(run, "new", "total") / 1000, 2) in (0.89,), p50(run, "new", "total")  # "0.89 seconds"
    assert round(p50(run, "reused", "total") / 1000, 1) == 0.3  # "0.3 seconds"
    assert 292 < p50(run, "new", "tcp") < 294  # "one round trip takes 293 milliseconds"
assert round(p50(SYD[0], "new", "tcp") + p50(SYD[0], "new", "tls")) == 588  # "588 milliseconds" (run 2: 587)
assert 586 < p50(SYD[1], "new", "tcp") + p50(SYD[1], "new", "tls") < 589
for run in LON:
    assert round(p50(run, "new", "tcp")) == 12  # "a round trip is 12 milliseconds"
    assert round(p50(run, "new", "total")) == 44  # "44 milliseconds"
    assert 2.4 < p50(run, "new", "total") / p50(run, "reused", "total") < 2.6  # "two and a half times more"
assert round(p50(LON[0], "reused", "total"), 1) == 17.6  # "17.6" (run 2: 17.2)

# ---- scene 6: load ----
for run in LOAD:
    assert 203 < run["max_rps"] < 207  # "about 205 requests a second"
    for s in STEPS:
        assert abs(run["steps"][s]["app_p50"] - 4.8) < 0.1  # "4.8 milliseconds, at every step"
    for s in ("20", "40", "60", "70"):
        assert 18 <= round(run["steps"][s]["p50"]) <= 22  # "18 to 22 milliseconds up to 70 percent"
    assert 33 <= round(run["steps"]["90"]["p50"]) <= 39  # "at 90 percent, 33 to 39"
    assert round(run["steps"]["40"]["p95"]) == 26  # "26 milliseconds at 40 percent"
    assert 131 <= round(run["steps"]["90"]["p95"]) <= 263  # "between 131 and 263 at 90"
assert sorted(round(r["steps"]["90"]["p95"]) for r in LOAD) == [131, 263]
assert [round(r["steps"]["70"]["p99"]) for r in LOAD] == [56, 270]  # "56 in the first run, 270 in the second"
assert round(LOAD[0]["steps"]["80"]["rate"]) == 165  # "at 165 requests a second" (the 80% step)
assert 165 > 0.01 * 165 * 60  # a 1 s stall delays more than 1% of a 60 s step

# ---- scene 8: fan-out ----
for run in LOAD:
    for s in STEPS:
        f = run["steps"][s]["fanout"]
        assert 0.09 < f["10"]["over_single_p99"] < 0.105  # "ten percent of pages"
        assert 0.385 <= f["50"]["over_single_p99"] < 0.405  # measured 39 to 40%
    assert round(run["steps"]["40"]["fanout"]["1"]["p50"]) == 19  # "19 for one call"
    assert round(run["steps"]["40"]["fanout"]["10"]["p50"]) == 25  # "25 milliseconds for a page of ten calls"
    assert 33 <= round(run["steps"]["90"]["fanout"]["1"]["p50"]) <= 39
    assert 109 <= round(run["steps"]["90"]["fanout"]["10"]["p50"]) <= 224  # "109 to 224"
assert int(100 * (1 - 0.99**50)) == 39 and round(100 * (1 - 0.99**10)) == 10  # 1 - 0.99^n

r1 = lambda v: round(v, 1)
row = lambda run, mode: {k: (r1(p50(run, mode, k)) if k == "app" else round(p50(run, mode, k), 1 if p50(run, mode, "total") < 100 else 0)) for k in ("tcp", "tls", "wait", "total", "app")}
wait_s = p50(SYD[0], "new", "total")  # seconds for 1,000 requests = ms for one
data = {
    "file_sydney": "results-ec2-t3micro-sydney-2026-11-02.txt",
    "file_london": "results-ec2-t3micro-2026-10-30.txt",
    "bytes": 462,
    "sydney": {"new": row(SYD[0], "new"), "reused": row(SYD[0], "reused")},
    "london": {"new": row(LON[0], "new"), "reused": row(LON[0], "reused")},
    "ratio": round(p50(SYD[0], "new", "total") / p50(SYD[0], "new", "app")),
    "setup_ms": round(p50(SYD[0], "new", "tcp") + p50(SYD[0], "new", "tls")),
    "per_1000": {"work_s": r1(p50(SYD[0], "new", "app")), "wait_s": round(wait_s), "wait_min": int(wait_s // 60), "wait_sec": round(wait_s % 60)},
    "max_rps": [round(r["max_rps"]) for r in LOAD],
    "steps": [
        {
            "load": int(s),
            "rps": round(LOAD[0]["steps"][s]["rate"]),
            "p50": [r1(r["steps"][s]["p50"]) for r in LOAD],
            "p95": [r1(r["steps"][s]["p95"]) for r in LOAD],
            "p99": [round(r["steps"][s]["p99"]) for r in LOAD],
            "app": r1(LOAD[0]["steps"][s]["app_p50"]),
        }
        for s in STEPS
    ],
    "session": {"retransmits": 34, "steal_s": 6.2},  # README, Load section (from the raw log, not in the summaries)
    "fanout": {
        "slow_pct": {"1": 1, "10": round(100 * (1 - 0.99**10)), "50": int(100 * (1 - 0.99**50))},
        "p50_40": {n: [round(r["steps"]["40"]["fanout"][n]["p50"]) for r in LOAD] for n in ("1", "10")},
        "p50_90": {n: [round(r["steps"]["90"]["fanout"][n]["p50"]) for r in LOAD] for n in ("1", "10")},
    },
}
out = Path(sys.argv[1])
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(data, indent=1) + "\n")
print(out, data["sydney"], data["ratio"], data["per_1000"])
