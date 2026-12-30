"""Render the article diagrams (wide and phone, dark and light) and three cover concepts as PNG.
Archemist style: charcoal, big type, green = win, gray = neutral, red = bad. Usage: python3 diagrams.py OUT_DIR [name ...]
Every number is read from summary-run1.json and summary-run2.json (reference run of 2026-12-30); a range is
the two runs. Needs Google Chrome; fonts from Google Fonts. Helpers and light() are copied from
11-edge-handshake/diagrams.py; the PostgreSQL logo is the official one (postgresql.svg).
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
PW = 1200  # phone versions: portrait, type 30 px and up
CW, CH = 1920, 1080
BG, FG, MUTED, GRAY, LIGHT = "#1b1d21", "#f2efe9", "#8a8f98", "#5c6370", "#9aa1ab"
GREEN, RED, AMBER = "#34c77b", "#e5484d", "#d4a017"
PANEL, GRID = "#24272c", "#2c3036"
SANS, MONO = "Inter", "JetBrains Mono"
SPACED = ' letter-spacing="6"'


def text(x, y, s, size, color=FG, font=SANS, weight=700, anchor="start", extra=""):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{font}" font-weight="{weight}" font-size="{size}" '
            f'fill="{color}" text-anchor="{anchor}"{extra}>{s}</text>')


def rect(x, y, w, h, fill="none", stroke="none", rx=14, dash=None, sw=4):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w, 0):.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>')


def line(x1, y1, x2, y2, color, sw=4, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round"{d}/>')


def dot(x, y, r, color):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{color}"/>'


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


def frame(title, subtitle, body, w=W, h=H):
    """Title, gold line, subtitle, the drawing, and the flask footer. Phone pages use a smaller title."""
    phone = w == PW
    ts, ss, x = (58, 30, 60) if phone else (72, 30, 80)
    sub = "".join(text(x, (196 if phone else 210) + i * 42, s, ss, MUTED, MONO, 400) for i, s in enumerate(subtitle.split("|")))
    return (f'<svg viewBox="0 0 {w} {h}" width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg">'
            f'{rect(0, 0, w, h, BG, rx=0)}{text(x, 112 if phone else 120, title, ts, weight=800)}'
            f'{rect(x, 136 if phone else 146, 120, 8, AMBER, rx=4)}{sub}{body}'
            f'<svg x="{x}" y="{h - 78}" width="48" height="48" viewBox="0 0 512 512">{LOGO}</svg>'
            f'{text(x + 58, h - 40, "ARCHEMIST", 24, MUTED, MONO, 800, extra=SPACED)}</svg>')


# Light mode: one color map over the finished SVG, so every diagram matches.
LIGHT_MAP = {"#1b1d21": "#ffffff", "#f2efe9": "#1b1d21", "#9aa1ab": "#3f444d", "#8a8f98": "#6b717b",
             "#5c6370": "#868e9c", "#e5484d": "#d1343a", "#34c77b": "#1f9d5c", "#24272c": "#f1efea",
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


def tech_icon(name, x, y, size):
    """An official tech logo (public SVG next to this script), nested at (x, y), size px tall."""
    svg = (HERE / f"{name}.svg").read_text(encoding="utf-8")
    svg = svg[svg.index("<svg"):]
    head, body = svg.split(">", 1)
    vb = re.search(r'viewBox="([^"]+)"', head).group(1)
    return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="{vb}">{body}'


def load():
    return [json.loads((HERE / f"summary-run{i}.json").read_text())["runs"] for i in (1, 2)]


def both(data, cond, strat, key, sub=None):
    vals = [r[cond][strat][key] for r in data]
    return [v[sub] for v in vals] if sub else vals


def rng(vals, dec=0):
    """Two runs as one label: '29%' when they round to the same number, else '79 to 88%'."""
    a, b = sorted(round(v, dec) for v in vals)
    f = (lambda v: f"{v:.{dec}f}") if dec else (lambda v: f"{int(v)}")
    if max(vals) == 0:
        return "0"
    return f"{f(a)}%" if a == b else f"{f(a)} to {f(b)}%"


def cell(vals, color=RED, dec=0):
    """A table cell: (label, share of a full bar, bar color). The bar is drawn next to the number, never behind it."""
    return (rng(vals, dec), max(vals) / 100, color)


def table(x, y, w, label_w, headers, rows, row_h, fs, sub_fs, head_fs, num_dy=0):
    """A plain table: zebra rows, a row label (plain words, config name as a small second line),
    and per cell a number with a small bar under it. A zero gets a small green dot."""
    col_w = (w - label_w) / len(headers)
    b = []
    for i, head in enumerate(headers):
        cx = x + label_w + col_w * i
        for j, part in enumerate(head.split("|")):
            b.append(text(cx, y - 16 - (len(head.split("|")) - 1 - j) * (head_fs + 6), part, head_fs, MUTED, SANS, 600))
    for r, (label, sub, cells) in enumerate(rows):
        ry = y + r * row_h
        if r % 2 == 0:
            b.append(rect(x - 20, ry, w + 40, row_h, PANEL, rx=10))
        mid = ry + row_h / 2
        b.append(text(x, mid + (fs * 0.36 if not sub else -4), label, fs, FG, SANS, 700))
        num = mid + num_dy  # phone tables put the label on its own line above the numbers
        if sub:
            b.append(text(x, mid + sub_fs + 6, sub, sub_fs, MUTED, MONO, 400))
        for i, (label_c, share, color) in enumerate(cells):
            cx = x + label_w + col_w * i
            if label_c == "0":
                b += [dot(cx + 9, num - 2, 8, GREEN), text(cx + 30, num + fs * 0.36, "0", fs, FG, MONO, 800)]
                continue
            b.append(text(cx, num + fs * 0.2, label_c, fs, FG, MONO, 800))
            if share:
                b.append(rect(cx, num + fs * 0.2 + 12, max(6, (col_w - 40) * share), 8, color, rx=4))
    return "".join(b)


def three_answers(_data, w=W, h=H):
    """The mechanism of the status that goes back: one update, two replicas at different points, three reads."""
    phone = w == PW
    x0, x1 = (60, w - 60) if phone else (360, 1520)
    lane_h, fs, small = (84, 32, 30) if phone else (64, 28, 24)
    top = 330 if phone else 300
    gap = 190 if phone else 112
    span = x1 - x0
    t_upd, t_stop = x0 + span * 0.16, x0 + span * 0.10
    polls = [x0 + span * f for f in (0.40, 0.64, 0.88)]
    lanes = [("primary", top), ("replica 1", top + gap), ("replica 2", top + 2 * gap)]
    b = []
    for name, y in lanes:
        if phone:
            b.append(text(x0, y - 16, name, fs, LIGHT, SANS, 700))
        else:
            b.append(text(80, y + lane_h / 2 + fs * 0.36, name, 40, FG, SANS, 700))
    # primary: the status changes at the update; replica 2 a moment later; replica 1 stopped before it
    for (name, y), change in zip(lanes, (t_upd, None, t_upd + span * 0.012)):
        if change is None:
            b.append(rect(x0, y, span, lane_h, GRAY, rx=12))
            b.append(text(t_stop + 26, y + lane_h / 2 + small * 0.36, "ON_THE_WAY", small, FG, MONO, 800))
            b.append(line(t_stop, y - 10, t_stop, y + lane_h + 10, RED, 6))
            b.append(text(x1 - 20, y + lane_h / 2 + small * 0.36, "stopped", small, FG, MONO, 800, "end"))
        else:
            b.append(rect(x0, y, change - x0, lane_h, GRAY, rx=12))
            b.append(rect(change + 6, y, x1 - change - 6, lane_h, GREEN, rx=12))
            b.append(text(change + 26, y + lane_h / 2 + small * 0.36, "DELIVERED", small, BG, MONO, 800))
    b.append(line(t_upd, top - (70 if phone else 46), t_upd, top - 6, LIGHT, 4))
    b.append(text(t_upd + 14, top - (58 if phone else 30), "the courier's update", small, LIGHT, SANS, 600))
    b.append(text(t_stop - 6, lanes[1][1] + lane_h + (44 if phone else 40), "a long query holds replay here", small, RED, SANS, 600))
    # three reads by the app, each landing on one replica
    app_y = lanes[2][1] + lane_h + (190 if phone else 130)
    chip_w, chip_h = (236, 76) if phone else (250, 64)
    if phone:
        b.append(text(x0, app_y - 30, "the app shows", fs, LIGHT, SANS, 700))
    else:
        b.append(text(80, app_y + chip_h / 2 + 14, "the app shows", 40, FG, SANS, 700))
    for i, (px, lane, status, color) in enumerate(zip(polls, (2, 1, 2), ("DELIVERED", "ON_THE_WAY", "DELIVERED"), (GREEN, RED, GREEN))):
        ly = lanes[lane][1]
        b.append(line(px, ly + lane_h / 2, px, app_y - 8, LIGHT, 3, "6 10"))
        b.append(dot(px, ly + lane_h / 2, 13, FG))
        cx = min(max(px - chip_w / 2, x0), x1 - chip_w)
        b.append(rect(cx, app_y, chip_w, chip_h, "none", color, rx=14, sw=4))
        b.append(text(cx + chip_w / 2, app_y + chip_h / 2 + small * 0.36, status, small, FG, MONO, 800, "middle"))
        b.append(text(cx + chip_w / 2, app_y + chip_h + (40 if phone else 34), f"read {i + 1}", small, MUTED, SANS, 600, "middle"))
    return frame("One status, three answers", "one update on the primary, three reads by the app", "".join(b), w, h)


def stale_reads(data, w=W, h=H):
    phone = w == PW
    gaps = [("0.0", "0 ms"), ("0.1", "100 ms"), ("1.0", "1 s"), ("5.0", "5 s")]
    rows = []
    for cond, label, sub in (("quiet", "quiet", "nothing else runs"), ("busy", "busy", "batch job, heavy reads"),
                             ("report", "one long query", "on one replica")):
        cells = [cell([v[g] for v in both(data, cond, "replica", "stale_pct_by_delay")]) for g, _ in gaps]
        rows.append((label, sub, cells))
    if phone:
        body = table(60, 400, w - 120, 330, [g for _, g in gaps], rows, 190, 34, 30, 30)
        body += text(60, 340, "gap between the save and the read", 30, LIGHT, SANS, 600)
        return frame("Stale reads after a save", "read from a replica; share of reads that|returned the old address, two runs", body, w, h)
    body = table(100, 400, w - 200, 380, [g for _, g in gaps], rows, 130, 34, 26, 30)
    body += text(100 + 380, 322, "gap between the save and the read", 28, LIGHT, SANS, 600)
    return frame("Stale reads after a save", "read from a replica; share of reads that returned the old address, two runs", body, w, h)


def replay_stops(data, w=W, h=H):
    """The long-query run on a time line: the query, and how far behind each replica is. The shape is drawn
    from the run's own times (query start 2 s, cancel, largest lag); the lag was sampled every 0.1 s."""
    phone = w == PW
    cancels = [float(re.search(r"after ([\d.]+) s", r["report"]["replica"]["report"]).group(1)) for r in data]
    cancel = max(cancels)
    lag1 = max(v[0] for v in both(data, "report", "replica", "lag_max_s"))
    lag2 = max(v[1] for v in both(data, "report", "replica", "lag_max_s"))
    assert 30.0 <= cancel <= 30.2 and 29.9 <= lag1 <= 30.1 and lag2 < 0.1, (cancel, lag1, lag2)
    x0, x1 = (150, w - 70) if phone else (260, 1500)
    fs, small = (32, 30) if phone else (30, 24)
    sx = lambda t: x0 + (x1 - x0) * t / 45
    q_y = 330 if phone else 290
    y_top, y_bot = (520, 900) if phone else (430, 730)
    sy = lambda lag: y_bot - (y_bot - y_top) * lag / 30
    start, end = 2, 2 + cancel
    b = [text(x0, q_y - 18, "long query on replica 1", fs, FG, SANS, 700),
         rect(sx(start), q_y, sx(end) - sx(start), 56, GRAY, rx=12),
         line(sx(end), q_y - 10, sx(end), q_y + 66, RED, 6),
         text(sx(end) + 16, q_y + 38, "cancelled" if phone else f"cancelled after {cancel:.1f} s", small, FG, MONO, 800)]
    if phone:
        b.append(text(sx(start) + 18, q_y + 38, f"{cancel:.1f} s", small, FG, MONO, 800))
    # axes
    b += [line(x0, y_bot, x1, y_bot, GRID, 3), line(x0, y_top, x1, y_top, GRID, 3, "4 10")]
    for t in (0, 15, 30, 45):
        b.append(text(sx(t), y_bot + 44, f"{t} s", small, MUTED, MONO, 400, "middle"))
    b += [text(x0 - 18, y_top + 10, "30 s", small, MUTED, MONO, 400, "end"), text(x0 - 18, y_bot + 10, "0", small, MUTED, MONO, 400, "end")]
    b.append(text(x0, y_top - 26, "how far behind the primary", small, LIGHT, SANS, 600))
    pts = [(sx(0), sy(0)), (sx(start), sy(0)), (sx(end), sy(lag1)), (sx(end + 0.6), sy(0)), (sx(45), sy(0))]
    b.append(f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="none" stroke="{RED}" stroke-width="7" '
             f'stroke-linejoin="round" stroke-linecap="round"/>')
    b.append(line(sx(0), sy(0) + 9, sx(45), sy(0) + 9, GREEN, 7))
    mid_x = sx(20)
    b.append(text(mid_x - 30, sy(22), f"replica 1: up to {lag1:.1f} s", fs, FG, MONO, 800, "end"))
    lab2 = f"replica 2: {lag2:.2f} s at most"
    b.append(text(x1, y_bot + (100 if phone else 92), lab2, fs, FG, MONO, 800, "end"))
    b.append(dot(x1 - len(lab2) * fs * 0.6 - 24, y_bot + (100 if phone else 92) - fs * 0.32, 9, GREEN))
    return frame("A long query stops replay", "one replica, 45 s run; drawn from the run's times", "".join(b), w, h)


