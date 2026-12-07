"""Render the article diagrams and the cover as PNG (Archemist style: charcoal, big type, green = win,
gray = neutral, red = bad). Usage: python3 diagrams.py OUT_DIR
Numbers come from the EC2 reference runs (cpu-run*.json, cpu-rustfast-run*.json, api-run*.json, compat.json);
times are shown as one number, the average of the two runs.
Needs Google Chrome; fonts from Google Fonts. Helpers and light() are copied from 09-cold-cache/diagrams.py.
Icons: Lucide (icons/, ISC license); Python logo from Devicon (MIT), Rust logo from Simple Icons (CC0).
"""
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).parent
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
W, H = 1600, 900
BG, FG, MUTED, GRAY, LIGHT = "#1b1d21", "#f2efe9", "#8a8f98", "#5c6370", "#9aa1ab"
GREEN, RED, AMBER = "#34c77b", "#e5484d", "#d4a017"
PANEL, GRID = "#24272c", "#2c3036"
SANS, MONO = "Inter", "JetBrains Mono"
DEFS = f"""<defs>
<linearGradient id="gRed" x1="0" x2="1"><stop offset="0" stop-color="{RED}"/><stop offset="1" stop-color="{RED}"/></linearGradient>
<linearGradient id="gGreen" x1="0" x2="1"><stop offset="0" stop-color="{GREEN}"/><stop offset="1" stop-color="{GREEN}"/></linearGradient>
<linearGradient id="aRed" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="{RED}" stop-opacity="0.35"/><stop offset="1" stop-color="{RED}" stop-opacity="0"/></linearGradient>
</defs>"""
SPACED = ' letter-spacing="6"'


def text(x, y, s, size, color=FG, font=SANS, weight=700, anchor="start", extra=""):
    return (f'<text x="{x}" y="{y}" font-family="{font}" font-weight="{weight}" font-size="{size}" '
            f'fill="{color}" text-anchor="{anchor}"{extra}>{s}</text>')


def rect(x, y, w, h, fill="none", stroke="none", rx=14, dash=None, sw=4):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w, 0):.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>')


def line(x1, y1, x2, y2, color, sw=4, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round"{d}/>')


def arrow(x1, y1, x2, y2, color=LIGHT, sw=4, dash=None):
    """A line with a head at (x2, y2); horizontal or vertical only."""
    if y1 == y2:
        d = 1 if x2 > x1 else -1
        head = f"{x2},{y2} {x2 - d * 18},{y2 - 10} {x2 - d * 18},{y2 + 10}"
        body = line(x1, y1, x2 - d * 14, y2, color, sw, dash)
    else:
        d = 1 if y2 > y1 else -1
        head = f"{x2},{y2} {x2 - 10},{y2 - d * 18} {x2 + 10},{y2 - d * 18}"
        body = line(x1, y1, x2, y2 - d * 14, color, sw, dash)
    return body + f'<polygon points="{head}" fill="{color}"/>'


def box(x, y, w, h, label, fill=GRAY, color=FG, size=34, stroke="none", dash=None):
    return (rect(x, y, w, h, fill, stroke, rx=14, dash=dash) +
            text(x + w / 2, y + h / 2 + size * 0.36, label, size, color, MONO, 800, "middle"))


def frame(title, subtitle, body):
    return (f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg">{DEFS}'
            f'{rect(0, 0, W, H, BG, rx=0)}{text(80, 120, title, 72, weight=800)}'
            f'{rect(80, 146, 120, 8, AMBER, rx=4)}{text(80, 210, subtitle, 30, MUTED, MONO, 400)}{body}'
            f'<svg x="80" y="{H - 78}" width="48" height="48" viewBox="0 0 512 512">{LOGO}</svg>'
            f'{text(138, H - 40, "ARCHEMIST", 24, MUTED, MONO, 800, extra=SPACED)}</svg>')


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


def tech_icon(name, x, y, size):
    """An official tech logo (public SVG next to this script), nested at (x, y), size px tall."""
    svg = (HERE / f"{name}.svg").read_text(encoding="utf-8")
    svg = svg[svg.index("<svg"):]
    head, body = svg.split(">", 1)
    vb = re.search(r'viewBox="([^"]+)"', head).group(1)
    return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="{vb}">{body}'


# Light mode (Javlon 2026-11-23): one color map over the finished SVG, so every diagram matches.
# White page with a thin border (Medium, LinkedIn and the site's light theme are white), darker gray boxes,
# solid red and green bars and the flask in the footer (both now in the dark versions too).
LIGHT_MAP = {"#1b1d21": "#ffffff", "#f2efe9": "#1b1d21", "#9aa1ab": "#3f444d", "#8a8f98": "#6b717b",
             "#5c6370": "#868e9c", "#e5484d": "#d1343a", "#34c77b": "#1f9d5c", "#24272c": "#f1efea",
             "#2c3036": "#e3e1dc"}
LIGHT_BORDER = "#e3e1dc"


def light(fn):
    """Wrap a diagram: same drawing on white. The flask keeps its dark details; only its light outline turns dark."""
    logo = LOGO.replace("#f2efe9", "#1b1d21")

    def draw(data):
        svg = fn(data).replace(LOGO, "@@LOGO@@").replace("url(#gRed)", RED).replace("url(#gGreen)", GREEN)
        svg = re.sub("|".join(LIGHT_MAP), lambda m: LIGHT_MAP[m.group(0)], svg)
        svg = svg.replace("@@LOGO@@", logo)
        w, h = re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups()
        border = (f'<rect x="1" y="1" width="{int(w) - 2}" height="{int(h) - 2}" fill="none" '
                  f'stroke="{LIGHT_BORDER}" stroke-width="2"/>')
        return svg[:-len("</svg>")] + border + "</svg>"
    return draw


def span(lo, hi, fmt="{:,.0f}"):
    return fmt.format(lo) if lo == hi else f"{fmt.format(lo)}–{fmt.format(hi)}"


def icon(name, x, y, size, color=LIGHT, sw=2):
    """A Lucide icon (icons/<name>.svg, ISC license) drawn as strokes in the given color."""
    svg = (HERE / "icons" / f"{name}.svg").read_text(encoding="utf-8")
    body = svg[svg.index(">", svg.index("<svg")) + 1:svg.rindex("</svg>")]
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
            f'stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{body}</svg>')


