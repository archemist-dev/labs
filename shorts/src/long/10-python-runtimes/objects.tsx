// The drawn objects of the Python Runtimes long video, built once and used in every scene:
//   the order ticket = the lab's first order (items, prices in GBP, the example address), and a stack of them
//   the machine      = tickets go in on a belt, priced totals come out; the engine on its front is the runtime
//   the ladder       = one bar per way of running the job, all on one time scale, with its time and its multiple
//   the map          = one delivery address and the lab's 50 stores; a line for every distance the code computes
//   the code panel   = the hot loop, a few real lines; Cython's C types appear on its variables
// 3D for the machine and the stack, 2D for everything that is read.
import React from "react";
import { Img, staticFile } from "remotion";
import { BG, FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { RBox } from "../07-saga/objects";
import logs from "./logs.json";

const BODY = "#2b3038";
const BODY_HI = "#3a404a";
const GLASS = "#101215";
const PAPER = "#e8e4dc";

// ---- 3D ---------------------------------------------------------------------------------------------------------

export const MACHINE = { w: 3.4, h: 2.5, d: 2.0, belt: 10.4, beltY: 0.62 };

/** The machine. `feed` 0..1 repeats: tickets slide in from the left and priced totals leave on the right; `speed`
 * only changes how many are on the belt. `turn` is the engine wheel's angle; `lit` colours the frame;
 * `module` puts a second part on the housing (the hot function, rewritten): its colour, and `drop` 0..1 as it is
 * lowered into place. */
export const Machine3D: React.FC<{ x?: number; z?: number; scale?: number; feed: number; turn: number; lit?: string; stack?: number; module?: { color: string; drop: number; lift?: number } }> = ({ x = 0, z = 0, scale = 1, feed, turn, lit, stack = 14, module }) => {
  const { w, h, d, belt, beltY } = MACHINE;
  const line = lit ?? LIGHT;
  const N = 3;
  const half = belt / 2;
  return (
    <group position={[x, 0, z]} scale={scale}>
      {/* the belt and its legs */}
      <RBox p={[0, beltY - 0.16, 0.1]} s={[belt, 0.22, 1.5]} r={0.08} color={"#22262c"} />
      {[-half + 0.5, -half / 2, half / 2, half - 0.5].map((lx) => (
        <RBox key={lx} p={[lx, (beltY - 0.27) / 2, 0.1]} s={[0.18, beltY - 0.27, 1.2]} r={0.04} color={BODY} />
      ))}
      {/* tickets going in */}
      {Array.from({ length: N }, (_, i) => {
        const u = (feed + i / N) % 1;
        const tx = -half + 1.3 + u * (half - 1.3 - w / 2);
        return <RBox key={`t${i}`} p={[tx, beltY + 0.02, 0.1]} s={[0.56, 0.05, 1.05]} r={0.02} color={PAPER} glow={0.25} />;
      })}
      {/* priced totals coming out */}
      {Array.from({ length: N }, (_, i) => {
        const u = (feed + i / N) % 1;
        const tx = w / 2 + u * (half - 0.5 - w / 2);
        return (
          <group key={`o${i}`}>
            <RBox p={[tx, beltY + 0.02, 0.1]} s={[0.56, 0.05, 1.05]} r={0.02} color={PAPER} glow={0.25} />
            <RBox p={[tx, beltY + 0.055, 0.42]} s={[0.56, 0.03, 0.3]} r={0.01} color={GREEN} glow={0.5} />
          </group>
        );
      })}
      {/* the stack that waits */}
      {Array.from({ length: stack }, (_, i) => (
        <RBox key={`s${i}`} p={[-half + 0.45 + (i % 2) * 0.03, beltY + 0.03 + i * 0.07, 0.1 + ((i * 7) % 3) * 0.02]} s={[0.78, 0.05, 1.05]} r={0.02} color={PAPER} glow={0.22} />
      ))}
      {/* the housing: body, a frame on its front, a window bar */}
      <RBox p={[0, beltY + h / 2, -0.06]} s={[w - 0.1, h - 0.1, d]} r={0.16} color={BODY} />
      <RBox p={[0, beltY + h / 2, d / 2 - 0.08]} s={[w, h, 0.1]} r={0.05} color={line} glow={lit ? 0.55 : 0.2} />
      <RBox p={[0, beltY + h / 2, d / 2 - 0.04]} s={[w - 0.14, h - 0.14, 0.12]} r={0.05} color={BODY} />
      <RBox p={[0, beltY + h - 0.3, d / 2 - 0.02]} s={[w - 0.14, 0.34, 0.12]} r={0.05} color={BODY_HI} />
      {/* the engine plate (its name and logo are flat HTML on top) */}
      <RBox p={[0, beltY + 0.62, d / 2 + 0.06]} s={[w - 0.4, 0.78, 0.06]} r={0.05} color={GLASS} glow={0.02} rough={0.25} />
      {/* the engine's wheel */}
      <group position={[-w / 2 + 0.62, beltY + 1.5, d / 2 + 0.12]} rotation={[0, 0, -turn]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.12, 40]} />
          <meshStandardMaterial color={line} emissive={line} emissiveIntensity={0.35} roughness={0.4} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.18, 0.15, 0.12]} />
              <meshStandardMaterial color={line} emissive={line} emissiveIntensity={0.35} roughness={0.4} />
            </mesh>
          );
        })}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.01]}>
          <cylinderGeometry args={[0.13, 0.13, 0.14, 24]} />
          <meshStandardMaterial color={GLASS} roughness={0.3} />
        </mesh>
      </group>
      {/* one function moved to Rust: a module on the housing, lowered into place */}
      {module && module.drop > 0 ? <RBox p={[0.55, beltY + h + 0.34 + (1 - module.drop) * 1.6 + (module.lift ?? 0), 0.2]} s={[1.7, 0.62, 1.2]} r={0.1} color={module.color} glow={0.35} opacity={Math.min(1, module.drop * 2)} /> : null}
    </group>
  );
};

