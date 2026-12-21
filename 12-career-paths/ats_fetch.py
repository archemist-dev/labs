"""Snapshot today's open jobs from public company job boards: Greenhouse, Lever, Ashby, Gem, Rippling
(mostly US startups); Workable, SmartRecruiters, Recruitee, Personio, Breezy (common in Europe, the Middle
East and Asia). Each is the JSON or XML feed the company's own careers page reads. (Manatal was tried on
2026-12-18 and blocked this lab with HTTP 403 after the first probes: left out.)

Seeds (each company keeps its seed tag, so a source can be left out):
  yc      - Y Combinator companies, active or public, team of 10+ (yc-oss public API)
  sp500   - S&P 500 constituents (Wikipedia list)
  unicorn - Wikipedia "List of unicorn startup companies" (every country; the non-US seed)
  hww     - the "Hiring Without Whiteboards" company list (GitHub, every country)
  feeds   - companies seen in the public job feeds (cache/jobs/ from job_apis.py, cache/feeds/ from
            feeds.py): Arbeitnow, Get on Board, Landing.jobs, Himalayas, WeWorkRemotely and others
  hn      - boards linked from HN "Who is hiring?" posts 2023-2026 (needs cache/ from fetch.py);
            tagged so the HN-free numbers can be read on their own

For each seed company the script tries a few slug spellings on each board's public API.
Boards found go to companies/boards.json (committed: anyone can re-pull the same boards);
the jobs go to cache/ats/ (git-ignored).

    python3 ats_fetch.py            # find boards (slow the first time), then pull jobs
    python3 ats_fetch.py --jobs     # only re-pull jobs for boards already in companies/boards.json
    python3 ats_fetch.py --regional # pull only the regional boards (below); the main snapshot is not touched

Regional boards (added 2026-12-21): companies/boards_regional.json lists boards of employers with jobs in
Africa or the CIS, found by a targeted search because the six seeds above reach few of them. Their jobs go
to cache/ats_regional/ and are read only by by_region.py, and only for those two regions, so the main
sample and every share outside the region table stay as they were.
"""

import contextlib
import html
import json
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from region import code_name

HERE = Path(__file__).parent
BOARDS = HERE / "companies" / "boards.json"
JOBS = HERE / "cache" / "ats"
REGIONAL = HERE / "companies" / "boards_regional.json"
JOBS_REGIONAL = HERE / "cache" / "ats_regional"
HN_CACHE = HERE / "cache"

API = {
    "greenhouse": "https://boards-api.greenhouse.io/v1/boards/{}/jobs",
    "lever": "https://api.lever.co/v0/postings/{}?mode=json",
    "ashby": "https://api.ashbyhq.com/posting-api/job-board/{}",
    "workable": "https://apply.workable.com/api/v1/widget/accounts/{}",
    "smartrecruiters": "https://api.smartrecruiters.com/v1/companies/{}/postings?limit=100",
    "recruitee": "https://{}.recruitee.com/api/offers/",
    "personio": "https://{}.jobs.personio.de/xml?language=en",
    "breezy": "https://{}.breezy.hr/json",
    "rippling": "https://api.rippling.com/platform/api/ats/v1/board/{}/jobs",
    "gem": "https://api.gem.com/job_board/v0/{}/job_posts/",
}
LIST_KEY = {"greenhouse": "jobs", "ashby": "jobs", "workable": "jobs", "smartrecruiters": "content",
            "recruitee": "offers", "personio": "positions"}  # the others return a bare list
PROBES = HERE / "cache" / "probes.json"
LINK = {
    "greenhouse": re.compile(r"(?:boards|job-boards)(?:\.eu)?\.greenhouse\.io/(?:embed/job_board\?for=)?([a-z0-9-]+)"),
    "lever": re.compile(r"jobs\.lever\.co/([a-z0-9-]+)"),
    "ashby": re.compile(r"jobs\.ashbyhq\.com/([a-z0-9._-]+)"),
    "workable": re.compile(r"apply\.workable\.com/([a-z0-9-]+)"),
    "smartrecruiters": re.compile(r"(?:jobs|careers)\.smartrecruiters\.com/([a-z0-9]+)"),
    "recruitee": re.compile(r"([a-z0-9-]+)\.recruitee\.com"),
    "personio": re.compile(r"([a-z0-9-]+)\.jobs\.personio\.(?:de|com)"),
    "breezy": re.compile(r"([a-z0-9-]+)\.breezy\.hr"),
    "rippling": re.compile(r"ats\.rippling\.com/([a-z0-9-]+)"),
    "gem": re.compile(r"jobs\.gem\.com/([a-z0-9-]+)"),
}
SUFFIX = re.compile(r"\b(inc|incorporated|corp|corporation|co|company|plc|ltd|llc|holdings|group|the)\b\.?", re.I)


