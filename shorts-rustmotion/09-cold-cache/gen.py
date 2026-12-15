"""Week 8 Short "Who pays the refill" as a rustmotion scenario (trial, 2026-12-15).

rustmotion (github.com/LeadcodeDev/rustmotion, 0.8.1) renders video from a JSON scenario with one Rust binary, no
browser. This script writes scenario.json for the same Short as shorts/src/shorts/09-cold-cache/Short1.tsx (visuals v3):
same narration, same word timings, same numbers (shorts/src/shorts/09-cold-cache/data.json), same stage.

    python gen.py            # writes scenario.json next to this file
    rustmotion icons prefetch -f scenario.json
    rustmotion --allow-remote-fonts render -f scenario.json -o ../../shorts/out/08-short1-en-rustmotion.mp4

The whole Short is one scene, so the stage stays in place; every element has its own time window.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).parent
SHORTS = HERE / ".." / ".." / "shorts"
data = json.loads((SHORTS / "src/shorts/09-cold-cache/data.json").read_text())
words = [w for s in json.loads((SHORTS / "public/transcripts/08-short1-en.json").read_text())["segments"] for w in s["words"]]

BG, FG, MUTED, LIGHT, EDGE = "#1b1d21", "#f2efe9", "#8a8f98", "#9aa1ab", "#3a3f47"
GREEN, GREEN_BG, RED, RED_DARK, GOLD, CARD = "#34c77b", "#20352a", "#e5484d", "#7a2c30", "#d4a017", "#22262c"
SANS, MONO = "Inter", "JetBrains Mono"
END = 49.92
L = 80
BAND = 370

# scene starts (0.3 s before the beat's first word) and cues (the word a marker sits on in script.ts)
S = dict(hook=0.0, cached=7.22, delete=12.16, stampede=17.30, pool=27.98, fix=33.78, follow=44.80)
C = dict(edit=0.62, n=1.32, failed=4.76, cached=8.20, queries=10.26, deletes=12.92, builds=15.58, rps=17.74, third=22.04,
         again=26.40, pool=29.86, busy=31.38, build=36.20, old=38.34, nobody=39.42, half=42.32)
LEG = 0.5  # seconds per leg of a request's path
EMPTIED = C["edit"] + 0.2
BACK = C["builds"] + 2 * LEG + 0.2  # the one request has rebuilt the menu
WRITTEN = C["old"] + 0.13
FAILS2 = C["busy"] + 0.67

kids = []


def win(t0, t1):
    w = {}
    if t0 > 0:
        w["start_at"] = round(t0, 3)
    if t1 < END:
        w["end_at"] = round(t1, 3)
    return w


def fade(d=0.25):
    return [{"name": "fade_in", "duration": d}]


def box(l, t, w, h, t0=0.0, t1=END, bg=None, border=None, radius=0, dashed=False, bw=4, anim=None, children=None):
    st = {"position": "absolute", "left": l, "top": t, "width": w, "height": h}
    if bg:
        st["background"] = bg
    if border:
        st["border"] = {"color": border, "width": bw, "style": "dashed" if dashed else "solid"}
    if radius:
        st["border-radius"] = radius
    if anim:
        st["animation"] = anim
    c = {"type": "div", "style": st, **win(t0, t1)}
    if children:
        c["children"] = children
    kids.append(c)


def text(l, t, content, size, color=FG, t0=0.0, t1=END, family=SANS, bold=True, anim=None, strike=False, width=None, align=None):
    st = {"position": "absolute", "left": l, "top": t, "font-size": size, "color": color, "font-family": family, "font-weight": 800 if bold else 400, "white-space": "nowrap"}
    if anim:
        st["animation"] = anim
    if strike:
        st["text-decoration"] = {"line": "line-through", "thickness": 5, "color": color}
    if width:
        st["width"] = width
    if align:
        st["text-align"] = align
    kids.append({"type": "text", "content": content, "style": st, **win(t0, t1)})


def icon(l, t, size, name, color, t0=0.0, t1=END, anim=None):
    st = {"position": "absolute", "left": l, "top": t, "width": size, "height": size, "color": color}
    if anim:
        st["animation"] = anim
    kids.append({"type": "icon", "icon": name, "style": st, **win(t0, t1)})


def windows(states):
    """[(t0, value), ...] -> {value: [(t0, t1), ...]}"""
    out = {}
    for i, (t0, v) in enumerate(states):
        t1 = states[i + 1][0] if i + 1 < len(states) else S["follow"]
        out.setdefault(v, []).append((t0, t1))
    return out


# ---- states over time (the same as Short1.tsx) ------------------------------------------------------------------------
PHONE = windows([(0, "menu"), (EMPTIED, "loading"), (C["failed"], "failed"), (S["cached"], "menu"), (C["builds"], "loading"), (BACK, "menu"),
                 (S["stampede"], "loading"), (FAILS2, "failed"), (S["fix"], "menu")])
NEWPRICE = [(BACK, S["stampede"]), (WRITTEN, S["follow"])]
CACHE = windows([(0, "full"), (EMPTIED, "empty"), (S["cached"], "full"), (C["deletes"], "empty"), (BACK, "fresh"), (S["stampede"], "empty"), (S["fix"], "full"), (WRITTEN, "fresh")])


def busy(t):
    def ramp(a, b, lo, hi):
        return lo + (hi - lo) * min(1, max(0, (t - a) / (b - a)))

    if t < S["cached"]:
        return round(ramp(EMPTIED + 2 * LEG, C["n"] + 1.0, 0, 20)) if t >= EMPTIED + 2 * LEG else 0
    if t < S["stampede"]:
        return 1 if C["builds"] + 2 * LEG <= t < BACK else 0
    if t < S["fix"]:
        return round(ramp(C["rps"] + 2 * LEG, C["again"] + 1.0, 1, 20)) if t >= C["rps"] + 2 * LEG else 0
    return 1 if C["build"] <= t < WRITTEN else 0


FR = [i / 30 for i in range(int(S["follow"] * 30))]
BUSY = [busy(t) for t in FR]


def segs(pred):
    """time windows where pred(busy) holds"""
    out, start = [], None
    for t, b in zip(FR, BUSY):
        if pred(b) and start is None:
            start = t
        if not pred(b) and start is not None:
            out.append((start, t))
            start = None
    if start is not None:
        out.append((start, S["follow"]))
    return out


# ---- stage: phone, cache, database, wires -------------------------------------------------------------------------------
PH = dict(l=L, t=668, w=330, h=610)
CA = dict(l=450, t=668, w=440, h=300)
DB = dict(l=450, t=1028, w=440, h=250)
STAGE_END = S["follow"]

# wires
box(PH["l"] + PH["w"], CA["t"] + 187, CA["l"] - PH["l"] - PH["w"], 6, 0, STAGE_END, bg=EDGE)
box(CA["l"] + CA["w"] / 2 - 3, CA["t"] + CA["h"], 6, DB["t"] - CA["t"] - CA["h"], 0, STAGE_END, bg=EDGE)
for t0, t1 in CACHE["empty"]:
    box(CA["l"] + CA["w"] / 2 - 3, CA["t"] + CA["h"], 6, DB["t"] - CA["t"] - CA["h"], t0, t1, bg=RED)

# phone
box(PH["l"], PH["t"], PH["w"], PH["h"], 0, STAGE_END, bg="#101215", border=LIGHT, radius=44, bw=5)
for t0, t1 in PHONE["failed"]:
    box(PH["l"], PH["t"], PH["w"], PH["h"], t0, t1, bg="#101215", border=RED, radius=44, bw=5)
box(PH["l"] + PH["w"] / 2 - 45, PH["t"] + 22, 90, 14, 0, STAGE_END, bg=EDGE, radius=7)
PRICES = ["£11.99", "£8.49", "£5.99", "£3.29", "£2.49"]
BARS = [0, 90, 104, 60, 96]
for t0, t1 in PHONE["menu"]:
    for i, price in enumerate(PRICES):
        y = PH["t"] + 60 + i * 100
        box(PH["l"] + 20, y, 290, 88, t0, t1, bg="#1b1e23", border=LIGHT if i == 0 else EDGE, radius=16, bw=2)
        box(PH["l"] + 34, y + 22, 44, 44, t0, t1, bg=EDGE, border=LIGHT if i == 0 else "#4a515b", radius=22, bw=3)
        if i == 0:
            text(PH["l"] + 90, y + 18, "Caesar", 24, FG, t0, t1)
            text(PH["l"] + 90, y + 44, "salad", 24, FG, t0, t1)
            new = [(max(a, t0), min(b, t1)) for a, b in NEWPRICE if a < t1 and b > t0]
            olds = [(t0, new[0][0])] if new else [(t0, t1)]
            for a, b in olds:
                if b > a:
                    text(PH["l"] + 198, y + 28, price, 26, FG, a, b, family=MONO)
            for a, b in new:
                text(PH["l"] + 198, y + 28, "£12.49", 26, GREEN, a, b, family=MONO)
        else:
            box(PH["l"] + 90, y + 38, BARS[i], 12, t0, t1, bg=EDGE, radius=6)
            text(PH["l"] + 210, y + 29, price, 24, "#6b727d", t0, t1, family=MONO)
for t0, t1 in PHONE["loading"]:
    for i in range(5):
        box(PH["l"] + 20, PH["t"] + 60 + i * 100, 290, 88, t0, t1, bg="#16181c", radius=16)
    d = t1 - t0
    icon(PH["l"] + PH["w"] / 2 - 50, PH["t"] + PH["h"] / 2 - 50, 100, "lucide:loader-circle", FG, t0, t1,
         anim=[{"name": "keyframes", "keyframes": [{"property": "rotation", "keyframes": [{"time": 0, "value": 0}, {"time": round(d, 2), "value": round(d * 180)}], "easing": "linear"}]}])
for t0, t1 in PHONE["failed"]:
    icon(PH["l"] + PH["w"] / 2 - 70, PH["t"] + 170, 140, "lucide:x", RED, t0, t1, anim=[{"name": "scale_in", "duration": 0.3}])
    box(PH["l"] + 90, PH["t"] + 350, 150, 14, t0, t1, bg=EDGE, radius=7)
    box(PH["l"] + 115, PH["t"] + 376, 100, 14, t0, t1, bg=EDGE, radius=7)

# cache
box(CA["l"], CA["t"], CA["w"], CA["h"], 0, STAGE_END, bg=CARD, border=EDGE, radius=20)
for state in ("full", "fresh"):
    for t0, t1 in CACHE[state]:
        col, bg = (GREEN, GREEN_BG) if state == "fresh" else (LIGHT, "#2b3038")
        icon(CA["l"] + 22, CA["t"] + 18, 44, "simple-icons:redis", LIGHT, t0, t1)
        text(CA["l"] + 80, CA["t"] + 20, "cache", 36, FG, t0, t1, family=MONO)
        px, py = CA["l"] + CA["w"] / 2 - 75, CA["t"] + 96
        box(px, py, 150, 170, t0, t1, bg=bg, border=col, radius=14, anim=[{"name": "scale_in", "duration": 0.3}] if state == "fresh" else None)
        for j, w in enumerate([86, 110, 70, 96, 60]):
            box(px + 18, py + 22 + j * 27, 14, 14, t0, t1, bg=col, radius=7)
            box(px + 40, py + 25 + j * 27, w * 0.8, 9, t0, t1, bg=col, radius=5)
for t0, t1 in CACHE["empty"]:
    box(CA["l"], CA["t"], CA["w"], CA["h"], t0, t1, bg=CARD, border=RED, radius=20)
    icon(CA["l"] + 22, CA["t"] + 18, 44, "simple-icons:redis", RED, t0, t1)
    text(CA["l"] + 80, CA["t"] + 20, "cache", 36, RED, t0, t1, family=MONO)
    box(CA["l"] + CA["w"] / 2 - 75, CA["t"] + 96, 150, 170, t0, t1, border=RED, radius=14, dashed=True)
    text(CA["l"] + CA["w"] / 2 - 75, CA["t"] + 162, "empty", 30, RED, t0, t1, width=150, align="center")

# database
box(DB["l"], DB["t"], DB["w"], DB["h"], 0, STAGE_END, bg=CARD, border=EDGE, radius=20)
FULL = segs(lambda b: b >= 20)
NOTFULL = segs(lambda b: b < 20)
for t0, t1 in FULL:
    box(DB["l"], DB["t"], DB["w"], DB["h"], t0, t1, bg=CARD, border=RED, radius=20)
for ws, col in ((NOTFULL, LIGHT), (FULL, RED)):
    for t0, t1 in ws:
        icon(DB["l"] + 22, DB["t"] + 18, 44, "simple-icons:postgresql", col, t0, t1)
        text(DB["l"] + 80, DB["t"] + 20, "database", 36, RED if col == RED else FG, t0, t1, family=MONO)
for n in range(21):
    for t0, t1 in segs(lambda b, n=n: b == n):
        text(DB["l"] + 300, DB["t"] + 24, f"{n}/20", 30, RED if n >= 20 else LIGHT, t0, t1, family=MONO, width=118, align="right")
for i in range(20):
    x, y = DB["l"] + 26 + (i % 10) * 39.5, DB["t"] + 96 + (i // 10) * 58
    box(x, y, 32, 44, 0, STAGE_END, bg="#1b1e23", border=EDGE, radius=8, bw=3)
    for t0, t1 in segs(lambda b, i=i: b > i):
        box(x, y, 32, 44, t0, t1, bg=RED, radius=8)

# requests: dots from the phone to the cache, and on to the database when the cache is empty
P_OUT, C_IN, C_OUT, D_IN = (380, 858), (456, 858), (670, 958), (670, 1034)


def dot(at, to, fail=False):
    if at < 0 or at >= STAGE_END:
        return
    legs = 2 if to == "db" else 1
    dur = legs * LEG + 0.3
    kx = [{"time": 0, "value": 0}, {"time": LEG, "value": C_IN[0] - P_OUT[0]}]
    ky = [{"time": 0, "value": 0}, {"time": LEG, "value": 0}]
    if legs == 2:
        kx += [{"time": LEG + 0.02, "value": C_OUT[0] - P_OUT[0]}, {"time": 2 * LEG, "value": D_IN[0] - P_OUT[0]}]
        ky += [{"time": LEG + 0.02, "value": C_OUT[1] - P_OUT[1]}, {"time": 2 * LEG, "value": D_IN[1] - P_OUT[1]}]
    ko = [{"time": 0, "value": 0}, {"time": 0.12, "value": 1}, {"time": legs * LEG, "value": 1}, {"time": dur, "value": 0}]
    kids.append({"type": "shape", "shape": "circle", "fill": RED if fail else (FG if legs == 2 else LIGHT),
                 "style": {"position": "absolute", "left": P_OUT[0] - 12, "top": P_OUT[1] - 12, "width": 24, "height": 24,
                           "animation": [{"name": "keyframes", "keyframes": [
                               {"property": "translate_x", "keyframes": kx, "easing": "ease_in_out"},
                               {"property": "translate_y", "keyframes": ky, "easing": "ease_in_out"},
                               {"property": "opacity", "keyframes": ko, "easing": "linear"}]}]},
                 **win(at, min(at + dur, STAGE_END))})


def stream(start, n, gap, to, fail=False, until=STAGE_END):
    for i in range(n):
        if start + i * gap + LEG < until:
            dot(start + i * gap, to, fail)


dot(0.0, "cache")
stream(EMPTIED, 16, 0.2, "db", until=S["cached"])
stream(C["n"] + 1.13, 8, 0.3, "cache", True, until=S["cached"])
stream(S["cached"], 6, 0.67, "cache", until=S["delete"])
dot(C["builds"], "db")
stream(C["rps"] - 0.2, 40, 0.2, "db", until=S["pool"])
stream(S["pool"], 14, 0.3, "cache", True, until=S["fix"])
stream(S["fix"], 14, 0.6, "cache", until=STAGE_END)

# ---- titles and the band: one number or one short label per idea --------------------------------------------------------
TITLES = [("hook", "One price edit"), ("cached", "A menu worth caching"), ("delete", "Delete on edit"), ("stampede", "Dozens find it empty"), ("pool", "In my test"), ("fix", "The fix")]
ORDER = list(S)
for name, title in TITLES:
    t0, t1 = S[name], S[ORDER[ORDER.index(name) + 1]]
    text(L, 214, title, 72, FG, t0, t1, anim=fade() if t0 else None)
box(L, 322, 80, 8, 0, STAGE_END, bg=GOLD, radius=4)


def price_edit(t0, strike_at, t1, color=FG):
    icon(L, BAND + 16, 64, "lucide:pencil", color, t0, t1)
    text(L + 86, BAND + 10, "£11.99", 64, FG, t0, strike_at, family=MONO)
    text(L + 86, BAND + 10, "£11.99", 64, LIGHT, strike_at, t1, family=MONO)
    box(L + 80, BAND + 48, 244, 6, strike_at, t1, bg=LIGHT, radius=3)  # 0.8.1 does not draw text-decoration here
    text(L + 350, BAND + 10, "£12.49", 64, GREEN, strike_at, t1, family=MONO, anim=fade())


def big(t0, t1, n, label, color=FG, size=130, top=BAND - 14, label_dx=None):
    text(L, top, n, size, color, t0, t1, family=MONO, anim=fade())
    dx = label_dx if label_dx is not None else len(n) * size * 0.6 + 22
    text(L + dx, top + size * 0.56, label, 44, color, t0, t1, anim=fade())


# 1 hook
price_edit(0.0, C["edit"], C["n"] - 0.45)
big(C["n"] - 0.45, C["failed"] - 0.13, str(41), "rebuilds")
big(C["failed"] - 0.13, S["cached"], f"{data['failed'][0]}–{data['failed'][1]}", "failed", RED, 110)
# 2 cached
big(C["cached"] - 0.13, S["delete"], f"{data['cache_ms']} ms", "cached", GREEN, 110)
big(C["queries"] - 0.4, S["delete"], f"{data['build_ms']} ms", "to build", FG, 72, top=BAND + 120)
for i in range(44):
    box(L + i * 20, BAND + 216, 14, 26, C["queries"] - 0.4, S["delete"], bg="#2b3038", radius=4)
    box(L + i * 20, BAND + 216, 14, 26, C["queries"] - 0.33 + i * (1.33 / 44), S["delete"], bg=LIGHT, radius=4)
# 3 delete
price_edit(S["delete"], C["deletes"] - 0.33, S["stampede"])
big(C["builds"] - 0.13, S["stampede"], "1", "rebuild", FG, 110, top=BAND + 96)
# 4 stampede
big(C["rps"] - 0.13, S["pool"], str(data["rps"]), "requests a second", FG, 110)
icon(L, BAND + 128, 72, "lucide:timer", FG, C["third"] - 0.2, S["pool"], anim=fade())
text(L + 90, BAND + 124, f"{data['build_ms']} ms", 64, FG, C["third"] - 0.2, S["pool"], family=MONO, anim=fade())
text(L + 420, BAND + 124, "41", 64, RED, C["again"] - 0.2, S["pool"], family=MONO, anim=fade())
text(L + 510, BAND + 142, "rebuilds", 44, RED, C["again"] - 0.2, S["pool"], anim=fade())
# 5 pool
big(C["pool"] - 0.13, S["fix"], "20/20", "busy", RED)
text(L, BAND + 150, "the rest: 5 s, then an error", 44, FG, C["busy"] + 0.47, S["fix"], anim=fade())
# 6 fix
price_edit(S["fix"], C["build"] - 0.4, C["nobody"] - 0.33, GREEN)
text(L, BAND + 110, "the edit writes the new menu", 44, GREEN, C["old"] - 0.2, C["nobody"] - 0.33, anim=fade())
fx0, fy0, fx1, fy1 = L + 560, BAND + 10, CA["l"] + CA["w"] / 2 - 40, CA["t"] + 110
fd = WRITTEN - C["build"]
box(fx0, fy0, 80, 92, C["build"], WRITTEN, bg=GREEN_BG, border=GREEN, radius=10,
    anim=[{"name": "keyframes", "keyframes": [{"property": "translate_x", "keyframes": [{"time": 0, "value": 0}, {"time": round(fd, 2), "value": fx1 - fx0}], "easing": "ease_in_out"},
                                              {"property": "translate_y", "keyframes": [{"time": 0, "value": 0}, {"time": round(fd, 2), "value": fy1 - fy0}], "easing": "ease_in_out"},
                                              {"property": "opacity", "keyframes": [{"time": 0, "value": 0}, {"time": 0.3, "value": 1}], "easing": "linear"}]}])
icon(L, BAND + 4, 110, "lucide:check", GREEN, C["nobody"] - 0.13, STAGE_END, anim=[{"name": "scale_in", "duration": 0.3}])
text(L + 130, BAND - 14, str(data["pub_waited"]), 130, GREEN, C["nobody"] - 0.13, STAGE_END, family=MONO, anim=fade())
text(L + 230, BAND + 58, "waited", 44, FG, C["nobody"] - 0.13, STAGE_END, anim=fade())
text(L, BAND + 150, f"old menu for {data['pub_stale_s']} s", 44, FG, C["half"] - 0.13, STAGE_END, anim=fade())

# ---- the closing card -----------------------------------------------------------------------------------------------------
F = S["follow"]
kids.append({"type": "svg", "src": "../../shorts/public/logo.svg", "style": {"position": "absolute", "left": 460, "top": 700, "width": 160, "height": 160, "animation": [{"name": "scale_in", "duration": 0.4}]}, **win(F, END)})
text(0, 900, "Archemist", 96, FG, F, END, width=1080, align="center", anim=fade(0.4))
box(500, 1024, 80, 8, F, END, bg=GOLD, radius=4)
text(0, 1064, "One tested architecture", 44, LIGHT, F, END, width=1080, align="center", bold=False, anim=fade(0.4))
text(0, 1122, "decision a week", 44, LIGHT, F, END, width=1080, align="center", bold=False, anim=fade(0.4))
box(370, 1220, 340, 84, F, END, bg=CARD, border=EDGE, radius=16)
text(370, 1238, "@archemist_dev", 36, FG, F, END, family=MONO, width=340, align="center")

# ---- captions: one short phrase at a time, the spoken words lit ------------------------------------------------------------
groups, cur = [], []
for w in words:
    t = w["word"].strip().replace("fix?", "fix:")
    cur.append({"text": t, "start": round(w["start"], 2), "end": round(w["end"], 2)})
    if re.search(r"[.,:?]$", t) or len(cur) == 3:
        groups.append(cur)
        cur = []
if cur:
    groups.append(cur)
for i, g in enumerate(groups):
    t0 = max(0, g[0]["start"] - 0.05)
    t1 = groups[i + 1][0]["start"] - 0.05 if i + 1 < len(groups) else END
    t1 = min(t1, g[-1]["end"] + 1.2)
    rel = g  # word times count from the scene start, not from the caption's own start_at
    kids.append({"type": "caption", "words": rel, "mode": "highlight", "active_color": FG,
                 "style": {"position": "absolute", "left": L, "top": 1340, "width": 810, "font-size": 60, "font-weight": 800, "font-family": SANS, "color": MUTED, "text-align": "center"},
                 **win(t0, t1)})

# ---- audio: the paced narration and the main effects ---------------------------------------------------------------------
AUDIO = "../../shorts/public/audio/08-short1-en.wav"
PICKS = "../../shorts/public/sfx/bank/picks/"
audio = [{"src": AUDIO, "start": 0.0, "volume": 1.0}]
for name, at, vol in [("click", C["edit"], 0.3), ("crack", EMPTIED, 0.18), ("counter", C["n"] - 0.45, 0.3), ("error-thud", C["failed"], 0.25), ("success", C["cached"], 0.2),
                      ("crack", C["deletes"], 0.2), ("row-land", BACK, 0.2), ("tick", C["third"], 0.2), ("counter", C["again"] - 0.2, 0.25), ("lock", C["pool"], 0.25),
                      ("error-thud", FAILS2, 0.2), ("row-land", WRITTEN, 0.2), ("success", C["nobody"], 0.25)]:
    if (HERE / PICKS / f"{name}.wav").exists():
        audio.append({"src": PICKS + f"{name}.wav", "start": round(at, 2), "volume": vol * 0.6})

FONTS = [{"family": f, "source": "google", "weights": [400, 700, 800]} for f in (SANS, MONO)]
scenario = {"version": "1.0", "fonts": FONTS, "video": {"width": 1080, "height": 1920, "fps": 30, "background": BG, "crf": 18}, "audio": audio, "scenes": [{"duration": END, "children": kids}]}
(HERE / "scenario.json").write_text(json.dumps(scenario, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"{len(kids)} components, {len(audio)} audio tracks, {END} s")
