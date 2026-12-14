"""Render the article diagrams and three cover concepts as PNG (Archemist style: charcoal, big type,
green = win, gray = neutral, red = bad). Usage: python3 diagrams.py OUT_DIR
Numbers come from the reference run of 2026-12-14 (raw/summary-*.json, two runs per row). A single number on a
diagram is the one the article quotes, and the script checks that it lies between the two runs; a range is the
lowest and highest run. The 502 counts are the ones in the README (raw/results-502-*.txt).
Needs Google Chrome; fonts from Google Fonts. Helpers and light() are copied from 10-python-runtimes/diagrams.py.
No provider logos: none are saved in the studio's Brand/Logo/tech/, so the names are written out.
"""
import json
import math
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


def card(x, y, w, h, stroke=GRID, dash=None, fill=PANEL, sw=3):
    return rect(x, y, w, h, fill, stroke, rx=22, dash=dash, sw=sw)


SYD, LON = "ap-southeast-2b", "eu-west-2a"


def load():
    """{(zone-and-tag, busy|quiet, row): [run 1 stages, run 2 stages]} from the edge summaries."""
    out = {}
    for f in sorted((HERE / "raw").glob("summary-*.json")):
        m = re.match(r"summary-(.+?)-(busy|quiet)-run(\d)\.json", f.name)
        if not m:
            continue
        for key, row in json.loads(f.read_text())["rows"].items():
            out.setdefault((m.group(1), m.group(2), key), {})[int(m.group(3))] = row["stages"]
    return {k: [v[1], v[2]] for k, v in out.items()}


def runs(data, tags, kind, row, stage="total"):
    """p50 of one stage in every run of the given tags (a tag = zone, or zone-rerun)."""
    return [r[stage]["p50"] for tag in tags for r in data[(tag, kind, row)]]


def quoted(value, vals):
    """The number the article quotes, checked against the runs it came from."""
    assert int(min(vals)) <= value <= int(max(vals)) + 1, (value, vals)
    return value


def numbers(data):
    cf_tags = (SYD, SYD + "-cloudflare-rerun")
    reused = runs(data, (SYD,), "busy", "direct/tls1.3/reused") + runs(data, (SYD,), "quiet", "direct/tls1.3/reused")
    cloudflare = runs(data, cf_tags, "busy", "cloudflare/tls1.3/new")
    return {
        "tls12": quoted(1053, runs(data, (SYD,), "busy", "direct/tls1.2/new")),
        "direct": quoted(790, runs(data, (SYD,), "busy", "direct/tls1.3/new")),
        "cloudflare": (round(min(cloudflare)), round(max(cloudflare))),
        "cloudfront": quoted(260, runs(data, (SYD,), "busy", "cloudfront/tls1.3/new")),
        "reused": (round(min(reused)), round(max(reused))),
        "quiet": quoted(760, runs(data, (SYD,), "quiet", "cloudfront/tls1.3/new")),
        "quiet60": quoted(273, runs(data, (SYD + "-keepalive60",), "quiet", "cloudfront/tls1.3/new")),
        "trip": quoted(261, runs(data, (SYD,), "busy", "direct/tls1.3/new", "tcp")),
        "work": 4.8,
    }


def ms(v):
    return f"{v[0]:,}–{v[1]:,} ms" if isinstance(v, tuple) else f"{v:,} ms"


def mid(v):
    return sum(v) / 2 if isinstance(v, tuple) else v


def ladder(data):
    """Three boxes by what changes; inside, each path as a bar on one time scale."""
    n = numbers(data)
    groups = ((("on the server",), "new connection", (("direct, TLS 1.2", n["tls12"], RED), ("direct, TLS 1.3", n["direct"], LIGHT))),
              (("an edge", "near the user"), "new connection", (("Cloudflare, free plan", n["cloudflare"], GRAY),
                                                                ("CloudFront", n["cloudfront"], GREEN))),
              (("connection", "already open"), "no setup at all", (("direct, reused", n["reused"], GREEN),)))
    x0, full, y, rh = 860, 400, 246, 80
    scale = full / n["tls12"]
    b = []
    for title, sub, bars in groups:
        h = len(bars) * rh + 26 if len(bars) > 1 else 150
        b.append(card(80, y, 1440, h))
        for k, part in enumerate(title):
            b.append(text(112, y + 52 + k * 38, part, 32, FG, SANS, 800))
        b.append(text(112, y + 52 + len(title) * 38 - 4, sub, 22, MUTED, MONO, 400))
        ry = y + (h - len(bars) * rh) / 2
        for label, v, color in bars:
            w = mid(v) * scale
            tcolor = color if color in (GREEN, RED) else FG
            b += [text(440, ry + 52, label, 36, FG, SANS, 800), rect(x0, ry + 16, w, 48, color, rx=8),
                  text(x0 + w + 20, ry + 54, ms(v), 38, tcolor, MONO, 800)]
            ry += rh
        y += h + 12
    return frame("Sydney to Frankfurt, one request", f"p50 of the whole request · 2 runs · server work {n['work']} ms",
                 "".join(b))