# Calls at a time per system: Workable rate-limits hard; the newer systems get a polite 4.
SLOW = {"apply.workable.com": threading.Semaphore(2), "jobs.personio.de": threading.Semaphore(4),
        "breezy.hr": threading.Semaphore(4), "api.rippling.com": threading.Semaphore(4),
        "api.gem.com": threading.Semaphore(4)}


def gate(url):
    host = urllib.parse.urlsplit(url).hostname or ""
    return next((g for h, g in SLOW.items() if host == h or host.endswith("." + h)), contextlib.nullcontext())


def personio_xml(body):
    """Personio's XML feed as {"positions": [...]} with the fields normalise() reads."""
    out = []
    for p in ET.fromstring(body).iter("position"):
        text = " ".join(f"{d.findtext('name') or ''} {d.findtext('value') or ''}" for d in p.iter("jobDescription"))
        out.append({"name": p.findtext("name") or "", "office": p.findtext("office") or "", "text": text})
    return {"positions": out}


def get(url, tries=4):
    """JSON body, or None on 404/400 (no such board). Other failures retry, then raise."""
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "archemist-labs"})
            with gate(url), urllib.request.urlopen(req, timeout=40) as r:
                body = r.read()
            return personio_xml(body) if ".jobs.personio." in url else json.loads(body)
        except urllib.error.HTTPError as e:
            if e.code in (400, 404, 410):
                return None
            if e.code == 429 and attempt < tries - 1:
                retry = e.headers.get("Retry-After") or ""
                time.sleep(int(retry) if retry.isdigit() else 30)
                continue
            if attempt == tries - 1:
                raise RuntimeError(f"HTTP {e.code}: {url}") from e
        except Exception as e:
            if attempt == tries - 1:
                raise RuntimeError(f"GET failed: {url}") from e
        time.sleep(2 * (attempt + 1))


def slugs(name, extra=()):
    base = SUFFIX.sub(" ", html.unescape(name).lower())
    base = re.sub(r"[^a-z0-9 ]", "", base).split()
    out = list(extra) + ["".join(base), "-".join(base)]
    return [s for i, s in enumerate(out) if s and s not in out[:i]]


def seed_yc():
    req = urllib.request.Request("https://yc-oss.github.io/api/companies/all.json",
                                 headers={"User-Agent": "archemist-labs"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.load(r)
    return [{"name": c["name"], "seed": "yc", "slugs": slugs(c["name"], [c["slug"]])}
            for c in data
            if c.get("status") in ("Active", "Public") and (c.get("team_size") or 0) >= 10]


def seed_sp500():
    req = urllib.request.Request("https://en.wikipedia.org/wiki/List_of_S%26P_500_companies",
                                 headers={"User-Agent": "archemist-labs"})
    with urllib.request.urlopen(req, timeout=60) as r:
        page = r.read().decode()
    table = page[page.index('id="constituents"'):]
    table = table[:table.index("</table>")]
    names = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", table, re.S)[1:]:
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(cells) > 1:
            names.append(re.sub(r"<[^>]+>", "", cells[1]).strip())
    if len(names) < 450:
        sys.exit(f"S&P 500 table parsed only {len(names)} rows: page layout changed")
    return [{"name": n, "seed": "sp500", "slugs": slugs(n)} for n in names]


def seed_hn():
    found = {}
    for f in sorted(HN_CACHE.glob("20*.json")):
        if f.stem < "2023":
            continue
        for p in json.loads(f.read_text())["posts"]:
            text = html.unescape(p["text"]).lower().replace("&#x2f;", "/")
            for ats, rx in LINK.items():
                for slug in rx.findall(text):
                    if slug not in ("embed", "jobs", "www", "careers", "j"):
                        found.setdefault((ats, slug), None)
    return [{"name": slug, "seed": "hn", "slugs": [slug], "only": ats} for ats, slug in found]


def wiki(title):
    req = urllib.request.Request(f"https://en.wikipedia.org/wiki/{title}", headers={"User-Agent": "archemist-labs"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode()


def cell_text(c):
    return html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"<sup.*?</sup>", "", c, flags=re.S))).strip()


def seed_unicorns():
    """Every wikitable on the unicorn list page with a Company column (current and former unicorns)."""
    page, names = wiki("List_of_unicorn_startup_companies"), []
    for table in re.findall(r'<table class="wikitable.*?</table>', page, re.S):
        rows = re.findall(r"<tr[^>]*>(.*?)</tr>", table, re.S)
        head = [cell_text(h).lower() for h in re.findall(r"<th[^>]*>(.*?)</th>", rows[0], re.S)] if rows else []
        if not head or not head[0].startswith("company"):
            continue
        for row in rows[1:]:
            cells = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.S)
            if cells and cell_text(cells[0]):
                names.append(cell_text(cells[0]))
    if len(names) < 800:
        sys.exit(f"unicorn list parsed only {len(names)} rows: page layout changed")
    return [{"name": n, "seed": "unicorn", "slugs": slugs(n)} for n in dict.fromkeys(names)]