// ---- 2D ---------------------------------------------------------------------------------------------------------

/** An official logo from public/tech. The Rust mark is one colour (black in the file), drawn light here. */
export const Logo: React.FC<{ name: "python" | "rust" | "pypy" | "numpy"; size: number; style?: React.CSSProperties }> = ({ name, size, style }) => (
  <Img src={staticFile(`tech/${name === "rust" ? "rust-light" : name}.svg`)} style={{ width: size, height: size, ...style }} />
);

export type Bar = { label: string; note?: string; s: number; x?: number; color?: string; at?: number; logo?: "python" | "rust" };
const secs = (s: number) => (s >= 1 ? s.toFixed(1) : s.toFixed(2));

/** The ladder: bars on one time scale (`full` seconds = `barW` px). A bar grows over 14 frames from its `at`. */
export const Ladder: React.FC<{ bars: Bar[]; frame: number; full: number; barW: number; labelW?: number; row?: number; size?: number; style?: React.CSSProperties }> = ({ bars, frame, full, barW, labelW = 430, row = 132, size = 50, style }) => (
  <div style={{ position: "absolute", ...style }}>
    {bars.map((b, i) => {
      const at = b.at ?? 0;
      const k = Math.min(1, Math.max(0, (frame - at) / 14));
      const g = 0.5 - 0.5 * Math.cos(Math.PI * k);
      if (frame < at - 1) return null;
      const color = b.color ?? GRAY;
      const wpx = Math.max(8, (b.s / full) * barW) * g;
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: i * row, height: row, opacity: Math.min(1, k * 2) }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: labelW - 30, textAlign: "right" }}>
            <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: size, color: FG, whiteSpace: "nowrap", lineHeight: 1.1 }}>{b.label}</div>
            {b.note ? <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: size * 0.68, color: MUTED, whiteSpace: "nowrap" }}>{b.note}</div> : null}
          </div>
          <div style={{ position: "absolute", left: labelW, top: 6, width: wpx, height: row - 52, borderRadius: 10, background: color }} />
          <div style={{ position: "absolute", left: labelW + wpx + 22, top: 0, whiteSpace: "nowrap", display: "flex", alignItems: "baseline", gap: 26 }}>
            <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: size * 1.25, color: b.color === GREEN ? GREEN : FG }}>{secs(b.s)} s</span>
            {b.x && b.x >= 1.05 ? <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: size * 1.25, color: b.color === GREEN ? GREEN : LIGHT }}>{b.x >= 10 ? Math.round(b.x) : b.x.toFixed(1)}x</span> : null}
          </div>
        </div>
      );
    })}
  </div>
);

/** The map: the delivery address in the middle, the lab's 50 stores around it (positions in km from logs.json).
 * `full` 0..1: how many of the 50 full-distance lines are drawn (the first version of the loop).
 * `fixed` 0..1: the lines turn into thin dotted checks and one full line to the nearest store stays. */
