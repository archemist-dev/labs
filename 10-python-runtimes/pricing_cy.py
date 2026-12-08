# cython: language_level=3, boundscheck=False, wraparound=False, initializedcheck=False
"""The fixed loop (pricing_fast.py) with Cython's own types, the way Cython's docs say to use it.

Pure Python mode: the file still runs uncompiled (the `cython` module is then a shim), which is how its
logic is checked before the build. Compiled, the distance loop runs on C doubles and libc's sin and cos,
with the store data in three C arrays. The orders stay Python dicts, as for the Rust function, so the
timing includes reading them.

Same arithmetic as pricing_fast.py, in the same order, so the results are identical (cpu_test.py checks).
"""
from array import array

import cython
from cython.cimports.libc.math import asin, cos, sin, sqrt

EARTH_KM = 6371.0
VAT_PCT = 20
DEG = cython.declare(cython.double, 3.141592653589793 / 180.0)  # what math.radians multiplies by


@cython.cfunc
@cython.inline
def delivery_fee(km: cython.double) -> cython.long:
    if km < 2:
        return 199
    if km < 5:
        return 299
    if km < 8:
        return 399
    return 499


@cython.cfunc
@cython.inline
def haversine_km(lat1: cython.double, lon1: cython.double, lat2: cython.double, lon2: cython.double) -> cython.double:
    p1: cython.double = lat1 * DEG
    p2: cython.double = lat2 * DEG
    dp: cython.double = (lat2 - lat1) * DEG
    dl: cython.double = (lon2 - lon1) * DEG
    a: cython.double = sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2
    return 2 * EARTH_KM * asin(sqrt(a))


def price_all(orders: list, stores: list) -> list:
    n: cython.Py_ssize_t = len(stores)
    ids: list = [s[0] for s in stores]
    lat_deg: cython.double[::1] = array("d", [s[1] for s in stores])
    lon_deg: cython.double[::1] = array("d", [s[2] for s in stores])
    lat_rad: cython.double[::1] = array("d", [s[1] * DEG for s in stores])
    lon_rad: cython.double[::1] = array("d", [s[2] * DEG for s in stores])
    cos_lat: cython.double[::1] = array("d", [cos(s[1] * DEG) for s in stores])

    i: cython.Py_ssize_t
    best: cython.Py_ssize_t
    olat: cython.double
    olon: cython.double
    p2: cython.double
    l2: cython.double
    cos_p2: cython.double
    dp: cython.double
    dl: cython.double
    a: cython.double
    best_a: cython.double
    km: cython.double
    subtotal: cython.long
    discount: cython.long
    fee: cython.long
    total: cython.long
    unit: cython.long
    qty: cython.long
    order: dict
    item: dict
    promo: str

    out: list = []
    for order in orders:
        olat = order["lat"]
        olon = order["lon"]
        p2 = olat * DEG
        cos_p2 = cos(p2)
        l2 = olon * DEG
        best_a = 10.0
        best = 0
        for i in range(n):
            dp = p2 - lat_rad[i]
            dl = l2 - lon_rad[i]
            a = sin(dp / 2) ** 2 + cos_lat[i] * cos_p2 * sin(dl / 2) ** 2
            if a < best_a:
                best_a = a
                best = i
        km = haversine_km(lat_deg[best], lon_deg[best], olat, olon)

        subtotal = 0
        for item in order["items"]:
            unit = item["unit_pence"]
            qty = item["qty"]
            subtotal += unit * qty
        promo = order["promo"]
        discount = subtotal * 10 // 100 if promo == "WELCOME10" else 0
        fee = 0 if promo == "FREEDEL" else delivery_fee(km)
        total = subtotal - discount + fee
        out.append((total, total * VAT_PCT // (100 + VAT_PCT), ids[best]))
    return out