def logo(name, x, y, size, color=LIGHT):
    """A one-color tech logo (Simple Icons path: redis.svg, postgresql-mono.svg) in a palette color."""
    svg = (HERE / f"{name}.svg").read_text(encoding="utf-8")
    body = svg[svg.index(">", svg.index("<svg")) + 1:svg.rindex("</svg>")]
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{size}" height="{size}" viewBox="0 0 24 24">'
            f'<g fill="{color}">{body}</g></svg>')


def person(x, y, size, color):
    """A reader: a filled head and shoulders, readable at small sizes."""
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{size}" height="{size}" viewBox="0 0 24 24">'
            f'<circle cx="12" cy="7.5" r="4.5" fill="{color}"/>'
            f'<path d="M3.5 22c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5z" fill="{color}"/></svg>')


def card(x, y, w, h, stroke=GRID, dash=None, fill=PANEL, sw=3):
    return rect(x, y, w, h, fill, stroke, rx=22, dash=dash, sw=sw)


def rows(name):
    return [json.loads(l) for l in (HERE / name).read_text().splitlines() if l.strip()]


def load():
    return {"cpu": [rows("cpu-run1.json"), rows("cpu-run2.json")],
            "api": [rows("api-run1.json"), rows("api-run2.json")], "compat": rows("compat.json"),
            # follow-up run of 2026-12-07: the Rust function with the loop fixed too, with its own baseline rows
            "cpu2": [rows("cpu-rustfast-run1.json"), rows("cpu-rustfast-run2.json")],
            # follow-up run 2: the whole job as a standalone Rust program (no Python), with its own baseline rows
            "cpu3": [rows("cpu-rustpure-run1.json"), rows("cpu-rustpure-run2.json")],
            # follow-up run 3: the API as a Rust program, with CPython 3.12 and 3.14t in the same run
            "api2": [rows("api-rust-run1.json"), rows("api-rust-run2.json")]}


def cpu(data, runtime, variant, jit=False, src="cpu"):
    """(min, max) of the median seconds over the two runs; the first match is the single-thread table row."""
    vals = [next(d["median_s"] for d in run if d["runtime"] == runtime and d["variant"] == variant
                 and bool(d.get("jit")) == jit and d["threads"] == 1) for run in data[src]]
    return min(vals), max(vals)