def seed_hww():
    url = "https://raw.githubusercontent.com/poteto/hiring-without-whiteboards/main/README.md"
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "archemist-labs"}), timeout=60) as r:
        names = re.findall(r"^- \[([^\]]+)\]\(", r.read().decode(), re.M)
    if len(names) < 300:
        sys.exit(f"hiring-without-whiteboards parsed only {len(names)} names")
    return [{"name": n, "seed": "hww", "slugs": slugs(n)} for n in dict.fromkeys(names)]


def seed_feeds():
    """Company names from the job feeds already in cache (job_apis.py, feeds.py)."""
    names = []
    for f in sorted((HERE / "cache" / "jobs").glob("*.json")) + sorted((HERE / "cache" / "feeds").glob("*.json")):
        data = json.loads(f.read_text())
        for j in (data.get("jobs") if isinstance(data, dict) else data) or []:
            if isinstance(j, dict) and (j.get("company") or "").strip():
                names.append(j["company"].strip())
    return [{"name": n, "seed": "feeds", "slugs": slugs(n)} for n in dict.fromkeys(names)]


_probes, _errors, _save_lock = {}, [], threading.Lock()


# Not probed for new companies: Workable answers HTTP 429 at even one call per 5 seconds, so a probe
# over thousands of names cannot finish. Workable boards already in companies/boards.json are still pulled.
NO_PROBE = {"workable"}


def probe(company):
    for ats in ([company["only"]] if "only" in company else [a for a in API if a not in NO_PROBE]):
        for slug in company["slugs"]:
            key = f"{ats}|{slug}"
            if key not in _probes:
                try:
                    data = get(API[ats].format(slug))
                except RuntimeError as e:  # counted and printed at the end, never taken as "no board"
                    _errors.append(str(e))
                    continue
                jobs = data.get(LIST_KEY.get(ats)) if isinstance(data, dict) else data
                with _save_lock:
                    _probes[key] = bool(jobs)  # an empty board tells us nothing: keep looking
                    if len(_probes) % 500 == 0:
                        PROBES.write_text(json.dumps(_probes))
            if _probes[key]:
                return {"name": company["name"], "seed": company["seed"], "ats": ats, "slug": slug}
    return None


def find_boards():
    seeds = seed_yc() + seed_sp500() + seed_unicorns() + seed_hww() + seed_feeds() + seed_hn()
    tags = ("yc", "sp500", "unicorn", "hww", "feeds", "hn")
    print(f"seeds: {len(seeds)} (" + ", ".join(f"{sum(s['seed'] == t for s in seeds)} {t}" for t in tags) + ")")
    if PROBES.exists():
        _probes.update(json.loads(PROBES.read_text()))
    with ThreadPoolExecutor(16) as pool:
        found = [b for b in pool.map(probe, seeds) if b]
    PROBES.write_text(json.dumps(_probes))
    if _errors:
        print(f"WARNING: {len(_errors)} probes failed (network or rate limit); re-run to retry them. First: {_errors[0]}")
    boards = {}
    for b in found:  # the same board found from two seeds keeps the first non-hn tag
        key = (b["ats"], b["slug"])
        if key not in boards or boards[key]["seed"] == "hn":
            boards[key] = b
    out = sorted(boards.values(), key=lambda b: (b["ats"], b["slug"]))
    BOARDS.parent.mkdir(exist_ok=True)
    BOARDS.write_text(json.dumps({"found": time.strftime("%Y-%m-%d"), "boards": out}, indent=1) + "\n")
    print(f"boards with open jobs: {len(out)}")


def plain(text):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(html.unescape(text or "")))).strip()


