"""The same job with numpy: the distance to all 50 stores for all orders as array operations.

What a working engineer reaches for first for a numeric loop. The orders still arrive as a list of dicts, as
for every other variant, so the timing includes copying them into arrays and building the list of results.
The arithmetic is the fixed loop's (pricing_fast.py): compare stores by the haversine term `a`, then one real
distance per order. numpy's sin and cos may differ from libm's in the last bit; cpu_test.py's checksum says
whether any total changed.
"""
import numpy as np

EARTH_KM = 6371.0
VAT_PCT = 20
CHUNK = 10_000  # orders per block, so the orders x stores matrix stays at 4 MB


def price_all(orders: list, stores: list) -> list:
    n = len(orders)
    store_id = np.array([s[0] for s in stores], dtype=np.int64)
    slat = np.array([s[1] for s in stores])
    slon = np.array([s[2] for s in stores])
    slat_r = np.radians(slat)
    slon_r = np.radians(slon)
    cos_s = np.cos(slat_r)

    olat = np.fromiter((o["lat"] for o in orders), dtype=np.float64, count=n)
    olon = np.fromiter((o["lon"] for o in orders), dtype=np.float64, count=n)
    p2 = np.radians(olat)
    l2 = np.radians(olon)
    cos_p2 = np.cos(p2)

    best = np.empty(n, dtype=np.int64)
    for start in range(0, n, CHUNK):
        end = min(start + CHUNK, n)
        dp = p2[start:end, None] - slat_r[None, :]
        dl = l2[start:end, None] - slon_r[None, :]
        a = np.sin(dp / 2) ** 2 + cos_s[None, :] * cos_p2[start:end, None] * np.sin(dl / 2) ** 2
        best[start:end] = np.argmin(a, axis=1)  # the first smallest, like the loop's `a < best_a`

    blat = slat[best]
    blon = slon[best]
    p1 = np.radians(blat)
    dp = np.radians(olat - blat)
    dl = np.radians(olon - blon)
    a = np.sin(dp / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2) ** 2
    km = 2 * EARTH_KM * np.arcsin(np.sqrt(a))

    # order lines are ragged (1 to 5 per order): flatten them, then sum each order's slice
    counts = np.fromiter((len(o["items"]) for o in orders), dtype=np.int64, count=n)
    lines = int(counts.sum())
    unit = np.fromiter((i["unit_pence"] for o in orders for i in o["items"]), dtype=np.int64, count=lines)
    qty = np.fromiter((i["qty"] for o in orders for i in o["items"]), dtype=np.int64, count=lines)
    starts = np.concatenate(([0], np.cumsum(counts)[:-1]))
    subtotal = np.add.reduceat(unit * qty, starts)

    promo = np.array([o["promo"] for o in orders])
    discount = np.where(promo == "WELCOME10", subtotal * 10 // 100, 0)
    fee = np.select([km < 2, km < 5, km < 8], [199, 299, 399], default=499)
    fee = np.where(promo == "FREEDEL", 0, fee)
    total = subtotal - discount + fee
    vat = total * VAT_PCT // (100 + VAT_PCT)
    return list(zip(total.tolist(), vat.tolist(), store_id[best].tolist()))