def api(data, runtime, rps, key, jit=False, lib="json", src="api"):
    vals = [next(d[key] for d in run if d["runtime"] == runtime and d["rps"] == rps and bool(d["jit"]) == jit
                 and d["json"] == lib) for run in data[src]]
    return min(vals), max(vals)


def one(lo, hi, unit="s"):
    """One number per bar: the average of the two EC2 runs, two digits (4.0 s, 0.20 s, 6.6 ms)."""
    v = (lo + hi) / 2
    return (f"{v:.1f}" if v >= 1 else f"{v:.2f}") + f" {unit}"


def py_icon(x, y, size):
    return tech_icon("python", x, y, size)


def rust_icon(x, y, size):
    svg = (HERE / "rust.svg").read_text(encoding="utf-8")
    body = svg[svg.index(">", svg.index("<svg")) + 1:svg.rindex("</svg>")]
    return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 24 24"><g fill="{FG}">{body}</g></svg>'


# Green = the win. Two bars win: the fastest overall (the whole job in Rust) and the fastest that is still Python.
RUST_C = GREEN
# The steps as boxes, cheapest change first; each box holds the ways to run the job at that step.
# PyPy reports jit=True in the result files. PyPy and the Rust function with the loop fixed come from the follow-up
# run (cpu2), so they are compared inside one run; the Rust program comes from follow-up run 2 (cpu3).
# The direct ports (0.26 s from CPython, 0.16 s standalone) are in the README, not on the diagram.
LADDER = ((("same code,", "another runtime"), py_icon, (
              ("CPython 3.12", "start", "cpython3.12", "naive", False, "cpu"),
              ("CPython 3.14", "", "cpython3.14", "naive", False, "cpu"),
              ("CPython 3.14 + JIT", "", "cpython3.14", "naive", True, "cpu"),
              ("PyPy 3.11", "", "pypy3.11", "naive", True, "cpu"))),
          (("one loop fixed,", "still Python"), py_icon, (
              ("CPython 3.12", "", "cpython3.12", "fast", False, "cpu"),
              ("+ Cython", "", "cpython3.12", "cython", False, "cpu"),
              ("+ mypyc", "", "cpython3.12", "mypyc", False, "cpu"),
              ("PyPy 3.11", "", "pypy3.11", "fast", True, "cpu2"))),
          (("one function in Rust",), rust_icon, (
              ("called from Python", "", "cpython3.12", "rustfast", False, "cpu2"),)),
          (("everything in Rust",), rust_icon, (
              ("no Python left", "", "rust-pure", "fast", False, "cpu3"),)))
WINS = {("pypy3.11", "fast"): (GREEN, "fastest Python"), ("rust-pure", "fast"): (None, "fastest")}


def ladder(data):
    """Four boxes, one per step (cheapest change first); inside, every way to run the job as a bar on one time scale."""
    x0, full, y, rh = 760, 470, 240, 38
    scale = full / 4.5
    b = []
    for n, (title, mark, steps) in enumerate(LADDER, 1):
        h = max(len(steps) * rh + 22, 82)
        b += [card(80, y, 1440, h), mark(106, y + 14, 26), text(144, y + 35, f"STEP {n}", 20, MUTED, MONO, 700, extra=' letter-spacing="3"')]
        for k, part in enumerate(title):
            b.append(text(106, y + 68 + k * 32, part, 26, FG, SANS, 800))
        ry = y + (h - len(steps) * rh) / 2
        for label, note, rt, variant, jit, src in steps:
            base = cpu(data, "cpython3.12", "naive", src=src)   # each bar against the start of its own run
            lo, hi = cpu(data, rt, variant, jit, src)
            win = WINS.get((rt, variant))
            color = (win[0] or RUST_C) if win else (LIGHT if (rt, variant) == ("cpython3.12", "naive") else GRAY)
            w = max((lo + hi) / 2 * scale, 6)
            t = one(lo, hi)
            b += [text(450, ry + 27, label, 26, FG, SANS, 800), rect(x0, ry + 5, w, 28, color, rx=6),
                  text(x0 + w + 16, ry + 28, t, 26, color if win else FG, MONO, 800)]
            if note:
                b.append(text(450 + len(label) * 15 + 14, ry + 26, note, 20, MUTED, MONO, 400))
            if win:
                b.append(text(x0 + w + 16 + len(t) * 15.6 + 20, ry + 27, win[1], 22, color, MONO, 700))
            ratio = (base[0] + base[1]) / (lo + hi)
            if ratio >= 1.05:
                b.append(text(1496, ry + 28, f"{ratio:.1f}×" if ratio < 10 else f"{ratio:.0f}×", 26,
                              color if win else LIGHT, MONO, 800, "end"))
            ry += rh
        y += h + 10
    return frame("One job, ten ways to run it", "100,000 orders priced · average of 2 EC2 runs · × = faster than the start",
                 "".join(b))


