"""Stack Overflow Developer Survey 2023-2026: what developers say they are.

Supply side, not hiring demand: the share of respondents who pick each role
("DevType" in 2023-2025, "Role" in 2026; one answer per person), and the
median US pay per role. Source: the public results CSVs in
github.com/StackExchange/Survey (packages/archive/<year>), linked from
survey.stackoverflow.co (ODbL 1.0).

    /usr/bin/python3 so_survey.py            # download if missing, print, write so_survey.json

The CSVs (120-160 MB each) stay in cache/so/. Only counts, shares and medians
are written out, never a row.

Two populations, because 2026 dropped the MainBranch question:
- working: Employment says employed or self-employed, and a role is given
  (not NA, Student or Retired). Same filter all four years: the main table.
- pro: as working, plus "I am a developer by profession" (2023-2025), or in
  2026 CodeMain = codes as a primary part of the job or manages people who
  code (the closest 2026 question). A check: the 2026 filter is not the same.
"""

import csv
import json
import statistics
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / "cache" / "so"
BASE = "https://github.com/StackExchange/Survey/raw/refs/heads/main/packages/archive"
FILES = {"2023": "results.csv", "2024": "results.csv", "2025": "results.csv",
         "2026": "survey_results_public.csv"}
NOT_A_ROLE = {"NA", "Student", "Retired", ""}
MIN_N = 50  # salary cells with fewer US answers are dropped

# Comparable groups across years: group -> raw labels (any year). A label
# missing in a year means the option did not exist that year.
GROUPS = {
    "Full-stack developer":     ["Developer, full-stack"],
    "Back-end developer":       ["Developer, back-end"],
    "Front-end developer":      ["Developer, front-end"],
    "Mobile developer":         ["Developer, mobile"],
    "Engineering manager":      ["Engineering manager"],
    "Architect (software/solutions)": ["Architect, software or solutions"],
    "Data engineer":            ["Engineer, data", "Data engineer"],
    "Data scientist / ML (2023-24 combined option)": ["Data scientist or machine learning specialist"],
    "Data scientist (2025+)":   ["Data scientist"],
    "AI/ML engineer (2025+)":   ["AI/ML engineer"],
    "AI developer (apps)":      ["Developer, AI", "Developer, AI apps or physical AI"],
    "DevOps":                   ["DevOps specialist", "DevOps engineer or professional"],
    "Cloud infrastructure engineer": ["Cloud infrastructure engineer"],
    "SRE":                      ["Engineer, site reliability", "Site reliability engineer"],
    "Platform engineer (2026)": ["Platform engineer"],
    "Security":                 ["Security professional", "Cybersecurity or InfoSec professional"],
    "R&D role (2023-24)":       ["Research & Development role"],
    "Applied scientist (2025+)": ["Applied scientist"],
    "Senior executive":         ["Senior Executive (C-Suite, VP, etc.)", "Senior executive (C-suite, VP, etc.)"],
    "Solutions / implementation / forward-deployed engineer (2026)":
        ["Solutions engineer, implementation engineer, or forward-deployed engineer"],
    "Software engineer (generic, 2026)": ["Software engineer"],
    "Developer Experience (2023-24)": ["Developer Experience"],
    "QA / test developer":      ["Developer, QA or test"],
}


def download():
    CACHE.mkdir(parents=True, exist_ok=True)
    for year, name in FILES.items():
        out = CACHE / f"{year}.csv"
        if out.exists():
            continue
        req = urllib.request.Request(f"{BASE}/{year}/{name}", headers={"User-Agent": "archemist-labs"})
        tmp = out.with_suffix(".part")
        with urllib.request.urlopen(req, timeout=600) as r, open(tmp, "wb") as f:
            while True:
                chunk = r.read(1 << 20)
                if not chunk:
                    break
                f.write(chunk)
        tmp.rename(out)
        print(f"downloaded {year}")