def trip(x1, x2, y, color, label="", size=22, sw=5):
    """One round trip: a line with a head at both ends and a label above its middle."""
    heads = (f'<polygon points="{x2},{y} {x2 - 18},{y - 10} {x2 - 18},{y + 10}" fill="{color}"/>'
             f'<polygon points="{x1},{y} {x1 + 18},{y - 10} {x1 + 18},{y + 10}" fill="{color}"/>')
    out = line(x1 + 14, y, x2 - 14, y, color, sw) + heads
    if label:
        out += text((x1 + x2) / 2, y - 12, label, size, color, MONO, 700, "middle")
    return out


def round_trips(data):
    """Three cases on one track (user, edge, server): which round trips are long."""
    n = numbers(data)
    ux, ex, sx = 600, 800, 1460
    b = []
    for x, name, place in ((ux, "user", "Sydney"), (ex, "edge", "Sydney"), (sx, "server", "Frankfurt")):
        b += [text(x, 254, name, 30, FG, SANS, 800, "middle"), text(x, 280, place, 20, MUTED, MONO, 400, "middle")]
    lanes = ((("direct",), "new connection", n["direct"], LIGHT,
              [(ux, sx, LIGHT, "TCP"), (ux, sx, LIGHT, "TLS"), (ux, sx, LIGHT, "request")]),
             (("through an edge",), "its connection is open", n["cloudfront"], GREEN,
              [(ux, ex, GREEN, "TCP"), (ux, ex, GREEN, "TLS"), (ux, sx, GREEN, "request")]),
             (("quiet traffic,", "edge default"), "closed after 5 s idle", n["quiet"], RED,
              [(ux, ex, LIGHT, "TCP"), (ux, ex, LIGHT, "TLS"), (ex, sx, RED, "TCP"), (ex, sx, RED, "TLS"),
               (ux, sx, RED, "request")]))
    y, step = 294, 34
    for title, sub, total, color, trips in lanes:
        h = len(trips) * step + 30
        b.append(card(80, y, 1440, h))
        for x in (ux, ex, sx):
            b.append(line(x, y + 10, x, y + h - 10, GRID, 3))
        ty = y + h / 2 - (len(title) * 34 + 24 + 44) / 2 + 28
        for k, part in enumerate(title):
            b.append(text(112, ty + k * 34, part, 28, FG, SANS, 800))
        ty += len(title) * 34
        b += [text(112, ty - 6, sub, 20, MUTED, MONO, 400), text(112, ty + 38, ms(total), 40, color if color != LIGHT else FG, MONO, 800)]
        for k, (x1, x2, c, label) in enumerate(trips):
            b.append(trip(x1, x2, y + 42 + k * step, c, label, 20))
        if title[0] != "direct":   # the request passes through the edge
            b += [f'<circle cx="{ex}" cy="{y + 42 + k * step}" r="7" fill="{c}"/>'
                  for k, (x1, x2, c, _) in enumerate(trips) if x1 < ex < x2]
        y += h + 8
    return frame("Where the round trips go", f"one round trip Sydney to Frankfurt ≈ {n['trip']} ms · p50 of the whole request · 2 runs",
                 "".join(b))


