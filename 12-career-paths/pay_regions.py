"""Posted pay by region and path: what job posts say they pay, outside the survey.

Four sources, each with its own columns (a number never mixes sources):
  boards     - the company job boards (cache/ats/, the article's view: boards not linked from HN). A posting
               counts for a region when its location is there and its text states a yearly range in that
               region's currency: US in $ (the rule of deeper.py), Canada in CAD (marked CAD, C$ or CA$),
               the UK in £, Europe in €.
  singapore  - MyCareersFuture (cache/feeds/mcf-*.json): the monthly range each posting states, in SGD, times 12.
  remote     - Himalayas remote jobs of the last 14 days, pulled again with the API's salary fields
               (cache/pay/): a job counts for every region it accepts. Yearly and monthly ranges only.
               Optional: on 2026-12-21 the API answered HTTP 429 after 24,000 jobs and kept answering it for
               25 minutes, so the pull was stopped and this source is not in the published numbers. A pull
               that is cut short now keeps what it has (marked partial).
  latam      - Get on Board (cache/pay/): the monthly range in USD the posting states, times 12.
  survey     - not posted pay: the Stack Overflow survey 2026 (cache/so/2026.csv), the median yearly pay that
               working developers who live in a region report (ConvertedCompYearly, already in USD), all roles
               together. It is here for the regions where no job post states a range (the Middle East, the CIS,
               Africa): a different measure, kept in its own source and never mixed into a posted-pay cell.
               A region needs 50 answers (the survey floor of by_region.py).

Every range becomes its midpoint in USD, at the ECB euro reference rates of the boards' pull date (fx.json).
A cell is the median midpoint; it needs 20 postings (the floor of deeper.py). Tech titles only, paths from roles.py.

    python3 pay_regions.py --pull    # fx.json and the Get on Board salary pull into cache/pay/ (add --remote for Himalayas)
    python3 pay_regions.py           # table + pay_regions.json (cache only)
"""
import csv
import json
import re
import statistics
import sys
import time
import urllib.parse
from pathlib import Path

from ats_count import JOBS, VIEWS, is_tech, load, title_text
from deeper import HOURLY, pay as usd_range
from feeds import english_title, get
from region import ORDER, country_region, regions
from roles import PATHS, match
from so_survey import NOT_A_ROLE, working

HERE = Path(__file__).parent
CACHE = HERE / "cache" / "pay"
FX = HERE / "fx.json"
FLOOR = 20
SURVEY_FLOOR = 50
ECB = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml"

NUM = r"(\d{2,3}(?:[,.  ]\d{3})+|\d{2,3}(?:[.,]\d)?\s?[kK])"
SEP = r"\s?(?:-|–|—|to|and)\s?"
LOCAL = {  # region -> (currency, a yearly range in that currency)
    "canada": ("CAD", re.compile(r"(?:CAD|C\$|CA\$)\s?\$?\s?" + NUM + SEP + r"(?:CAD|C\$|CA\$)?\s?\$?\s?" + NUM
                                 + r"|\$\s?" + NUM + SEP + r"\$?\s?" + NUM + r"\s?(?:CAD|cad)\b")),
    "uk": ("GBP", re.compile(r"£\s?" + NUM + SEP + r"£?\s?" + NUM)),
    "europe": ("EUR", re.compile(r"€\s?" + NUM + SEP + r"€?\s?" + NUM
                                 + r"|" + NUM + r"\s?€?" + SEP + NUM + r"\s?(?:€|EUR\b|eur\b|euros?\b)")),
}
NOT_YEARLY = re.compile(r"per (hour|day|month|week)|/\s?(h(ou)?r|day|month|mo|week)\b|hourly|daily|monthly|weekly"
                        r"|day rate|bonus|equity|budget|funding|raised", re.I)
BOUNDS = {"USD": (30_000, 1_500_000), "CAD": (40_000, 1_500_000), "GBP": (20_000, 800_000), "EUR": (20_000, 800_000)}


def number(s):
    s = s.strip()
    if s[-1] in "kK":
        return float(s[:-1].strip().replace(",", ".")) * 1000
    return float(re.sub(r"[,.  ]", "", s))


def local_range(text, region):
    """The first yearly range in the region's currency, or None."""
    cur, rx = LOCAL[region]
    lo_min, hi_max = BOUNDS[cur]
    for m in rx.finditer(text):
        a, b = [g for g in m.groups() if g][:2]
        lo, hi = number(a), number(b)
        near = text[max(0, m.start() - 60):m.end() + 60]
        if NOT_YEARLY.search(near) or not (lo_min <= lo <= hi <= hi_max) or hi > 3 * lo:
            continue
        return lo, hi
    return None


