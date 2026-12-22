"""Render the article diagrams as PNG (Archemist style: charcoal, big type, green = the win, gray = neutral,
red = bad), each in a dark and a light version. Usage: python3 diagrams.py OUT_DIR
Numbers come from the result files of this folder (counts.json, ats_counts.json, by_region.json, skills.json,
sources.json, deeper.json, pay_regions.json);
the grades are Javlon's (master note, 2026-12-16), not computed.
Needs Google Chrome; fonts from Google Fonts. Helpers and light() are copied from 10-python-runtimes/diagrams.py.
"""
import json
import math
import random
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).parent
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
W, H = 1600, 900
BG, FG, MUTED, GRAY, LIGHT = "#1b1d21", "#f2efe9", "#8a8f98", "#6f7785", "#9aa1ab"
GREEN, RED, AMBER = "#34c77b", "#e5484d", "#d4a017"
PANEL, GRID = "#24272c", "#2c3036"
SANS, MONO = "Inter", "JetBrains Mono"
SPACED = ' letter-spacing="6"'


def text(x, y, s, size, color=FG, font=SANS, weight=700, anchor="start", extra=""):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{font}" font-weight="{weight}" font-size="{size}" '
            f'fill="{color}" text-anchor="{anchor}"{extra}>{s}</text>')


def rect(x, y, w, h, fill="none", stroke="none", rx=14, dash=None, sw=4, extra=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w, 0):.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}{extra}/>')


def line(x1, y1, x2, y2, color, sw=4, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round"{d}/>')


def dot(x, y, r, color, stroke=None):
    s = f' stroke="{stroke}" stroke-width="4"' if stroke else ""
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{color}"{s}/>'


def frame(title, subtitle, body, h=H):
    return (f'<svg viewBox="0 0 {W} {h}" width="{W}" height="{h}" xmlns="http://www.w3.org/2000/svg">'
            f'{rect(0, 0, W, h, BG, rx=0)}{text(80, 120, title, 72, weight=800)}'
            f'{rect(80, 146, 120, 8, AMBER, rx=4)}{text(80, 210, subtitle, 28, MUTED, MONO, 400)}{body}'
            f'<svg x="80" y="{h - 78}" width="48" height="48" viewBox="0 0 512 512">{LOGO}</svg>'
            f'{text(138, h - 40, "ARCHEMIST", 24, MUTED, MONO, 800, extra=SPACED)}</svg>')


LOGO = """<g transform="translate(0,-13)"><defs><clipPath id="liquid"><rect x="0" y="232" width="512" height="280"/></clipPath></defs>
<circle cx="256" cy="320" r="108" fill="#d4a017" clip-path="url(#liquid)"/>
<path d="M210,104 V194 A134,134,0,1,0,302,194 V104" fill="none" stroke="#f2efe9" stroke-width="24" stroke-linejoin="round" stroke-linecap="round"/>
<rect x="184" y="72" width="144" height="36" rx="14" fill="#f2efe9"/>
<circle cx="264" cy="208" r="11" fill="#d4a017"/><circle cx="242" cy="174" r="8" fill="#d4a017"/><circle cx="266" cy="142" r="6" fill="#d4a017"/>
<path d="M209,293 V320 H236 M276,320 H303 V347" fill="none" stroke="#1b1d21" stroke-width="14" stroke-linejoin="round"/>
<circle cx="209" cy="274" r="19" fill="#d4a017" stroke="#1b1d21" stroke-width="14"/>
<rect x="236" y="300" width="40" height="40" rx="6" fill="#d4a017" stroke="#1b1d21" stroke-width="14"/>
<circle cx="303" cy="366" r="19" fill="#d4a017" stroke="#1b1d21" stroke-width="14"/>
</g>"""

# Light mode (Javlon 2026-11-23): one color map over the finished SVG, so every diagram matches.
# Readability pass (Javlon, 2026-12-22): GRAY is #6f7785 (was #5c6370), so gray bars and outlines reach 3:1 on the
# page; the light green is #178048 (was #1f9d5c), so green numbers reach 4.5:1 on white. No text is drawn in GRAY
# except the "–" of an empty cell; no text sits on a mid-gray fill in green.
LIGHT_MAP = {"#1b1d21": "#ffffff", "#f2efe9": "#1b1d21", "#9aa1ab": "#3f444d", "#8a8f98": "#6b717b",
             "#6f7785": "#7a828f", "#e5484d": "#d1343a", "#34c77b": "#178048", "#24272c": "#f1efea",
             "#2c3036": "#e3e1dc"}
LIGHT_BORDER = "#e3e1dc"


def light(fn):
    """Wrap a diagram: same drawing on white. The flask keeps its dark details; only its light outline turns dark."""
    logo = LOGO.replace("#f2efe9", "#1b1d21")

    def draw(data):
        svg = fn(data).replace(LOGO, "@@LOGO@@")
        svg = re.sub("|".join(LIGHT_MAP), lambda m: LIGHT_MAP[m.group(0)], svg)
        svg = svg.replace("@@LOGO@@", logo)
        w, h = re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups()
        border = (f'<rect x="1" y="1" width="{int(w) - 2}" height="{int(h) - 2}" fill="none" '
                  f'stroke="{LIGHT_BORDER}" stroke-width="2"/>')
        return svg[:-len("</svg>")] + border + "</svg>"
    return draw


def load():
    return {k: json.loads((HERE / f"{k}.json").read_text()) for k in ("counts", "ats_counts", "by_region", "skills", "sources", "deeper", "pay_regions", "all_sources")}


def pct(n, d):
    return 100 * n / d if d else 0.0


def spread(ys, gap):
    """Move end labels apart (top to bottom) so none overlap; returns the new y for each input y, in order."""
    order = sorted(range(len(ys)), key=lambda i: ys[i])
    out = list(ys)
    for a, b in zip(order, order[1:]):
        if out[b] - out[a] < gap:
            out[b] = out[a] + gap
    return out


def lines_chart(series, years, top, x0, x1, y0, y1, label_x, unit_step, phone=False):
    """Shares over the years as lines with a dot per year; a start value on the left, the name and end value
    on the right. series = (name, values, color, bold). phone: the larger type and thicker lines of a phone version."""
    axis, yr, lab, gap, name_dx, year_dy = (26, 28, 30, 46, 104, 56) if phone else (22, 26, 28, 40, 112, 46)
    thick, thin, big_dot, small_dot = (9, 7, 11, 9) if phone else (7, 5, 9, 7)
    xs = [x0 + i * (x1 - x0) / (len(years) - 1) for i in range(len(years))]
    sy = lambda v: y0 - v / top * (y0 - y1)
    b = []
    for v in range(0, int(top) + 1, unit_step):
        b += [line(x0 - 30, sy(v), x1 + 20, sy(v), GRID, 2), text(x0 - 46, sy(v) + 8, f"{v}%", axis, MUTED, MONO, 400, "end")]
    short = phone or (x1 - x0) / (len(years) - 1) < 90  # too narrow for 2019, 2020, ...: write ’19, ’20
    for x, year in zip(xs, years):
        b.append(text(x, y0 + year_dy, f"’{year[2:]}" if short else year, yr, LIGHT, MONO, 700, "middle"))
    ends = spread([sy(v[-1]) for _, v, _, _ in series], gap)
    for (name, vals, color, bold), ey in zip(series, ends):
        pts = " ".join(f"{x:.1f},{sy(v):.1f}" for x, v in zip(xs, vals))
        b.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{thick if bold else thin}" '
                 f'stroke-linejoin="round" stroke-linecap="round"/>')
        b += [dot(x, sy(v), big_dot if bold else small_dot, color) for x, v in zip(xs, vals)]
        b += [text(label_x, ey + 9, f"{vals[-1]:.1f}%", lab, LIGHT if color == GRAY else color, MONO, 800),
              text(label_x + name_dx, ey + 9, name, lab, FG if bold else LIGHT, SANS, 800)]
    return b


# The roles on the trend chart: the three that grew (green), the large ones that held or fell (gray).
# Frontend has its own chart (frontend()), next to the title that took its place.
TREND = (("Backend", "backend", LIGHT, False), ("Staff / principal", "staff", GREEN, True),
         ("SRE / platform", "sre_platform", GRAY, False), ("AI engineer", "ai_engineer", GREEN, True),
         ("Forward deployed", "fde", GREEN, True))


def growth(data):
    """Share of HN "Who is hiring?" posts naming each role, per year. Hacker News is the one source here with
    eight years of history (a job portal shows only the jobs open today); the subtitle names it."""
    by = data["counts"]["by_year"]
    years = sorted(by)
    series = [(name, [pct(by[y][k], by[y]["posts"]) for y in years], c, bold) for name, k, c, bold in TREND]
    total = sum(by[y]["posts"] for y in years)
    b = lines_chart(series, years, 21, 230, 1040, 760, 290, 1100, 3)
    return frame("Three roles grew in job posts",
                 f"share of posts naming the role · HN “Who is hiring?” · {total:,} posts · {years[0]}–{years[-1]}", "".join(b))


GROW_H = 1240
MARK_COLOR = {"up": GREEN, "down": RED, "flat": LIGHT}


def spark(values, x, y, w, h, color):
    top = max(values) or 1
    pts = [(x + i * w / (len(values) - 1), y + h - v / top * h) for i, v in enumerate(values)]
    path = " ".join(f"{px:.1f},{py:.1f}" for px, py in pts)
    return (f'<polyline points="{path}" fill="none" stroke="{color}" stroke-width="3.5" stroke-linejoin="round" '
            f'stroke-linecap="round"/>{dot(pts[-1][0], pts[-1][1], 5.5, color)}')


def pair(a, b):
    d = 2 if max(a, b) < 1 else 1
    return f"{a:.{d}f} → {b:.{d}f}%"


