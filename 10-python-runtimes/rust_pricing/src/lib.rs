//! The pricing hot function in Rust, called from the same Python code (PyO3).
//! Same logic and results as pricing_naive.py: nearest of the stores, discount, delivery fee, VAT.
//! Takes the Python list of order dicts as it is, so the timing includes reading Python objects.
use pyo3::prelude::*;
use pyo3::types::{PyDict, PyList};

const EARTH_KM: f64 = 6371.0;
const VAT_PCT: i64 = 20;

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

fn get<'py, T: FromPyObjectOwned<'py>>(d: &Bound<'py, PyDict>, key: &str) -> PyResult<T> {
    d.get_item(key)?
        .ok_or_else(|| pyo3::exceptions::PyKeyError::new_err(key.to_string()))?
        .extract()
        .map_err(Into::into)
}

#[pyfunction]
fn price_all(orders: &Bound<'_, PyList>, stores: Vec<(i64, f64, f64)>) -> PyResult<Vec<(i64, i64, i64)>> {
    let mut out = Vec::with_capacity(orders.len());
    for order in orders.iter() {
        let order = order.cast::<PyDict>()?;
        let olat: f64 = get(order, "lat")?;
        let olon: f64 = get(order, "lon")?;

        let (mut best_id, mut best_km) = (-1i64, f64::INFINITY);
        for &(sid, lat, lon) in &stores {
            let km = haversine_km(lat, lon, olat, olon);
            if km < best_km {
                best_id = sid;
                best_km = km;
            }
        }

        let mut subtotal: i64 = 0;
        let items: Bound<'_, PyList> = get(order, "items")?;
        for item in items.iter() {
            let item = item.cast::<PyDict>()?;
            let unit: i64 = get(item, "unit_pence")?;
            let qty: i64 = get(item, "qty")?;
            subtotal += unit * qty;
        }
        let promo: String = get(order, "promo")?;
        let discount = if promo == "WELCOME10" { subtotal * 10 / 100 } else { 0 };
        let fee = if promo == "FREEDEL" { 0 } else { delivery_fee(best_km) };
        let total = subtotal - discount + fee;
        out.push((total, total * VAT_PCT / (100 + VAT_PCT), best_id));
    }
    Ok(out)
}

/// The same job with the loop fixed the way pricing_fast.py fixes it: store values prepared once, stores compared
/// by the haversine term `a`, one full distance per order. Same results as price_all.
#[pyfunction]
fn price_all_fast(orders: &Bound<'_, PyList>, stores: Vec<(i64, f64, f64)>) -> PyResult<Vec<(i64, i64, i64)>> {
    let prepared: Vec<(i64, f64, f64, f64, f64, f64)> = stores
        .iter()
        .map(|&(sid, lat, lon)| (sid, lat.to_radians(), lon.to_radians(), lat.to_radians().cos(), lat, lon))
        .collect();
    let mut out = Vec::with_capacity(orders.len());
    for order in orders.iter() {
        let order = order.cast::<PyDict>()?;
        let olat: f64 = get(order, "lat")?;
        let olon: f64 = get(order, "lon")?;
        let (p2, l2) = (olat.to_radians(), olon.to_radians());
        let cos_p2 = p2.cos();

        let (mut best, mut best_a) = (prepared[0], 10.0f64);
        for &st in &prepared {
            let a = ((p2 - st.1) / 2.0).sin().powi(2) + st.3 * cos_p2 * ((l2 - st.2) / 2.0).sin().powi(2);
            if a < best_a {
                best_a = a;
                best = st;
            }
        }
        let km = haversine_km(best.4, best.5, olat, olon);

        let mut subtotal: i64 = 0;
        let items: Bound<'_, PyList> = get(order, "items")?;
        for item in items.iter() {
            let item = item.cast::<PyDict>()?;
            let unit: i64 = get(item, "unit_pence")?;
            let qty: i64 = get(item, "qty")?;
            subtotal += unit * qty;
        }
        let promo: String = get(order, "promo")?;
        let discount = if promo == "WELCOME10" { subtotal * 10 / 100 } else { 0 };
        let fee = if promo == "FREEDEL" { 0 } else { delivery_fee(km) };
        let total = subtotal - discount + fee;
        out.push((total, total * VAT_PCT / (100 + VAT_PCT), best.0));
    }
    Ok(out)
}

#[pymodule(gil_used = false)]
fn pricing_rust(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(price_all, m)?)?;
    m.add_function(wrap_pyfunction!(price_all_fast, m)?)?;
    Ok(())
}
