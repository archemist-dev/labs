"""Run the standalone Rust program (rust_pure) and add the checksum of its results, as cpu_test.py does.

Usage: python3 pure_test.py <naive|fast> [--repeats N] [--json out.json]   (needs: cargo build --release in rust_pure)
"""
import argparse
import hashlib
import json
import os
import subprocess
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
BINARY = os.path.join(HERE, "rust_pure", "target", "release", "pricing_pure")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("variant", choices=("naive", "fast"))
    ap.add_argument("--repeats", type=int, default=5)
    ap.add_argument("--json")
    args = ap.parse_args()

    with tempfile.TemporaryDirectory() as tmp:
        dump = os.path.join(tmp, "results.txt")
        run = subprocess.run([BINARY, args.variant, str(args.repeats), dump], check=True, capture_output=True,
                             text=True, timeout=600)
        with open(dump, "rb") as f:
            digest = hashlib.sha256(f.read()).hexdigest()[:16]
    out = {**json.loads(run.stdout), "checksum": digest}
    line = json.dumps(out)
    print(line)
    if args.json:
        with open(args.json, "a") as f:
            f.write(line + "\n")


if __name__ == "__main__":
    main()
