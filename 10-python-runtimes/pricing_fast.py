"""The same job with the hot loop fixed, still plain Python (type hints only, so mypyc and Cython can compile it unchanged).

Fixes against pricing_naive.py, same results:
- store coordinates converted to radians and cos(lat) once, not per order;
- compare stores by the haversine term `a` (it grows with distance), so sin/cos/asin/sqrt for the
  final distance run once per order, not once per store;
- math functions bound to local names.
"""
from math import asin, cos, radians, sin, sqrt

EARTH_KM = 6371.0
VAT_PCT = 20


Store = tuple[int, float, float, float, float, float]  # id, lat rad, lon rad, cos(lat), lat, lon


def prepare_stores(stores: list) -> list[Store]:
    return [(sid, radians(lat), radians(lon), cos(radians(lat)), lat, lon) for sid, lat, lon in stores]


def delivery_fee(km: float) -> int:
    if km < 2:
        return 199
    if km < 5:
        return 299
    if km < 8:
        return 399
    return 499


def price_all(orders: list, stores: list) -> list[tuple[int, int, int]]:
    prepared = prepare_stores(stores)
    out: list[tuple[int, int, int]] = []
    append = out.append
    for order in orders:
        olat: float = order["lat"]
        olon: float = order["lon"]
        p2 = radians(olat)
        cos_p2 = cos(p2)
        l2 = radians(olon)
        best_a = 10.0
        best = prepared[0]
        for st in prepared:
            # same expression as the naive haversine, minus the parts that don't depend on the store
            dp = p2 - st[1]
            dl = l2 - st[2]
            a = sin(dp / 2) ** 2 + st[3] * cos_p2 * sin(dl / 2) ** 2
            if a < best_a:
                best_a = a
                best = st
        km = _haversine_km(best[4], best[5], olat, olon)

        subtotal = 0
        for item in order["items"]:
            subtotal += item["unit_pence"] * item["qty"]
        promo: str = order["promo"]
        discount = subtotal * 10 // 100 if promo == "WELCOME10" else 0
        fee = 0 if promo == "FREEDEL" else delivery_fee(km)
        total = subtotal - discount + fee
        append((total, total * VAT_PCT // (100 + VAT_PCT), best[0]))
    return out


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = radians(lat1), radians(lat2)
    dp = radians(lat2 - lat1)
    dl = radians(lon2 - lon1)
    a = sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2
    return 2 * EARTH_KM * asin(sqrt(a))