def cpu_pct(lo, hi):
    """Server CPU comes from ps in whole seconds over 20 s, so in 5% steps; under one step is shown as <5%."""
    return "<5%" if hi == 0 else span(lo, hi) + "%"


def api_time(data):
    """Median response time at 1,000 requests a second: the wait is the same, only the code's part can change."""
    x0, full, rh = 560, 600, 78
    scale = full / 8.0
    cases = (("CPython 3.12", py_icon, "cpython3.12", False, "json", "api"),
             ("CPython 3.14", py_icon, "cpython3.14", False, "json", "api"),
             ("CPython 3.14 + JIT", py_icon, "cpython3.14", True, "json", "api"),
             ("PyPy 3.11", py_icon, "pypy3.11", True, "json", "api"),
             ("3.12 + orjson (Rust)", py_icon, "cpython3.12", False, "orjson", "api"),
             ("Rust, no Python", rust_icon, "rust", False, "json", "api2"))   # the Rust row is from follow-up run 3
    b = [icon("clock", x0, 238, 28, MUTED), text(x0 + 40, 260, "median response time", 24, MUTED, MONO, 400),
         text(1520, 260, "server CPU", 24, MUTED, MONO, 400, "end"), icon("cpu", 1520 - 190, 238, 28, MUTED)]
    for i, (label, mark, rt, jit, lib, src) in enumerate(cases):
        y = 280 + i * rh
        lo, hi = api(data, rt, 1000, "p50_ms", jit, lib, src)
        c_lo, c_hi = api(data, rt, 1000, "server_cpu_pct", jit, lib, src)
        mid = (lo + hi) / 2
        best = rt in ("pypy3.11", "rust")   # the lowest CPU that is still Python, and the lowest overall
        b += [mark(80, y + 12, 40), text(136, y + 44, label, 32, FG, SANS, 800),
              rect(x0, y + 10, 5 * scale, 46, GRAY, rx=8),
              icon("database", x0 + 5 * scale / 2 - 112, y + 19, 28, FG),
              text(x0 + 5 * scale / 2 + 20, y + 42, "5 ms waiting", 24, FG, MONO, 700, "middle"),
              rect(x0 + 5 * scale + 6, y + 10, (mid - 5) * scale - 6, 46, LIGHT, rx=8),
              text(x0 + mid * scale + 18, y + 44, one(lo, hi, "ms"), 32, FG, MONO, 800),
              text(1520, y + 44, cpu_pct(c_lo, c_hi), 34, GREEN if best else LIGHT, MONO, 800, "end")]
    b += [rect(x0, 766, 28, 22, GRAY, rx=5), text(x0 + 40, 784, "the database call", 22, MUTED, MONO, 400),
          rect(x0 + 300, 766, 28, 22, LIGHT, rx=5), text(x0 + 340, 784, "the code", 22, MUTED, MONO, 400)]
    return frame("The API did not get faster", "one JSON endpoint · 1,000 requests/s · 5 ms database call · 2 runs",
                 "".join(b))