def trend_cell(c, x, y, first):
    """One role in one trend source: the yearly shares as a small line, then first year → last year."""
    if c is None:
        return text(x + 82, y + 26, "–", 22, GRAY, MONO, 700)
    if c["mark"] == "new":
        return text(x, y + 26, f"new in ’{c['years'][0][2:]}: {c['shares'][0]:.1f}%", 22, LIGHT, MONO, 700)
    if c["mark"] == "small":
        return text(x + 82, y + 26, f"{c['counts'][0]} → {c['counts'][-1]}", 22, MUTED, MONO, 700)
    color = MARK_COLOR[c["mark"]]
    lead = (spark(c["shares"], x, y + 9, 64, 20, color) if len(c["shares"]) > 2 and c["years"][0] == first
            else text(x + 6, y + 25, f"’{c['years'][0][2:]} →", 18, MUTED, MONO, 400))
    return lead + text(x + 82, y + 26, pair(c["shares"][0], c["shares"][-1]), 22,
                       FG if c["mark"] == "flat" else color, MONO, 800)


def all_sources(data):
    """Every role in every source: three trends (yearly share as a small line, first → last year) and the
    share of hiring companies in two government portals today."""
    d = data["all_sources"]
    cols = (("Hacker News posts", "hn", "2019"), ("Sweden job ads", "sweden", "2020"), ("Developer survey", "survey", "2023"))
    x0, cw, y0, rh = 448, 278, 330, 38
    b = []
    for j, (head, _, first) in enumerate(cols):
        b += [text(x0 + j * cw, y0 - 44, head, 24, FG, SANS, 800), text(x0 + j * cw, y0 - 16, f"{first} → 2026", 20, MUTED, MONO, 400)]
    tx = x0 + 3 * cw + 20
    b.append(line(tx - 18, y0 - 70, tx - 18, y0 + len(d["rows"]) * rh, GRID, 3))
    for j, head in enumerate(("Germany", "Singapore")):
        cx = tx + 56 + j * 132
        b += [text(cx, y0 - 44, head, 24, FG, SANS, 800, "middle"), text(cx, y0 - 16, "today", 20, MUTED, MONO, 400, "middle")]
    for i, r in enumerate(d["rows"]):
        y = y0 + i * rh
        if i % 2 == 0:
            b.append(rect(70, y + 2, 1460, rh - 4, PANEL, rx=10))
        b.append(text(90, y + 27, r["label"], 24, FG, SANS, 800))
        for j, (_, k, first) in enumerate(cols):
            b.append(trend_cell(r[k], x0 + j * cw, y, first))
        for j, k in enumerate(("germany", "singapore")):
            v = r[k]["share"]
            b.append(text(tx + 56 + j * 132, y + 26, f"{v:.1f}%", 22, FG if v >= 1 else MUTED, MONO, 800, "middle"))
    b.append(text(1520, GROW_H - 40, "green, red: last 2 years against the first 2, a quarter or more · gray: under 50 a year",
                  20, MUTED, MONO, 400, "end"))
    return frame("Which roles grew, source by source",
                 "share of posts, ads or survey answers naming the role · share of hiring companies today",
                 "".join(b), GROW_H)


# Openings on company job boards (view no_hn: the companies not found through HN, so the sources stay apart).
# Grouped by meaning: where the openings are, then the titles the internet calls hot.
HYPE = ((("Where the openings are", None),
         ("Staff / principal", "staff", GREEN), ("AI engineer", "ai_engineer", GREEN),
         ("Forward deployed engineer", "fde", GREEN), ("SRE / platform", "sre_platform", GRAY),
         ("Engineering manager", "eng_manager", GRAY), ("Backend", "backend", GRAY),
         ("Solutions architect", "solutions_architect", GRAY), ("Software architect", "software_architect", GRAY)),
        (("The titles called hot", None),
         ("AI agent engineer", "agent_engineer", GRAY), ("AI security", "ai_security", RED),
         ("AI architect", "ai_architect", RED)))  # prompt engineer left out (Javlon, 2026-12-21): a trend title to avoid, in the text


def hype(data):
    v = data["ats_counts"]["views"]["no_hn"]
    n = v["companies"]
    x0, full, rh = 620, 640, 42
    top = max(pct(v["paths_companies"][k], n) for group in HYPE for _, k, *_ in group[1:])
    scale = full / top
    b, y = [], 270
    for group in HYPE:
        (head, _), rows = group[0], group[1:]
        b.append(text(80, y + 4, head.upper(), 20, MUTED, MONO, 700, extra=' letter-spacing="3"'))
        y += 14
        for label, k, color in rows:
            c = v["paths_companies"][k]
            p = pct(c, n)
            w = max(p * scale, 6)
            one_in = f"1 in {round(n / c)}" if c else "none"
            b += [text(80, y + 32, label, 28, FG, SANS, 800), rect(x0, y + 8, w, 32, color, rx=6),
                  text(x0 + w + 18, y + 34, f"{p:.1f}%", 28, color if color != GRAY else FG, MONO, 800),
                  text(1520, y + 34, one_in, 24, RED if color == RED else LIGHT, MONO, 700, "end")]
            y += rh
        y += 36
    b.append(text(1520, 274, "companies", 20, MUTED, MONO, 400, "end"))
    return frame("The jobs are under other titles",
                 f"share of {n:,} companies with at least one opening · 10 job-board systems · Dec 2026",
                 "".join(b))


REGIONS = (("US", "us"), ("Canada", "canada"), ("UK", "uk"), ("Europe", "europe"), ("Middle\nEast", "middle_east"),
           ("Asia", "asia"), ("Oceania", "oceania"), ("Latin\nAmerica", "latam"), ("CIS", "cis"), ("Africa", "africa"))
REGION_ROWS = (("Staff / principal", "staff"), ("AI engineer", "ai_engineer"), ("Forward deployed", "fde"),
               ("SRE / platform", "sre_platform"), ("Eng. manager", "eng_manager"), ("Backend", "backend"),
               ("Frontend", "frontend"))


def regions(data):
    """A grid: share of each region's hiring companies with an opening for the role. The region that leads a role
    is green. Regions under the floor of 300 jobs are left out."""
    jb, floor = data["by_region"]["job_boards"], data["by_region"]["floors"]["ats"]
    cols = [(name, key) for name, key in REGIONS if jb[key]["jobs"] >= floor]
    left = [name.replace("\n", " ") for name, key in REGIONS if jb[key]["jobs"] < floor]
    x0, y0, rh = 400, 310, 64
    cw = (1520 - x0) / len(cols)
    b = []
    for j, (name, key) in enumerate(cols):
        cx = x0 + j * cw + cw / 2
        for n_line, part in enumerate(reversed(name.split("\n"))):
            b.append(text(cx, y0 - 22 - n_line * 28, part, 24, FG, SANS, 800, "middle"))
    for i, (label, k) in enumerate(REGION_ROWS):
        y = y0 + i * rh
        vals = [pct(jb[key]["paths_companies"][k], jb[key]["companies"]) for _, key in cols]
        top = max(vals)
        b.append(text(80, y + 42, label, 30, FG, SANS, 800))
        for j, p in enumerate(vals):
            x = x0 + j * cw + 6
            lead = p == top
            fill_op = 0.16 + 0.44 * min(p, 35) / 35  # at most 60%, so the number keeps 7:1 on its cell
            b += [rect(x, y + 6, cw - 12, rh - 12, GREEN, rx=10) if lead else
                  rect(x, y + 6, cw - 12, rh - 12, GRAY, rx=10, extra=f' fill-opacity="{fill_op:.2f}"'),
                  text(x + (cw - 12) / 2, y + 42, f"{p:.1f}%", 26, BG if lead else FG, MONO, 800, "middle")]
    b.append(text(80, y0 + len(REGION_ROWS) * rh + 40,
                  "green = the region that leads the role" + (f" · {', '.join(left)}: too few jobs" if left else ""),
                  22, MUTED, MONO, 400))
    return frame("Where you live changes the answer",
                 "share of hiring companies with an opening for the role · company job boards · Dec 2026", "".join(b))


# The frontend title next to the two titles that cover the screen and the service behind it. Three separate lines
# (Javlon, 2026-12-21: no combined "full-stack or product" label; full-stack belongs to the general path).
TITLES = (("Full-stack", "fullstack", LIGHT, False), ("Product engineer", "product_engineer", GREEN, True),
          ("Frontend", "frontend", FG, True))


def frontend(data):
    """Share of HN "Who is hiring?" posts naming the full-stack, product engineer or frontend title."""
    by = data["counts"]["by_year"]
    years = sorted(by)
    series = [(name, [pct(by[y][k], by[y]["posts"]) for y in years], c, bold) for name, k, c, bold in TITLES]
    b = lines_chart(series, years, 18, 230, 1040, 760, 290, 1100, 3)
    return frame("Frontend fell, product engineer rose",
                 f"share of HN “Who is hiring?” posts naming the title · {years[0]}–{years[-1]}", "".join(b))


# Grades from the master note (Javlon, 2026-12-16): outlook, then how far the move is from each start.
# Ease: A about 3 months, B 6-12 months, C 1-2 years, D a hard gate.
GRADES = (("Staff / principal", "A", "C", "C", "C", "C", "C"), ("AI engineer", "A", "A", "B", "A", "C", "B"),
          ("Forward deployed engineer", "A", "B", "B", "B", "C", "B"), ("Product engineer", "B", "B", "B", "B", "B", "C"),
          ("SRE / platform", "B", "B", "C", "B", "C", "-"), ("AI agent engineer", "B", "A", "B", "A", "C", "B"),
          ("Engineering manager", "B", "B", "B", "B", "B", "B"), ("ML / AI infra", "B", "C", "D", "B", "D", "A"),
          ("Systems programming", "C", "C", "D", "C", "C", "C"), ("Mobile", "C", "B", "B", "B", "-", "C"),
          ("ML engineer", "B", "C", "D", "C", "D", "C"), ("Data scientist", "C", "C", "D", "C", "D", "C"),
          ("Solutions architect", "B", "B", "C", "B", "C", "B"), ("Software architect", "C", "C", "C", "C", "C", "C"),
          ("AI security", "C", "D", "D", "D", "D", "D"), ("AI architect", "C", "D", "D", "D", "D", "D"))