def who_closes(_data):
    """A proxy and an app share one idle connection; each has its own clock. Counts from the README (test 2)."""
    b = []
    span_s, bar_w = 110, 380
    panels = ((80, "the app closes first", RED, 5, "502", (("nginx", "2 of 123"), ("AWS load balancer", "9 of 123"))),
              (820, "the proxy closes first", GREEN, 75, "", (("nginx", "0 of 123"), ("AWS load balancer", "0 of 123"))))
    for px, head, color, app_s, _, results in panels:
        bx = px + 250
        b += [card(px, 246, 700, 556, color, sw=4), text(px + 36, 300, head, 34, color, SANS, 800),
              box(px + 36, 326, 200, 64, "proxy", GRAY, FG, 30), box(px + 464, 326, 200, 64, "app", GRAY, FG, 30),
              line(px + 236, 358, px + 464, 358, LIGHT, 5),
              text(px + 350, 344, "idle connection", 20, MUTED, MONO, 400, "middle")]
        for k, (who, cfg, secs, c) in enumerate((("proxy", "keepalive_timeout", 60, GRAY),
                                                  ("app", "--timeout-keep-alive", app_s, LIGHT))):
            y = 430 + k * 96
            w = secs / span_s * bar_w
            b += [text(px + 36, y + 30, who, 32, FG, SANS, 800), text(px + 36, y + 58, cfg, 17, MUTED, MONO, 400),
                  rect(bx, y + 6, bar_w, 36, "none", GRID, rx=8, sw=3), rect(bx, y + 6, max(w, 10), 36, c, rx=8),
                  text(bx + max(w, 10) + 14, y + 34, f"{secs} s", 28, FG, MONO, 800)]
        if app_s == 5:
            x5 = bx + 5 / span_s * bar_w + 4
            b += [line(x5, 430, x5, 580, RED, 4, "8 8"), arrow(x5 + 150, 492, x5 + 150, 556, RED, 5),
                  text(x5 + 172, 512, "request", 24, RED, MONO, 700), text(x5 + 172, 540, "at 5.000 s", 24, RED, MONO, 700),
                  rect(px + 36, 606, 150, 76, RED, rx=12), text(px + 111, 660, "502", 46, "#ffffff", MONO, 800, "middle"),
                  text(px + 210, 640, "the app saw nothing", 28, RED, SANS, 800),
                  text(px + 210, 672, "app log: nothing", 22, MUTED, MONO, 400)]
        else:
            b += [rect(px + 36, 606, 150, 76, GREEN, rx=12), text(px + 111, 660, "201", 46, "#ffffff", MONO, 800, "middle"),
                  text(px + 210, 640, "every request answered", 28, GREEN, SANS, 800),
                  text(px + 210, 672, "the proxy gives up at 60 s", 22, MUTED, MONO, 400)]
        for k, (who, count) in enumerate(results):
            y = 730 + k * 40
            b += [text(px + 36, y, who, 26, FG, SANS, 800), text(px + 664, y, f"{count} POSTs → 502", 26, color, MONO, 800, "end")]
    return frame("Who closes the connection first", "one idle connection, two timeouts · 123 request pairs around 5 s · 2 runs",
                 "".join(b))


CW, CH = 1920, 1080


def cover_frame(body):
    return (f'<svg viewBox="0 0 {CW} {CH}" width="{CW}" height="{CH}" xmlns="http://www.w3.org/2000/svg">{DEFS}'
            f'{rect(0, 0, CW, CH, BG, rx=0)}{body}'
            f'<svg x="120" y="975" width="72" height="72" viewBox="0 0 512 512">{LOGO}</svg>'
            f'{text(208, 1024, "ARCHEMIST", 30, AMBER, MONO, 800, extra=SPACED)}'
            f'{text(1800, 1024, "archemist.dev", 28, MUTED, MONO, 400, "end")}</svg>')


NOTE = "Sydney → Frankfurt · AWS CloudFront and Cloudflare tested · AWS EC2 t3.micro"


def cover_a(data):
    """Stakes: the server's work next to what the far user waits."""
    n = numbers(data)
    x0, full = 120, 1380
    scale = full / n["direct"]
    b = [text(120, 200, f"{n['work']} ms server.", 104, FG, SANS, 800),
         text(120, 330, f'<tspan fill="{RED}">{n["direct"]} ms</tspan> for the user.', 104, FG, SANS, 800),
         rect(122, 372, 160, 10, AMBER, rx=5)]
    bars = (("the server's work", f"{n['work']} ms", n["work"], LIGHT, FG),
            ("a user in Sydney, new connection", ms(n["direct"]), n["direct"], RED, RED),
            ("the same user through CloudFront", ms(n["cloudfront"]), n["cloudfront"], GREEN, GREEN))
    for i, (label, value, v, color, tcolor) in enumerate(bars):
        y = 470 + i * 150
        w = max(v * scale, 10)
        b += [text(x0, y, label, 32, LIGHT, MONO, 700), rect(x0, y + 20, w, 60, color, rx=10),
              text(x0 + w + 26, y + 68, value, 52, tcolor, MONO, 800)]
    b.append(text(x0, 940, NOTE, 28, MUTED, MONO, 400))
    return cover_frame("".join(b))


