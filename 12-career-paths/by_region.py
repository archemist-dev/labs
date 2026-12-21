"""The same career paths, split by region (region.py), in three sources.

1. Company job boards (cache/ats/): each job's location field. Share of tech jobs and of
   companies hiring in that region.
2. HN "Who is hiring?" (cache/): regions named in the post's first line (company | role | location),
   2023 vs 2026.
3. Stack Overflow survey (cache/so/): the respondent's country. Share of working respondents per
   role group, 2023 vs 2026, and median pay in USD per region for 2026.

A region below the sample floor prints "too few" (job boards 300 tech jobs, HN 100 posts a year,
survey 300 respondents, pay 50 answers).

Africa and the CIS also read the regional boards (companies/boards_regional.json, cache/ats_regional/,
added 2026-12-21): employers found by a targeted search, because the main seeds reach few of them.
Those boards count for these two regions only, and a posting already in the main snapshot counts once.

    python3 by_region.py      # tables + by_region.json
"""

import csv
import json
import statistics
import sys
from pathlib import Path

from ats_count import is_tech, job_key, load, merge_boards, title_text
from region import ORDER, country_region, regions
from roles import clean, match
from so_survey import GROUPS, NOT_A_ROLE, working

HERE = Path(__file__).parent
PATHS = ["fde", "ai_engineer", "agent_engineer", "staff", "backend", "frontend", "sre_platform",
         "eng_manager", "data_engineer", "security", "ml_engineer", "ai_infra", "research_eng",
         "architect", "ai_architect", "ai_security", "prompt_engineer", "systems", "mobile", "swe", "data_science"]
SURVEY_GROUPS = ["Back-end developer", "Front-end developer", "Full-stack developer", "Engineering manager",
                 "Data engineer", "DevOps", "Security", "Senior executive", "Mobile developer",
                 # options that exist only from 2025 or 2026: their 2023 cell reads 0.0%
                 "Architect (software/solutions)", "AI/ML engineer (2025+)",
                 "Solutions / implementation / forward-deployed engineer (2026)"]
FLOOR = {"ats": 300, "hn": 100, "so": 300, "pay": 50}
REGIONAL_DIR = HERE / "cache" / "ats_regional"
REGIONAL_FOR = ("africa", "cis")  # the regional boards count for these regions only


def load_regional(main):
    """Regional boards, merged like the main ones, minus the postings the main snapshot already has."""
    files = [f for f in sorted(REGIONAL_DIR.glob("*.json")) if not f.name.startswith("_")]
    if not files:
        sys.exit("cache/ats_regional/ is empty: run ats_fetch.py --regional first")
    pulled = json.loads((REGIONAL_DIR / "_meta.json").read_text())["pulled"]
    have = {job_key(j) for b in main for j in b["jobs"]}
    boards = merge_boards([json.loads(f.read_text()) for f in files])
    return pulled, [{**b, "jobs": [j for j in b["jobs"] if job_key(j) not in have]} for b in boards]


def ats(boards, only=None):
    """Per region: tech jobs, companies and paths. With only, count just those regions."""
    out = {r: {"jobs": 0, "companies": 0, "paths_jobs": dict.fromkeys(PATHS, 0),
               "paths_companies": dict.fromkeys(PATHS, 0)} for r in ORDER}
    for b in boards:
        seen = {}
        for j in b["jobs"]:
            title = title_text(j["title"])
            if not is_tech(title):
                continue
            ps = match(title)
            for r in regions(j.get("location") or ""):
                if only and r not in only:
                    continue
                out[r]["jobs"] += 1
                s = seen.setdefault(r, set())
                for p in PATHS:
                    if p in ps:
                        out[r]["paths_jobs"][p] += 1
                        s.add(p)
        for r, s in seen.items():
            out[r]["companies"] += 1
            for p in s:
                out[r]["paths_companies"][p] += 1
    return out


def hn():
    out = {}
    for f in sorted((HERE / "cache").glob("20*.json")):
        t = json.loads(f.read_text())
        year = t["month"][:4]
        if year not in ("2023", "2026"):
            continue
        for p in t["posts"]:
            text = clean(p["text"])
            header = text.split("\n")[0][:300]
            ps = match(text)
            for r in regions(header):
                y = out.setdefault(r, {}).setdefault(year, {"posts": 0, **dict.fromkeys(PATHS, 0)})
                y["posts"] += 1
                for k in PATHS:
                    if k in ps:
                        y[k] += 1
    return {r: out[r] for r in ORDER if r in out}  # fixed order: regions() returns a set


def survey():
    csv.field_size_limit(1 << 30)
    label = {lab: g for g, labs in GROUPS.items() for lab in labs}
    out, pay = {}, {}
    for year in ("2023", "2026"):
        path = HERE / "cache" / "so" / f"{year}.csv"
        if not path.exists():
            sys.exit(f"{path} missing: run so_survey.py first")
        role_col = "Role" if year == "2026" else "DevType"
        with open(path, newline="", encoding="utf-8-sig") as fh:
            for row in csv.DictReader(fh):
                role = row[role_col]
                if role in NOT_A_ROLE or not working(row["Employment"]):
                    continue
                r = country_region(row["Country"])
                if not r:
                    continue
                y = out.setdefault(r, {}).setdefault(year, {"respondents": 0, **dict.fromkeys(SURVEY_GROUPS, 0)})
                y["respondents"] += 1
                g = label.get(role)
                if g in SURVEY_GROUPS:
                    y[g] += 1
                    comp = row["ConvertedCompYearly"]
                    if year == "2026" and comp not in ("", "NA"):
                        pay.setdefault(r, {}).setdefault(g, []).append(float(comp))
    medians = {r: {g: (statistics.median(v), len(v)) for g, v in gs.items()} for r, gs in pay.items()}
    return out, medians


