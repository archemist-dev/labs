"""A small JSON API on the standard library only, so it runs on every runtime (CPython, PyPy, free-threaded).

POST /price  body: one order (orders.py shape)  ->  the order back with its price, nearest store and lines.
Env: PORT (8090), JSON=json|orjson, WAIT_MS (5): a simulated database call per request (time.sleep),
standing in for the wait most APIs spend on a database or another service.
"""
import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from orders import make_stores
from pricing_fast import price_all

PORT = int(os.environ.get("PORT", "8090"))
WAIT_S = float(os.environ.get("WAIT_MS", "5")) / 1000
STORES = make_stores()

if os.environ.get("JSON", "json") == "orjson":
    import orjson

    loads, dumps = orjson.loads, orjson.dumps
else:
    loads = json.loads

    def dumps(obj):
        return json.dumps(obj, separators=(",", ":")).encode()


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"]))
        order = loads(body)
        if WAIT_S:
            time.sleep(WAIT_S)
        total, vat, store = price_all([order], STORES)[0]
        out = dumps({
            **order,
            "store_id": store,
            "lines": [{**i, "line_pence": i["unit_pence"] * i["qty"]} for i in order["items"]],
            "total_pence": total,
            "vat_pence": vat,
            "currency": "GBP",
            "status": "PRICED",
        })
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(out)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(out)
        self.close_connection = True

    def do_GET(self):  # health check
        self.send_response(200)
        self.send_header("Content-Length", "2")
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 1024


if __name__ == "__main__":
    Server(("127.0.0.1", PORT), Handler).serve_forever()