def cover_b(data):
    """Big numbers: the cut, and the default that takes it back."""
    n = numbers(data)
    b = [text(120, 150, "CloudFront, user in Sydney, server in Frankfurt", 38, LIGHT, MONO, 700),
         text(120, 340, f'{n["direct"]} ms → <tspan fill="{GREEN}">{n["cloudfront"]} ms</tspan>', 170, FG, MONO, 800),
         rect(122, 392, 160, 10, AMBER, rx=5),
         text(120, 510, f'One default took it back: <tspan fill="{RED}">{n["quiet"]} ms</tspan>', 84, FG, SANS, 800)]
    x0, full = 120, 1200
    scale = full / n["direct"]
    bars = (("direct, new connection", n["direct"], LIGHT, FG),
            ("through CloudFront", n["cloudfront"], GREEN, GREEN),
            ("CloudFront, one request every 10 s, 5 s default", n["quiet"], RED, RED))
    for i, (label, v, color, tcolor) in enumerate(bars):
        y = 610 + i * 112
        w = v * scale
        b += [text(x0, y, label, 28, LIGHT, MONO, 700), rect(x0, y + 16, w, 48, color, rx=10),
              text(x0 + w + 24, y + 56, ms(v), 44, tcolor, MONO, 800)]
    b.append(text(x0, 950, "p50 of the whole request · 2 runs · AWS EC2 t3.micro", 26, MUTED, MONO, 400))
    return cover_frame("".join(b))


def cover_c(data):
    """Mechanism: three long round trips against one."""
    n = numbers(data)
    ux, ex, sx = 560, 800, 1700
    b = [text(120, 170, f'Three long trips: <tspan fill="{RED}">{n["direct"]} ms</tspan>. '
              f'One: <tspan fill="{GREEN}">{n["cloudfront"]} ms</tspan>.', 84, FG, SANS, 800),
         rect(122, 212, 160, 10, AMBER, rx=5)]
    for x, name, place in ((ux, "user", "Sydney"), (sx, "server", "Frankfurt")):
        b += [text(x, 310, name, 40, FG, SANS, 800, "middle"), text(x, 348, place, 26, MUTED, MONO, 400, "middle"),
              line(x, 372, x, 900, GRID, 4)]
    b += [text(120, 470, "direct", 44, FG, SANS, 800), text(120, 512, "new connection", 26, MUTED, MONO, 400)]
    for k, label in enumerate(("TCP", "TLS", "request")):
        b.append(trip(ux, sx, 440 + k * 62, RED, label, 28, 7))
    b += [text(120, 730, "through an edge", 44, FG, SANS, 800), text(120, 772, "CloudFront, Sydney", 26, MUTED, MONO, 400),
          line(ex, 660, ex, 880, GRID, 4), text(ex, 648, "edge", 30, LIGHT, SANS, 800, "middle")]
    for k, label in enumerate(("TCP", "TLS")):
        b.append(trip(ux, ex, 716 + k * 62, GREEN, label, 28, 7))
    b += [trip(ux, sx, 840, GREEN, "request", 28, 7), f'<circle cx="{ex}" cy="840" r="10" fill="{GREEN}"/>',
          text(120, 940, NOTE, 28, MUTED, MONO, 400)]
    return cover_frame("".join(b))

# ---------- cover D: the planet, crossed three times ----------
# Land outlines: Natural Earth 1:110m land (public domain, naturalearthdata.com), drawn as dots on a globe.
LAND = HERE / "ne_110m_land.geojson"
SYDNEY, FRANKFURT = (-33.87, 151.21), (50.11, 8.68)


def _vec(lat, lon):
    la, lo = math.radians(lat), math.radians(lon)
    return (math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))


def _dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def _unit(a):
    n = math.sqrt(_dot(a, a))
    return tuple(x / n for x in a)


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _land_test():
    rings = []
    for feat in json.loads(LAND.read_text())["features"]:
        ring = feat["geometry"]["coordinates"][0]
        xs, ys = [p[0] for p in ring], [p[1] for p in ring]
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


