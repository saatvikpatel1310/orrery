#!/usr/bin/env python3
"""Local preview server that behaves like Vercel with cleanUrls (/install -> install.html) and a 404 page."""
import http.server, pathlib, sys, functools
ROOT = pathlib.Path(__file__).resolve().parent.parent / "public"
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split("?")[0].split("#")[0]
        f = ROOT / p.lstrip("/")
        if p == "/" or p == "": return str(ROOT / "index.html")
        if f.is_dir(): return str(f / "index.html")
        if not f.exists() and (ROOT / (p.lstrip("/") + ".html")).exists(): return str(ROOT / (p.lstrip("/") + ".html"))
        return str(f)
    def send_error(self, code, message=None, explain=None):
        if code == 404 and (ROOT / "404.html").exists():
            body = (ROOT / "404.html").read_bytes()
            self.send_response(404); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
        else: super().send_error(code, message, explain)
    def log_message(self, *a): pass
if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