STARTS = ("any SWE", "frontend", "backend", "mobile", "DevOps/SRE")
# 2026-12-21 (Javlon): staff ease is C from every start (65% of staff postings ask 8+ years); the prompt engineer
# row is dropped (a trend title to avoid, in the text). Reconsidered the same day: product engineer outlook is B
# (it grows in one source, HN, and is a US startup title), so the three A rows are the three roles of the title;
# software architect is C from every start, as staff is (64% and 65% of their postings ask 8+ years).
# 2026-12-22 (Javlon: "add 2 various roles ... for variability", then "I meant adding roles as columns not rows"):
# two more starts, mobile and DevOps/SRE, as columns; the data engineer and security engineer rows, added by
# misreading that note, are out again (16 rows). The new letters are Claude's draft from the must-have overlap in
# skills.json (mobile: Kotlin, Swift, SDKs, React in 24% of jobs; SRE / platform / DevOps: Python, Kubernetes,
# cloud, observability, IaC); Javlon decides. "-" = the start itself.
# (fill, outline, ink): the two ends are solid (A green, D red), the middle is an outline (B green, C gray), so the
# scale reads in order in both modes; a light-gray B pill was louder than the green A, and near black in light mode.
GRADE_STYLE = {"A": (GREEN, "none", BG), "B": ("none", GREEN, GREEN), "C": ("none", GRAY, LIGHT), "D": (RED, "none", BG)}


def _grade(g, cx, y, w, h, size, sw):
    """One letter in its pill; "-" (the start itself) is a dash without a pill."""
    if g == "-":
        return [text(cx, y + h / 2 + size * 0.34, "–", size, MUTED, MONO, 400, "middle")]
    fill, edge, ink = GRADE_STYLE[g]
    return [rect(cx - w / 2, y, w, h, fill, edge, rx=h / 3.5, sw=sw), text(cx, y + h / 2 + size * 0.34, g, size, ink, MONO, 800, "middle")]


def where_to_go(data):
    y0, rh, xo, xs, cw = 310, 30, 560, 742, 166
    b = [text(xo, y0 - 20, "Outlook", 26, FG, SANS, 800, "middle"),
         text(xs + 2 * cw, y0 - 58, "how far the move is, from", 22, MUTED, MONO, 400, "middle"),
         line(xo + 90, y0 - 80, xo + 90, y0 + len(GRADES) * rh, GRID, 3)]
    b += [text(xs + j * cw, y0 - 20, h, 24, LIGHT, MONO, 700, "middle") for j, h in enumerate(STARTS)]
    for i, (label, *gs) in enumerate(GRADES):
        y = y0 + i * rh
        if i % 2 == 0:
            b.append(rect(70, y + 2, 1460, rh - 4, PANEL, rx=10))
        b.append(text(90, y + 23, label, 23, FG, SANS, 800))
        for j, g in enumerate(gs):
            b += _grade(g, xo if j == 0 else xs + (j - 1) * cw, y + 4, 60, rh - 8, 21, 3)
    b.append(text(1520, H - 40, "move: A ≈ 3 months · B 6–12 months · C 1–2 years · D hard gate · – you are here", 22,
                  MUTED, MONO, 400, "end"))
    return frame("Where to go from where you are",
                 "outlook from the job data · how far the move is from five starts · A best, D worst", "".join(b))


SKILLS = (("Agents", "agents", GREEN, True), ("AI coding tools", "ai_coding_tools", GREEN, True),
          ("Evals", "evals", LIGHT, False), ("MCP", "mcp", GRAY, False))
SKILL_PATHS = (("Product engineer", "product_engineer"), ("AI engineer", "ai_engineer"), ("Forward deployed", "fde"), ("Staff / principal", "staff"),
               ("Frontend", "frontend"), ("Backend", "backend"), ("SRE / platform", "sre_platform"))


def skills(data):
    """Left: share of HN posts naming the skill, per year. Right: share of today's job-board posts per role that
    ask for AI coding tools."""
    tr, pp = data["skills"]["hn_trend"], data["skills"]["per_path"]
    years = sorted(tr)
    series = [(name, [pct(tr[y][k], tr[y]["posts"]) for y in years], c, bold) for name, k, c, bold in SKILLS]
    b = lines_chart(series, years, 12, 190, 600, 760, 320, 640, 3)
    b.append(text(80, 280, "HN “Who is hiring?” posts naming it", 24, MUTED, MONO, 400))
    px, full, rh = 1080, 290, 66
    scale = full / 30
    b += [line(1040, 250, 1040, 800, GRID, 3), text(1080, 280, "job posts asking for AI coding", 24, MUTED, MONO, 400),
          text(1080, 308, "tools today, by role", 24, MUTED, MONO, 400)]
    share = {k: pct(pp[k]["ai_coding_tools"], pp[k]["jobs"]) for _, k in SKILL_PATHS}
    for i, (label, k) in enumerate(sorted(SKILL_PATHS, key=lambda r: -share[r[1]])):  # highest first
        y = 350 + i * rh
        p = share[k]
        w = p * scale
        b += [text(px, y + 20, label, 24, FG, SANS, 800), rect(px, y + 30, w, 22, GREEN, rx=5),
              text(px + w + 14, y + 50, f"{p:.0f}%", 24, FG, MONO, 800)]
    return frame("What job posts started asking for", f"the skills on top of the role · {years[0]}–{years[-1]} and Dec 2026",
                 "".join(b))


# The two skills beyond code that job descriptions name often enough to compare roles: (label, plain meaning, key).
# Security, token cost and agent observability stay under 17% outside security roles, so they are a sentence in the
# article, not a chart (Javlon, 2026-12-21: the five-column grid "reads ambiguous").
BEYOND = (("Product sense", "deciding what to build", "business_product"),
          ("Trade-offs", "explaining a technical choice", "trade_offs"))
BEYOND_PATHS = (("Product engineer", "product_engineer"), ("Forward deployed", "fde"), ("AI engineer", "ai_engineer"),
                ("Eng. manager", "eng_manager"), ("AI agent engineer", "agent_engineer"), ("Staff / principal", "staff"),
                ("Backend", "backend"), ("SRE / platform", "sre_platform"), ("All tech jobs", "all_tech"))


def beyond(data):
    """Two bar panels, same roles in the same order: share of each role's job-board posts naming the skill.
    Green: at least 10% and 1.5x the average tech job (the level-up rule of skills.py; 40%+ is a must).
    The dashed line is the average tech job."""
    pp = data["skills"]["per_path"]
    y0, rh, scale = 350, 46, 9.0
    b = []
    for i, (label, k) in enumerate(BEYOND_PATHS):
        y = y0 + i * rh
        avg = k == "all_tech"
        if i % 2 == 0:
            b.append(rect(70, y + 2, 1460, rh - 4, PANEL, rx=10))
        b.append(text(90, y + 32, label, 26, LIGHT if avg else FG, SANS, 800))
    for j, (head, plain, s) in enumerate(BEYOND):
        x = 420 + j * 590
        base = pct(pp["all_tech"][s], pp["all_tech"]["jobs"])
        b += [text(x, 290, head, 30, FG, SANS, 800), text(x, 324, plain, 22, MUTED, MONO, 400)]
        for i, (_, k) in enumerate(BEYOND_PATHS):
            y = y0 + i * rh
            v = pct(pp[k][s], pp[k]["jobs"])
            win = k != "all_tech" and v >= 10 and v >= 1.5 * base
            end, avg_x = x + v * scale, x + base * scale
            lx = avg_x + 14 if end < avg_x < end + 80 else end + 14  # keep the number clear of the dashed line
            b += [rect(x, y + 12, v * scale, rh - 24, GREEN if win else GRAY, rx=5),
                  text(lx, y + 32, f"{v:.0f}%", 26, FG if win else LIGHT, MONO, 800)]
        b.append(line(x + base * scale, y0 - 4, x + base * scale, y0 + len(BEYOND_PATHS) * rh, LIGHT, 3, "4 10"))
    b.append(text(1520, H - 40, "green: named 1.5x as often as in all tech jobs · dashed: all tech jobs", 22, MUTED,
                  MONO, 400, "end"))
    return frame("Product sense and trade-offs", "share of each role's job descriptions naming the skill · Dec 2026",
                 "".join(b))


SYSTEM_NAMES = {"greenhouse": "Greenhouse", "smartrecruiters": "SmartRecruiters", "ashby": "Ashby", "lever": "Lever"}
FEED_NAMES = (("himalayas", "Himalayas, remote jobs"), ("mcf", "Singapore job portal"), ("ba", "Germany job portal"))


def wedge(cx, cy, r1, r0, a0, a1, fill, opacity):
    """A ring slice from angle a0 to a1 (degrees, 0 = top, clockwise), outer radius r1, inner r0."""
    pt = lambda r, a: (cx + r * math.sin(math.radians(a)), cy - r * math.cos(math.radians(a)))
    (x1, y1), (x2, y2), (x3, y3), (x4, y4) = pt(r1, a0), pt(r1, a1), pt(r0, a1), pt(r0, a0)
    big = 1 if a1 - a0 > 180 else 0
    return (f'<path d="M{x1:.1f},{y1:.1f} A{r1},{r1} 0 {big} 1 {x2:.1f},{y2:.1f} L{x3:.1f},{y3:.1f} '
            f'A{r0},{r0} 0 {big} 0 {x4:.1f},{y4:.1f} Z" fill="{fill}" fill-opacity="{opacity}" stroke="{BG}" '
            f'stroke-width="4" stroke-linejoin="round"/>')


