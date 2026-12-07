//! The same pricing job as a standalone Rust program: no Python in the process, no dependencies.
//! Orders and stores come from the same generator as orders.py (same LCG, same numbers), held as Rust structs.
//! Timed like cpu_test.py: the input is built first, only the pricing is timed, one first run and N warm runs.
//! Usage: pricing_pure <naive|fast> [repeats] [results file]
//! Prints one JSON line; the results file ("total,vat,store;" per order) is hashed by pure_test.py and must give
//! the same checksum as every Python variant.
use std::fmt::Write as _;
use std::hint::black_box;
use std::time::Instant;

const EARTH_KM: f64 = 6371.0;
const VAT_PCT: i64 = 20;
const STORE_LAT: f64 = 52.203889;
const STORE_LON: f64 = 0.132917;
const MENU: [(&str, i64); 16] = [
    ("margherita-12", 1199), ("pepperoni-12", 1399), ("bbq-chicken-12", 1499), ("veggie-12", 1299),
    ("margherita-14", 1499), ("pepperoni-14", 1699), ("garlic-bread", 499), ("wings-6", 599),
    ("fries", 349), ("coleslaw", 249), ("cola-500", 199), ("lemonade-500", 199),
    ("water-500", 149), ("brownie", 399), ("ice-cream", 449), ("cookie-dough", 499),
];
const PROMOS: [&str; 8] = ["", "", "", "WELCOME10", "", "FREEDEL", "", ""];

struct Lcg(u64);

impl Lcg {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        self.0 >> 33
    }
    fn below(&mut self, n: u64) -> u64 {
        self.next() % n
    }
    fn unit(&mut self) -> f64 {
        self.next() as f64 / (1u64 << 31) as f64
    }
}

#[allow(dead_code)] // sku is carried like in the Python order, the pricing does not read it
struct Item {
    sku: String,
    qty: i64,
    unit_pence: i64,
}

#[allow(dead_code)]
struct Order {
    id: i64,
    items: Vec<Item>,
    promo: String,
    lat: f64,
    lon: f64,
}

fn make_stores(n: i64, seed: u64) -> Vec<(i64, f64, f64)> {
    let mut rng = Lcg(seed);
    (0..n)
        .map(|i| {
            let lat = STORE_LAT + (rng.unit() - 0.5) * 0.27;
            let lon = STORE_LON + (rng.unit() - 0.5) * 0.44;
            (i, lat, lon)
        })
        .collect()
}

fn make_orders(n: i64, seed: u64) -> Vec<Order> {
    let mut rng = Lcg(seed);
    let mut orders = Vec::with_capacity(n as usize);
    for id in 0..n {
        let mut items = Vec::new();
        for _ in 0..1 + rng.below(5) {
            let (sku, price) = MENU[rng.below(MENU.len() as u64) as usize];
            let qty = 1 + (rng.below(3) / 2) as i64;
            items.push(Item { sku: sku.to_string(), qty, unit_pence: price });
        }
        let promo = PROMOS[rng.below(PROMOS.len() as u64) as usize].to_string();
        let lat = STORE_LAT + (rng.unit() - 0.5) * 0.18;
        let lon = STORE_LON + (rng.unit() - 0.5) * 0.29;
        orders.push(Order { id, items, promo, lat, lon });
    }
    orders
}

fn haversine_km(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    let (p1, p2) = (lat1.to_radians(), lat2.to_radians());
    let dp = (lat2 - lat1).to_radians();
    let dl = (lon2 - lon1).to_radians();
    let a = (dp / 2.0).sin().powi(2) + p1.cos() * p2.cos() * (dl / 2.0).sin().powi(2);
    2.0 * EARTH_KM * a.sqrt().asin()
}

fn delivery_fee(km: f64) -> i64 {
    if km < 2.0 {
        199
    } else if km < 5.0 {
        299
    } else if km < 8.0 {
        399
    } else {
        499
    }
}