def save_fixes(data, w=W, h=H):
    phone = w == PW
    t = both(data, "report", "remote_apply", "save_timeouts")
    n = both(data, "report", "remote_apply", "sessions")
    assert t[0] == t[1] and n[0] == n[1], (t, n)
    unanswered = (f"{t[0]:,}", t[0] / n[0], RED)
    zero = ("0", 0, RED)
    rows = [("read from a replica", None,
             [cell(both(data, "report", "replica", "stale_read_pct")), zero, zero]),
            ("primary for 2 s after the save", None,
             [cell(both(data, "report", "pin", "stale_read_pct"), dec=1), cell(both(data, "report", "pin", "primary_read_pct"), GRAY), zero]),
            ("check the save's position", "pg_last_wal_replay_lsn()",
             [zero, cell(both(data, "report", "lsn", "primary_read_pct"), GRAY), zero]),
            ("the save waits for the replicas", "synchronous_commit = remote_apply",
             [zero, zero, unanswered])]
    heads = ["stale reads", "reads sent|to the primary", f"saves with no|answer in 5 s|(of {n[0]:,})"]
    sub = "one replica stopped by a long query; two runs"
    if phone:
        # the label takes its own line on a phone, so each row is taller
        rows = [(lab if len(lab) < 26 else lab.replace("the save waits for the replicas", "the save waits for replicas"), s, c) for lab, s, c in rows]
        return frame("What each save fix costs", sub.replace("; ", "|"), table(60, 470, w - 120, 0, heads, [("", None, c) for _, _, c in rows], 230, 36, 30, 30, num_dy=48)
                     + "".join(text(60, 470 + i * 230 + 50, lab, 34, FG, SANS, 700) + (text(60, 470 + i * 230 + 90, s, 30, MUTED, MONO, 400) if s else "")
                               for i, (lab, s, _) in enumerate(rows)), w, h)
    return frame("What each save fix costs", sub, table(100, 410, w - 200, 620, heads, rows, 100, 34, 24, 28), w, h)