def globe(cx, cy, radius, tilt_deg=-6, side=1.0, dots=15000):
    """Orthographic globe seen from south of the Sydney to Frankfurt path, so the path arches across it and a
    path lifted above the surface shows as a higher arch. Returns (svg, project, a, b)."""
    a, b = _vec(*SYDNEY), _vec(*FRANKFURT)
    normal = _unit(_cross(a, b))
    if normal[2] > 0:
        normal = tuple(-x for x in normal)
    fwd = _unit(tuple(x + y + 2 * math.cos(math.acos(_dot(a, b)) / 2) * side * n for x, y, n in zip(a, b, normal)))
    right = _unit(tuple(x - _dot(a, fwd) * f for x, f in zip(a, fwd)))
    up = _cross(fwd, right)
    tl = math.radians(tilt_deg)
    right, up = (tuple(math.cos(tl) * r + math.sin(tl) * u for r, u in zip(right, up)),
                 tuple(-math.sin(tl) * r + math.cos(tl) * u for r, u in zip(right, up)))

    def project(p):
        return cx + radius * _dot(p, right), cy - radius * _dot(p, up), _dot(p, fwd)

    inside = _land_test()
    out = [f'<defs><radialGradient id="sphere" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="{GRID}"/>'
           f'<stop offset="1" stop-color="{BG}"/></radialGradient></defs>',
           f'<circle cx="{cx}" cy="{cy}" r="{radius + 14}" fill="none" stroke="{GRID}" stroke-width="2"/>',
           f'<circle cx="{cx}" cy="{cy}" r="{radius}" fill="url(#sphere)" stroke="{GRAY}" stroke-width="2"/>']
    golden = math.pi * (3 - math.sqrt(5))
    for i in range(dots):  # evenly spread points on the sphere; keep the ones on land that face the viewer
        z = 1 - 2 * (i + 0.5) / dots
        r = math.sqrt(1 - z * z)
        p = (r * math.cos(golden * i), r * math.sin(golden * i), z)
        x, y, depth = project(p)
        if depth < 0.12:
            continue
        lat, lon = math.degrees(math.asin(p[2])), math.degrees(math.atan2(p[1], p[0]))
        if inside(lat, lon):
            out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1.6 + 1.9 * depth:.2f}" fill="{LIGHT}" '
                       f'opacity="{0.25 + 0.55 * depth:.2f}"/>')
    return "".join(out), project, a, b


def flight(project, a, b, lift, color, sw=7, steps=90):
    """A path from a to b that rises above the surface, as a polyline; returns (svg, apex x, apex y)."""
    omega = math.acos(_dot(a, b))
    pts = []
    for k in range(steps + 1):
        s = k / steps
        p = tuple((math.sin((1 - s) * omega) * x + math.sin(s * omega) * y) / math.sin(omega) for x, y in zip(a, b))
        h = 1 + lift * math.sin(math.pi * s)
        pts.append(project(tuple(c * h for c in p))[:2])
    path = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    ax, ay = pts[steps // 2]
    return (f'<polyline points="{path}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" '
            f'stroke-linejoin="round"/>'), ax, ay


def icon(name, x, y, size, color=LIGHT, sw=2):
    """A Lucide icon (icons/<name>.svg, ISC license) drawn as strokes in the given color."""
    svg = (HERE / "icons" / f"{name}.svg").read_text(encoding="utf-8")
    body = svg[svg.index(">", svg.index("<svg")) + 1:svg.rindex("</svg>")]
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
            f'stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{body}</svg>')


def logo(name, x, y, size, color=LIGHT):
    """A one-color tech logo (Simple Icons path: cloudflare.svg, amazonwebservices.svg) in the given color."""
    svg = (HERE / f"{name}.svg").read_text(encoding="utf-8")
    body = svg[svg.index(">", svg.index("<svg")) + 1:svg.rindex("</svg>")]
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{size}" height="{size}" viewBox="0 0 24 24">'
            f'<g fill="{color}">{body}</g></svg>')


def art(name, x, y, size):
    """A logo drawn as its own file says, colours included (amazon-cloudfront.svg: AWS Architecture Icons)."""
    svg = (HERE / f"{name}.svg").read_text(encoding="utf-8")
    box = re.search(r'viewBox="([^"]+)"', svg).group(1)
    body = svg[svg.index(">", svg.index("<svg")) + 1:svg.rindex("</svg>")]
    return f'<svg x="{x:.1f}" y="{y:.1f}" width="{size}" height="{size}" viewBox="{box}">{body}</svg>'


