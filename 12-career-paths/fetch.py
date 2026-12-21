"""Download the monthly HN "Ask HN: Who is hiring?" threads into cache/.

Each top-level comment in a thread is one job post. The raw posts stay in
cache/ (git-ignored: they carry recruiters' names and emails); only the
counts from count.py are committed.

    python3 fetch.py            # Jan 2023 .. the latest thread
    python3 fetch.py 2021       # from another start year
"""

import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://hn.algolia.com/api/v1"
CACHE = Path(__file__).parent / "cache"
TITLE = re.compile(r"^Ask HN: Who is hiring\? \((\w+) (\d{4})\)$")
MONTHS = {m: i for i, m in enumerate(
    ["January", "February", "March", "April", "May", "June", "July",
     "August", "September", "October", "November", "December"], start=1)}


def get(url, tries=4):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "archemist-labs"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:  # network blips: retry, then give up loudly
            if attempt == tries - 1:
                raise RuntimeError(f"GET failed after {tries} tries: {url}") from e
            time.sleep(2 * (attempt + 1))


def threads(start_year):
    """All whoishiring "Who is hiring?" stories from start_year on, by month."""
    found, page = {}, 0
    while True:
        q = urllib.parse.urlencode({
            "tags": "story,author_whoishiring", "query": "Who is hiring",
            "hitsPerPage": 100, "page": page})
        data = get(f"{API}/search_by_date?{q}")
        for h in data["hits"]:
            m = TITLE.match(h.get("title") or "")
            if m and int(m.group(2)) >= start_year:
                found[f"{m.group(2)}-{MONTHS[m.group(1)]:02d}"] = int(h["objectID"])
        page += 1
        if page >= data["nbPages"]:
            return dict(sorted(found.items()))


def main():
    start_year = int(sys.argv[1]) if len(sys.argv) > 1 else 2023
    CACHE.mkdir(exist_ok=True)
    found = threads(start_year)
    if not found:
        sys.exit("no threads found: check the API or the title pattern")
    for month, story_id in found.items():
        out = CACHE / f"{month}.json"
        if out.exists():
            continue
        item = get(f"{API}/items/{story_id}")
        posts = [{"id": c["id"], "text": c.get("text") or ""}
                 for c in item.get("children", []) if c.get("text")]
        out.write_text(json.dumps({"month": month, "story_id": story_id,
                                   "fetched": time.strftime("%Y-%m-%d"),
                                   "posts": posts}))
        print(f"{month}  story {story_id}  {len(posts)} posts")
        time.sleep(1)
    print(f"{len(found)} threads in {CACHE}")


if __name__ == "__main__":
    main()
