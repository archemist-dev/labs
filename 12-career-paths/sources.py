"""Where the open-job data comes from: postings read per source and, for the company boards, per hiring system.

Reads the cache and the result files only (no network): cache/ats/ through ats_count.load() (so boards that
share postings are merged the same way as in ats_count.py), feeds.json and job_apis.json. Counts every posting
read, before the tech-title filter. Hacker News is not here: it is a trend over eight years, not open jobs.
The regional boards (cache/ats_regional/) are not here either: they count for Africa and the CIS only.

Usage: python3 sources.py        prints the table and writes sources.json
"""
import json
from collections import Counter
from pathlib import Path

import ats_count

HERE = Path(__file__).parent
# Feed keys in feeds.json, and the label each gets. The small ones are summed as one "smaller feeds" slice.
FEEDS = {"himalayas": "Himalayas (remote jobs)", "mcf": "Singapore, MyCareersFuture", "ba": "Germany, Bundesagentur für Arbeit"}
SMALL_FEEDS = ("getonbrd", "wwr", "landing")  # plus the three feeds of job_apis.json, counted once (its "combined")


def main():
    pulled, boards = ats_count.load()
    jobs, n = Counter(), Counter()
    for b in boards:
        if b["jobs"]:
            jobs[b["ats"]] += len(b["jobs"])
            n[b["ats"]] += 1
    feeds = json.loads((HERE / "feeds.json").read_text())
    apis = json.loads((HERE / "job_apis.json").read_text())["sources"]
    small = {k: feeds[k]["all_jobs"] for k in SMALL_FEEDS}
    small["job_apis"] = apis["combined"]["total"]
    out = {
        "pulled": pulled,
        "company_boards": {"jobs": sum(jobs.values()), "boards": sum(n.values()),
                           "by_system": {k: {"jobs": v, "boards": n[k]} for k, v in jobs.most_common()}},
        "feeds": {k: feeds[k]["all_jobs"] for k in FEEDS},
        "smaller_feeds": {"jobs": sum(small.values()), "feeds": len(SMALL_FEEDS) + len(apis) - 1, "by_feed": small},
    }
    out["total"] = out["company_boards"]["jobs"] + sum(out["feeds"].values()) + out["smaller_feeds"]["jobs"]
    (HERE / "sources.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")

    total = out["total"]
    row = lambda name, v, extra="": print(f"{name:<40}{v:>9,}{100 * v / total:>7.1f}%  {extra}")
    print(f"Open job postings read, by source (company boards pulled {pulled}): {total:,}")
    row("company job boards", out["company_boards"]["jobs"], f"{out['company_boards']['boards']:,} boards")
    for k, v in out["company_boards"]["by_system"].items():
        row(f"  {k}", v["jobs"], f"{v['boards']:,} boards")
    for k, label in FEEDS.items():
        row(label, out["feeds"][k])
    row(f"{out['smaller_feeds']['feeds']} smaller feeds", out["smaller_feeds"]["jobs"],
        ", ".join(f"{k} {v:,}" for k, v in small.items()))


if __name__ == "__main__":
    main()