def cover_d(data):
    """The planet: three trips from Sydney to Frankfurt and back before the first byte.
    No Archemist mark (LinkedIn and the site show it next to the cover), and colour only as two small cues."""
    n = numbers(data)
    cx, cy, radius = 1390, 600, 390
    g, project, a, b = globe(cx, cy, radius)
    halo = f' paint-order="stroke" stroke="{BG}" stroke-width="12" stroke-linejoin="round"'
    body, labels = [g], []
    for lift, label in ((0.12, "TCP"), (0.34, "TLS"), (0.56, "request")):
        svg, ax, ay = flight(project, a, b, lift, FG, sw=6)
        body.append(svg)
        labels.append(text(ax, ay + 11, label, 30, FG, MONO, 800, "middle", extra=halo))
    body += labels  # on top of every path, each label sitting in a gap cut into its own line
    (sx, sy, _), (fx, fy, _) = project(a), project(b)
    for x, y in ((sx, sy), (fx, fy)):
        body += [f'<circle cx="{x:.1f}" cy="{y:.1f}" r="22" fill="none" stroke="{FG}" stroke-width="3" opacity="0.5"/>',
                 f'<circle cx="{x:.1f}" cy="{y:.1f}" r="11" fill="{FG}"/>']
    def place(x, y, name, word, city):  # icon and word on one line, the city under it, on a patch of background
        w = 60 + len(word) * 23
        return [rect(x - w / 2 - 14, y + 30, w + 28, 100, BG, rx=18).replace("<rect", '<rect opacity="0.82"', 1),
                icon(name, x - w / 2, y + 40, 44, FG, 2.2),
                text(x - w / 2 + 58, y + 76, word, 38, FG, SANS, 800),
                text(x, y + 114, city, 28, LIGHT, MONO, 700, "middle")]
    body += place(fx - 6, fy, "server", "server", "Frankfurt") + place(sx - 20, sy, "smartphone", "user", "Sydney")
    cf = "#f38020"  # Cloudflare's own orange; CloudFront is AWS's own service icon, as published
    body += [art("amazon-cloudfront", 120, 104, 64), text(202, 150, "CloudFront", 40, FG, SANS, 800),
             logo("cloudflare", 470, 96, 76, cf), text(562, 150, "Cloudflare", 40, FG, SANS, 800),
             text(120, 300, f"the server answers in {n['work']} ms", 40, LIGHT, MONO, 700),
             text(120, 420, "The user waits", 88, FG, SANS, 800),
             text(120, 525, f"{n['direct']} ms", 88, FG, MONO, 800),
             rect(122, 566, 160, 10, AMBER, rx=5),
             text(120, 664, "3 round trips across the planet", 36, LIGHT, MONO, 700)]
    for x, label, value, color in ((120, "through CloudFront", n["cloudfront"], GREEN),
                                   (540, "at its 5 s default", n["quiet"], RED)):
        body += [f'<circle cx="{x + 11}" cy="{800}" r="11" fill="{color}"/>',
                 text(x + 36, 811, label, 30, LIGHT, MONO, 700), text(x, 884, ms(value), 60, FG, MONO, 800)]
    return (f'<svg viewBox="0 0 {CW} {CH}" width="{CW}" height="{CH}" xmlns="http://www.w3.org/2000/svg">{DEFS}'
            f'{rect(0, 0, CW, CH, BG, rx=0)}{"".join(body)}</svg>')

BASE = {"Edge - 1 Ladder": ladder, "Edge - 2 Round trips": round_trips, "Edge - 3 Who closes first": who_closes,
        "Edge - Cover A": cover_a, "Edge - Cover B": cover_b, "Edge - Cover C": cover_c,
        "Edge - Cover D": cover_d}
DIAGRAMS = {f"{k}{m}": (light(fn) if m else fn) for k, fn in BASE.items() for m in ("", " Light")}
SIZES = {f"Edge - Cover {c}{m}": (CW, CH) for c in "ABCD" for m in ("", " Light")}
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
    only = sys.argv[2] if len(sys.argv) > 2 else ""
    for name, fn in DIAGRAMS.items():
        if only in name:
            render(name, fn(data), out)
