"""One-day snapshot of free public job APIs, classified by career path.

Sources (no key needed; each asks to be credited):
- Arbeitnow  https://www.arbeitnow.com/api/job-board-api  (paginated, mostly Germany/Europe)
- Remotive   https://remotive.com/api/remote-jobs         (remote jobs; public feed delayed 24 h)
- Remote OK  https://remoteok.com/api                     (remote jobs; first element is the legal notice)

Each posting is classified twice with roles.match(): by its title only, and
by title + description. Share = postings naming the path / all postings of
that source. A second denominator, "tech titles", keeps only titles that name
a software job at all (developer, engineer, Entwickler, ...), which is closer
to Hacker News, where every post is a tech post.

    /usr/bin/python3 job_apis.py            # use today's cache, fetch if missing; write job_apis.json
    /usr/bin/python3 job_apis.py --refresh  # fetch again (Remotive asks for at most 4 calls a day)

Raw responses stay in cache/jobs/ (they hold company and sometimes recruiter
names). Only counts are written out.
"""

import json
import re
import sys
import time
import urllib.request
from pathlib import Path

from roles import PATHS, clean, match

HERE = Path(__file__).parent
CACHE = HERE / "cache" / "jobs"
UA = {"User-Agent": "archemist-labs"}
TECH_TITLE = re.compile(
    r"\b(developer|engineer|programmer|architect|devops|sre|scientist|"
    r"cto|engineering)\b|entwickler|ingenieur|informatiker")


def get(url, tries=4):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except Exception as e:  # network blips: retry, then give up loudly
            if attempt == tries - 1:
                raise RuntimeError(f"GET failed after {tries} tries: {url}") from e
            time.sleep(2 * (attempt + 1))


def fetch_arbeitnow():
    jobs, url = [], "https://www.arbeitnow.com/api/job-board-api?page=1"
    while url:
        page = get(url)
        jobs += page["data"]
        url = (page.get("links") or {}).get("next")
        time.sleep(1)
    return [{"id": j["slug"], "url": j["url"], "title": j["title"],
             "company": j["company_name"], "text": j.get("description") or ""} for j in jobs]


def fetch_remotive():
    data = get("https://remotive.com/api/remote-jobs")
    return [{"id": str(j["id"]), "url": j["url"], "title": j["title"],
             "company": j["company_name"], "text": j.get("description") or ""} for j in data["jobs"]]


def fetch_remoteok():
    data = get("https://remoteok.com/api")
    jobs = [j for j in data if "id" in j]  # element 0 is the legal notice
    return [{"id": str(j["id"]), "url": j["url"], "title": j.get("position") or "",
             "company": j.get("company") or "", "text": j.get("description") or ""} for j in jobs]


SOURCES = {"arbeitnow": fetch_arbeitnow, "remotive": fetch_remotive, "remoteok": fetch_remoteok}


def load(refresh):
    """Today's raw postings per source; fetched once a day unless --refresh."""
    CACHE.mkdir(parents=True, exist_ok=True)
    out = {}
    for name, fetch in SOURCES.items():
        cached = sorted(CACHE.glob(f"{name}-*.json"))
        today = CACHE / f"{name}-{time.strftime('%Y-%m-%d')}.json"
        if refresh or not cached:
            jobs = fetch()
            today.write_text(json.dumps({"fetched": time.strftime("%Y-%m-%d %H:%M %Z"), "jobs": jobs}))
            cached = [today]
        out[name] = json.loads(cached[-1].read_text())
    return out


def dedupe(jobs):
    seen, keep = set(), []
    for j in jobs:
        key = j["url"].strip().lower().rstrip("/") or j["id"]
        if key in seen:
            continue
        seen.add(key)
        keep.append(j)
    return keep


def tally(jobs):
    res = {"total": len(jobs), "tech_titles": 0,
           "title": {k: 0 for k in PATHS}, "title_tech": {k: 0 for k in PATHS},
           "title_desc": {k: 0 for k in PATHS}}
    for j in jobs:
        by_title = match(j["title"])
        tech = bool(TECH_TITLE.search(clean(j["title"])))
        res["tech_titles"] += tech
        for k in by_title:
            res["title"][k] += 1
            if tech:
                res["title_tech"][k] += 1
        for k in match(j["title"] + " \n " + j["text"]):
            res["title_desc"][k] += 1
    return res


def pct(n, d):
    return round(100 * n / d, 1) if d else 0.0


def main():
    raw = load("--refresh" in sys.argv)
    result = {"note": "one-day snapshot; counts only", "sources": {}}
    combined, seen = [], set()
    for name, blob in raw.items():
        jobs = dedupe(blob["jobs"])
        result["sources"][name] = {"fetched": blob["fetched"], "raw": len(blob["jobs"]), **tally(jobs)}
        for j in jobs:  # across sources: same company + title counts once
            key = (j["company"].strip().lower(), j["title"].strip().lower())
            if key not in seen:
                seen.add(key)
                combined.append(j)
    result["sources"]["combined"] = {"fetched": "see sources", "raw": sum(len(b["jobs"]) for b in raw.values()),
                                     **tally(combined)}

    names = list(result["sources"])
    print(f"{'':<16}" + "".join(f"{n:>26}" for n in names))
    print(f"{'fetched':<16}" + "".join(f"{result['sources'][n]['fetched'][:16]:>26}" for n in names))
    print(f"{'postings':<16}" + "".join(f"{result['sources'][n]['total']:>26}" for n in names))
    print(f"{'tech titles':<16}" + "".join(f"{result['sources'][n]['tech_titles']:>26}" for n in names))
    print("\ncells: title count (share of all | share of tech titles) / title+description count (share of all)")
    for k in PATHS:
        cells = []
        for n in names:
            s = result["sources"][n]
            cells.append(f"{s['title'][k]} ({pct(s['title'][k], s['total'])}|"
                         f"{pct(s['title_tech'][k], s['tech_titles'])}) / {s['title_desc'][k]} "
                         f"({pct(s['title_desc'][k], s['total'])})")
        print(f"{k:<16}" + "".join(f"{c:>26}" for c in cells))
    (HERE / "job_apis.json").write_text(json.dumps(result, indent=1) + "\n")


if __name__ == "__main__":
    main()
