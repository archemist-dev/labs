"""What the postings of each path say beyond the title: pay, years asked, remote, level.

Reads the job-board snapshot (ats_fetch.py), same view as the article (boards not linked from HN),
tech titles only, paths from roles.py. Per path:
  us_pay     - US postings that state a yearly base range in the text (US states require it):
               median of the range's low end, midpoint and high end, in USD
  years      - postings that ask for "N+ years" of experience: median N, share asking 8+ years
  remote     - share of postings whose title or location says remote
  junior     - share of titles saying junior, entry, associate, new grad, intern, I (level 1)
  senior     - share of titles saying senior, staff, principal, lead, head, director, distinguished

    python3 deeper.py            # table + deeper.json
"""

import json
import re
import statistics
from pathlib import Path

from ats_count import VIEWS, is_tech, load, title_text
from region import regions
from roles import PATHS, match

HERE = Path(__file__).parent
MONEY = r"\$\s?(\d{2,3}(?:,\d{3})+(?:\.\d{2})?|\d{2,3}(?:\.\d+)?\s?[kK])"
RANGE = re.compile(MONEY + r"(?:\s?(?:usd|USD))?\s?(?:-|–|—|to)\s?(?:US)?" + MONEY)
HOURLY = re.compile(r"per hour|/\s?h(?:ou)?r|hourly", re.I)
YEARS = re.compile(r"\b(\d{1,2})(?:\s?(?:-|–|—|to)\s?\d{1,2})?\s?\+?\s?(?:or more\s)?years?(?:'|’)?\s(?:of\s)?(?:professional\s|relevant\s|industry\s"
                   r"|hands-on\s|software\s|engineering\s|work\s)*(?:experience|exp\b)", re.I)
JUNIOR = re.compile(r"\b(junior|jr\.?|entry|associate|new grad|graduate|intern|internship|early career|i)\b(?!-)")
SENIOR = re.compile(r"\b(senior|sr\.?|staff|principal|lead|head|director|distinguished|vp)\b")
REMOTE = re.compile(r"\bremote\b", re.I)


def usd(s):
    s = s.replace(",", "").replace(" ", "")
    return float(s[:-1]) * 1000 if s[-1] in "kK" else float(s)  # "$225,000.00" reads as 225000


def pay(text):
    """The first yearly USD base range in the text, or None."""
    for m in RANGE.finditer(text):
        lo, hi = usd(m.group(1)), usd(m.group(2))
        near = text[max(0, m.start() - 80):m.end() + 80]
        if HOURLY.search(near) or not (30_000 <= lo <= hi <= 1_500_000) or hi > 3 * lo:
            continue
        return lo, hi
    return None


def years(text):
    ns = [int(m.group(1)) for m in YEARS.finditer(text) if 1 <= int(m.group(1)) <= 20]
    return min(ns) if ns else None  # "3+ years ... 5+ years preferred": the minimum asked


def main():
    _, boards = load()
    keys = [k for k in PATHS if k != "mentions_ai"]
    acc = {k: {"jobs": 0, "us_jobs": 0, "pay": [], "years": [], "remote": 0, "junior": 0, "senior": 0}
           for k in ["all_tech"] + keys}
    for b in boards:
        if not VIEWS["no_hn"](b):
            continue
        for j in b["jobs"]:
            t = title_text(j["title"])
            if not is_tech(t):
                continue
            text, title = j.get("text") or "", j["title"].lower()
            is_us = "us" in regions(j.get("location") or "")
            p, y = pay(text) if is_us else None, years(text)
            for k in ["all_tech"] + sorted(match(t) - {"mentions_ai"}):
                a = acc[k]
                a["jobs"] += 1
                a["us_jobs"] += is_us
                if p:
                    a["pay"].append(p)
                if y:
                    a["years"].append(y)
                a["remote"] += bool(REMOTE.search(title + " " + (j.get("location") or "")))
                a["junior"] += bool(JUNIOR.search(title))
                a["senior"] += bool(SENIOR.search(title))
    out = {}
    print(f"{'path':<16}{'jobs':>6}{'US':>6}{'w/pay':>6}{'low':>9}{'mid':>9}{'high':>9}"
          f"{'w/yrs':>6}{'yrs':>5}{'8+':>6}{'remote':>7}{'junior':>7}{'senior':>7}")
    for k, a in acc.items():
        n, ps, ys = a["jobs"], a["pay"], a["years"]
        r = {"jobs": n, "us_jobs": a["us_jobs"], "us_with_pay": len(ps), "with_years": len(ys),
             "remote_pct": round(100 * a["remote"] / n, 1) if n else 0,
             "junior_pct": round(100 * a["junior"] / n, 1) if n else 0,
             "senior_pct": round(100 * a["senior"] / n, 1) if n else 0}
        if len(ps) >= 20:
            r.update(pay_low=statistics.median(p[0] for p in ps), pay_high=statistics.median(p[1] for p in ps),
                     pay_mid=statistics.median((p[0] + p[1]) / 2 for p in ps))
        if len(ys) >= 20:
            r.update(years_median=statistics.median(ys), years_8plus_pct=round(100 * sum(y >= 8 for y in ys) / len(ys), 1))
        out[k] = r
        f = lambda v: f"{v / 1000:>8.0f}k" if v else f"{'-':>9}"
        print(f"{k:<16}{n:>6}{a['us_jobs']:>6}{len(ps):>6}{f(r.get('pay_low'))}{f(r.get('pay_mid'))}{f(r.get('pay_high'))}"
              f"{len(ys):>6}{r.get('years_median', '-'):>5}{r.get('years_8plus_pct', '-'):>6}"
              f"{r['remote_pct']:>6}%{r['junior_pct']:>6}%{r['senior_pct']:>6}%")
    (HERE / "deeper.json").write_text(json.dumps(
        {"source": "job-board snapshot, boards not linked from HN, tech titles", "min_sample": 20, "paths": out},
        indent=1) + "\n")


if __name__ == "__main__":
    main()
