"""Indeed Hiring Lab job postings index: tech sectors by country.

Market context, not role level: how many tech job postings there are on
Indeed compared with 1 February 2020 (= 100), seasonally adjusted, 7-day
trailing average. Source: github.com/hiring-lab/job_postings_tracker
(CC BY 4.0, cite Indeed Hiring Lab).

    /usr/bin/python3 indeed_index.py            # download if missing, print, write indeed_index.json
    /usr/bin/python3 indeed_index.py --refresh  # download again

The CSVs (12 MB each) stay in cache/indeed/.
"""

import csv
import json
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / "cache" / "indeed"
RAW = "https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master"
COUNTRIES = ["US", "GB", "DE", "FR", "CA", "AU"]  # ES, IE, IT, NL publish totals only, no sectors
SECTORS = ["Software Development", "Data & Analytics",
           "IT Systems & Solutions", "IT Infrastructure, Operations & Support"]
POINTS = ["2023", "2024", "2025"]  # first observation of each year, then the latest


def download(name, refresh):
    out = CACHE / name.replace("/", "_")
    if out.exists() and not refresh:
        return out
    req = urllib.request.Request(f"{RAW}/{name}", headers={"User-Agent": "archemist-labs"})
    with urllib.request.urlopen(req, timeout=300) as r:
        out.write_bytes(r.read())
    return out


def series(path, value_col, name_col=None):
    """{series name: [(date, value)]} for total postings, sorted by date."""
    out = {}
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row.get("variable", "total postings") != "total postings":
                continue
            if not row[value_col]:
                continue
            key = row[name_col] if name_col else "All postings"
            out.setdefault(key, []).append((row["date"], float(row[value_col])))
    return {k: sorted(v) for k, v in out.items()}


def points(rows):
    res = {}
    for year in POINTS:
        first = next((r for r in rows if r[0] >= f"{year}-01-01"), None)
        res[year] = {"date": first[0], "value": first[1]} if first else None
    low = min((r for r in rows if r[0] >= "2023-01-01"), key=lambda r: (r[1], r[0]))
    res["low_since_2023"] = {"date": low[0], "value": low[1]}
    res["latest"] = {"date": rows[-1][0], "value": rows[-1][1]}
    return res


def main():
    refresh = "--refresh" in sys.argv
    CACHE.mkdir(parents=True, exist_ok=True)
    result = {"source": "Indeed Hiring Lab, github.com/hiring-lab/job_postings_tracker (CC BY 4.0)",
              "unit": "index, 1 Feb 2020 = 100, seasonally adjusted, total postings",
              "countries": {}}
    for c in COUNTRIES:
        sec = series(download(f"{c}/job_postings_by_sector_{c}.csv", refresh),
                     "indeed_job_postings_index", "display_name")
        agg = series(download(f"{c}/aggregate_job_postings_{c}.csv", refresh),
                     "indeed_job_postings_index_SA")
        result["countries"][c] = {"All postings": points(agg["All postings"])}
        for s in SECTORS:
            result["countries"][c][s] = points(sec[s]) if s in sec else None

    print(f"{'country':<8}{'series':<42}" + "".join(f"{p:>9}" for p in POINTS) + f"{'low':>9}  {'low date':<12}{'latest':>8}  date")
    for c, by in result["countries"].items():
        for s, pts in by.items():
            if pts is None:
                print(f"{c:<8}{s:<42}  (not in this country's file)")
                continue
            vals = "".join(f"{pts[p]['value']:>9.1f}" if pts[p] else f"{'-':>9}" for p in POINTS)
            low = pts["low_since_2023"]
            print(f"{c:<8}{s:<42}{vals}{low['value']:>9.1f}  {low['date']:<12}"
                  f"{pts['latest']['value']:>8.1f}  {pts['latest']['date']}")
    (HERE / "indeed_index.json").write_text(json.dumps(result, indent=1) + "\n")


if __name__ == "__main__":
    main()