def tracking_fixes(data, w=W, h=H):
    phone = w == PW
    rows = [("any replica for each read", None,
             [cell(both(data, "report", "any_replica", "backwards_session_pct"), dec=1), cell(both(data, "report", "any_replica", "stale_read_pct"))]),
            ("one replica per order", "sticky routing",
             [("0", 0, RED), cell(both(data, "report", "sticky", "stale_read_pct"))]),
            ("position kept by the app", "the next read needs a server at or past it",
             [("0", 0, RED), cell(both(data, "report", "token", "stale_read_pct"), dec=1)])]
    heads = ["orders that|went backwards", "stale reads"]
    sub = "one replica stopped by a long query; 5 reads per order, two runs"
    if phone:
        return frame("Fixes for a polled status", sub.replace("; ", "|"), table(60, 470, w - 120, 0, heads, [("", None, c) for _, _, c in rows], 230, 36, 30, 30, num_dy=48)
                     + "".join(text(60, 470 + i * 230 + 50, lab, 34, FG, SANS, 700) + (text(60, 470 + i * 230 + 90, s, 30, MUTED, MONO, 400) if s else "")
                               for i, (lab, s, _) in enumerate(rows)), w, h)
    return frame("Fixes for a polled status", sub, table(100, 420, w - 200, 640, heads, rows, 130, 38, 24, 28), w, h)