def pull_fx(day):
    xml = get(ECB, raw=True)
    m = re.search(rf'<Cube time="{day}">(.*?)</Cube>\s*(?:<Cube time|</Cube>)', xml, re.S)
    if not m:
        sys.exit(f"no ECB reference rates for {day}")
    per_eur = {c: float(r) for c, r in re.findall(r'currency="([A-Z]{3})" rate="([\d.]+)"', m.group(1))}
    per_eur["EUR"] = 1.0
    FX.write_text(json.dumps({"date": day, "source": "ECB euro foreign exchange reference rates",
                              "per_eur": dict(sorted(per_eur.items()))}, indent=1) + "\n")
    print(f"fx.json: {len(per_eur)} currencies for {day}")


def pull_himalayas(days=14):
    """Returns (jobs, complete). The API limits the calls per hour: when it refuses, keep what was read."""
    jobs, cursor, stop = [], None, time.time() - days * 86400
    while True:
        try:
            d = get("https://himalayas.app/jobs/api?limit=20" + (f"&cursor={urllib.parse.quote(cursor)}" if cursor else ""),
                    tries=2)
        except RuntimeError as e:
            print(f"  himalayas stopped after {len(jobs)} jobs: {e}", file=sys.stderr, flush=True)
            return jobs, False
        for j in d.get("jobs") or []:
            if (j.get("pubDate") or 0) < stop:
                return jobs, True
            jobs.append({"title": j.get("title", ""), "location": " / ".join(j.get("locationRestrictions") or []),
                         "company": j.get("companyName") or "", "min": j.get("minSalary"), "max": j.get("maxSalary"),
                         "period": j.get("salaryPeriod"), "currency": j.get("currency")})
        cursor = d.get("nextCursor")
        if not cursor or not d.get("jobs"):
            return jobs, True
        time.sleep(2.0)


def pull_getonbrd():
    cats = [c["id"] for c in get("https://www.getonbrd.com/api/v0/categories?per_page=100")["data"]]
    jobs = []
    for cat in cats:
        page = 1
        while True:
            d = get(f"https://www.getonbrd.com/api/v0/categories/{cat}/jobs?per_page=100&page={page}")
            for j in d["data"]:
                a = j["attributes"]
                jobs.append({"title": a.get("title", ""), "location": " / ".join(str(c) for c in a.get("countries") or []),
                             "min": a.get("min_salary"), "max": a.get("max_salary")})
            if page >= d["meta"]["total_pages"]:
                break
            page += 1
            time.sleep(0.3)
    return jobs


def pull():
    CACHE.mkdir(parents=True, exist_ok=True)
    pull_fx(json.loads((JOBS / "_meta.json").read_text())["pulled"])
    today = time.strftime("%Y-%m-%d")
    data = pull_getonbrd()
    (CACHE / f"getonbrd-{today}.json").write_text(json.dumps({"source": "getonbrd", "fetched": today, "data": data}))
    print(f"getonbrd: pulled {len(data)} jobs", flush=True)
    if "--remote" in sys.argv:  # about an hour; the API may stop it early
        data, complete = pull_himalayas()
        if data:
            (CACHE / f"himalayas-{today}.json").write_text(json.dumps(
                {"source": "himalayas", "fetched": today, "partial": not complete, "data": data}))
        print(f"himalayas: pulled {len(data)} jobs" + ("" if complete else " (partial)"), flush=True)


def latest(name, folder=CACHE, optional=False):
    files = sorted(folder.glob(f"{name}-*.json"))
    if not files and optional:
        return None, []
    if not files:
        sys.exit(f"{folder.name}/{name}-*.json missing: run pay_regions.py --pull (or feeds.py for mcf)")
    d = json.loads(files[-1].read_text())
    return d["fetched"], d["data"]


def paths_of(title):
    """The paths a tech title names (with all_tech), or [] for a title that is not tech."""
    t = title_text(english_title(title))
    return ["all_tech"] + sorted(match(t) - {"mentions_ai"}) if is_tech(t) else []


def survey_pay(year="2026"):
    """region -> yearly pay in USD of every working respondent with a role who lives there and states pay."""
    path = HERE / "cache" / "so" / f"{year}.csv"
    if not path.exists():
        sys.exit(f"{path} missing: run so_survey.py first")
    csv.field_size_limit(1 << 30)
    out = {}
    with open(path, newline="", encoding="utf-8-sig") as fh:
        for row in csv.DictReader(fh):
            comp = row["ConvertedCompYearly"]
            if row["Role"] in NOT_A_ROLE or not working(row["Employment"]) or comp in ("", "NA"):
                continue
            r = country_region(row["Country"])
            if r:
                out.setdefault(r, []).append(float(comp))
    return out