def normalise(ats, data):
    """Title, location and the description as plain text (cache only: skills.py reads it)."""
    if ats == "greenhouse":
        return [{"title": j["title"], "location": (j.get("location") or {}).get("name", ""),
                 "text": plain(j.get("content"))}
                for j in data.get("jobs", [])]
    if ats == "lever":
        return [{"title": j.get("text", ""), "location": (j.get("categories") or {}).get("location", ""),
                 "text": " ".join([j.get("descriptionPlain") or ""] +
                                  [plain(x.get("content")) for x in j.get("lists") or []] +
                                  [j.get("additionalPlain") or ""])}
                for j in data]
    if ats == "workable":
        return [{"title": j.get("title", ""),
                 "location": " / ".join(f"{l.get('city') or ''}, {l.get('region') or ''}, {l.get('country') or ''}"
                                        for l in j.get("locations") or [j]),
                 "text": plain(j.get("description"))}
                for j in data.get("jobs", [])]
    if ats == "smartrecruiters":  # the list has no description; one call per posting would be needed
        return [{"title": j.get("name", ""),
                 "location": f"{(j.get('location') or {}).get('city') or ''}, "
                             f"{code_name((j.get('location') or {}).get('country'))}",
                 "text": ""}
                for j in data]
    if ats == "recruitee":
        return [{"title": j.get("title", ""),
                 "location": j.get("location") or f"{j.get('city') or ''}, {j.get('country') or ''}",
                 "text": plain((j.get("description") or "") + " " + (j.get("requirements") or ""))}
                for j in data.get("offers", []) if j.get("status", "published") == "published"]
    if ats == "personio":
        return [{"title": j["name"], "location": j["office"], "text": plain(j["text"])} for j in data["positions"]]
    if ats == "breezy":
        return [{"title": j.get("name", ""), "location": (j.get("location") or {}).get("name", "") + ", "
                 + ((j.get("location") or {}).get("country") or {}).get("name", ""), "text": ""} for j in data]
    if ats == "rippling":  # one row per job and location: keep each job once, with all its locations
        jobs = {}
        for j in data:
            loc = (j.get("workLocation") or {}).get("label", "")
            if j["uuid"] in jobs:
                jobs[j["uuid"]]["location"] += " / " + loc
            else:
                jobs[j["uuid"]] = {"title": j.get("name", ""), "location": loc, "text": ""}
        return list(jobs.values())
    if ats == "gem":
        return [{"title": j.get("title", ""), "location": (j.get("location") or {}).get("name", ""),
                 "text": j.get("content_plain") or plain(j.get("content"))} for j in data]
    return [{"title": j.get("title", ""), "location": j.get("location", ""),
             "text": j.get("descriptionPlain") or plain(j.get("descriptionHtml"))}
            for j in data.get("jobs", []) if j.get("isListed", True)]


def pull(board, out=JOBS):
    """Jobs on one board; a board that keeps failing is reported, not counted as empty."""
    try:
        return pull_board(board, out)
    except RuntimeError as e:
        return e


def pull_board(board, out=JOBS):
    url = API[board["ats"]].format(board["slug"])
    if board["ats"] == "smartrecruiters":  # paged, 100 a call
        data, offset = [], 0
        while True:
            page = get(f"{url}&offset={offset}") or {}
            data += page.get("content") or []
            offset += 100
            if offset >= (page.get("totalFound") or 0):
                break
    else:
        extra = {"greenhouse": "?content=true", "workable": "?details=true"}.get(board["ats"], "")
        data = get(url + extra)
    jobs = normalise(board["ats"], data) if data else []
    (out / f"{board['ats']}-{board['slug']}.json").write_text(json.dumps({**board, "jobs": jobs}))
    return len(jobs)


def pull_jobs(boards_file=BOARDS, out=JOBS):
    boards = json.loads(boards_file.read_text())["boards"]
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.json"):
        old.unlink()
    with ThreadPoolExecutor(8) as pool:
        results = list(pool.map(lambda b: pull(b, out), boards))
    failed = [str(r) for r in results if isinstance(r, Exception)]
    counts = [r for r in results if not isinstance(r, Exception)]
    if failed:
        print(f"WARNING: {len(failed)} boards failed after retries, left out:", *failed[:20], sep="\n  ")
    (out / "_meta.json").write_text(json.dumps({"pulled": time.strftime("%Y-%m-%d")}))
    print(f"{sum(counts)} jobs from {sum(1 for c in counts if c)} boards in {out}")


def main():
    if "--regional" in sys.argv:
        pull_jobs(REGIONAL, JOBS_REGIONAL)
        return
    if "--jobs" not in sys.argv:
        find_boards()
    pull_jobs()


if __name__ == "__main__":
    main()
