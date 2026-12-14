"""The app behind the proxy in the 502 test: a plain ASGI app for uvicorn, no framework.

  GET  /order   the 3-item order as JSON
  POST /orders  the same order back with status 201, as if it had just been created
  GET  /health  for a load balancer's health check
Every request does fixed work first (WORK rounds of SHA-256 over the body; default 2500, about 5 ms on a
t3.micro). The work blocks the event loop on purpose: one request at a time, the rest wait in line.
Every answered request is counted; GET /count returns the number, so the test can compare what the
client was told with what the app saw.

Run: uvicorn app:app --host 127.0.0.1 --port 8000         (keep-alive timeout: uvicorn's default, 5 s)
"""
import hashlib
import json
import os

WORK = int(os.environ.get("WORK", 2500))

ORDER = {
    "id": "ord_000184",
    "status": "DELIVERED",
    "currency": "GBP",
    "items": [
        {"sku": "margherita-12", "name": "Margherita 12in", "qty": 1, "price": 1199},
        {"sku": "garlic-bread", "name": "Garlic bread", "qty": 2, "price": 449},
        {"sku": "lemonade-330", "name": "Lemonade 330ml", "qty": 1, "price": 249},
    ],
    "total": 2346,
    "address": {"street": "East Rd", "postcode": "CB1 1PT", "house": "Anglia Ruskin University",
                "city": "Cambridge", "lat": 52.203889, "lon": 0.132917},
    "customer": "guest_1",
    "courier": "courier_7",
}
BODY = json.dumps(ORDER, separators=(",", ":")).encode()
ROUTES = {("GET", "/order"): 200, ("POST", "/orders"): 201}
answered = 0


def work():
    h = b""
    for _ in range(WORK):
        h = hashlib.sha256(h + BODY).digest()


async def respond(send, status, body):
    await send({"type": "http.response.start", "status": status,
                "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
    await send({"type": "http.response.body", "body": body})


async def app(scope, receive, send):
    global answered
    if scope["type"] != "http":
        return
    while (await receive()).get("more_body"):  # read the request body to its end
        pass
    key = (scope["method"], scope["path"])
    if key == ("GET", "/health"):
        await respond(send, 200, b"ok")
    elif key == ("GET", "/count"):
        await respond(send, 200, str(answered).encode())
    elif key in ROUTES:
        work()
        answered += 1
        await respond(send, ROUTES[key], BODY)
    else:
        await respond(send, 404, b"")