fn finish(order: &Order, km: f64, store: i64) -> (i64, i64, i64) {
    let subtotal: i64 = order.items.iter().map(|i| i.unit_pence * i.qty).sum();
    let discount = if order.promo == "WELCOME10" { subtotal * 10 / 100 } else { 0 };
    let fee = if order.promo == "FREEDEL" { 0 } else { delivery_fee(km) };
    let total = subtotal - discount + fee;
    (total, total * VAT_PCT / (100 + VAT_PCT), store)
}

/// As pricing_naive.py: the full distance to every store for every order.
fn price_all(orders: &[Order], stores: &[(i64, f64, f64)]) -> Vec<(i64, i64, i64)> {
    let mut out = Vec::with_capacity(orders.len());
    for order in orders {
        let (mut best_id, mut best_km) = (-1i64, f64::INFINITY);
        for &(sid, lat, lon) in stores {
            let km = haversine_km(lat, lon, order.lat, order.lon);
            if km < best_km {
                best_id = sid;
                best_km = km;
            }
        }
        out.push(finish(order, best_km, best_id));
    }
    out
}

/// As pricing_fast.py: store values prepared once, stores compared by the haversine term, one distance per order.
fn price_all_fast(orders: &[Order], stores: &[(i64, f64, f64)]) -> Vec<(i64, i64, i64)> {
    let prepared: Vec<(i64, f64, f64, f64, f64, f64)> = stores
        .iter()
        .map(|&(sid, lat, lon)| (sid, lat.to_radians(), lon.to_radians(), lat.to_radians().cos(), lat, lon))
        .collect();
    let mut out = Vec::with_capacity(orders.len());
    for order in orders {
        let (p2, l2) = (order.lat.to_radians(), order.lon.to_radians());
        let cos_p2 = p2.cos();
        let (mut best, mut best_a) = (prepared[0], 10.0f64);
        for &st in &prepared {
            let a = ((p2 - st.1) / 2.0).sin().powi(2) + st.3 * cos_p2 * ((l2 - st.2) / 2.0).sin().powi(2);
            if a < best_a {
                best_a = a;
                best = st;
            }
        }
        out.push(finish(order, haversine_km(best.4, best.5, order.lat, order.lon), best.0));
    }
    out
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let variant = args.get(1).map(String::as_str).unwrap_or("naive");
    let repeats: usize = args.get(2).and_then(|s| s.parse().ok()).unwrap_or(5);
    let job: fn(&[Order], &[(i64, f64, f64)]) -> Vec<(i64, i64, i64)> = match variant {
        "naive" => price_all,
        "fast" => price_all_fast,
        other => {
            eprintln!("unknown variant {other}");
            std::process::exit(2);
        }
    };
    let stores = make_stores(50, 7);
    let orders = make_orders(100_000, 42);

    let t0 = Instant::now();
    let mut results = job(black_box(&orders), black_box(&stores));
    let first = t0.elapsed().as_secs_f64();
    let mut warm = Vec::with_capacity(repeats);
    for _ in 0..repeats {
        let t = Instant::now();
        let again = job(black_box(&orders), black_box(&stores));
        warm.push(t.elapsed().as_secs_f64());
        if again != results {
            eprintln!("results changed between runs");
            std::process::exit(1);
        }
        results = again;
    }
    warm.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let median = if warm.is_empty() {
        first
    } else if warm.len() % 2 == 1 {
        warm[warm.len() / 2]
    } else {
        (warm[warm.len() / 2 - 1] + warm[warm.len() / 2]) / 2.0
    };

    if let Some(path) = args.get(3) {
        let mut dump = String::with_capacity(results.len() * 16);
        for (total, vat, store) in &results {
            write!(dump, "{total},{vat},{store};").unwrap();
        }
        std::fs::write(path, dump).expect("write the results file");
    }
    let revenue: i64 = results.iter().map(|r| r.0).sum();
    println!(
        "{{\"runtime\": \"rust-pure\", \"variant\": \"{variant}\", \"threads\": 1, \"orders\": {}, \"first_s\": {first:.4}, \
         \"median_s\": {median:.4}, \"min_s\": {:.4}, \"max_s\": {:.4}, \"revenue_pence\": {revenue}}}",
        orders.len(),
        warm.first().copied().unwrap_or(first),
        warm.last().copied().unwrap_or(first)
    );
}
