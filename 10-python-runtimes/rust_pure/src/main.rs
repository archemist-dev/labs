//! The same pricing job as a standalone Rust program: no Python in the process, no dependencies.
//! Orders and stores come from lib.rs (the same generator as orders.py), held as Rust structs.
//! Timed like cpu_test.py: the input is built first, only the pricing is timed, one first run and N warm runs.
//! Usage: pricing_pure <naive|fast> [repeats] [results file]
//! Prints one JSON line; the results file ("total,vat,store;" per order) is hashed by pure_test.py and must give
//! the same checksum as every Python variant.
use std::fmt::Write as _;
use std::hint::black_box;
use std::time::Instant;

use pricing_pure::{make_orders, make_stores, price_all, price_all_fast, Order};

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