def cover_page(body):
    """No logo or wordmark on a cover: LinkedIn and the site show the name next to it."""
    return (f'<svg viewBox="0 0 {CW} {CH}" width="{CW}" height="{CH}" xmlns="http://www.w3.org/2000/svg">'
            f'{rect(0, 0, CW, CH, BG, rx=0)}{body}</svg>')


def pg_mark(x, y, size=120):
    return tech_icon("postgresql", x, y, size) + text(x + size + 28, y + size * 0.62, "PostgreSQL", int(size * 0.42), LIGHT, SANS, 700)


def backwards_pct(data):
    vals = both(data, "report", "any_replica", "backwards_session_pct")
    assert int(min(vals)) == int(max(vals)) == 51, vals  # "51%" holds for both runs
    return 51


def cover_a(data):
    """Stakes: the tracking screen, three refreshes."""
    b = [text(120, 210, "Delivered.", 120, weight=800), text(120, 350, "Refresh: On the way.", 120, weight=800),
         text(120, 440, "one PostgreSQL replica was 30 s behind", 44, LIGHT, MONO, 400)]
    for i, (status, color) in enumerate((("Delivered", GREEN), ("On the way", RED), ("Delivered", GREEN))):
        x = 120 + i * 580
        b += [rect(x, 560, 500, 300, PANEL, GRID, rx=36, sw=4), text(x + 44, 640, "Order #1042", 36, MUTED, MONO, 400),
              dot(x + 56, 748, 12, color), text(x + 88, 766, status, 64, FG, SANS, 800)]
        if i < 2:
            b.append(text(x + 540, 730, "↻", 64, LIGHT, SANS, 700, "middle"))
    b.append(tech_icon("postgresql", 1660, 110, 150))
    return cover_page("".join(b))


