"""Write the lab data for the Saga long video (nothing typed by hand).

Usage: python3 long_video_data.py ../shorts/src/long/07-saga/logs.json
Reads the "Totals for the year" table from the raw log (results-mac-2026-11-13.txt), checks it against summary.json,
asserts every number the script speaks (studio note "Saga - long video"), and writes the six rows as the log prints
them, the fault rates, and where the 2,182 that a retry can't fix come from (order rejected / process died), counted
with the same fault seeds simulate.py uses. Standard library only.
"""
import json
import random
import re
import sys
from pathlib import Path

import simulate as sim

HERE = Path(__file__).resolve().parent
LOG = "results-mac-2026-11-13.txt"
S = json.loads((HERE / "summary.json").read_text())
NAMES = list(sim.STRATEGIES)

lines = (HERE / LOG).read_text(encoding="utf-8").splitlines()
head = next(i for i, l in enumerate(lines) if l.startswith("Strategy"))
num = lambda x: int(x.replace(",", ""))
rows = []
for name, line in zip(NAMES, lines[head + 1:head + 1 + len(NAMES)]):
    assert line.startswith(name), (name, line)
    v = [num(x) for x in re.findall(r"[\d,]+", line[len(name):])]
    row = {"name": name, "missing": v[0], "dupes": v[1], "refunds": v[2], "missing_pounds": v[3], "dup_pounds": v[4], "failed_refund_tries": v[5], "line": line.rstrip()}
    s = S[name]  # the raw log and the published summary agree
    assert (row["missing"], row["dupes"], row["refunds"], row["failed_refund_tries"]) == (s["orphaned_charges"], s["duplicate_orders"], s["refunds"], s["failed_refund_attempts"]), name
    rows.append(row)
once, retry, keyed, mem, durable, first = rows

# the same faults simulate.run() gives every strategy: who was rejected, whose process died
rejected = crashed = both = 0
for day in range(sim.DAYS):
    faults = random.Random(f"faults-{day}")
    rej = {c for c in range(sim.ORDERS_PER_DAY) if faults.random() < sim.P_REJECT}
    cr = {c for c in range(sim.ORDERS_PER_DAY) if faults.random() < sim.P_CRASH}
    rejected, crashed, both = rejected + len(rej), crashed + len(cr), both + len(rej & cr)
checkouts = sim.ORDERS_PER_DAY * sim.DAYS

# what the script says
assert sim.ORDERS_PER_DAY == 1_000 and sim.DAYS == 365 and sim.BASKET_PENCE == 1947
assert (sim.P_TIMEOUT, sim.P_TIMEOUT_BUT_DONE, sim.P_REJECT, sim.P_CRASH, sim.P_REFUND_FAIL) == (0.01, 0.5, 0.005, 0.001, 0.02)
assert once["missing"] == 3997 and round(checkouts / once["missing"]) == 91 and round(once["missing"] / sim.DAYS) == 11
assert retry["missing"] == 2182 and retry["dupes"] == 1869 and 35_500 < retry["dup_pounds"] < 36_500, "about 36,000 pounds"
assert keyed["missing"] == 2182 and keyed["dupes"] == 0
assert crashed == mem["missing"] == 378, "the 378 are the checkouts where the process died"
assert rejected - both == mem["refunds"] == 1804 and 1750 < rejected - both < 1850, "about 1,800 times the order service said no"
assert (rejected - both) + crashed == keyed["missing"], "2,182 = rejected + process died"
assert durable["missing"] == 0 and durable["refunds"] == rejected == 1806 and durable["failed_refund_tries"] == 32
assert S[durable["name"]]["orders"] - S[mem["name"]]["orders"] == crashed - both, "a resumed saga creates the order; only 2 more refunds"
assert (first["missing"], first["dupes"], first["refunds"]) == (0, 0, 0)

out = {
    "file": LOG,
    "header": lines[head].rstrip(),
    "per_day": sim.ORDERS_PER_DAY, "days": sim.DAYS, "checkouts": checkouts, "basket_pence": sim.BASKET_PENCE,
    "rates": {"timeout_pct": sim.P_TIMEOUT * 100, "timeout_done_pct": sim.P_TIMEOUT_BUT_DONE * 100, "reject_pct": sim.P_REJECT * 100, "crash_pct": sim.P_CRASH * 100, "refund_fail_pct": sim.P_REFUND_FAIL * 100},
    "one_in": round(checkouts / once["missing"]), "a_day": round(once["missing"] / sim.DAYS),
    "left": {"rejected": rejected - both, "died": crashed},
    "rows": rows,
}
Path(sys.argv[1]).parent.mkdir(parents=True, exist_ok=True)
Path(sys.argv[1]).write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
print({r["name"]: (r["missing"], r["dupes"], r["refunds"]) for r in rows}, out["left"])
