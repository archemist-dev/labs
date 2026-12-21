"""Indeed Hiring Lab trend data (CC BY 4.0, github.com/hiring-lab), the long view for six countries.

  software - Software Development postings index on Indeed (1 Feb 2020 = 100), "total postings",
             per country: peak, latest, a year earlier; next to all postings in the same country
  ai       - share of all postings that name AI terms ("machine learning", "artificial intelligence",
             "generative AI", ...), monthly average: Jan 2019, Jan 2023, latest full month
  remote   - share of Software Development postings that offer remote or hybrid work

Raw CSVs go to cache/hiringlab/ (git-ignored); hiringlab.json holds the results.
Source to cite: Indeed Hiring Lab, data under CC BY 4.0.

    python3 hiringlab.py            # download what is missing today, then count
"""

import csv
import io
import json
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / "cache" / "hiringlab"
RAW = "https://raw.githubusercontent.com/hiring-lab"
COUNTRIES = ["US", "GB", "DE", "FR", "CA", "AU"]
FILES = {**{f"sector_{c}": f"job_postings_tracker/master/{c}/job_postings_by_sector_{c}.csv" for c in COUNTRIES},
         **{f"aggregate_{c}": f"job_postings_tracker/master/{c}/aggregate_job_postings_{c}.csv" for c in COUNTRIES},
         "ai": "ai-tracker/master/AI_posting.csv",
         "remote_sector": "remote-tracker/master/remote_postings_sector.csv"}


def rows(name):
    f = CACHE / f"{name}.csv"
    if not f.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(f"{RAW}/{FILES[name]}", headers={"User-Agent": "archemist-labs/1.0"})
        with urllib.request.urlopen(req, timeout=300) as r:
            f.write_bytes(r.read())
        time.sleep(1)
    return list(csv.DictReader(io.StringIO(f.read_text())))


def index_view(series):
    """series: {date: value}. Peak, latest, the value a year before the latest date."""
    dates = sorted(series)
    last = dates[-1]
    year_ago = max(d for d in dates if d <= f"{int(last[:4]) - 1}{last[4:]}")
    peak = max(dates, key=lambda d: series[d])
    return {"latest_date": last, "latest": series[last], "year_ago": series[year_ago],
            "peak_date": peak, "peak": series[peak]}


def monthly(series, month):
    vals = [v for d, v in series.items() if d.startswith(month)]
    return round(sum(vals) / len(vals), 2) if vals else None


def main():
    out = {"source": "Indeed Hiring Lab (github.com/hiring-lab), CC BY 4.0", "software": {}, "ai": {}, "remote": {}}
    for c in COUNTRIES:
        sw = {r["date"]: float(r["indeed_job_postings_index"]) for r in rows(f"sector_{c}")
              if r["display_name"] == "Software Development" and r["variable"] == "total postings"}
        agg = {r["date"]: float(r["indeed_job_postings_index_SA"]) for r in rows(f"aggregate_{c}")
               if r.get("variable", "total postings") == "total postings"}
        v = index_view(sw)
        v["all_postings_latest"] = agg.get(v["latest_date"]) or agg[max(agg)]
        out["software"][c] = v
    ai = defaultdict(dict)
    for r in rows("ai"):
        ai[r["jobcountry"]][r["date"]] = float(r["AI_share_postings"])
    for c, s in sorted(ai.items()):
        last_month = sorted(s)[-1][:7]
        full = max(m for m in {d[:7] for d in s} if m < last_month) if sum(d.startswith(last_month) for d in s) < 28 else last_month
        out["ai"][c] = {"2019-01": monthly(s, "2019-01"), "2023-01": monthly(s, "2023-01"), full: monthly(s, full)}
    rem = defaultdict(dict)
    for r in rows("remote_sector"):
        if r["normtitlecategory_consistent"] == "techsoftware":
            rem[r["jobcountry"]][r["date"]] = float(r["remote_share_postings"])
    for c, s in sorted(rem.items()):
        peak = max(s, key=s.get)
        out["remote"][c] = {"2019-01": monthly(s, "2019-01"), "peak_date": peak, "peak": round(s[peak], 1),
                            sorted(s)[-1][:7]: monthly(s, sorted(s)[-1][:7])}
    (HERE / "hiringlab.json").write_text(json.dumps(out, indent=1) + "\n")
    print("Software Development postings on Indeed, 1 Feb 2020 = 100")
    print(f"{'':<4}{'peak':>16}{'year ago':>10}{'latest':>18}{'all jobs':>10}")
    for c, v in out["software"].items():
        print(f"{c:<4}{v['peak']:>7.1f} {v['peak_date']}{v['year_ago']:>10.1f}{v['latest']:>7.1f} {v['latest_date']}"
              f"{v['all_postings_latest']:>10.1f}")
    print("\nAI share of all postings, % (monthly average)")
    for c, v in out["ai"].items():
        print(f"{c:<4}" + "  ".join(f"{k}: {x}" for k, x in v.items()))
    print("\nRemote/hybrid share of Software Development postings, %")
    for c, v in out["remote"].items():
        print(f"{c:<4}" + "  ".join(f"{k}: {x}" for k, x in v.items()))


if __name__ == "__main__":
    main()
