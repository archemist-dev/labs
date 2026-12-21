"""Every role in every source that has it: three trends and two portals of today.

Reads the result files of the other scripts (no network): counts.json (Hacker News), feeds.json (Sweden's
JobTech ads per year, Germany's and Singapore's job portals) and so_survey.json (Stack Overflow survey).
Writes all_sources.json and prints the table for the README.

A trend cell holds the share and the count for every year. It is marked "up" or "down" when the pooled
last two years differ from the pooled first two by a quarter or more (the two ends, when a source has
fewer than four years), and only when one of the two windows has at least MIN_COUNT posts, ads or answers
a year; under that the cell is "small" and shows the counts.
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
MIN_COUNT, STEP = 50, 0.25

# label, key in counts.json / feeds.json, survey options summed (first year they exist in), survey start year
ROWS = (
    ("Staff / principal", "staff", None, None),
    ("AI engineer", "ai_engineer", None, None),
    ("Forward deployed engineer", "fde", ("Solutions / implementation / forward-deployed engineer (2026)",), "2026"),
    ("Product engineer", "product_engineer", None, None),
    ("Software engineer (general)", "swe", ("Full-stack developer",), "2023"),
    ("Backend", "backend", ("Back-end developer",), "2023"),
    ("Frontend", "frontend", ("Front-end developer",), "2023"),
    ("Mobile", "mobile", ("Mobile developer",), "2023"),
    ("SRE / platform", "sre_platform", ("DevOps", "Cloud infrastructure engineer", "SRE", "Platform engineer (2026)"), "2023"),
    ("Engineering manager", "eng_manager", ("Engineering manager",), "2023"),
    ("Data engineer", "data_engineer", ("Data engineer",), "2023"),
    ("Data scientist", "data_science", None, None),
    ("ML engineer", "ml_engineer", None, None),
    ("ML / AI infra", "ai_infra", None, None),
    ("Research engineer", "research_eng", None, None),
    ("Systems programming", "systems", None, None),
    ("Security engineer", "security", ("Security",), "2023"),
    ("Architect (any)", "architect", ("Architect (software/solutions)",), "2025"),
    ("AI agent engineer", "agent_engineer", None, None),
    ("AI security", "ai_security", None, None),
    ("AI architect", "ai_architect", None, None),
)
HN_YEARS = tuple(str(y) for y in range(2019, 2027))
SE_YEARS = tuple(str(y) for y in range(2020, 2027))  # the 2018 and 2019 ads have no usable text in the API
SO_LAST = "2026"


def trend(series):
    """series = [(year, count, base), ...], oldest first. The mark compares the pooled last two years with
    the pooled first two, so one noisy year does not decide it; with two or three years it compares the ends."""
    w = 2 if len(series) >= 4 else 1
    n0, d0 = sum(n for _, n, _ in series[:w]), sum(d for _, _, d in series[:w])
    n1, d1 = sum(n for _, n, _ in series[-w:]), sum(d for _, _, d in series[-w:])
    s0, s1 = n0 / d0, n1 / d1
    if max(n0, n1) < MIN_COUNT * w:
        mark = "small"
    elif s0 == 0 or s1 >= s0 * (1 + STEP):
        mark = "up"
    elif s1 <= s0 * (1 - STEP):
        mark = "down"
    else:
        mark = "flat"
    return {"years": [y for y, _, _ in series], "counts": [n for _, n, _ in series],
            "shares": [round(100 * n / d, 4) for _, n, d in series],
            "window": w, "pooled_from": round(100 * s0, 4), "pooled_to": round(100 * s1, 4), "mark": mark}


def survey(groups_by_year, totals, names, start):
    def count(y):
        return sum(groups_by_year[y][g]["count"] for g in names if groups_by_year[y].get(g))
    if start == SO_LAST:  # an answer option that is new in the last year: a level, not a trend
        return {"years": [SO_LAST], "counts": [count(SO_LAST)],
                "shares": [round(100 * count(SO_LAST) / totals[SO_LAST], 4)], "mark": "new"}
    years = [y for y in sorted(totals) if y >= start]
    return trend([(y, count(y), totals[y]) for y in years])


def main():
    hn = json.loads((HERE / "counts.json").read_text())["by_year"]
    feeds = json.loads((HERE / "feeds.json").read_text())
    se = feeds["jobtech"]
    de, sg = feeds["ba"]["by_region"]["all"], feeds["mcf"]["by_region"]["all"]
    so = json.loads((HERE / "so_survey.json").read_text())["years"]
    groups = {y: so[y]["working"]["groups"] for y in so}
    totals = {y: so[y]["working"]["total"] for y in so}
    rows = []
    for label, key, names, start in ROWS:
        row = {"label": label, "key": key,
               "hn": trend([(y, hn[y][key], hn[y]["posts"]) for y in HN_YEARS]),
               "sweden": (trend([(y, se[y][key], se[y]["it_ads"]) for y in SE_YEARS]) if key in se[SE_YEARS[-1]]
                          else None),
               "survey": survey(groups, totals, names, start) if names else None}
        for name, src in (("germany", de), ("singapore", sg)):
            n = src["paths_companies"].get(key, 0)
            row[name] = {"companies": n, "share": round(100 * n / src["companies"], 1)}
        rows.append(row)
    out = {"min_count": MIN_COUNT, "step": STEP,
           "bases": {"hn_posts": {y: hn[y]["posts"] for y in HN_YEARS},
                     "sweden_it_ads": {y: se[y]["it_ads"] for y in SE_YEARS}, "survey_working": totals,
                     "germany_companies": de["companies"], "singapore_companies": sg["companies"]},
           "rows": rows}
    (HERE / "all_sources.json").write_text(json.dumps(out, indent=1) + "\n")

    def cell(c):
        if c is None:
            return "-"
        if c["mark"] == "new":
            return f"new in {c['years'][0]}: {c['shares'][0]:.1f}% ({c['counts'][0]})"
        ends = f"{c['counts'][0]:,} → {c['counts'][-1]:,}"
        if c["mark"] == "small":
            return f"{ends} (small)"
        return f"{c['shares'][0]:.2f}% → {c['shares'][-1]:.2f}% ({ends}) **{c['mark']}**"
    print("| Role | Hacker News posts, 2019 → 2026 | Sweden IT ads, 2020 → 2026 | Stack Overflow survey, 2023 → 2026 | "
          "Germany, companies | Singapore, companies |")
    print("|---|---|---|---|---|---|")
    for r in rows:
        print(f"| {r['label']} | {cell(r['hn'])} | {cell(r['sweden'])} | {cell(r['survey'])} | "
              f"{r['germany']['share']:.1f}% ({r['germany']['companies']}) | "
              f"{r['singapore']['share']:.1f}% ({r['singapore']['companies']}) |")


if __name__ == "__main__":
    main()
