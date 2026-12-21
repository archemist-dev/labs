"""Canada's national Job Bank (open data, Open Government Licence - Canada): every posting, May and
November of 2023-2026 (the same two months each year, so the season cancels out; the server sends about
60 KB/s, and every month of four years would take half a day).

Each month's file (English, UTF-16, tab-separated) is streamed once; only postings in computer and
information-systems occupations are kept (NOC 2021 codes listed in TECH_NOC), with
their original job title, NOC code, first posting date, salary and telework flag, in
cache/jobbank/<yyyy-mm>.json. Titles are classified with roles.py, the same rules as the job boards.

Job Bank leans to small and mid-size employers and to jobs open to temporary foreign workers, so it
shows a different slice of the market from the tech-company boards: read it for the trend, not the level.

    python3 jobbank.py            # download what is missing, then count -> jobbank.json
    python3 jobbank.py --count    # count from cache only
"""

import codecs
import csv
import json
import re
import statistics
import sys
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from ats_count import title_text
from roles import PATHS, match

HERE = Path(__file__).parent
CACHE = HERE / "cache" / "jobbank"
CKAN = "https://open.canada.ca/data/api/action/package_show?id=ea639e28-c0fc-48bf-b5dd-b8899bd43072"
UA = {"User-Agent": "archemist-labs/1.0"}
MONTHS = {m: i + 1 for i, m in enumerate(["january", "february", "march", "april", "may", "june", "july",
                                          "august", "september", "october", "november", "december"])}
SHORT = {"jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6, "jul": 7, "aug": 8, "sep": 9, "sept": 9,
         "oct": 10, "nov": 11, "dec": 12}
SAMPLE = ("05", "11")
# NOC 2021: 21211 data scientists, 2122x cybersecurity / business and information systems / database,
# 2123x computer systems, software and web developers and engineers, 21311 computer engineers.
# (2120x are building architects and urban planners: left out.)
TECH_NOC = re.compile(r"^(21211|2122\d|2123\d|21311)$")
BULK = 50  # a title posted this many times in one month is one bulk poster (958 copies each on 2026-11-27)


def month_of(name):
    """'November 2026 Job Postings ...' -> '2026-11'."""
    m = re.match(r"(\w+)\s+(\d{4})", name.strip())
    word = m.group(1).lower()
    n = MONTHS.get(word) or SHORT.get(word[:4]) or SHORT.get(word[:3])
    return f"{m.group(2)}-{n:02d}"


def files():
    with urllib.request.urlopen(urllib.request.Request(CKAN, headers=UA), timeout=60) as r:
        res = json.load(r)["result"]["resources"]
    return {month_of(x["name"]): x["url"] for x in res if "en" in (x.get("language") or [])}


def pull(month, url):
    keep = []
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=600) as r:
        text = codecs.getreader("utf-16")(r, errors="replace")
        for row in csv.DictReader(text, delimiter="\t"):
            noc = (row.get("NOC21 Code") or "").strip()
            if not TECH_NOC.match(noc):
                continue
            keep.append({"title": row.get("Original Job Title") or row.get("Job Title") or "",
                         "noc": noc, "noc_name": row.get("NOC21 Code Name") or "",
                         "date": row.get("First Posting Date") or "", "vacancies": row.get("Vacancy Count") or "1",
                         "salary_per": row.get("Salary Per") or "", "salary_min": row.get("Salary Minimum") or "",
                         "salary_max": row.get("Salary Maximum") or "",
                         "telework": row.get("Employment Term Telework") or ""})
    CACHE.mkdir(parents=True, exist_ok=True)
    (CACHE / f"{month}.json").write_text(json.dumps(keep))
    return len(keep)


def yearly(s):
    try:
        return float(s.replace(",", "")) if s and s != "NA" else None
    except ValueError:
        return None


def count():
    keys = [k for k in PATHS if k != "mentions_ai"]
    by_year = defaultdict(lambda: {"postings": 0, "months": 0, **dict.fromkeys(keys, 0)})
    by_noc = defaultdict(lambda: defaultdict(int))
    pay = defaultdict(list)
    for f in sorted(CACHE.glob("20[0-9][0-9]-[0-9][0-9].json")):
        y = by_year[f.stem[:4]]
        y["months"] += 1
        rows = [j for j in json.loads(f.read_text()) if TECH_NOC.match(j["noc"])]
        times = defaultdict(int)
        for j in rows:
            times[j["title"].lower().strip()] += 1
        for j in rows:
            if times[j["title"].lower().strip()] >= BULK:
                continue
            y["postings"] += 1
            by_noc[f.stem[:4]][j["noc_name"]] += 1
            ps = match(title_text(j["title"])) - {"mentions_ai"}
            for k in ps:
                y[k] += 1
            lo, hi = yearly(j["salary_min"]), yearly(j["salary_max"])
            if j["salary_per"].lower().startswith("year") and lo and 20_000 <= lo <= 400_000:
                mid = (lo + hi) / 2 if hi and hi >= lo else lo
                for k in ["all"] + sorted(ps):
                    pay[(f.stem[:4], k)].append(mid)
    years = sorted(by_year)
    out = {"source": "Job Bank open data (open.canada.ca), Open Government Licence - Canada",
           "scope": "postings in NOC 2021 21211, 2122x, 2123x and 21311; titles posted 50+ times in a month left out",
           "by_year": {y: dict(by_year[y]) for y in years},
           "by_noc": {y: dict(sorted(by_noc[y].items(), key=lambda x: -x[1])[:12]) for y in years},
           "pay_median_cad": {f"{y}|{k}": statistics.median(v) for (y, k), v in pay.items() if len(v) >= 20}}
    (HERE / "jobbank.json").write_text(json.dumps(out, indent=1) + "\n")
    print(f"{'path':<16}" + "".join(f"{y:>12}" for y in years))
    print(f"{'postings':<16}" + "".join(f"{by_year[y]['postings']:>12,}" for y in years))
    print(f"{'months':<16}" + "".join(f"{by_year[y]['months']:>12}" for y in years))
    for k in keys:
        print(f"{k:<16}" + "".join(f"{100 * by_year[y][k] / by_year[y]['postings']:>7.2f}% {by_year[y][k]:>4}" for y in years))
    print("\nmedian yearly salary midpoint, CAD (20+ postings)")
    for k in sorted({key.split("|")[1] for key in out["pay_median_cad"]}):
        print(f"{k:<16}" + "".join(f"{out['pay_median_cad'][f'{y}|{k}'] / 1000:>11.0f}k" if f"{y}|{k}" in out["pay_median_cad"]
                                   else f"{'-':>12}" for y in years))


def main():
    if "--count" not in sys.argv:
        todo = {m: u for m, u in sorted(files().items())
                if m[5:] in SAMPLE and not (CACHE / f"{m}.json").exists()}
        with ThreadPoolExecutor(4) as pool:
            for month, n in zip(todo, pool.map(lambda mu: pull(*mu), todo.items())):
                print(f"{month}: {n} tech postings", flush=True)
    count()


if __name__ == "__main__":
    main()
