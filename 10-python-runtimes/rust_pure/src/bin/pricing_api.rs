//! The JSON API of api_server.py as a Rust program, on the standard library only, built the same way:
//! a thread per connection, a blocking 5 ms sleep as the simulated database call, the connection closed after
//! the response. POST /price with one order returns the order with its price, nearest store and lines.
//! Env: PORT (8090), WAIT_MS (5). Rust's standard library has no JSON, so a small parser for it is below.
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

use pricing_pure::{make_stores, price_all_fast, Item, Order};

/// A JSON value. Numbers keep their text, so they go back out exactly as they came in.
enum Json {
    Null,
    Bool(bool),
    Num(String),
    Str(String),
    Arr(Vec<Json>),
    Obj(Vec<(String, Json)>),
}

struct Parser<'a> {
    s: &'a [u8],
    i: usize,
}

impl Parser<'_> {
    fn ws(&mut self) {
        while self.i < self.s.len() && self.s[self.i].is_ascii_whitespace() {
            self.i += 1;
        }
    }

    fn eat(&mut self, c: u8) -> Option<()> {
        self.ws();
        if self.s.get(self.i) == Some(&c) {
            self.i += 1;
            Some(())
        } else {
            None
        }
    }

    fn string(&mut self) -> Option<String> {
        self.eat(b'"')?;
        let mut out = Vec::new();
        loop {
            let c = *self.s.get(self.i)?;
            self.i += 1;
            match c {
                b'"' => return String::from_utf8(out).ok(),
                b'\\' => {
                    let e = *self.s.get(self.i)?;
                    self.i += 1;
                    match e {
                        b'n' => out.push(b'\n'),
                        b't' => out.push(b'\t'),
                        b'r' => out.push(b'\r'),
                        b'b' => out.push(8),
                        b'f' => out.push(12),
                        b'u' => {
                            let hex = std::str::from_utf8(self.s.get(self.i..self.i + 4)?).ok()?;
                            let ch = char::from_u32(u32::from_str_radix(hex, 16).ok()?)?;
                            self.i += 4;
                            out.extend_from_slice(ch.encode_utf8(&mut [0; 4]).as_bytes());
                        }
                        other => out.push(other),
                    }
                }
                other => out.push(other),
            }
        }
    }

    fn value(&mut self) -> Option<Json> {
        self.ws();
        match *self.s.get(self.i)? {
            b'{' => {
                self.i += 1;
                let mut fields = Vec::new();
                if self.eat(b'}').is_some() {
                    return Some(Json::Obj(fields));
                }
                loop {
                    let key = self.string()?;
                    self.eat(b':')?;
                    fields.push((key, self.value()?));
                    if self.eat(b',').is_none() {
                        self.eat(b'}')?;
                        return Some(Json::Obj(fields));
                    }
                }
            }
            b'[' => {
                self.i += 1;
                let mut items = Vec::new();
                if self.eat(b']').is_some() {
                    return Some(Json::Arr(items));
                }
                loop {
                    items.push(self.value()?);
                    if self.eat(b',').is_none() {
                        self.eat(b']')?;
                        return Some(Json::Arr(items));
                    }
                }
            }
            b'"' => self.string().map(Json::Str),
            b't' if self.s[self.i..].starts_with(b"true") => {
                self.i += 4;
                Some(Json::Bool(true))
            }
            b'f' if self.s[self.i..].starts_with(b"false") => {
                self.i += 5;
                Some(Json::Bool(false))
            }
            b'n' if self.s[self.i..].starts_with(b"null") => {
                self.i += 4;
                Some(Json::Null)
            }
            _ => {
                let start = self.i;
                while self.i < self.s.len() && matches!(self.s[self.i], b'0'..=b'9' | b'-' | b'+' | b'.' | b'e' | b'E') {
                    self.i += 1;
                }
                let text = std::str::from_utf8(&self.s[start..self.i]).ok()?;
                text.parse::<f64>().ok()?;
                Some(Json::Num(text.to_string()))
            }
        }
    }
}

fn write_str(s: &str, out: &mut String) {
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
}

fn write_json(v: &Json, out: &mut String) {
    match v {
        Json::Null => out.push_str("null"),
        Json::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
        Json::Num(n) => out.push_str(n),
        Json::Str(s) => write_str(s, out),
        Json::Arr(items) => {
            out.push('[');
            for (k, item) in items.iter().enumerate() {
                if k > 0 {
                    out.push(',');
                }
                write_json(item, out);
            }
            out.push(']');
        }
        Json::Obj(fields) => {
            out.push('{');
            for (k, (key, value)) in fields.iter().enumerate() {
                if k > 0 {
                    out.push(',');
                }
                write_str(key, out);
                out.push(':');
                write_json(value, out);
            }
            out.push('}');
        }
    }
}

fn field<'a>(obj: &'a Json, key: &str) -> Option<&'a Json> {
    match obj {
        Json::Obj(fields) => fields.iter().find(|(k, _)| k == key).map(|(_, v)| v),
        _ => None,
    }
}

fn int(obj: &Json, key: &str) -> Option<i64> {
    match field(obj, key)? {
        Json::Num(n) => n.parse().ok(),
        _ => None,
    }
}