def sources(data):
    """Every open job posting read, by source (sources.json): the company boards by hiring system (green), then the
    job portals and feeds (gray). One ring, the same slices listed on the right."""
    src = data["sources"]
    total, boards = src["total"], src["company_boards"]
    top = [(SYSTEM_NAMES[k], v["jobs"]) for k, v in boards["by_system"].items() if k in SYSTEM_NAMES]
    rest = [v["jobs"] for k, v in boards["by_system"].items() if k not in SYSTEM_NAMES]
    feeds = [(name, src["feeds"][k]) for k, name in FEED_NAMES]
    small = src["smaller_feeds"]
    groups = (("Company job boards", GREEN, (1, .84, .7, .56, .44), top + [(f"{len(rest)} more hiring systems", sum(rest))]),
              ("Job portals and feeds", LIGHT, (1, .8, .62, .46), feeds + [(f"{small['feeds']} smaller feeds", small["jobs"])]))
    cx, cy, b, a, y = 420, 545, [], 0.0, 300
    for head, color, shades, rows in groups:
        n = sum(v for _, v in rows)
        b += [text(800, y, head, 30, FG, SANS, 800), text(1370, y, f"{n:,}", 28, FG, MONO, 800, "end"),
              text(1520, y, f"{pct(n, total):.0f}%", 28, FG, MONO, 800, "end")]
        y += 50
        for (name, v), shade in zip(rows, shades):
            a1 = a + 360 * v / total
            b += [wedge(cx, cy, 245, 140, a, a1, color, shade),
                  f'<rect x="800" y="{y - 22}" width="24" height="24" rx="5" fill="{color}" fill-opacity="{shade}"/>',
                  text(842, y, name, 26, LIGHT, SANS, 700), text(1370, y, f"{v:,}", 26, LIGHT, MONO, 700, "end"),
                  text(1520, y, f"{pct(v, total):.0f}%", 26, LIGHT, MONO, 700, "end")]
            a, y = a1, y + 44
        y += 22
    b += [text(cx, cy + 6, f"{total:,}", 46, FG, MONO, 800, "middle"),
          text(cx, cy + 44, "open job posts", 24, MUTED, MONO, 400, "middle")]
    b.append(text(1520, H - 40, "every posting read, before the tech-title filter", 22, MUTED, MONO, 400, "end"))
    return frame("Where the open jobs come from", "open job postings read, by source · December 2026", "".join(b))


# Posted pay by region (pay_regions.json): rows are the article's roles, columns are (header, source line, source key,
# region key). A column says where its numbers come from, because the sources differ: company job boards in the
# region's own currency, Singapore's job portal, and the Get on Board job board for Latin America.
PAY_ROWS = (("Staff / principal", "staff"), ("AI engineer", "ai_engineer"), ("Forward deployed", "fde"),
            ("Software engineer", "swe"), ("Backend", "backend"), ("Frontend", "frontend"),
            ("Product engineer", "product_engineer"), ("SRE / platform", "sre_platform"),
            ("Solutions architect", "solutions_architect"), ("Software architect", "software_architect"),
            ("Engineering manager", "eng_manager"), ("ML engineer", "ml_engineer"), ("Data engineer", "data_engineer"),
            ("All tech jobs", "all_tech"))
PAY_FEW = 5  # postings: under the floor of 20 a cell is direction only, under this it is left empty
PAY_COLS = (("US", "job boards", "boards", "us"), ("Canada", "job boards", "boards", "canada"),
            ("UK", "job boards", "boards", "uk"), ("Europe", "job boards", "boards", "europe"),
            ("Singapore", "job portal", "singapore", "singapore"), ("Latin\nAmerica", "Get on Board", "latam", "latam"))


def _pay_grid(data):
    """The pay grid's content: (pay_regions, floor, cell(source, region, role, least=floor) -> USD or None,
    columns with 20+ tech postings, rows with two full cells or more, the highest full cell)."""
    pr = data["pay_regions"]
    floor, src = pr["floor"], pr["sources"]

    def cell(s, r, k, least=None):
        c = src.get(s, {}).get(r, {}).get(k)
        return c["mid_usd"] if c and c["n"] >= (least or floor) else None

    cols = [c for c in PAY_COLS if cell(c[2], c[3], "all_tech") is not None]
    rows = [(label, k) for label, k in PAY_ROWS if sum(cell(c[2], c[3], k) is not None for c in cols) >= 2]
    top = max(v for c in cols for _, k in rows if (v := cell(c[2], c[3], k)) is not None)
    return pr, floor, cell, cols, rows, top


def _pay_cell(cell, s, r, k, x, y, w, h, top, size):
    """One pay cell in the box (x, y, w, h): the number, then a bar as long as the pay (the highest cell of the grid
    is the full length). 20+ postings: bold number and a bar. PAY_FEW to 19: the number alone, lighter. Under
    that: a dash. Nothing is drawn behind or around a number (Javlon, 2026-12-22: the filled and dashed cells
    were hard to read, most of all in light mode)."""
    nw = 3 * size  # the width of "$238k" in JetBrains Mono
    v, base, bh = cell(s, r, k), y + h / 2 + size * 0.36, size * 0.46
    if v is not None:
        return [text(x + nw, base, f"${v / 1000:.0f}k", size, FG, MONO, 800, "end"),
                rect(x + nw + 12, y + h / 2 - bh / 2, (w - nw - 12) * v / top, bh, GRAY, rx=4)]
    few = cell(s, r, k, PAY_FEW)
    return [text(x + nw, base, f"${few / 1000:.0f}k" if few else "–", size, LIGHT if few else MUTED, MONO,
                 400 if few else 700, "end")]


def pay(data):
    """A table: the median midpoint of the posted yearly pay range, in USD, per role and region, each number with
    a bar of its size next to it. A bold number with a bar has 20 postings or more (the floor of pay_regions.py);
    a column needs that many tech postings, a row two such cells. A cell with PAY_FEW to 19 postings is a lighter
    number without a bar, as direction only. The bars are gray: pay is not a result of the test."""
    pr, floor, cell, cols, rows, top = _pay_grid(data)
    x0, y0 = 400, 330
    rh = min(54, (800 - y0) / len(rows))
    cw = (1520 - x0) / len(cols)
    b = []
    for j, (name, source, s, r) in enumerate(cols):
        x = x0 + j * cw + 14
        for n_line, part in enumerate(reversed(name.split("\n"))):
            b.append(text(x, y0 - 44 - n_line * 28, part, 24, FG, SANS, 800))
        b.append(text(x, y0 - 16, source, 20, MUTED, MONO, 400))
    for i, (label, k) in enumerate(rows):
        y = y0 + i * rh
        if i % 2 == 0:
            b.append(rect(70, y + 1, 1460, rh - 2, PANEL, rx=10))
        b.append(text(90, y + rh / 2 + 10, label, 27, LIGHT if k == "all_tech" else FG, SANS, 800))
        for j, (_, _, s, r) in enumerate(cols):
            b += _pay_cell(cell, s, r, k, x0 + j * cw + 14, y, cw - 28, rh, top, 26)
    b.append(text(1520, H - 40, f"bar = {floor}+ postings with a pay range · lighter, no bar = {PAY_FEW} to {floor - 1} · – = under {PAY_FEW}",
                  22, MUTED, MONO, 400, "end"))
    return frame("Posted pay by region and role",
                 f"middle of the posted yearly range, USD · job posts · Dec 2026 · ECB rates of {pr['fx']['date']}",
                 "".join(b))


# Posted pay in US job posts (deeper.json), for the roles of the article; the three that grew in green.
POSTED = (("AI architect", "ai_architect", False), ("Engineering manager", "eng_manager", False),
          ("Staff / principal", "staff", True), ("ML engineer", "ml_engineer", False),
          ("AI agent engineer", "agent_engineer", False), ("AI engineer", "ai_engineer", True),
          ("Frontend", "frontend", False), ("Mobile", "mobile", False), ("SRE / platform", "sre_platform", False),
          ("Backend", "backend", False), ("Forward deployed", "fde", True), ("Product engineer", "product_engineer", False),
          ("Software engineer (general)", "swe", False), ("Systems programming", "systems", False),
          ("Solutions architect", "solutions_architect", False), ("Software architect", "software_architect", False))


def posted(data):
    """One row per role: a bar from the median low end to the median high end of the posted yearly range, a mark at
    the median midpoint, and the midpoint as a number. US postings that state a range; rows sorted by midpoint."""
    d = data["deeper"]["paths"]
    rows = sorted(((label, d[k], win) for label, k, win in POSTED), key=lambda r: -r[1]["pay_mid"])
    lo, hi = 150_000, 320_000
    x0, x1, y0, rh = 560, 1300, 290, 32
    sx = lambda v: x0 + (v - lo) / (hi - lo) * (x1 - x0)
    b = []
    for v in range(lo, hi + 1, 50_000):
        b += [line(sx(v), y0 - 8, sx(v), y0 + len(rows) * rh, GRID, 2),
              text(sx(v), y0 - 20, f"${v // 1000}k", 22, MUTED, MONO, 400, "middle")]
    for i, (label, r, win) in enumerate(rows):
        y = y0 + i * rh
        color = GREEN if win else GRAY
        b += [text(80, y + 24, label, 24, FG, SANS, 800),
              rect(sx(r["pay_low"]), y + 9, sx(r["pay_high"]) - sx(r["pay_low"]), rh - 18, color, rx=6),
              rect(sx(r["pay_mid"]) - 4, y + 3, 8, rh - 6, FG, BG, rx=3, sw=2),
              text(1400, y + 24, f"${r['pay_mid'] / 1000:.0f}k", 24, GREEN if win else FG, MONO, 800, "end"),
              text(1520, y + 24, f"{r['us_with_pay']:,}", 22, MUTED, MONO, 400, "end")]
    b += [text(1400, y0 - 20, "middle", 22, MUTED, MONO, 400, "end"), text(1520, y0 - 20, "posts", 22, MUTED, MONO, 400, "end"),
          text(1520, H - 40, "bar: low to high end of the range · green: the three roles that grew", 22, MUTED, MONO,
               400, "end")]
    return frame("Posted pay by role, US", "posted yearly pay range · US job posts that state one · Dec 2026", "".join(b))


