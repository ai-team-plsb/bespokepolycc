#!/usr/bin/env python3
"""Generate every SDF model.

    python3 generator/build.py                 # all models -> ./output
    python3 generator/build.py car_sedan fuse_1a   # selected models
    python3 generator/build.py --out /tmp/x    # custom output dir
"""
import argparse
import csv
import os
import sys
import time
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import registry  # noqa: E402
import cat_env, cat_vehicle, cat_car, cat_auto_tools, cat_electrical, cat_aircond  # noqa: E402,F401
import worlds  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "output")


def _run(args):
    entry, out = args
    t = time.time()
    m = registry.build(entry)
    stats = m.write(out)
    return entry[0], entry[1], stats, time.time() - t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("names", nargs="*")
    ap.add_argument("--out", default=OUT)
    ap.add_argument("-j", type=int, default=os.cpu_count() or 4)
    a = ap.parse_args()
    entries = sorted(registry.REGISTRY, key=lambda e: e[0])
    if a.names:
        unknown = set(a.names) - {e[1] for e in entries}
        if unknown:
            sys.exit(f"unknown model(s): {', '.join(sorted(unknown))}")
        entries = [e for e in entries if e[1] in a.names]
    os.makedirs(a.out, exist_ok=True)
    with Pool(a.j) as pool:
        results = pool.map(_run, [(e, a.out) for e in entries])
    rows = []
    for idx, name, stats, dt in sorted(results):
        nv = sum(s[1] for s in stats)
        nf = sum(s[2] for s in stats)
        print(f"#{idx:>2} {name:<28} {len(stats):>3} parts {nv:>8} verts {nf:>8} tris  {dt:5.1f}s")
        for part, v, f in stats:
            rows.append((idx, name, part, v, f))
    if not a.names:
        with open(os.path.join(a.out, "parts_manifest.csv"), "w", newline="") as fh:
            w = csv.writer(fh)
            w.writerow(["no", "model", "part", "vertices", "triangles"])
            w.writerows(rows)
        worlds.write_all(a.out, entries)
    print(f"done: {len(results)} models, {len(rows)} parts -> {a.out}")


if __name__ == "__main__":
    main()
