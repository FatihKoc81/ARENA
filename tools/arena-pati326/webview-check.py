"""Sadece izole CI ortamında yerel oyun klasörünü sunar. Sonucu standart çıktıya yazar."""
import json
import time
from http.server import HTTPServer, SimpleHTTPRequestHandler

class Olcum(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/sonuc':
            self.send_error(404)
            return
        self.server.result = json.loads(self.rfile.read(min(int(self.headers['Content-Length']), 4096)))
        self.send_response(204)
        self.end_headers()

with HTTPServer(('127.0.0.1', 8413), Olcum) as server:
    server.timeout = 2
    server.result = None
    start = time.monotonic()
    while server.result is None and time.monotonic() - start < 75:
        server.handle_request()
    r = server.result
    print("PATI_METRICS", json.dumps(r, ensure_ascii=False), flush=True)
    if not r or r.get('hata') or r['err'] or r['enUzak'] < 330 or r['enUst'] >= 125:
        raise SystemExit(1)