export const StoreMap: React.FC<{ size: number; full: number; fixed: number; style?: React.CSSProperties }> = ({ size, full, fixed, style }) => {
  const R = 16.5; // km shown from the centre (the middle of the stores) to the edge
  const O = logs.order_at;
  const X = (km: number) => 50 + (km / R) * 50;
  const Y = (km: number) => 50 - (km / R) * 50;
  const n = Math.round(full * logs.stores.length);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
      <rect x={0.5} y={0.5} width={99} height={99} rx={3} fill="#15171a" stroke="#2c3036" strokeWidth={0.5} />
      {[5, 10, 15].map((km) => (
        <circle key={km} cx={50} cy={50} r={(km / R) * 50} fill="none" stroke="#2c3036" strokeWidth={0.3} />
      ))}
      {logs.stores.map((s, i) => {
        if (i >= n) return null;
        const win = s.id === logs.nearest;
        if (win && fixed > 0) return null;
        return <line key={`l${s.id}`} x1={X(O.x)} y1={Y(O.y)} x2={X(s.x)} y2={Y(s.y)} stroke={fixed > 0 ? GRAY : RED} strokeWidth={0.55 - 0.3 * fixed} strokeDasharray={fixed > 0.5 ? "0.8 1.2" : undefined} opacity={0.85 - 0.3 * fixed} />;
      })}
      {fixed > 0
        ? logs.stores.filter((s) => s.id === logs.nearest).map((s) => <line key="win" x1={X(O.x)} y1={Y(O.y)} x2={X(O.x) + (X(s.x) - X(O.x)) * fixed} y2={Y(O.y) + (Y(s.y) - Y(O.y)) * fixed} stroke={GREEN} strokeWidth={1.1} strokeLinecap="round" />)
        : null}
      {logs.stores.map((s) => {
        const win = s.id === logs.nearest && fixed >= 1;
        return <rect key={`p${s.id}`} x={X(s.x) - 1.1} y={Y(s.y) - 1.1} width={2.2} height={2.2} rx={0.5} fill={win ? GREEN : LIGHT} />;
      })}
      <circle cx={X(O.x)} cy={Y(O.y)} r={2.3} fill={FG} stroke={BG} strokeWidth={0.6} />
    </svg>
  );
};

/** The hot loop as code, a few real lines of pricing_fast.py. `typed` 0..1 slides Cython's C types in front of the
 * loop's variables (pricing_cy.py). Words only: no file names on screen. */
export const CodePanel: React.FC<{ width: number; typed: number; numpy?: boolean; size?: number; style?: React.CSSProperties }> = ({ width, typed, numpy, size = 40, style }) => {
  const T: React.FC<{ t: string }> = ({ t }) => (
    <span style={{ color: GREEN, fontWeight: 800, display: "inline-block", overflow: "hidden", verticalAlign: "bottom", maxWidth: typed * 9 * size * 0.62, opacity: typed, whiteSpace: "pre" }}>{t} </span>
  );
  const K: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ color: "#8fb4ff" }}>{children}</span>;
  const lines: React.ReactNode[] = numpy ? [
    <>dp = p2[:, None] - lat[None, :]</>,
    <>dl = l2[:, None] - lon[None, :]</>,
    <>a = np.sin(dp / 2) ** 2 + ...</>,
    <>best = a.argmin(axis=1)</>,
  ] : [
    <><K>for</K> order <K>in</K> orders:</>,
    <>{"    "}<T t="double" />best_a = 10.0</>,
    <>{"    "}<K>for</K> <T t="long" />i <K>in</K> range(stores):</>,
    <>{"        "}<T t="double" />dp = p2 - lat[i]</>,
    <>{"        "}<T t="double" />dl = l2 - lon[i]</>,
    <>{"        "}<T t="double" />a = sin(dp / 2) ** 2 + ...</>,
    <>{"        "}<K>if</K> a &lt; best_a:</>,
    <>{"            "}best_a, best = a, i</>,
  ];
  return (
    <div style={{ position: "absolute", width, background: "#15171a", border: "4px solid #2c3036", borderRadius: 24, padding: "30px 38px", ...style }}>
      {lines.map((l, i) => (
        <div key={i} style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color: FG, whiteSpace: "pre", lineHeight: 1.5 }}>{l}</div>
      ))}
    </div>
  );
};

/** A chip: the step's name, with an optional second line. */
export const Chip: React.FC<{ text: string; second?: string; secondOpacity?: number; style?: React.CSSProperties }> = ({ text, second, secondOpacity = 1, style }) => (
  <div style={{ position: "absolute", ...style }}>
    <div style={{ display: "inline-block", fontFamily: SANS, fontWeight: 800, fontSize: 60, color: FG, background: "#262a30", border: `4px solid ${GRAY}`, borderRadius: 22, padding: "14px 34px", whiteSpace: "nowrap" }}>{text}</div>
    {second ? <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 48, color: LIGHT, marginTop: 14, marginLeft: 12, opacity: secondOpacity, whiteSpace: "nowrap" }}>{second}</div> : null}
  </div>
);