def cover_b(data):
    """Big number."""
    b = [text(110, 520, f"{backwards_pct(data)}%", 420, weight=800, font=MONO),
         text(1010, 300, "of orders went", 76, weight=800), text(1010, 400, "from Delivered", 76, weight=800),
         text(1010, 500, "back to On the way", 76, weight=800),
         dot(130, 660, 12, RED), text(162, 676, "one long query stopped a replica for 30 s", 46, LIGHT, MONO, 400),
         dot(130, 740, 12, GREEN), text(162, 756, "load did not: 0.2 s behind at most", 46, LIGHT, MONO, 400),
         pg_mark(120, 860, 120)]
    return cover_page("".join(b))


def cylinder(cx, y, w, h, stroke=LIGHT, fill=PANEL):
    """A database drawn as a stack of three disks."""
    ry = w * 0.16
    out = []
    for i in (2, 1, 0):
        yy = y + i * h / 3
        out.append(f'<path d="M{cx - w / 2},{yy} v{h / 3} a{w / 2},{ry} 0 0 0 {w},0 v{-h / 3}" fill="{fill}" stroke="{stroke}" stroke-width="5"/>')
        out.append(f'<ellipse cx="{cx}" cy="{yy}" rx="{w / 2}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="5"/>')
    return "".join(out)