# ---------- phone versions of the ten in-text diagrams ----------
# Portrait, 1200 wide: on a 390 px phone the page shows an image about 350 px wide, so 36 px here is about
# 10.5 px there (the wide diagrams' 26 px numbers come out under 6 px). Same data and colours as the wide
# versions; a wide grid is cut into two blocks of columns and a two-panel chart is stacked, so the type can be
# large. First the four grids (2026-12-22), then the other six (Javlon, the same day).
PW = 1200


def frame_p(titles, subtitles, body, h):
    """Phone frame. titles and subtitles are lists of lines; returns the svg. Body starts at head_p()'s y."""
    b = [rect(0, 0, PW, h, BG, rx=0)]
    b += [text(60, 112 + i * 72, t, 60, weight=800) for i, t in enumerate(titles)]
    y = 112 + (len(titles) - 1) * 72
    b.append(rect(60, y + 26, 120, 8, AMBER, rx=4))
    b += [text(60, y + 86 + i * 38, s, 27, MUTED, MONO, 400) for i, s in enumerate(subtitles)]
    return (f'<svg viewBox="0 0 {PW} {h:.0f}" width="{PW}" height="{h:.0f}" xmlns="http://www.w3.org/2000/svg">'
            f'{"".join(b)}{body}<svg x="60" y="{h - 82}" width="48" height="48" viewBox="0 0 512 512">{LOGO}</svg>'
            f'{text(118, h - 44, "ARCHEMIST", 24, MUTED, MONO, 800, extra=SPACED)}</svg>')


def head_p(titles, subtitles):
    """y where the body of a phone frame starts."""
    return 112 + (len(titles) - 1) * 72 + 86 + (len(subtitles) - 1) * 38 + 50


def notes_p(lines, y):
    return [text(60, y + i * 36, s, 26, MUTED, MONO, 400) for i, s in enumerate(lines)]