export const RUST = "#b7410e";

/** The order ticket: the lab's order as a receipt. `lines` = how many of its rows are printed so far. */
export const Ticket2D: React.FC<{ width: number; lines: number; style?: React.CSSProperties }> = ({ width, lines, style }) => {
  const t = logs.ticket;
  const gbp = (p: number) => `£${(p / 100).toFixed(2)}`;
  const rows: [string, string, boolean?][] = [
    ...t.items.map((i): [string, string] => [`${i.qty} × ${i.sku}`, gbp(i.pence * i.qty)]),
    ["promo code", t.promo || "none"],
    [`delivery · ${t.km} km`, gbp(t.fee)],
    ["VAT 20%, included", gbp(t.vat)],
    ["total", gbp(t.total), true],
  ];
  const u = width / 100;
  return (
    <div style={{ position: "absolute", width, background: "#e8e4dc", borderRadius: 2.2 * u, padding: `${4 * u}px ${5 * u}px`, boxShadow: "0 18px 50px #000a", ...style }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 6 * u, color: "#1b1d21" }}>order</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 3.6 * u, color: "#5c6370", marginBottom: 2 * u }}>East Rd, Cambridge CB1 1PT</div>
      {rows.map(([a, b, bold], i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontWeight: bold ? 800 : 700, fontSize: (bold ? 5.6 : 4.3) * u, color: "#1b1d21", opacity: i < lines ? 1 : 0.08, borderTop: bold ? `${0.5 * u}px solid #1b1d21` : undefined, marginTop: bold ? 1.6 * u : 0, paddingTop: bold ? 1.2 * u : 0, lineHeight: 1.55 }}>
          <span>{a}</span>
          <span>{b}</span>
        </div>
      ))}
    </div>
  );
};

/** The border between Python and Rust: order dictionaries on the left, the Rust function on the right, and the
 * ones that cross. `t` is the frame. `split` 0..1 opens the 0.17 s bar into the border's part and the pricing. */
export const Border: React.FC<{ width: number; t: number; split?: number; borderS?: number; workS?: number; style?: React.CSSProperties }> = ({ width, t, split = 0, borderS = 0.1, workS = 0.07, style }) => {
  const u = width / 100;
  const h = 30 * u;
  const dict = (x: number, o: number, key: number) => (
    <div key={key} style={{ position: "absolute", left: x * u, top: 11 * u, fontFamily: MONO, fontWeight: 800, fontSize: 5 * u, color: "#e0a64a", opacity: o, whiteSpace: "nowrap" }}>{"{…}"}</div>
  );
  const total = borderS + workS;
  return (
    <div style={{ position: "absolute", width, height: h + 22 * u, ...style }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 44 * u, height: h, borderRadius: 3 * u, background: "#15171a", border: "4px solid #2c3036" }}>
        <div style={{ position: "absolute", left: 3 * u, top: 1.5 * u, display: "flex", alignItems: "center", gap: 1.5 * u }}>
          <Logo name="python" size={5 * u} />
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 3 * u, color: MUTED, whiteSpace: "nowrap" }}>100,000 dictionaries</span>
        </div>
        {[0, 1, 2].map((i) => dict(4 + i * 12, 1, i))}
      </div>
      <div style={{ position: "absolute", left: 56 * u, top: 0, width: 44 * u, height: h, borderRadius: 3 * u, background: "#15171a", border: `4px solid ${RUST}` }}>
        <div style={{ position: "absolute", left: 3 * u, top: 1.5 * u, display: "flex", alignItems: "center", gap: 1.5 * u }}>
          <Logo name="rust" size={5 * u} />
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 3 * u, color: MUTED, whiteSpace: "nowrap" }}>the pricing function</span>
        </div>
        <div style={{ position: "absolute", left: 4 * u, top: 19 * u, fontFamily: MONO, fontWeight: 800, fontSize: 3.6 * u, color: FG, whiteSpace: "nowrap" }}>price_all(orders)</div>
      </div>
      <div style={{ position: "absolute", left: 50 * u - 2, top: -2 * u, width: 0, height: h + 4 * u, borderLeft: `4px dashed ${split > 0 ? RED : LIGHT}` }} />
      <div style={{ position: "absolute", left: 40 * u, width: 20 * u, top: h - 6.5 * u, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 3.4 * u, color: split > 0 ? RED : LIGHT, background: BG }}>the border</div>
      {[0, 1, 2].map((i) => {
        const p = ((t / 50 + i / 3) % 1);
        return dict(36 + p * 22, Math.sin(Math.PI * p), 10 + i);
      })}
      {split > 0 ? (
        <div style={{ position: "absolute", left: 0, top: h + 6 * u, width, opacity: Math.min(1, split * 3) }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: (borderS / total) * width - 4 * u * split, height: 6 * u, borderRadius: 1.2 * u, border: `4px solid ${RED}`, boxSizing: "border-box" }} />
          <div style={{ position: "absolute", left: (borderS / total) * width, top: 0, width: (workS / total) * width, height: 6 * u, borderRadius: 1.2 * u, background: LIGHT }} />
          <div style={{ position: "absolute", left: 0, top: 7.5 * u, fontFamily: MONO, fontWeight: 800, fontSize: 4.6 * u, color: RED, whiteSpace: "nowrap" }}>border {borderS.toFixed(2)} s</div>
          <div style={{ position: "absolute", left: (borderS / total) * width, top: 7.5 * u, fontFamily: MONO, fontWeight: 800, fontSize: 4.6 * u, color: FG, whiteSpace: "nowrap" }}>pricing {workS.toFixed(2)} s</div>
        </div>
      ) : null}
    </div>
  );
};

