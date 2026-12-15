#!/usr/bin/env python3
"""Local web server for browsing and rendering the generated SDF models.

    python3 server/serve.py              # http://127.0.0.1:8087
    python3 server/serve.py --port 9000 --host 0.0.0.0   # share on the LAN

Routes
    /                      3D viewer (viewer/index.html)
    /api/models            JSON list of models (name, description, parts, vertices)
    /models/<name>/...     model.sdf, model.config, meshes/*.obj  (model:// root)
    /thumbs/<name>.png     preview renders, if generated with --thumbs
"""
import argparse
import csv
import functools
import json
import os
import posixpath
import re
import subprocess
import sys
import urllib.parse
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT = os.path.join(ROOT, "output")
VIEWER = os.path.join(ROOT, "viewer")
BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"

CATEGORIES = [
    (1, 7, "Latar"),
    (8, 18, "Kenderaan dan enjin"),
    (19, 42, "Peralatan bengkel automotif"),
    (43, 67, "Elektrik"),
    (68, 69, "Elektrik tambahan"),
    (70, 87, "Aircond"),
]


def category(idx):
    for lo, hi, name in CATEGORIES:
        if lo <= idx <= hi:
            return name
    return "Lain-lain"


def model_index():
    """Model list, rebuilt whenever parts_manifest.csv changes on disk."""
    manifest = os.path.join(OUTPUT, "parts_manifest.csv")
    if not os.path.exists(manifest):
        sys.exit("output/parts_manifest.csv not found - run: python3 generator/build.py")
    return _model_index(os.path.getmtime(manifest))


@functools.lru_cache(maxsize=2)
def _model_index(_mtime):
    manifest = os.path.join(OUTPUT, "parts_manifest.csv")
    models = {}
    with open(manifest, newline="") as fh:
        for row in csv.DictReader(fh):
            m = models.setdefault(row["model"], {"no": int(row["no"]), "name": row["model"], "parts": [], "vertices": 0, "triangles": 0})
            m["parts"].append(row["part"])
            m["vertices"] += int(row["vertices"])
            m["triangles"] += int(row["triangles"])
    out = []
    for m in sorted(models.values(), key=lambda x: x["no"]):
        sdf = os.path.join(OUTPUT, "models", m["name"], "model.sdf")
        with open(sdf, encoding="utf-8") as fh:
            head = fh.read(2048)
        d = re.search(r"<!-- (.*?) -->", head)
        m["description"] = d.group(1) if d else ""
        m["category"] = category(m["no"])
        m["static"] = "<static>true</static>" in head
        m["thumb"] = os.path.exists(os.path.join(OUTPUT, "thumbs", m["name"] + ".png"))
        out.append(m)
    return out


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".sdf": "application/xml", ".config": "application/xml",
                      ".obj": "text/plain", ".csv": "text/csv"}

    def log_message(self, fmt, *args):
        if "--quiet" not in sys.argv:
            super().log_message(fmt, *args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path
        if path == "/api/models":
            body = json.dumps(model_index()).encode()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def translate_path(self, path):
        """Map URL prefixes to folders; refuse anything outside them."""
        path = posixpath.normpath(urllib.parse.unquote(urllib.parse.urlparse(path).path))
        parts = [p for p in path.split("/") if p and p not in (".", "..")]
        if parts and parts[0] in ("models", "worlds", "thumbs"):
            base, rest = os.path.join(OUTPUT, parts[0]), parts[1:]
        else:
            base, rest = VIEWER, parts
        full = os.path.realpath(os.path.join(base, *rest))
        if not full.startswith(os.path.realpath(base)):
            return os.path.join(VIEWER, "__denied__")
        return full


def make_thumbs():
    if not os.path.exists(BLENDER):
        sys.exit(f"Blender not found at {BLENDER}")
    script = os.path.join(ROOT, "generator", "preview_blender.py")
    subprocess.run([BLENDER, "-b", "-P", script, "--", OUTPUT, os.path.join(OUTPUT, "thumbs")], check=True,
                   stdout=subprocess.DEVNULL)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8087)
    ap.add_argument("--thumbs", action="store_true", help="render gallery thumbnails with Blender first")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    if a.thumbs:
        print("rendering thumbnails with Blender ...")
        make_thumbs()
    n = len(model_index())
    srv = ThreadingHTTPServer((a.host, a.port), Handler)
    print(f"serving {n} models at http://{a.host}:{a.port}/  (Ctrl+C to stop)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