def main():
    if "--pull" in sys.argv:
        return pull()
    if not FX.exists():
        sys.exit("fx.json missing: run pay_regions.py --pull")
    fx = json.loads(FX.read_text())
    to_usd = lambda v, cur: v / fx["per_eur"][cur] * fx["per_eur"]["USD"]
    acc = {}  # (source, region) -> path -> [midpoints in USD]
    add = lambda src, r, ks, mid: [acc.setdefault((src, r), {}).setdefault(k, []).append(mid) for k in ks]

    pulled, boards = load()
    for b in boards:
        if not VIEWS["no_hn"](b):
            continue
        for j in b["jobs"]:
            t = title_text(j["title"])
            if not is_tech(t):
                continue
            ks, text = ["all_tech"] + sorted(match(t) - {"mentions_ai"}), j.get("text") or ""
            for r in regions(j.get("location") or ""):
                if r == "us":
                    p, cur = usd_range(text), "USD"
                elif r in LOCAL:
                    p, cur = local_range(text, r), LOCAL[r][0]
                else:
                    continue
                if p:
                    add("boards", r, ks, to_usd((p[0] + p[1]) / 2, cur))

    mcf_day, mcf = latest("mcf", HERE / "cache" / "feeds")
    for j in mcf:
        lo, hi, kind = j["salary"]
        if kind == "Monthly" and lo and hi and 1_000 <= lo <= hi <= 60_000 and hi <= 3 * lo:
            add("singapore", "singapore", paths_of(j["title"]), to_usd((lo + hi) / 2 * 12, "SGD"))

    him_day, him = latest("himalayas", optional=True)
    for j in him:
        times = {"annual": 1, "yearly": 1, "year": 1, "monthly": 12, "month": 12}.get((j.get("period") or "").lower())
        cur = (j.get("currency") or "").upper()
        if not times or cur not in fx["per_eur"] or not j.get("min") or not j.get("max"):
            continue
        lo, hi = to_usd(float(j["min"]) * times, cur), to_usd(float(j["max"]) * times, cur)
        if not (6_000 <= lo <= hi <= 1_500_000) or hi > 3 * lo:
            continue
        ks = paths_of(j["title"])
        for r in regions(j.get("location") or ""):
            add("remote", r, ks, (lo + hi) / 2)

    gob_day, gob = latest("getonbrd")
    for j in gob:
        lo, hi = j.get("min"), j.get("max")
        if lo and hi and 300 <= lo <= hi <= 30_000 and hi <= 3 * lo and "latam" in regions(j.get("location") or ""):
            add("latam", "latam", paths_of(j["title"]), (lo + hi) / 2 * 12)

    for r, pays in survey_pay().items():
        acc[("survey", r)] = {"all_developers": pays}

    keys = ["all_tech", "all_developers"] + [k for k in PATHS if k != "mentions_ai"]
    out = {"floor": FLOOR, "fx": fx, "pulled": {"boards": pulled, "singapore": mcf_day, "remote": him_day, "latam": gob_day},
           "sources": {}}
    order = {r: i for i, r in enumerate(ORDER + ["singapore"])}
    for (src, r), by in sorted(acc.items(), key=lambda x: (x[0][0], order.get(x[0][1], 99))):
        out["sources"].setdefault(src, {})[r] = {k: {"n": len(by[k]), "mid_usd": round(statistics.median(by[k]))}
                                                 for k in keys if k in by}
    out["survey_floor"] = SURVEY_FLOOR
    (HERE / "pay_regions.json").write_text(json.dumps(out, indent=1) + "\n")

    print(f"Survey, median yearly pay of working developers in USD (answers); a region needs {SURVEY_FLOOR}: "
          + ", ".join(f"{r} {c['all_developers']['mid_usd'] / 1000:.0f}k ({c['all_developers']['n']})"
                      for r, c in out["sources"]["survey"].items()))
    cols = [(s, r) for s, rs in out["sources"].items() for r in rs if rs[r].get("all_tech", {}).get("n", 0) >= FLOOR]
    print(f"Posted pay, median midpoint in USD (postings); cells under {FLOOR} postings hidden; "
          f"FX: ECB {fx['date']}")
    print(f"{'':<22}" + "".join(f"{s[:7] + ':' + r[:8]:>17}" for s, r in cols))
    for k in keys:
        cells = [out["sources"][s][r].get(k) for s, r in cols]
        if any(c and c["n"] >= FLOOR for c in cells):
            print(f"{k:<22}" + "".join(f"{c['mid_usd'] / 1000:>9.0f}k ({c['n']:>4})" if c and c["n"] >= FLOOR
                                       else f"{'-':>17}" for c in cells))


if __name__ == "__main__":
    main()