/** A database, drawn as three discs. */
export const DbIcon: React.FC<{ size: number; color?: string }> = ({ size, color = LIGHT }) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    {[8, 18, 28].map((y) => (
      <g key={y}>
        <path d={`M6 ${y} v6 a14 4.5 0 0 0 28 0 v-6`} fill="#23272e" stroke={color} strokeWidth={2.2} />
        <ellipse cx={20} cy={y} rx={14} ry={4.5} fill="#23272e" stroke={color} strokeWidth={2.2} />
      </g>
    ))}
  </svg>
);

/** One request as a bar on a time scale: the wait for the database, then the code's part. */
export const ReqBar: React.FC<{ label: string; ms: number; waitMs?: number; pxPerMs: number; color?: string; logo?: "python" | "rust"; h?: number; size?: number; labelW?: number }> = ({ label, ms, waitMs = 5, pxPerMs, color = LIGHT, logo = "python", h = 64, size = 46, labelW = 520 }) => (
  <div style={{ display: "flex", alignItems: "center", height: h + 26 }}>
    <div style={{ width: labelW, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 16, paddingRight: 28 }}>
      <Logo name={logo} size={size} />
      <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: size, color: FG, whiteSpace: "nowrap" }}>{label}</span>
    </div>
    <div style={{ width: waitMs * pxPerMs, height: h, borderRadius: "12px 0 0 12px", background: GRAY, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <DbIcon size={h * 0.8} color={"#c9ced6"} />
    </div>
    <div style={{ width: (ms - waitMs) * pxPerMs, height: h, borderRadius: "0 12px 12px 0", background: color, marginLeft: 4 }} />
    <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: size * 1.2, color: color === GREEN ? GREEN : FG, marginLeft: 24, whiteSpace: "nowrap" }}>{ms.toFixed(1)} ms</span>
  </div>
);

/** A CPU gauge: a vertical bar filled to `pct` of `max`, its value under it. */
export const Gauge: React.FC<{ pct: number; text: string; label: string; color: string; max?: number; h?: number; w?: number; p?: number; pad?: number; size?: number }> = ({ pct, text, label, color, max = 100, h = 300, w = 150, p = 1, pad = 120, size = 60 }) => (
  <div style={{ width: w + pad, textAlign: "center" }}>
    <div style={{ position: "relative", width: w, height: h, margin: "0 auto", borderRadius: 16, background: "#15171a", border: "4px solid #2c3036", overflow: "hidden" }}>
      {max > 100 ? <div style={{ position: "absolute", left: 0, right: 0, bottom: (100 / max) * h, borderTop: `3px dashed ${MUTED}` }} /> : null}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: (Math.min(pct, max) / max) * h * p, background: color }} />
    </div>
    <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: size, color: color === GRAY ? FG : color, marginTop: 10, whiteSpace: "nowrap" }}>{text}</div>
    <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: MUTED, whiteSpace: "nowrap" }}>{label}</div>
  </div>
);

/** A tick or a cross. */
export const Mark: React.FC<{ ok: boolean; size: number }> = ({ ok, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    {ok ? <path d="M5 12.5 l4.5 4.5 L19 7.5" fill="none" stroke={GREEN} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" /> : <path d="M7 7 l10 10 M17 7 l-10 10" fill="none" stroke={RED} strokeWidth={3.4} strokeLinecap="round" />}
  </svg>
);
