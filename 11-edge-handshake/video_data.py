"""Numbers for the week 10 Short "The 5 ms server that takes 790 ms", from the raw summaries of the reference run.

    python video_data.py ../shorts/src/shorts/11-edge-handshake/data.json

Asserts that both runs match the README's results, so the video cannot drift from the published numbers.
"""
import json
import pathlib
import sys

RAW = pathlib.Path(__file__).parent / "raw"


def p50(kind, row, stage="total"):
    return [
        round(json.loads((RAW / f"summary-ap-southeast-2b-{kind}-run{r}.json").read_text())["rows"][row]["stages"][stage]["p50"], 1)
        for r in (1, 2)
    ]


direct, cf = "direct/tls1.3/new", "cloudfront/tls1.3/new"
data = {
    "app": p50("busy", direct, "app"),
    "tcp": p50("busy", direct, "tcp"),
    "tls": p50("busy", direct, "tls"),
    "wait": p50("busy", direct, "wait"),
    "direct": p50("busy", direct),
    "edge": p50("busy", cf),
    "edge_quiet_5s": p50("quiet", cf),
    "edge_quiet_60s": p50("keepalive60-quiet", cf),
}
published = {
    "direct": [792.6, 790.1],
    "edge": [260.7, 260.0],
    "edge_quiet_5s": [760.7, 759.2],
    "edge_quiet_60s": [272.8, 272.8],
}
for name, want in published.items():
    assert data[name] == want, (name, data[name], want)
assert all(round(x, 1) == 4.8 for x in data["app"]), data["app"]
# spoken and shown, rounded
data["shown"] = {"app": 4.8, "direct": 790, "trip": 260, "edge": 260, "quiet": 760, "fixed": 273}
for name, key in (("direct", "direct"), ("edge", "edge"), ("quiet", "edge_quiet_5s"), ("fixed", "edge_quiet_60s")):
    assert min(abs(data["shown"][name] - x) for x in data[key]) < 1, name
pathlib.Path(sys.argv[1]).write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8")
print(json.dumps(data))