def pct(n, d):
    return f"{100 * n / d:5.1f}%" if d else "   - "


def main():
    pulled, boards = load()
    a, h = ats(boards), hn()
    reg_pulled, reg_boards = load_regional(boards)
    extra = ats(reg_boards, REGIONAL_FOR)
    main_only = {r: {"jobs": a[r]["jobs"], "companies": a[r]["companies"]} for r in REGIONAL_FOR}
    for r in REGIONAL_FOR:
        for k in ("jobs", "companies"):
            a[r][k] += extra[r][k]
        for k in ("paths_jobs", "paths_companies"):
            for p in PATHS:
                a[r][k][p] += extra[r][k][p]
    s, pay = survey()
    (HERE / "by_region.json").write_text(json.dumps(
        {"floors": FLOOR, "job_boards_pulled": pulled,
         "job_boards_regional": {"pulled": reg_pulled, "boards": len(reg_boards), "counted_for": list(REGIONAL_FOR),
                                 "main_boards_only": main_only},
         "job_boards": a, "hn": h, "survey": s,
         "survey_pay_2026": {r: {g: {"median_usd": m, "n": n} for g, (m, n) in gs.items()} for r, gs in pay.items()}},
        indent=1) + "\n")

    regs = [r for r in ORDER if a[r]["jobs"] >= FLOOR["ats"] and r != "unknown"]
    print(f"Job boards, {pulled}: % of tech jobs | % of companies hiring in the region")
    print(f"{'':<16}" + "".join(f"{r:>18}" for r in regs))
    print(f"{'tech jobs (cos)':<16}" + "".join(f"{a[r]['jobs']:>12,} ({a[r]['companies']})" for r in regs))
    for p in PATHS:
        print(f"{p:<16}" + "".join(f"{pct(a[r]['paths_jobs'][p], a[r]['jobs'])} {a[r]['paths_jobs'][p]:>4} |"
                                   f"{pct(a[r]['paths_companies'][p], a[r]['companies'])}".rjust(18) for r in regs))
    small = [r for r in ORDER if a[r]["jobs"] < FLOOR["ats"] and r != "unknown"]
    print("too few tech jobs: " + ", ".join(f"{r} {a[r]['jobs']}" for r in small))
    print(f"below the floor, direction only (main boards + {len(reg_boards)} regional boards pulled {reg_pulled}; "
          "companies hiring the path):")
    for r in small:
        top = sorted(PATHS, key=lambda p: (-a[r]["paths_companies"][p], PATHS.index(p)))[:8]
        print(f"  {r}: {a[r]['jobs']} tech jobs at {a[r]['companies']} companies (main boards alone: "
              f"{main_only[r]['jobs']} at {main_only[r]['companies']}); "
              + ", ".join(f"{p} {a[r]['paths_companies'][p]}" for p in top))
    print()

    regs = [r for r in ORDER if r in h and all(h[r].get(y, {}).get("posts", 0) >= FLOOR["hn"] for y in ("2023", "2026"))
            and r != "unknown"]
    print("HN, % of posts naming the path, 2023 -> 2026 (region from the post's first line)")
    print(f"{'':<16}" + "".join(f"{r:>18}" for r in regs))
    print(f"{'posts':<16}" + "".join(f"{h[r]['2023']['posts']:>8} -> {h[r]['2026']['posts']:<6}".rjust(18) for r in regs))
    for p in PATHS:
        print(f"{p:<16}" + "".join(f"{pct(h[r]['2023'][p], h[r]['2023']['posts'])} ->{pct(h[r]['2026'][p], h[r]['2026']['posts'])}".rjust(18) for r in regs))
    small = [f"{r} {h[r].get('2026', {}).get('posts', 0)}" for r in ORDER if r in h and r not in regs and r != "unknown"]
    print("too few posts: " + ", ".join(small) + "\n")

    regs = [r for r in ORDER if r in s and all(s[r].get(y, {}).get("respondents", 0) >= FLOOR["so"] for y in ("2023", "2026"))]
    print("Survey, % of working respondents, 2023 -> 2026")
    print("(architect, AI/ML engineer and FDE did not exist as answers in 2023: read only their 2026 value)")
    print(f"{'':<30}" + "".join(f"{r:>18}" for r in regs))
    print(f"{'respondents':<30}" + "".join(f"{s[r]['2023']['respondents']:>8} -> {s[r]['2026']['respondents']:<6}".rjust(18) for r in regs))
    for g in SURVEY_GROUPS:
        print(f"{g[:30]:<30}" + "".join(f"{pct(s[r]['2023'][g], s[r]['2023']['respondents'])} ->{pct(s[r]['2026'][g], s[r]['2026']['respondents'])}".rjust(18) for r in regs))
    print("\nSurvey 2026, median pay USD (N); cells under 50 answers hidden")
    print(f"{'':<30}" + "".join(f"{r:>18}" for r in regs))
    for g in SURVEY_GROUPS:
        cells = []
        for r in regs:
            m, n = pay.get(r, {}).get(g, (0, 0))
            cells.append(f"{m:>10,.0f} ({n})" if n >= FLOOR["pay"] else "-")
        print(f"{g[:30]:<30}" + "".join(c.rjust(18) for c in cells))


if __name__ == "__main__":
    main()
