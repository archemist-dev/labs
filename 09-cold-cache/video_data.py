"""Numbers for the week 8 Short "Who pays the refill", from the two ORM-build runs (summary-orm-run1/2.json).

Usage: python video_data.py ../shorts/src/shorts/09-cold-cache/data.json
Asserts that every number the narration speaks matches the published results (master note, Test section).
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
runs = [json.loads((HERE / f"summary-orm-run{r}.json").read_text()) for r in (1, 2)]


def strat(run, name):
    return next(s for s in run["strategies"] if s["strategy"] == name)


s = runs[0]["settings"]
delete = [strat(r, "delete") for r in runs]
sf = [strat(r, "single_flight") for r in runs]
pub = [strat(r, "publish") for r in runs]

data = {
    "rps": s["rps"],
    "pool": s["pool_max"],
    "items": s["items"],
    "build_ms": round(runs[0]["build_alone"]["build_ms_p50"]),
    "cache_ms": delete[0]["ms_before_first_edit"]["p50"],
    "rebuilds": [d["rebuilds"]["median"] for d in delete],
    "failed": sorted(d["failed"]["median"] for d in delete),
    "cold_s": sorted(d["cold_window_s"]["median"] for d in delete),
    "sf_waited": sorted(d["waited"]["median"] for d in sf),
    "pub_waited": max(d["waited"]["median"] for d in pub),
    "pub_stale_s": max(d["stale_window_s"]["median"] for d in pub),
    "pub_edit_ms": max(d["edit_ms"]["median"] for d in pub),
}

# spoken: "41 requests rebuild", "about 700 failed", "200 requests a second", "a third of a second",
# "all 20 connections", "nobody waits", "under half a second"
assert 41 in data["rebuilds"] and max(data["rebuilds"]) <= 42, data["rebuilds"]
assert data["failed"] == [685, 748], data["failed"]
assert data["rps"] == 200 and data["pool"] == 20
assert 280 <= data["build_ms"] <= 340, data["build_ms"]
assert data["pub_waited"] == 0
assert data["pub_stale_s"] < 0.5, data["pub_stale_s"]
assert data["cache_ms"] == 2.2

out = Path(sys.argv[1])
out.write_text(json.dumps(data, indent=2) + "\n")
print(json.dumps(data))