def nogil(data):
    """Server CPU per load level on one physical core: normal Python, the free-threaded build and the Rust API,
    all three from the same run (follow-up run 3), and how far the median went when the build could not keep up."""
    x0, y0, top, bw, gap = 250, 760, 300, 88, 14
    scale = (y0 - top) / 200
    # the median at 1,000 req/s over all four runs of the free-threaded build (two servers of the same type)
    meds = sorted(next(d["p50_ms"] for d in run if d["runtime"] == "cpython3.14t" and d["rps"] == 1000)
                  for run in data["api"] + data["api2"])
    normal = api(data, "cpython3.12", 1000, "p50_ms", src="api2")
    b = []
    for v in (0, 100, 200):
        b += [line(x0 - 20, y0 - v * scale, 1150, y0 - v * scale, GRID, 2),
              text(x0 - 36, y0 - v * scale + 8, f"{v}%", 22, MUTED, MONO, 400, "end")]
    b += [icon("cpu", x0 - 20, top - 54, 30, MUTED),
          text(x0 + 22, top - 30, "server CPU · 200% = both vCPUs full", 24, MUTED, MONO, 400)]
    series = (("cpython3.12", GRAY), ("cpython3.14t", LIGHT), ("rust", GREEN))
    for i, rps in enumerate((100, 500, 1000)):
        gx = x0 + 30 + i * 300
        for k, (rt, color) in enumerate(series):
            lo, hi = api(data, rt, rps, "server_cpu_pct", src="api2")
            mid = (lo + hi) / 2
            bad = rt == "cpython3.14t" and rps == 1000
            x = gx + k * (bw + gap)
            h = max(mid * scale, 5)
            b += [rect(x, y0 - h, bw, h, RED if bad else color, rx=8),
                  text(x + bw / 2, y0 - h - 12, cpu_pct(lo, hi), 22, RED if bad else (GREEN if rt == "rust" else FG),
                       MONO, 800, "middle")]
        b.append(text(gx + (3 * bw + 2 * gap) / 2, y0 + 44, f"{rps:,} req/s", 28, FG, MONO, 700, "middle"))
    kx = 1200
    b += [rect(kx, 296, 28, 28, GRAY, rx=6), text(kx + 44, 320, "CPython 3.12", 28, FG, SANS, 800),
          rect(kx, 344, 28, 28, LIGHT, rx=6), text(kx + 44, 368, "CPython 3.14t", 28, FG, SANS, 800),
          text(kx + 44, 396, "free-threaded, no GIL", 20, MUTED, MONO, 400),
          rect(kx, 420, 28, 28, GREEN, rx=6), text(kx + 44, 444, "Rust, no Python", 28, FG, SANS, 800),
          card(kx, 480, 320, 262, RED), icon("circle-x", kx + 28, 500, 48, RED),
          text(kx + 28, 606, f"{meds[0] / 1000:.1f}–{meds[-1] / 1000:.1f} s", 44, RED, MONO, 800),
          text(kx + 28, 646, "median response", 22, FG, MONO, 700),
          text(kx + 28, 682, "at 1,000 req/s", 20, MUTED, MONO, 400),
          text(kx + 28, 712, f"normal Python: {one(*normal, 'ms')}", 20, MUTED, MONO, 400)]
    return frame("No GIL on one physical core", "same API · thread per request · t3.small, 2 vCPU = 1 core · 2 runs",
                 "".join(b))


PACKAGES = ("numpy", "pandas", "pydantic", "orjson", "psycopg", "uvloop", "cryptography", "lxml")
RUNTIMES = (("CPython 3.12", "3.12.13"), ("CPython 3.14", "3.14.5"), ("CPython 3.14t", "3.14.5t"),
            ("PyPy 3.11", "pypy3.11"))


def compat(data):
    """Which common packages install from a prebuilt wheel on each runtime."""
    ok = {(d["runtime"], re.split(r"[=\[]", d["package"])[0]): d["result"] == "ok" for d in data["compat"]}
    x0, cw, y0, rh = 420, 138, 330, 104
    b = []
    for j, p in enumerate(PACKAGES):
        b.append(text(x0 + j * cw + cw / 2, y0 - 34, p, 22, LIGHT, MONO, 700, "middle"))
    for i, (label, key) in enumerate(RUNTIMES):
        y = y0 + i * rh
        n = sum(ok[(key, p)] for p in PACKAGES)
        b += [card(80, y, 1440, rh - 14), py_icon(104, y + 12, 36), text(152, y + 42, label, 30, FG, SANS, 800)]
        for j, p in enumerate(PACKAGES):
            good = ok[(key, p)]
            b.append(icon("circle-check" if good else "circle-x", x0 + j * cw + cw / 2 - 22, y + 23, 44,
                          GREEN if good else RED, 2.4))
        b.append(text(152, y + 74, f"{n} of {len(PACKAGES)} install", 22, GREEN if n == len(PACKAGES) else RED, MONO, 700))
    return frame("The price: what still installs", "prebuilt wheels only · Linux x86-64 · latest versions on 2026-12-02",
                 "".join(b))