def working(emp):
    return "Employed" in emp or "Independent contractor" in emp


def pro(year, row):
    if year == "2026":
        return row["CodeMain"] in ("I create code as a primary part of my job",
                                   "I manage or support people who create code")
    return row["MainBranch"] == "I am a developer by profession"


def read(year):
    csv.field_size_limit(1 << 30)
    role_col = "Role" if year == "2026" else "DevType"
    with open(CACHE / f"{year}.csv", newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            role = row[role_col]
            if role in NOT_A_ROLE or not working(row["Employment"]):
                continue
            comp = row["ConvertedCompYearly"]
            yield {"role": role, "pro": pro(year, row),
                   "us": row["Country"] == "United States of America",
                   "comp": float(comp) if comp not in ("", "NA") else None}


def summarise(rows):
    """Per raw role and per group: count, share; median US pay with N."""
    out = {}
    for pop in ("working", "pro"):
        sel = [r for r in rows if pop == "working" or r["pro"]]
        total = len(sel)
        raw = {}
        for r in sel:
            raw[r["role"]] = raw.get(r["role"], 0) + 1
        pay = {}
        for r in sel:
            if r["us"] and r["comp"] and r["comp"] > 0:
                pay.setdefault(r["role"], []).append(r["comp"])
        groups = {}
        for g, labels in GROUPS.items():
            n = sum(raw.get(l, 0) for l in labels)
            present = [l for l in labels if l in raw]
            comps = [c for l in labels for c in pay.get(l, [])]
            groups[g] = {
                "count": n, "share": round(100 * n / total, 2), "labels": present,
                "us_pay_n": len(comps),
                "us_median_pay": round(statistics.median(comps)) if len(comps) >= MIN_N else None,
            } if present else None
        all_us = [c for v in pay.values() for c in v]
        out[pop] = {"total": total, "us_pay_n": len(all_us),
                    "us_median_pay_all": round(statistics.median(all_us)) if all_us else None,
                    "groups": groups,
                    "raw": {k: raw[k] for k in sorted(raw, key=lambda k: (-raw[k], k))}}
    return out


def main():
    download()
    result = {"source": "Stack Overflow Developer Survey public results, github.com/StackExchange/Survey "
                        "(ODbL 1.0)", "min_n_pay": MIN_N, "years": {}}
    for year in FILES:
        result["years"][year] = summarise(list(read(year)))
    years = list(FILES)
    for pop in ("working", "pro"):
        print(f"\n== population: {pop} ==")
        print(f"{'role group':<48}" + "".join(f"{y:>14}" for y in years))
        print(f"{'respondents':<48}" + "".join(f"{result['years'][y][pop]['total']:>14}" for y in years))
        for g in GROUPS:
            cells = []
            for y in years:
                c = result["years"][y][pop]["groups"][g]
                cells.append(f"{c['share']:>6.1f}% ({c['count']:>4})" if c else f"{'-':>14}")
            print(f"{g[:47]:<48}" + "".join(f"{c:>14}" for c in cells))
        print(f"\nmedian US pay, USD (N); cells under {MIN_N} dropped")
        print(f"{'all roles':<48}" + "".join(
            f"{result['years'][y][pop]['us_median_pay_all']:>8} ({result['years'][y][pop]['us_pay_n']:>4})"
            for y in years))
        for g in GROUPS:
            cells = []
            for y in years:
                c = result["years"][y][pop]["groups"][g]
                if not c:
                    cells.append("-")
                elif c["us_median_pay"] is None:
                    cells.append(f"n<{MIN_N} ({c['us_pay_n']})")
                else:
                    cells.append(f"{c['us_median_pay']} ({c['us_pay_n']})")
            print(f"{g[:47]:<48}" + "".join(f"{c:>15}" for c in cells))
    (HERE / "so_survey.json").write_text(json.dumps(result, indent=1) + "\n")


if __name__ == "__main__":
    main()