def regions_phone(data):
    """The regions grid in two blocks of four regions; the leading region of a role is solid green, as on the wide one."""
    jb, floor = data["by_region"]["job_boards"], data["by_region"]["floors"]["ats"]
    cols = [(name, key) for name, key in REGIONS if jb[key]["jobs"] >= floor]
    left = [name.replace("\n", " ") for name, key in REGIONS if jb[key]["jobs"] < floor]
    titles, subs = ["Where you live", "changes the answer"], ["share of hiring companies with an opening", "company job boards · Dec 2026"]
    share = lambda key, k: pct(jb[key]["paths_companies"][k], jb[key]["companies"])
    top = {k: max(share(key, k) for _, key in cols) for _, k in REGION_ROWS}
    x0, cw, rh, y = 460, 170, 78, head_p(titles, subs)
    b = []
    for block in (cols[:len(cols) // 2], cols[len(cols) // 2:]):
        for j, (name, _) in enumerate(block):
            for n_line, part in enumerate(reversed(name.split("\n"))):
                b.append(text(x0 + j * cw + cw / 2, y + 62 - n_line * 34, part, 30, FG, SANS, 800, "middle"))
        y += 84
        for i, (label, k) in enumerate(REGION_ROWS):
            b.append(text(60, y + 50, label, 36, FG, SANS, 800))
            for j, (_, key) in enumerate(block):
                p, x = share(key, k), x0 + j * cw + 6
                lead = p == top[k]
                b += [rect(x, y + 7, cw - 12, rh - 14, GREEN, rx=12) if lead else
                      rect(x, y + 7, cw - 12, rh - 14, GRAY, rx=12, extra=f' fill-opacity="{0.16 + 0.44 * min(p, 35) / 35:.2f}"'),
                      text(x + (cw - 12) / 2, y + 52, f"{p:.1f}%", 38, BG if lead else FG, MONO, 800, "middle")]
            y += rh
        y += 40
    b += notes_p(["green = the region that leads the role"] + ([f"{', '.join(left)}: too few jobs"] if left else []), y + 20)
    return frame_p(titles, subs, "".join(b), y + 190)


def where_to_go_phone(data):
    titles, subs = ["Where to go from where you are"], ["outlook from the job data", "how far the move is from five starts · A best, D worst"]
    xo, xs, cw, rh, y = 486, 612, 124, 62, head_p(titles, subs)
    b = [text(xo, y + 62, "Outlook", 24, FG, SANS, 800, "middle"),
         text(xs + 2 * cw, y + 22, "the move, from", 24, MUTED, MONO, 400, "middle"),
         line(xo + 60, y, xo + 60, y + 84 + len(GRADES) * rh, GRID, 3)]
    b += [text(xs + j * cw, y + 62, h.replace("DevOps/SRE", "DevOps"), 24, LIGHT, MONO, 700, "middle") for j, h in enumerate(STARTS)]
    y += 84
    for i, (label, *gs) in enumerate(GRADES):
        if i % 2 == 0:
            b.append(rect(46, y + 3, PW - 92, rh - 6, PANEL, rx=12))
        b.append(text(60, y + 43, label.replace("Forward deployed engineer", "Forward deployed"), 32, FG, SANS, 800))
        for j, g in enumerate(gs):
            b += _grade(g, xo if j == 0 else xs + (j - 1) * cw, y + 9, 76, rh - 18, 32, 4)
        y += rh
    b += notes_p(["move: A ≈ 3 months · B 6–12 months · C 1–2 years", "D hard gate · – you are here · DevOps = DevOps, SRE, platform"], y + 56)
    return frame_p(titles, subs, "".join(b), y + 220)


def pay_phone(data):
    """The pay table in two blocks of three regions: number, then its bar, as on the wide one."""
    pr, floor, cell, cols, rows, top = _pay_grid(data)
    titles, subs = ["Posted pay by region and role"], ["middle of the posted yearly range, USD", f"job posts · Dec 2026 · ECB rates of {pr['fx']['date']}"]
    x0, cw, rh, y = 444, 232, 64, head_p(titles, subs)
    b = []
    for block in (cols[:len(cols) // 2], cols[len(cols) // 2:]):
        for j, (name, source, _, _) in enumerate(block):
            x = x0 + j * cw + 12
            b += [text(x, y + 44, name.replace("\n", " "), 28 if "\n" in name else 30, FG, SANS, 800),
                  text(x, y + 78, source, 23, MUTED, MONO, 400)]
        y += 96
        for i, (label, k) in enumerate(rows):
            if i % 2 == 0:
                b.append(rect(46, y + 2, PW - 92, rh - 4, PANEL, rx=12))
            b.append(text(60, y + 44, label, 35, LIGHT if k == "all_tech" else FG, SANS, 800))
            for j, (_, _, s, r) in enumerate(block):
                b += _pay_cell(cell, s, r, k, x0 + j * cw + 12, y, cw - 28, rh, top, 40)
            y += rh
        y += 44
    b += notes_p([f"bar = {floor}+ postings with a pay range", f"lighter, no bar = {PAY_FEW} to {floor - 1} · – = under {PAY_FEW}"], y + 20)
    return frame_p(titles, subs, "".join(b), y + 190)


def posted_phone(data):
    """Posted US pay per role: the range as a bar, the middle as a mark and a number. No posts column on the phone."""
    d = data["deeper"]["paths"]
    rows = sorted(((label, d[k], win) for label, k, win in POSTED), key=lambda r: -r[1]["pay_mid"])
    titles, subs = ["Posted pay by role, US"], ["posted yearly pay range, low to high", "US job posts that state one · Dec 2026"]
    lo, hi, x0, x1, rh, y = 150_000, 320_000, 470, 970, 62, head_p(titles, subs)
    sx = lambda v: x0 + (v - lo) / (hi - lo) * (x1 - x0)
    b = [text(1140, y + 30, "middle", 24, MUTED, MONO, 400, "end")]
    for v in range(lo, hi + 1, 50_000):
        b += [line(sx(v), y + 46, sx(v), y + 60 + len(rows) * rh, GRID, 2), text(sx(v), y + 30, f"${v // 1000}k", 24, MUTED, MONO, 400, "middle")]
    y += 60
    for label, r, win in rows:
        color = GREEN if win else GRAY
        b += [text(60, y + 43, label.replace(" (general)", ""), 34, FG, SANS, 800),
              rect(sx(r["pay_low"]), y + 19, sx(r["pay_high"]) - sx(r["pay_low"]), rh - 38, color, rx=8),
              rect(sx(r["pay_mid"]) - 5, y + 10, 10, rh - 20, FG, BG, rx=4, sw=2),
              text(1140, y + 44, f"${r['pay_mid'] / 1000:.0f}k", 38, GREEN if win else FG, MONO, 800, "end")]
        y += rh
    b += notes_p(["bar: low to high end of the range", "green: the three roles that grew"], y + 56)
    return frame_p(titles, subs, "".join(b), y + 220)


def lines_phone(titles, subs, series, years, top, step, head=None, h=600):
    """A phone frame's start with one lines chart under it: (parts, y under the year labels)."""
    y = head_p(titles, subs)
    b = [text(60, y + 30, head, 26, MUTED, MONO, 400)] if head else []
    y += 60 if head else 20
    b += lines_chart(series, years, top, 160, 660, y + h, y, 700, step, phone=True)
    return b, y + h + 56


def growth_phone(data):
    by = data["counts"]["by_year"]
    years = sorted(by)
    series = [(name, [pct(by[y][k], by[y]["posts"]) for y in years], c, bold) for name, k, c, bold in TREND]
    total = sum(by[y]["posts"] for y in years)
    titles = ["Three roles grew in job posts"]
    subs = ["share of posts naming the role", f"HN “Who is hiring?” · {total:,} posts · {years[0]}–{years[-1]}"]
    b, y = lines_phone(titles, subs, series, years, 21, 3)
    return frame_p(titles, subs, "".join(b), y + 150)


def frontend_phone(data):
    by = data["counts"]["by_year"]
    years = sorted(by)
    series = [(name, [pct(by[y][k], by[y]["posts"]) for y in years], c, bold) for name, k, c, bold in TITLES]
    titles = ["Frontend fell,", "product engineer rose"]
    subs = ["share of HN “Who is hiring?” posts", f"naming the title · {years[0]}–{years[-1]}"]
    b, y = lines_phone(titles, subs, series, years, 18, 3)
    return frame_p(titles, subs, "".join(b), y + 150)


def hype_phone(data):
    """The openings by title as bars. No "1 in N" column on the phone: the share is the number."""
    v = data["ats_counts"]["views"]["no_hn"]
    n = v["companies"]
    titles, subs = ["The jobs are", "under other titles"], [f"share of {n:,} companies with an opening", "10 job-board systems · Dec 2026"]
    x0, full, rh, y = 470, 470, 64, head_p(titles, subs)
    scale = full / max(pct(v["paths_companies"][k], n) for group in HYPE for _, k, *_ in group[1:])
    b = []
    for group in HYPE:
        b.append(text(60, y + 34, group[0][0].upper(), 24, MUTED, MONO, 700, extra=' letter-spacing="3"'))
        y += 52
        for label, k, color in group[1:]:
            p = pct(v["paths_companies"][k], n)
            w = max(p * scale, 8)
            b += [text(60, y + 44, label.replace("Forward deployed engineer", "Forward deployed"), 34, FG, SANS, 800),
                  rect(x0, y + 15, w, rh - 30, color, rx=8),
                  text(x0 + w + 16, y + 45, f"{p:.1f}%", 36, color if color != GRAY else FG, MONO, 800)]
            y += rh
        y += 36
    return frame_p(titles, subs, "".join(b), y + 120)


def skills_phone(data):
    """The two panels of the skills chart, one under the other: the skills over the years, then AI coding tools by role."""
    tr, pp = data["skills"]["hn_trend"], data["skills"]["per_path"]
    years = sorted(tr)
    series = [(name, [pct(tr[y][k], tr[y]["posts"]) for y in years], c, bold) for name, k, c, bold in SKILLS]
    titles, subs = ["What job posts", "started asking for"], ["the skills on top of the role", f"{years[0]}–{years[-1]} and Dec 2026"]
    b, y = lines_phone(titles, subs, series, years, 12, 3, "HN “Who is hiring?” posts naming it", 460)
    y += 50
    b += [line(60, y, PW - 60, y, GRID, 3), text(60, y + 62, "job posts asking for AI coding tools", 26, MUTED, MONO, 400),
          text(60, y + 98, "today, by role", 26, MUTED, MONO, 400)]
    y += 126
    x0, rh = 470, 62
    share = {k: pct(pp[k]["ai_coding_tools"], pp[k]["jobs"]) for _, k in SKILL_PATHS}
    scale = 540 / max(share.values())
    for label, k in sorted(SKILL_PATHS, key=lambda r: -share[r[1]]):  # highest first
        w = share[k] * scale
        b += [text(60, y + 43, label, 34, FG, SANS, 800), rect(x0, y + 15, w, rh - 30, GREEN, rx=8),
              text(x0 + w + 16, y + 44, f"{share[k]:.0f}%", 36, FG, MONO, 800)]
        y += rh
    return frame_p(titles, subs, "".join(b), y + 150)


def beyond_phone(data):
    """The two skills as two bar panels, one under the other; same roles, order, colours and dashed average."""
    pp = data["skills"]["per_path"]
    titles, subs = ["Product sense and trade-offs"], ["share of each role's job descriptions", "naming the skill · Dec 2026"]
    x0, rh, scale, y = 470, 58, 11.0, head_p(titles, subs)
    b = []
    for head, plain, s in BEYOND:
        base = pct(pp["all_tech"][s], pp["all_tech"]["jobs"])
        b += [text(60, y + 44, head, 38, FG, SANS, 800), text(60, y + 84, plain, 26, MUTED, MONO, 400)]
        y += 110
        top_y = y
        for i, (label, k) in enumerate(BEYOND_PATHS):
            v = pct(pp[k][s], pp[k]["jobs"])
            win = k != "all_tech" and v >= 10 and v >= 1.5 * base
            end, avg_x = x0 + v * scale, x0 + base * scale
            lx = avg_x + 16 if end < avg_x < end + 100 else end + 16  # keep the number clear of the dashed line
            if i % 2 == 0:
                b.append(rect(46, y + 2, PW - 92, rh - 4, PANEL, rx=12))
            b += [text(60, y + 41, label, 34, LIGHT if k == "all_tech" else FG, SANS, 800),
                  rect(x0, y + 14, v * scale, rh - 28, GREEN if win else GRAY, rx=7),
                  text(lx, y + 42, f"{v:.0f}%", 36, FG if win else LIGHT, MONO, 800)]
            y += rh
        b.append(line(x0 + base * scale, top_y - 4, x0 + base * scale, y, LIGHT, 3, "4 10"))
        y += 50
    b += notes_p(["green: named 1.5x as often as in all tech jobs", "dashed: all tech jobs"], y + 10)
    return frame_p(titles, subs, "".join(b), y + 180)


def sources_phone(data):
    """The sources ring on top, its slices as two lists under it."""
    src = data["sources"]
    total, boards = src["total"], src["company_boards"]
    top = [(SYSTEM_NAMES[k], v["jobs"]) for k, v in boards["by_system"].items() if k in SYSTEM_NAMES]
    rest = [v["jobs"] for k, v in boards["by_system"].items() if k not in SYSTEM_NAMES]
    feeds = [(name, src["feeds"][k]) for k, name in FEED_NAMES]
    small = src["smaller_feeds"]
    groups = (("Company job boards", GREEN, (1, .84, .7, .56, .44), top + [(f"{len(rest)} more hiring systems", sum(rest))]),
              ("Job portals and feeds", LIGHT, (1, .8, .62, .46), feeds + [(f"{small['feeds']} smaller feeds", small["jobs"])]))
    titles, subs = ["Where the open jobs come from"], ["open job postings read, by source", "December 2026"]
    y = head_p(titles, subs)
    cx, cy, a, rows_b, ring = PW / 2, y + 330, 0.0, [], []
    y += 740
    for head, color, shades, rows in groups:
        n = sum(v for _, v in rows)
        rows_b += [text(60, y, head, 36, FG, SANS, 800), text(940, y, f"{n:,}", 34, FG, MONO, 800, "end"),
                   text(1140, y, f"{pct(n, total):.0f}%", 34, FG, MONO, 800, "end")]
        y += 62
        for (name, v), shade in zip(rows, shades):
            a1 = a + 360 * v / total
            ring.append(wedge(cx, cy, 320, 185, a, a1, color, shade))
            rows_b += [f'<rect x="60" y="{y - 27}" width="30" height="30" rx="6" fill="{color}" fill-opacity="{shade}"/>',
                       text(108, y, name, 32, LIGHT, SANS, 700), text(940, y, f"{v:,}", 32, LIGHT, MONO, 700, "end"),
                       text(1140, y, f"{pct(v, total):.0f}%", 32, LIGHT, MONO, 700, "end")]
            a, y = a1, y + 56
        y += 34
    ring += [text(cx, cy + 8, f"{total:,}", 60, FG, MONO, 800, "middle"),
             text(cx, cy + 56, "open job posts", 28, MUTED, MONO, 400, "middle")]
    b = ring + rows_b + notes_p(["every posting read, before the tech-title filter"], y + 10)
    return frame_p(titles, subs, "".join(b), y + 150)


# ---------- covers (1920x1080; no Archemist mark, colour only as small cues) ----------
CW, CH = 1920, 1080


def cover_frame(body):
    return (f'<svg viewBox="0 0 {CW} {CH}" width="{CW}" height="{CH}" xmlns="http://www.w3.org/2000/svg">'
            f'{rect(0, 0, CW, CH, BG, rx=0)}{body}</svg>')


def one_in(data, key):
    v = data["ats_counts"]["views"]["no_hn"]
    return round(v["companies"] / v["paths_companies"][key])


def cover_a(data):
    """The count as a picture: of 280 companies, how many hire each title (1 in 8 against 1 in 35)."""
    v = data["ats_counts"]["views"]["no_hn"]
    b = [text(120, 140, f"open jobs at {v['companies']:,} tech companies · December 2026", 34, LIGHT, MONO, 700),
         text(120, 262, "AI architect is the hot title.", 88, FG, SANS, 800),
         text(120, 370, "The jobs are somewhere else.", 88, FG, SANS, 800), rect(122, 404, 160, 10, AMBER, rx=5)]
    cols, rows, pitch = 28, 10, 28
    for x0, label, key, cue, seed in ((120, "hiring a forward deployed engineer", "fde", GREEN, 8),
                                      (1040, "hiring an AI architect", "ai_architect", RED, 35)):
        n = one_in(data, key)
        lit = set(random.Random(seed).sample(range(cols * rows), round(cols * rows / n)))
        b += [dot(x0 + 12, 492, 11, cue), text(x0 + 38, 504, label, 34, LIGHT, MONO, 700),
              text(x0, 668, f"1 in {n}", 160, FG, MONO, 800)]
        for i in range(cols * rows):
            x, y = x0 + 12 + (i % cols) * pitch, 730 + (i // cols) * pitch
            b.append(dot(x, y, 9 if i in lit else 6, FG if i in lit else GRID))
    return cover_frame("".join(b))


def cover_b(data):
    """Big numbers: the three roles that grew on Hacker News, 2023 to 2026, and the hot title under them."""
    by = data["counts"]["by_year"]
    share = lambda k, y: f"{pct(by[y][k], by[y]['posts']):.1f}%"
    rows = (("Staff engineer", f"{share('staff', '2023')} → {share('staff', '2026')}"),
            ("AI engineer", f"{share('ai_engineer', '2023')} → {share('ai_engineer', '2026')}"),
            ("Forward deployed engineer", f"{by['2023']['fde']} → {by['2026']['fde']} posts"))
    b = [text(120, 140, "Hacker News hiring posts · 2023 → 2026", 34, LIGHT, MONO, 700),
         text(120, 290, "3 roles that grew", 120, FG, SANS, 800), rect(122, 330, 160, 10, AMBER, rx=5)]
    for i, (label, value) in enumerate(rows):
        y = 490 + i * 130
        b += [dot(134, y - 20, 13, GREEN), text(176, y, label, 60, FG, SANS, 800),
              text(1800, y, value, 60, FG, MONO, 800, "end"), line(120, y + 44, 1800, y + 44, GRID, 3)]
    total = sum(by[y]["ai_architect"] for y in by)
    b += [dot(134, 920, 13, RED), text(176, 938, "AI architect", 48, LIGHT, SANS, 800),
          text(1800, 938, f"{total} posts in {len(by)} years", 48, LIGHT, MONO, 800, "end")]
    return cover_frame("".join(b))


def cover_c(data):
    """Stakes: the trend title of 2023 today, and what grew instead."""
    v = data["ats_counts"]["views"]["no_hn"]
    n = v["paths_jobs"]["prompt_engineer"]
    b = [text(120, 140, "prompt engineer · the trend title of 2023", 34, LIGHT, MONO, 700),
         text(120, 420, f"{n} openings", 230, FG, MONO, 800), rect(122, 470, 160, 10, AMBER, rx=5),
         text(120, 580, f"among {v['tech_jobs']:,} open tech jobs", 64, FG, SANS, 800),
         dot(132, 640, 11, RED), text(160, 652, f"{v['companies']:,} companies · December 2026", 32, MUTED, MONO, 400),
         text(120, 820, "what grew in job posts", 34, LIGHT, MONO, 700)]
    x = 120
    for label in ("forward deployed engineer", "AI engineer", "staff engineer"):
        b += [dot(x + 12, 902, 11, GREEN), text(x + 38, 920, label, 50, FG, SANS, 800)]
        x += 38 + len(label) * 27 + 60
    return cover_frame("".join(b))


def cover_d(data):
    """The board: six titles, each with its Hacker News line on one scale and how many companies hire it today."""
    by = data["counts"]["by_year"]
    years = sorted(by)
    v = data["ats_counts"]["views"]["no_hn"]
    rows = (("Staff engineer", "staff", "up"), ("AI engineer", "ai_engineer", "up"), ("Forward deployed engineer", "fde", "up"),
            ("Frontend", "frontend", "down"), ("AI architect", "ai_architect", "hot"), ("Prompt engineer", "prompt_engineer", "hot"))
    series = {k: [pct(by[y][k], by[y]["posts"]) for y in years] for _, k, _ in rows}
    b = [text(120, 120, f"8 years of job posts · open jobs at {v['companies']:,} companies", 32, LIGHT, MONO, 700),
         text(120, 236, "3 roles grew.", 96, FG, SANS, 800), text(120, 346, "The hot AI titles didn’t.", 96, FG, SANS, 800),
         rect(122, 378, 160, 10, AMBER, rx=5),
         text(1010, 446, f"posts ’{years[0][2:]} → ’{years[-1][2:]}, own scale", 26, MUTED, MONO, 400),
         text(1800, 446, "companies hiring", 26, MUTED, MONO, 400, "end")]
    sx, sw, sh, rh = 1010, 380, 58, 94
    for i, (label, k, kind) in enumerate(rows):
        y = 468 + i * rh
        cue = GREEN if kind == "up" else RED if kind == "hot" else LIGHT  # a falling title is not a bad result
        if kind == "hot":
            b.append(dot(140, y + 44, 10, cue))
        else:
            tip, base = (y + 30, y + 56) if kind == "up" else (y + 58, y + 32)
            b.append(f'<polygon points="126,{base} 154,{base} 140,{tip}" fill="{cue}"/>')
        top = max(max(series[k]), 2.0)  # % of posts; under 2% a line stays near the floor
        pts = [(sx + j * sw / (len(years) - 1), y + 14 + sh - val / top * sh) for j, val in enumerate(series[k])]
        path = " ".join(f"{px:.1f},{py:.1f}" for px, py in pts)
        n = v["paths_companies"][k]
        b += [text(184, y + 60, label, 52, FG if kind != "hot" else LIGHT, SANS, 800),
              f'<polyline points="{path}" fill="none" stroke="{FG}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>',
              dot(pts[-1][0], pts[-1][1], 9, cue), text(1800, y + 60, f"1 in {round(v['companies'] / n)}", 52, FG, MONO, 800, "end"),
              line(120, y + rh - 4, 1800, y + rh - 4, GRID, 2)]
    return cover_frame("".join(b))


def cover_e(data):
    """Curiosity and one big number: the role most engineers can't explain, next to the title every list names."""
    by = data["counts"]["by_year"]
    total = sum(by[y]["ai_architect"] for y in by)
    b = [text(120, 130, "Hacker News job posts · 2023 → 2026", 34, LIGHT, MONO, 700),
         text(120, 470, f"{by['2023']['fde']} → {by['2026']['fde']}", 330, FG, MONO, 800), rect(122, 530, 160, 10, AMBER, rx=5),
         dot(136, 640, 13, GREEN), text(176, 664, "forward deployed engineer", 84, FG, SANS, 800),
         text(120, 760, "the role most engineers can’t explain", 40, LIGHT, MONO, 700),
         line(120, 836, 1800, 836, GRID, 3),
         dot(136, 926, 13, RED), text(176, 946, "AI architect", 64, LIGHT, SANS, 800),
         text(1800, 946, f"{total} posts in {len(by)} years", 64, LIGHT, MONO, 800, "end")]
    return cover_frame("".join(b))


# ---------- cover F: where the pay is, as heat on a dotted world map ----------
# Land outlines: Natural Earth 1:110m land (public domain, naturalearthdata.com), drawn as dots.
LAND = HERE / "ne_110m_land.geojson"
# region -> (label, pay_regions.json source and key, where the label sits (lat, lon), leader target or None).
# A label sits on its own region; the two regions too small for that (UK, Singapore) get a line to their place.
MAP_REGIONS = {
    "us": ("US", "boards", "us", (40.0, -99.0), None),
    "canada": ("Canada", "boards", "canada", (60.0, -108.0), None),
    "uk": ("UK", "boards", "uk", (58.5, -30.0), (54.0, -2.5)),
    "europe": ("Europe", "boards", "europe", (48.5, 17.0), None),
    "singapore": ("Singapore", "singapore", "singapore", (-17.0, 97.0), (1.3, 103.8)),
    "latam": ("Latin America", "latam", "latam", (-9.0, -57.0), None),
    # too few job posts state pay in these five: the developer survey's median instead, drawn as open dots
    "middle_east": ("Middle East", "survey", "middle_east", (25.5, 46.5), None),
    "cis": ("CIS", "survey", "cis", (61.0, 88.0), None),
    "africa": ("Africa", "survey", "africa", (5.0, 21.0), None),
    "asia": ("Asia", "survey", "asia", (30.0, 100.0), None),
    "oceania": ("Oceania", "survey", "oceania", (-25.0, 135.0), None),
}
US_OUTLINE = ((-124.7, 48.5), (-95.0, 49.0), (-83.0, 46.0), (-82.5, 42.0), (-75.0, 45.0), (-67.0, 47.3), (-67.0, 44.5),
              (-70.0, 41.5), (-75.5, 35.5), (-81.0, 31.0), (-80.0, 25.2), (-82.0, 25.0), (-84.0, 30.0), (-89.5, 29.0),
              (-94.0, 29.3), (-97.3, 26.0), (-99.5, 27.5), (-101.5, 29.8), (-104.5, 29.5), (-106.5, 31.8),
              (-111.0, 31.3), (-114.8, 32.5), (-117.2, 32.5), (-124.5, 40.5))  # (lon, lat), the contiguous states


def _in_ring(lat, lon, ring):
    hit, j = False, len(ring) - 1
    for i in range(len(ring)):
        (xi, yi), (xj, yj) = ring[i], ring[j]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def map_region(lat, lon):
    """The lab's region (region.py) of a land dot, from rough borders: good for dots two degrees apart, not for
    a border town. None for land with no pay figure on the cover (Greenland)."""
    if -73 < lon < -11 and lat > 59.5 and (lon > -57 or (lat > 76.5 and lon > -67)):
        return "europe" if lon > -25 and lat < 67 else None  # Iceland counts for Europe; Greenland has no figure
    if lon < -169 and lat > 64:
        return "cis"  # the far east of Russia, past the date line
    if lon < -141 and lat > 54:
        return "us"  # Alaska
    if lon < -30:  # the Americas
        if _in_ring(lat, lon, US_OUTLINE) or (lon < -150 and lat < 30):  # Hawaii
            return "us"
        if lat >= 41.5 and -141 <= lon <= -52:
            return "canada"
        return "latam" if lat < 33 else "us"  # coast dots just outside the rough outline
    if 49.9 <= lat <= 60.9 and -8.2 <= lon <= 1.8 and not (lon < -5.4 and lat < 54.0) and not (lat < 50.6 and lon > -1.9):
        return "uk"
    if -18 <= lon <= 52 and lat > -35.5:  # Africa, with Egypt in the Middle East as in the survey
        red_sea = 32.5 + (30 - lat) * 0.617
        if ((lon < -1.5 and lat < 35.95) or (-1.5 <= lon < 11.5 and lat < 37.5) or (11.5 <= lon < 25 and lat < 33.5)
                or (25 <= lon < 35 and lat < 22)
                or (lon >= 35 and lat < 22 and (lon < red_sea or (lat < 12.5 and lon <= 51.5)))):
            return "africa"
        if 25 <= lon < 35 and 22 <= lat < 31.7:
            return "middle_east"
    if 34.3 <= lon <= 61.5 and 12 <= lat < 38.5:  # the Levant, Arabia, Iraq, Iran
        if not (lon < 44.5 and lat >= 37.2) and not (lon > 48.5 and lat >= 37.5):
            return "middle_east"
    if 35 <= lat <= 72 and -25 <= lon <= 46.5:  # Europe with Turkey, Ukraine and Georgia; Belarus and Russia are CIS
        edge = (31 if lat >= 60 else 28 if lat >= 56 else 26 if lat >= 54 else 23.7 if lat >= 51.5 else 40 if lat >= 44
                else 46.5 if lat >= 41 else 44.5)
        if lon <= edge and not (lat < 41.2 and lon > 43.5):
            return "europe"
    if lon >= 23.7:  # the CIS: Belarus, Russia, the Caucasus republics, Central Asia
        south = (41.2 if lon < 43.5 else 38.4 if lon < 50.4 else 37.2 if lon < 73.5 else 40 if lon < 80 else 45.5 if lon < 87.3
                 else 50 if lon < 98 else 51 if lon < 116 else 50 if lon < 120 else 53.5 if lon < 126 else 50 if lon < 131
                 else 45.5 if lon < 140 else 46)
        if lat >= south:
            return "cis"
    if lon >= 60:  # the survey's Asia (South, East and Southeast) and Oceania
        return "oceania" if (lon >= 110 and lat <= -10) or (lon >= 141 and lat < 0) else "asia"
    return "middle_east" if lon >= 34 else None


def _map_pay(data):
    """region -> (pay in USD, True when it is the survey's figure)."""
    src = data["pay_regions"]["sources"]
    return {r: (src[s][k]["all_developers" if s == "survey" else "all_tech"]["mid_usd"], s == "survey")
            for r, (_, s, k, _, _) in MAP_REGIONS.items()}


COVER_ROLES = (("Staff engineer", "staff"), ("AI engineer", "ai_engineer"), ("Forward deployed", "fde"))


def _land_test():
    rings = []
    for feat in json.loads(LAND.read_text())["features"]:
        ring = feat["geometry"]["coordinates"][0]
        xs, ys = [q[0] for q in ring], [q[1] for q in ring]
        rings.append((min(xs), max(xs), min(ys), max(ys), ring))

    def inside(lat, lon):
        for x0, x1, y0, y1, ring in rings:
            if not (x0 <= lon <= x1 and y0 <= lat <= y1):
                continue
            hit, j = False, len(ring) - 1
            for i in range(len(ring)):
                (xi, yi), (xj, yj) = ring[i][:2], ring[j][:2]
                if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                    hit = not hit
                j = i
            if hit:
                return True
        return False
    return inside


def _cover_head(data, x_roles):
    """Headline on the left; on the right the three roles with the US posted pay range, and the hot title under them."""
    v = data["ats_counts"]["views"]["no_hn"]
    paths = data["deeper"]["paths"]
    total = data["sources"]["total"]  # open postings read; "200k+" is this number rounded down
    b = [text(120, 112, f"{total // 1000}k+ job posts analyzed · December 2026", 30, LIGHT, MONO, 700),
         # "for 2027": the counts are open jobs in December 2026, read for next year's decisions
         text(120, 232, "The job map for 2027", 88, FG, SANS, 800), rect(122, 262, 160, 10, AMBER, rx=5),
         text(120, 322, "the roles that grew · what they pay · by region", 30, LIGHT, MONO, 700), text(1800, 112, "US posted pay range", 26, MUTED, MONO, 400, "end")]
    for i, (label, k) in enumerate(COVER_ROLES):
        y = 132 + i * 72
        b += [f'<polygon points="{x_roles},{y + 46} {x_roles + 24},{y + 46} {x_roles + 12},{y + 24}" fill="{GREEN}"/>',
              text(x_roles + 44, y + 50, label, 38, FG, SANS, 800),
              text(1800, y + 50, f"${paths[k]['pay_low'] / 1000:.0f}k – ${paths[k]['pay_high'] / 1000:.0f}k", 34, FG, MONO, 800, "end"),
              line(x_roles, y + 70, 1800, y + 70, GRID, 2)]
    n = round(v["companies"] / v["paths_companies"]["ai_architect"])
    y = 132 + len(COVER_ROLES) * 72  # the hot title as a fourth row in the same type; only its cue differs
    b += [dot(x_roles + 12, y + 36, 10, RED), text(x_roles + 44, y + 50, "AI architect", 38, FG, SANS, 800),
          text(1800, y + 50, f"1 in {n} hiring", 34, FG, MONO, 800, "end")]
    return b


def cover_map(hot):
    def draw(data):
        """Flat dotted world map: every land dot takes the strength of its region's pay. Filled dots are the
        middle of posted pay for all tech jobs; open dots are the developer survey's median, for the five
        regions where too few job posts state a range."""
        pay = _map_pay(data)
        top = max(v for v, _ in pay.values())
        x0, y0, w, lat_top, lat_bottom = 120, 430, 1680, 76.0, -56.0
        h = w * (lat_top - lat_bottom) / 360

        def px(lat, lon):
            return x0 + (lon + 180) / 360 * w, y0 + (lat_top - lat) / (lat_top - lat_bottom) * h
        inside, step, dots = _land_test(), 2.0, []
        for r in range(int((lat_top - lat_bottom) / step)):
            lat = lat_top - (r + 0.5) * step
            for c in range(int(360 / step)):
                lon = -180 + (c + (0.5 if r % 2 else 0.0)) * step + 0.5
                if lon >= 180 or not inside(lat, lon):
                    continue
                x, y = px(lat, lon)
                region = map_region(lat, lon)
                if region is None:
                    dots.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.6" fill="{GRAY}" opacity="0.45"/>')
                    continue
                value, from_survey = pay[region]
                strength = 0.3 + 0.7 * value / top
                dots.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.7" fill="none" stroke="{hot}" stroke-width="1.7" '
                            f'opacity="{strength + 0.15:.2f}"/>' if from_survey else
                            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.5" fill="{hot}" opacity="{strength:.2f}"/>')
        halo = f' paint-order="stroke" stroke="{BG}" stroke-width="11" stroke-linejoin="round"'
        labels = []
        for region, (name, _, _, at, target) in MAP_REGIONS.items():
            x, y = px(*at)
            value, from_survey = pay[region]
            amount = f"${value / 1000:.0f}k" + ("*" if from_survey else "")
            if target:  # a line from the edge of the label to the place it names
                tx, ty = px(*target)
                half = max(len(name) * 15, len(amount) * 26.4) / 2 + 16
                sx, sy = (x, y - 44 if ty < y else y + 48) if abs(tx - x) < half else (x + (half if tx > x else -half), y + 12)
                labels += [line(sx, sy, tx, ty, FG, 3), dot(tx, ty, 7, FG, BG)]
            labels += [text(x, y - 12, name, 25, LIGHT, MONO, 700, "middle", halo),
                       text(x, y + 32, amount, 44, FG, MONO, 800, "middle", halo)]
        b = _cover_head(data, 1100) + dots + labels
        b.append(text(1800, 1046, "● posted pay, all tech jobs · ○ * developer survey (no posted pay) · USD",
                      24, MUTED, MONO, 400, "end"))
        return cover_frame("".join(b))
    return draw


WARM = "#f0a23a"  # a heat hue for the warm variants only; not the brand gold, and not used in any in-text diagram


BASE = {"Career - 1 Growth": growth, "Career - 2 Hype": hype, "Career - 3 Regions": regions,
        "Career - 4 Frontend": frontend, "Career - 5 Where to go": where_to_go, "Career - 6 Skills": skills,
        "Career - 7 Beyond code": beyond, "Career - 8 Sources": sources, "Career - 9 Pay": pay, "Career - 10 Posted pay": posted,
        "Career - 11 All sources": all_sources, "Career - Cover A": cover_a, "Career - Cover B": cover_b, "Career - Cover C": cover_c,
        "Career - Cover D": cover_d, "Career - Cover E": cover_e,
        "Career - Cover F": cover_map(FG), "Career - Cover F warm": cover_map(WARM),
        "Career - 3 Regions Phone": regions_phone, "Career - 5 Where to go Phone": where_to_go_phone,
        "Career - 9 Pay Phone": pay_phone, "Career - 10 Posted pay Phone": posted_phone,
        "Career - 1 Growth Phone": growth_phone, "Career - 2 Hype Phone": hype_phone,
        "Career - 4 Frontend Phone": frontend_phone, "Career - 6 Skills Phone": skills_phone,
        "Career - 7 Beyond code Phone": beyond_phone, "Career - 8 Sources Phone": sources_phone}
DIAGRAMS = {f"{k}{m}": (light(fn) if m else fn) for k, fn in BASE.items() for m in ("", " Light")}
SIZES = {f"Career - Cover {c}{m}": (CW, CH, 1)
         for c in ("A", "B", "C", "D", "E", "F", "F warm") for m in ("", " Light")}
SIZES.update({f"Career - 11 All sources{m}": (W, GROW_H, 2) for m in ("", " Light")})
FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800'
         '&family=JetBrains+Mono:wght@400;700;800&display=block" rel="stylesheet">')


def render(name, svg, out):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "d.html"
        page.write_text(f'<!doctype html><html><head><meta charset="utf-8">{FONTS}'
                        f'<style>html,body{{margin:0;background:{BG}}}</style></head><body>{svg}</body></html>',
                        encoding="utf-8")
        w, h = map(int, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())  # the drawing says its own size
        scale = SIZES.get(name, (W, H, 2))[2]
        subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", f"--window-size={w},{h}",
                        f"--force-device-scale-factor={scale}", "--virtual-time-budget=8000",
                        f"--screenshot={out / (name + '.png')}", page.as_uri()], check=True, capture_output=True)
    print(out / f"{name}.png")


if __name__ == "__main__":
    out = Path(sys.argv[1])
    data = load()
    out.mkdir(parents=True, exist_ok=True)
    only = sys.argv[2:]
    for name, fn in DIAGRAMS.items():
        if not only or any(o in name for o in only):
            render(name, fn(data), out)
