"""Print CPU result lines (JSON lines from cpu_test.py) as a table. Usage: python show.py cpu.json [--last]"""
import json
import sys

lines = open(sys.argv[1]).read().splitlines()
if "--last" in sys.argv:
    lines = lines[-1:]
for line in lines:
    d = json.loads(line)
    jit = "jit" if d.get("jit") else ""   # the standalone Rust rows (pure_test.py) have no jit and no rss
    rss = f"rss {d['peak_rss_mb']} MB  " if "peak_rss_mb" in d else ""
    print(f"{d['runtime']:<14} {jit:<4} {d['variant']:<7} threads={d['threads']}  first {d['first_s']:.3f}s  "
          f"median {d['median_s']:.3f}s  {rss}{d['checksum']}")