fn float(obj: &Json, key: &str) -> Option<f64> {
    match field(obj, key)? {
        Json::Num(n) => n.parse().ok(),
        _ => None,
    }
}

fn text(obj: &Json, key: &str) -> Option<String> {
    match field(obj, key)? {
        Json::Str(s) => Some(s.clone()),
        _ => None,
    }
}

/// The body of one response, as api_server.py builds it: the order's own fields, then the priced ones.
fn price(body: &[u8], stores: &[(i64, f64, f64)]) -> Option<String> {
    let mut json = Parser { s: body, i: 0 }.value()?;
    let Some(Json::Arr(raw_items)) = field(&json, "items") else { return None };
    let mut items = Vec::with_capacity(raw_items.len());
    let mut lines = Vec::with_capacity(raw_items.len());
    for raw in raw_items {
        let item = Item { sku: text(raw, "sku")?, qty: int(raw, "qty")?, unit_pence: int(raw, "unit_pence")? };
        let Json::Obj(fields) = raw else { return None };
        let mut line: Vec<(String, Json)> = fields
            .iter()
            .map(|(k, v)| (k.clone(), match v {
                Json::Num(n) => Json::Num(n.clone()),
                Json::Str(s) => Json::Str(s.clone()),
                Json::Bool(b) => Json::Bool(*b),
                _ => Json::Null,
            }))
            .collect();
        line.push(("line_pence".to_string(), Json::Num((item.unit_pence * item.qty).to_string())));
        lines.push(Json::Obj(line));
        items.push(item);
    }
    let order = Order {
        id: int(&json, "id")?,
        items,
        promo: text(&json, "promo")?,
        lat: float(&json, "lat")?,
        lon: float(&json, "lon")?,
    };
    let (total, vat, store) = price_all_fast(std::slice::from_ref(&order), stores)[0];
    let Json::Obj(fields) = &mut json else { return None };
    fields.push(("store_id".to_string(), Json::Num(store.to_string())));
    fields.push(("lines".to_string(), Json::Arr(lines)));
    fields.push(("total_pence".to_string(), Json::Num(total.to_string())));
    fields.push(("vat_pence".to_string(), Json::Num(vat.to_string())));
    fields.push(("currency".to_string(), Json::Str("GBP".to_string())));
    fields.push(("status".to_string(), Json::Str("PRICED".to_string())));
    let mut out = String::with_capacity(body.len() * 2);
    write_json(&json, &mut out);
    Some(out)
}

fn respond(stream: &mut TcpStream, status: &str, kind: &str, body: &[u8]) -> std::io::Result<()> {
    let head = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {kind}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(head.as_bytes())?;
    stream.write_all(body)
}

fn handle(mut stream: TcpStream, stores: &[(i64, f64, f64)], wait: Duration) -> std::io::Result<()> {
    stream.set_read_timeout(Some(Duration::from_secs(5)))?;
    stream.set_write_timeout(Some(Duration::from_secs(5)))?;
    let mut buf = Vec::with_capacity(1024);
    let mut chunk = [0u8; 4096];
    let head_end = loop {
        if let Some(at) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
            break at + 4;
        }
        if buf.len() > 64 * 1024 {
            return respond(&mut stream, "431 Request Header Fields Too Large", "text/plain", b"");
        }
        let n = stream.read(&mut chunk)?;
        if n == 0 {
            return Ok(());
        }
        buf.extend_from_slice(&chunk[..n]);
    };
    let head = String::from_utf8_lossy(&buf[..head_end]).to_string();
    if head.starts_with("GET ") {
        return respond(&mut stream, "200 OK", "text/plain", b"ok"); // health check
    }
    let length: usize = head
        .lines()
        .filter_map(|l| l.split_once(':'))
        .find(|(name, _)| name.eq_ignore_ascii_case("content-length"))
        .and_then(|(_, v)| v.trim().parse().ok())
        .unwrap_or(0);
    if length > 1024 * 1024 {
        return respond(&mut stream, "413 Payload Too Large", "text/plain", b"");
    }
    while buf.len() < head_end + length {
        let n = stream.read(&mut chunk)?;
        if n == 0 {
            return Ok(());
        }
        buf.extend_from_slice(&chunk[..n]);
    }
    let body = &buf[head_end..head_end + length];
    if !wait.is_zero() {
        std::thread::sleep(wait); // the simulated database call
    }
    match price(body, stores) {
        Some(out) => respond(&mut stream, "200 OK", "application/json", out.as_bytes()),
        None => respond(&mut stream, "400 Bad Request", "text/plain", b"bad order"),
    }
}

fn main() {
    let port: u16 = std::env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(8090);
    let wait_ms: f64 = std::env::var("WAIT_MS").ok().and_then(|w| w.parse().ok()).unwrap_or(5.0);
    let wait = Duration::from_secs_f64(wait_ms.max(0.0) / 1000.0);
    let stores: &'static [(i64, f64, f64)] = Box::leak(make_stores(50, 7).into_boxed_slice());
    let listener = TcpListener::bind(("127.0.0.1", port)).expect("bind the port");
    for stream in listener.incoming().flatten() {
        std::thread::spawn(move || {
            let _ = handle(stream, stores, wait);
        });
    }
}