def cover_c(data):
    """The mechanism: one primary, two replicas, one of them stopped."""
    b = [text(120, 220, "One long query.", 112, weight=800), text(120, 360, "One replica 30 s behind.", 112, weight=800),
         pg_mark(120, 440, 110)]
    px, py = 900, 560
    b += [cylinder(px, py, 250, 200), text(px, py + 290, "primary", 44, FG, SANS, 700, "middle")]
    for cx, lag, color, name in ((1260, "30 s behind", RED, "replica 1"), (1620, "0.04 s behind", GREEN, "replica 2")):
        b += [cylinder(cx, py, 220, 200), text(cx, py + 290, name, 44, FG, SANS, 700, "middle"),
              dot(cx - 150, py + 344, 11, color), text(cx - 126, py + 360, lag, 40, FG, MONO, 800)]
    b += [line(px + 140, py + 100, 1260 - 126, py + 100, LIGHT, 5, "4 14"), line(1260 + 126, py + 100, 1620 - 126, py + 100, LIGHT, 5)]
    return cover_page("".join(b))


def phone(fn, h):
    return lambda data: fn(data, PW, h)


BASE = {"Replication - 1 Three answers": three_answers, "Replication - 2 Stale reads": stale_reads,
        "Replication - 3 Replay stops": replay_stops, "Replication - 4 Save fixes": save_fixes,
        "Replication - 5 Tracking fixes": tracking_fixes,
        "Replication - 1 Three answers Phone": phone(three_answers, 1220), "Replication - 2 Stale reads Phone": phone(stale_reads, 1080),
        "Replication - 3 Replay stops Phone": phone(replay_stops, 1120), "Replication - 4 Save fixes Phone": phone(save_fixes, 1500),
        "Replication - 5 Tracking fixes Phone": phone(tracking_fixes, 1260),
        "Replication - Cover A": cover_a, "Replication - Cover B": cover_b, "Replication - Cover C": cover_c}
DIAGRAMS = {f"{k}{m}": (light(fn) if m else fn) for k, fn in BASE.items() for m in ("", " Light")}
FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800'
         '&family=JetBrains+Mono:wght@400;700;800&display=block" rel="stylesheet">')


def render(name, svg, out):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "d.html"
        page.write_text(f'<!doctype html><html><head><meta charset="utf-8">{FONTS}'
                        f'<style>html,body{{margin:0;background:{BG}}}</style></head><body>{svg}</body></html>',
                        encoding="utf-8")
        w, h = map(int, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())  # the drawing says its own size
        scale = 1 if "Cover" in name else 2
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
