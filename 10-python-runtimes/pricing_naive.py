"""Baseline: the pricing job as it is usually first written. Plain, readable Python."""
import math

EARTH_KM = 6371.0
VAT_PCT = 20  # UK standard rate; menu prices include VAT


def haversine_km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_KM * math.asin(math.sqrt(a))


def delivery_fee(km):
    if km < 2:
        return 199
    if km < 5:
        return 299
    if km < 8:
        return 399
    return 499


def price_order(order, stores):
    # nearest store: distance to every store, keep the smallest
    best_id, best_km = -1, float("inf")
    for store_id, lat, lon in stores:
        km = haversine_km(lat, lon, order["lat"], order["lon"])
        if km < best_km:
            best_id, best_km = store_id, km

    subtotal = 0
    for item in order["items"]:
        subtotal += item["unit_pence"] * item["qty"]
    discount = subtotal * 10 // 100 if order["promo"] == "WELCOME10" else 0
    fee = 0 if order["promo"] == "FREEDEL" else delivery_fee(best_km)
    total = subtotal - discount + fee
    vat = total * VAT_PCT // (100 + VAT_PCT)
    return (total, vat, best_id)


def price_all(orders, stores):
    return [price_order(o, stores) for o in orders]
