"""Count HN "Who is hiring?" job posts that mention each career path.

Reads cache/ (from fetch.py), writes counts.json and prints the table.
The second row under each path is the post count.
A post counts once per path, however many times it names it. The share is
posts naming the path / all posts that year, so a smaller or bigger thread
doesn't move it.

    python3 count.py            # table + counts.json
    python3 count.py --sample fde   # 5 matched snippets per year, to check a pattern by eye
"""

import json
import sys
from pathlib import Path

from roles import COMPILED, PATHS, clean, match_clean

HERE = Path(__file__).parent
CACHE = HERE / "cache"

def load():
    files = sorted(CACHE.glob("[0-9][0-9][0-9][0-9]-[0-9][0-9].json"))  # one file per HN thread
    if not files:
        sys.exit("cache/ is empty: run fetch.py first")
    return [json.loads(f.read_text()) for f in files]


def count(threads):
    by_year, by_month = {}, {}
    for t in threads:
        year = t["month"][:4]
        y = by_year.setdefault(year, {"posts": 0, "months": 0, **{k: 0 for k in PATHS}})
        m = by_month[t["month"]] = {"posts": 0, **{k: 0 for k in PATHS}}
        y["months"] += 1
        for p in t["posts"]:
            text = clean(p["text"])
            y["posts"] += 1
            m["posts"] += 1
            for k in match_clean(text):
                y[k] += 1
                m[k] += 1
    return by_year, by_month


def table(by_year):
    years = sorted(by_year)
    first, last = years[0], years[-1]
    print(f"{'path':<15}" + "".join(f"{y:>8}" for y in years) + f"{'x ' + first[2:] + '->' + last[2:]:>12}")
    print(f"{'posts':<15}" + "".join(f"{by_year[y]['posts']:>8}" for y in years))
    print(f"{'months':<15}" + "".join(f"{by_year[y]['months']:>8}" for y in years))
    for k in PATHS:
        shares = [100 * by_year[y][k] / by_year[y]["posts"] for y in years]
        ratio = f"{shares[-1] / shares[0]:.1f}x" if shares[0] else "new"
        print(f"{k:<15}" + "".join(f"{s:>7.1f}%" for s in shares) + f"{ratio:>12}")
        print(f"{'':<15}" + "".join(f"{by_year[y][k]:>8}" for y in years))


def sample(threads, key, n=5):
    rx = COMPILED[key]
    for year in sorted({t["month"][:4] for t in threads}):
        hits = [clean(p["text"]) for t in threads if t["month"][:4] == year
                for p in t["posts"] if rx.search(clean(p["text"]))]
        print(f"== {year}: {len(hits)} posts")
        for text in hits[:n]:
            m = rx.search(text)
            print("  ..." + text[max(0, m.start() - 60):m.end() + 60].replace("\n", " ") + "...")


def main():
    threads = load()
    if "--sample" in sys.argv:
        sample(threads, sys.argv[sys.argv.index("--sample") + 1])
        return
    by_year, by_month = count(threads)
    (HERE / "counts.json").write_text(json.dumps(
        {"source": "HN 'Ask HN: Who is hiring?' threads, top-level posts",
         "threads": {t["month"]: t["story_id"] for t in threads},
         "fetched": sorted({t["fetched"] for t in threads}),
         "patterns": PATHS, "by_year": by_year, "by_month": by_month}, indent=1) + "\n")
    table(by_year)


if __name__ == "__main__":
    main()
