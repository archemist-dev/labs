"""Deterministic input for every runtime: stores and orders, no random module (same numbers everywhere)."""

STORE_LAT = 52.203889  # Anglia Ruskin University, East Rd, Cambridge CB1 1PT
STORE_LON = 0.132917

MENU = [  # (sku, unit price in pence, GBP)
    ("margherita-12", 1199), ("pepperoni-12", 1399), ("bbq-chicken-12", 1499),
    ("veggie-12", 1299), ("margherita-14", 1499), ("pepperoni-14", 1699),
    ("garlic-bread", 499), ("wings-6", 599), ("fries", 349), ("coleslaw", 249),
    ("cola-500", 199), ("lemonade-500", 199), ("water-500", 149),
    ("brownie", 399), ("ice-cream", 449), ("cookie-dough", 499),
]

PROMOS = ("", "", "", "WELCOME10", "", "FREEDEL", "", "")


class Lcg:
    """Small linear congruential generator, so CPython, PyPy and Rust see identical inputs."""

    def __init__(self, seed: int) -> None:
        self.state = seed

    def next(self) -> int:
        self.state = (self.state * 6364136223846793005 + 1442695040888963407) % (1 << 64)
        return self.state >> 33

    def below(self, n: int) -> int:
        return self.next() % n

    def unit(self) -> float:
        return self.next() / float(1 << 31)


def make_stores(n: int = 50, seed: int = 7) -> list:
    """Stores spread about 15 km around Cambridge, as (store_id, lat, lon)."""
    rng = Lcg(seed)
    return [(i, STORE_LAT + (rng.unit() - 0.5) * 0.27, STORE_LON + (rng.unit() - 0.5) * 0.44) for i in range(n)]


def make_orders(n: int = 100_000, seed: int = 42) -> list:
    """Typical orders: 1 to 5 lines (3 on average), delivery point within about 10 km."""
    rng = Lcg(seed)
    orders = []
    for i in range(n):
        items = []
        for _ in range(1 + rng.below(5)):
            sku, price = MENU[rng.below(len(MENU))]
            items.append({"sku": sku, "qty": 1 + rng.below(3) // 2, "unit_pence": price})
        orders.append({
            "id": i,
            "items": items,
            "promo": PROMOS[rng.below(len(PROMOS))],
            "lat": STORE_LAT + (rng.unit() - 0.5) * 0.18,
            "lon": STORE_LON + (rng.unit() - 0.5) * 0.29,
        })
    return orders