def cover(data):
    """Four bars to scale: the start, then the three steps (still Python, one function in Rust, everything in Rust)."""
    cw, ch = 1920, 1080
    start = cpu(data, "cpython3.12", "naive")               # the start bar as in the ladder (first runs)
    start2 = cpu(data, "cpython3.12", "naive", src="cpu2")  # each ratio against the start of its own run
    start3 = cpu(data, "cpython3.12", "naive", src="cpu3")
    pypy, func = cpu(data, "pypy3.11", "fast", True, "cpu2"), cpu(data, "cpython3.12", "rustfast", src="cpu2")
    prog = cpu(data, "rust-pure", "fast", src="cpu3")
    r_pypy, r_prog = sum(start2) / sum(pypy), sum(start3) / sum(prog)
    x0, full = 120, 1300
    scale = full / ((start[0] + start[1]) / 2)
    b = [text(120, 180, "Python is slow. Rewrite it in Rust?", 76, FG, SANS, 800),
         text(120, 280, f'Still Python: <tspan fill="{GREEN}">{r_pypy:.0f}×</tspan>. '
              f'Full rewrite: <tspan fill="{RUST_C}">{r_prog:.0f}×</tspan>.', 76, FG, SANS, 800),
         rect(122, 320, 160, 10, AMBER, rx=5)]
    bars = (("CPython 3.12, as first written", start, LIGHT, FG),
            ("still Python: PyPy 3.11, one loop fixed", pypy, GREEN, GREEN),
            ("one function rewritten in Rust", func, GRAY, FG),
            ("everything rewritten in Rust", prog, RUST_C, RUST_C))
    for i, (label, (lo, hi), color, tcolor) in enumerate(bars):
        y = 410 + i * 132
        w = max((lo + hi) / 2 * scale, 10)
        b += [text(x0, y, label, 30, LIGHT, MONO, 700), rect(x0, y + 18, w, 56, color, rx=10),
              text(x0 + w + 26, y + 64, one(lo, hi), 50, tcolor, MONO, 800)]
    b.append(text(x0, 950, "100,000 orders priced · same results · AWS EC2 t3.small", 28, MUTED, MONO, 400))
    logos = (py_icon(1560, 70, 100) + text(1610, 206, "Python", 24, FG, MONO, 800, "middle") +
             rust_icon(1700, 70, 100) + text(1750, 206, "Rust", 24, FG, MONO, 800, "middle"))
    return (f'<svg viewBox="0 0 {cw} {ch}" width="{cw}" height="{ch}" xmlns="http://www.w3.org/2000/svg">{DEFS}'
            f'{rect(0, 0, cw, ch, BG, rx=0)}{"".join(b)}{logos}'
            f'<svg x="120" y="975" width="72" height="72" viewBox="0 0 512 512">{LOGO}</svg>'
            f'{text(208, 1024, "ARCHEMIST", 30, AMBER, MONO, 800, extra=SPACED)}'
            f'{text(1800, 1024, "archemist.dev", 28, MUTED, MONO, 400, "end")}</svg>')


BASE = {"Python - 1 Ladder": ladder, "Python - 2 API": api_time, "Python - 3 No GIL": nogil,
        "Python - 4 Packages": compat, "Python - Cover": cover}
DIAGRAMS = {f"{k}{m}": (light(fn) if m else fn) for k, fn in BASE.items() for m in ("", " Light")}
SIZES = {"Python - Cover": (1920, 1080), "Python - Cover Light": (1920, 1080)}
FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800'
         '&family=JetBrains+Mono:wght@400;700;800&display=block" rel="stylesheet">')


def render(name, svg, out):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "d.html"
        page.write_text(f'<!doctype html><html><head><meta charset="utf-8">{FONTS}'
                        f'<style>html,body{{margin:0;background:{BG}}}</style></head><body>{svg}</body></html>', encoding="utf-8")
        w, h = SIZES.get(name, (W, H))
        subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", f"--window-size={w},{h}",
                        f"--force-device-scale-factor={1 if name in SIZES else 2}", "--virtual-time-budget=8000",
                        f"--screenshot={out / (name + '.png')}", page.as_uri()], check=True, capture_output=True)
    print(out / f"{name}.png")


if __name__ == "__main__":
    out = Path(sys.argv[1])
    data = load()
    out.mkdir(parents=True, exist_ok=True)
    for name, fn in DIAGRAMS.items():
        render(name, fn(data), out)
