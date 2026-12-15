// Week 8 Short "Who pays the refill", visuals v3 (2026-12-15). Same narration and cues as v1.
// v1 (a glass box, a cylinder and pawns): Javlon, "looks a bit irrelevant". v2 (phone, cache and database drawn from
// the real things, but every state written out): "too texty now". v3 keeps v2's objects and shows states as drawings:
// dishes and prices on the phone, a menu page in the cache (or a dashed empty slot), 20 connection squares in the
// database, requests as dots. The band above the stage holds one number or one short label per idea.
// One stage for the whole Short. No camera motion; everything read sits inside SAFE (right column stops at x 890
// below y 900). Numbers from data.json (09-cold-cache/video_data.py).
import React from "react";
import { interpolate, staticFile, useCurrentFrame } from "remotion";
import { Follow } from "../../components/Follow";
import { Title } from "../../components/parts";
import { Sfx, useCue } from "../../components/Shell";
import { FG, GREEN, GREEN_BG, LIGHT, MONO, RED, SANS } from "../../theme";
import { BAND, Check, Cross, EDGE, L, T, cardStyle, clamp, ease, fade, sine } from "../08-table-bloat/Short2";
import data from "./data.json";

const REBUILDS = 41; // spoken; the two runs' medians are 42 and 41 (data.rebuilds)
const FAILED = data.failed; // [685, 748]
export const DB_SLOTS = data.pool; // 20

// ---- the stage ---------------------------------------------------------------------------------------------------------

const PH = { left: L, top: 668, w: 330, h: 610 }; // the customer's phone
const CA = { left: 450, top: 668, w: 440, h: 300 }; // the cache
const DB = { left: 450, top: 1028, w: 440, h: 250 }; // the database
const P_OUT: [number, number] = [PH.left + PH.w - 30, CA.top + 190]; // a request leaves the phone
const C_IN: [number, number] = [CA.left + 6, CA.top + 190]; // reaches the cache
const C_OUT: [number, number] = [CA.left + CA.w / 2, CA.top + CA.h - 10];
const D_IN: [number, number] = [DB.left + DB.w / 2, DB.top + 6]; // a database connection

export const Logo: React.FC<{ src: string; size: number; color?: string }> = ({ src, size, color = LIGHT }) => (
  <div style={{ width: size, height: size, flexShrink: 0, background: color, WebkitMaskImage: `url(${staticFile(src)})`, WebkitMaskSize: "contain", WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center" }} />
);

// the edited dish keeps its name; the other rows are a dish, a line and a price
const PRICES = ["£11.99", "£8.49", "£5.99", "£3.29", "£2.49"];
const BARS = [0, 96, 120, 64, 104];
const NEW_PRICE = "£12.49";

type PhoneState = "menu" | "loading" | "failed";

export const Phone: React.FC<{ state: PhoneState; newPrice?: number; spin?: number }> = ({ state, newPrice = 0, spin = 0 }) => {
  const ring = 2 * Math.PI * 40;
  return (
    <div style={{ position: "absolute", left: PH.left, top: PH.top, width: PH.w, height: PH.h, boxSizing: "border-box", borderRadius: 44, border: `5px solid ${state === "failed" ? RED : LIGHT}`, background: "#101215", padding: "60px 20px 22px", boxShadow: "0 14px 40px rgba(0,0,0,0.55)" }}>
      <div style={{ position: "absolute", left: PH.w / 2 - 50, top: 22, width: 90, height: 14, borderRadius: 7, background: EDGE }} />
      {state === "menu"
        ? PRICES.map((price, i) => (
            <div key={price} style={{ height: 88, boxSizing: "border-box", borderRadius: 16, background: "#1b1e23", border: `2px solid ${i === 0 ? LIGHT : EDGE}`, marginBottom: 12, padding: "0 14px", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 22, background: "#3a3f47", border: `3px solid ${i === 0 ? LIGHT : "#4a515b"}`, boxSizing: "border-box", flexShrink: 0 }} />
              {i === 0 ? <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 24, lineHeight: 1.05, color: FG, flex: 1 }}>Caesar salad</span> : <div style={{ flex: 1 }}><div style={{ width: BARS[i], height: 12, borderRadius: 6, background: "#3a3f47" }} /></div>}
              <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: i === 0 ? 26 : 22, color: i === 0 ? (newPrice > 0.5 ? GREEN : FG) : "#6b727d" }}>{i === 0 && newPrice > 0.5 ? NEW_PRICE : price}</span>
            </div>
          ))
        : null}
      {state === "loading" ? (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ height: 88, borderRadius: 16, background: "#1b1e23", marginBottom: 12, opacity: 0.45 }} />
          ))}
          <svg width={100} height={100} viewBox="0 0 100 100" style={{ position: "absolute", left: PH.w / 2 - 55, top: PH.h / 2 - 50 }}>
            <circle cx={50} cy={50} r={40} fill="#101215" stroke={EDGE} strokeWidth={10} />
            <circle cx={50} cy={50} r={40} fill="none" stroke={FG} strokeWidth={10} strokeDasharray={`${ring * 0.28} ${ring}`} transform={`rotate(${spin} 50 50)`} strokeLinecap="round" />
          </svg>
        </>
      ) : null}
      {state === "failed" ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 130 }}>
          <Cross color={RED} size={120} />
          <div style={{ marginTop: 34, width: 150, height: 14, borderRadius: 7, background: "#3a3f47" }} />
          <div style={{ marginTop: 12, width: 100, height: 14, borderRadius: 7, background: "#3a3f47" }} />
        </div>
      ) : null}
    </div>
  );
};

/** The cached menu as a page: a few dish lines. */
const MenuPage: React.FC<{ color: string; bg: string }> = ({ color, bg }) => (
  <div style={{ width: 150, height: 170, boxSizing: "border-box", borderRadius: 14, border: `4px solid ${color}`, background: bg, padding: "18px 16px", display: "flex", flexDirection: "column", gap: 13 }}>
    {[86, 110, 70, 96, 60].map((w, i) => (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 14, height: 14, borderRadius: 7, background: color, flexShrink: 0 }} />
        <div style={{ width: w * 0.8, height: 9, borderRadius: 5, background: color, opacity: 0.75 }} />
      </div>
    ))}
  </div>
);

type CacheState = "full" | "empty" | "fresh";

export const CacheBox: React.FC<{ state: CacheState; swap?: number }> = ({ state, swap = 1 }) => {
  const empty = state === "empty";
  return (
    <div style={{ ...cardStyle(empty ? RED : EDGE), position: "absolute", left: CA.left, top: CA.top, width: CA.w, height: CA.h, padding: "18px 22px", boxShadow: "0 14px 40px rgba(0,0,0,0.45)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Logo src="tech/redis.svg" size={44} color={empty ? RED : LIGHT} />
        <span style={{ ...T.name, textShadow: "none", color: empty ? RED : FG }}>cache</span>
      </div>
      <div style={{ marginTop: 14, height: 190, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {empty ? (
          <div style={{ width: 150, height: 170, boxSizing: "border-box", borderRadius: 14, border: `4px dashed ${RED}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 800, fontSize: 30, color: RED }}>empty</div>
        ) : (
          <div style={{ opacity: 0.3 + 0.7 * swap, transform: `scale(${0.9 + 0.1 * swap})` }}>
            <MenuPage color={state === "fresh" ? GREEN : LIGHT} bg={state === "fresh" ? GREEN_BG : "#2b3038"} />
          </div>
        )}
      </div>
    </div>
  );
};

export const DbBox: React.FC<{ busy: number; bad?: boolean }> = ({ busy, bad }) => (
  <div style={{ ...cardStyle(bad ? RED : EDGE), position: "absolute", left: DB.left, top: DB.top, width: DB.w, height: DB.h, padding: "18px 22px", boxShadow: "0 14px 40px rgba(0,0,0,0.45)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <Logo src="tech/postgresql-mono.svg" size={44} color={bad ? RED : LIGHT} />
      <span style={{ ...T.name, textShadow: "none", color: bad ? RED : FG, flex: 1 }}>database</span>
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 30, color: busy >= DB_SLOTS ? RED : LIGHT }}>
        {busy}/{DB_SLOTS}
      </span>
    </div>
    <div style={{ marginTop: 26, display: "grid", gridTemplateColumns: "repeat(10, 32px)", gap: 7.5, rowGap: 14 }}>
      {Array.from({ length: DB_SLOTS }, (_, i) => (
        <div key={i} style={{ width: 32, height: 44, boxSizing: "border-box", borderRadius: 8, border: `3px solid ${i < busy ? RED : EDGE}`, background: i < busy ? RED : "#1b1e23" }} />
      ))}
    </div>
  </div>
);

type Req = { at: number; to: "cache" | "db"; fail?: boolean };
const LEG = 22; // frames per leg (calm)

const lerp = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const Requests: React.FC<{ reqs: Req[] }> = ({ reqs }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {reqs.map((r, i) => {
        const t = frame - r.at;
        const legs = r.to === "db" ? 2 : 1;
        if (t < 0 || t > legs * LEG + 10) return null;
        const [x, y] = t <= LEG ? lerp(P_OUT, C_IN, sine(t / LEG)) : r.to === "db" ? lerp(C_OUT, D_IN, sine(Math.min(1, (t - LEG) / LEG))) : C_IN;
        const out = interpolate(t, [legs * LEG, legs * LEG + 10], [1, 0], clamp);
        const color = r.fail ? RED : r.to === "db" && t > LEG ? FG : LIGHT;
        return <div key={i} style={{ position: "absolute", left: x - 12, top: y - 12, width: 24, height: 24, borderRadius: 12, background: color, boxShadow: `0 0 14px ${color}`, opacity: Math.min(1, t / 4) * out }} />;
      })}
    </>
  );
};

/** Requests every `gap` frames from `from`, `n` of them. */
const stream = (from: number, n: number, gap: number, to: "cache" | "db", fail = false): Req[] => Array.from({ length: n }, (_, i) => ({ at: from + i * gap, to, fail }));

type StageProps = { phone: PhoneState; newPrice?: number; cache: CacheState; swap?: number; busy: number; dbBad?: boolean; reqs?: Req[] };

const Stage: React.FC<StageProps> = ({ phone, newPrice, cache, swap, busy, dbBad, reqs = [] }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {/* wires: phone -> cache, cache -> database */}
      <div style={{ position: "absolute", left: PH.left + PH.w, top: P_OUT[1] - 3, width: CA.left - PH.left - PH.w, height: 6, background: EDGE }} />
      <div style={{ position: "absolute", left: C_OUT[0] - 3, top: CA.top + CA.h, width: 6, height: DB.top - CA.top - CA.h, background: cache === "empty" ? RED : EDGE }} />
      <Phone state={phone} newPrice={newPrice} spin={(frame * 6) % 360} />
      <CacheBox state={cache} swap={swap} />
      <DbBox busy={busy} bad={dbBad} />
      <Requests reqs={reqs} />
    </>
  );
};

// ---- band pieces: one number or one short label per idea ----------------------------------------------------------------

const PencilIcon: React.FC<{ size: number; color?: string }> = ({ size, color = FG }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z" />
    <path d="m15 5 4 4" />
  </svg>
);

/** The edit itself: the old price struck out, the new one next to it. */
const PriceEdit: React.FC<{ at: number; top: number; color?: string }> = ({ at, top, color = FG }) => {
  const frame = useCurrentFrame();
  const p = fade(frame, at - 2, 8);
  return (
    <div style={{ position: "absolute", left: L, top, display: "flex", alignItems: "center", gap: 22 }}>
      <PencilIcon size={64} color={color} />
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 64, color: p > 0.5 ? LIGHT : FG, textDecoration: p > 0.5 ? "line-through" : "none" }}>£11.99</span>
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 64, color: GREEN, opacity: p }}>{NEW_PRICE}</span>
    </div>
  );
};

const Big: React.FC<{ top: number; at: number; n: React.ReactNode; label: string; color?: string; size?: number }> = ({ top, at, n, label, color = FG, size = 130 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: L, top, display: "flex", alignItems: "baseline", gap: 22, opacity: fade(frame, at - 4, 8) }}>
      <span style={{ ...T.number, fontSize: size, color }}>{n}</span>
      <span style={{ ...T.label, color: color === FG ? FG : color }}>{label}</span>
    </div>
  );
};

// ---- 1. Hook: the edit empties the cache, 41 rebuilds, the customer's menu fails -------------------------------------

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const edit = useCue("edit", 10);
  const n = useCue("n", 40);
  const failed = useCue("failed", 110);
  const emptied = frame >= edit + 6;
  const busy = Math.round(DB_SLOTS * interpolate(frame, [edit + 6 + 2 * LEG, n + 30], [0, 1], clamp));
  const count = frame >= n ? REBUILDS : Math.floor((REBUILDS * interpolate(frame, [n - 14, n], [0, 1], clamp)) / 5) * 5;
  const phone: PhoneState = frame >= failed ? "failed" : emptied ? "loading" : "menu";
  const showFailed = fade(frame, failed - 4, 8);
  return (
    <>
      <Stage phone={phone} cache={emptied ? "empty" : "full"} busy={busy} dbBad={busy >= DB_SLOTS} reqs={[{ at: -8, to: "cache" }, ...stream(edit + 6, 16, 6, "db"), ...stream(n + 34, 8, 9, "cache", true)]} />
      <Title text="One price edit" />
      <div style={{ opacity: 1 - fade(frame, n - 18, 8) }}>
        <PriceEdit at={edit} top={BAND + 20} />
      </div>
      <div style={{ opacity: 1 - showFailed }}>
        <Big top={BAND - 10} at={n - 14} n={count} label="rebuilds" />
      </div>
      <div style={{ opacity: showFailed }}>
        <Big top={BAND - 10} at={failed - 4} n={`${FAILED[0]}–${FAILED[1]}`} label="failed" color={RED} size={110} />
      </div>
      <Sfx name="click" at={edit} volume={0.3} />
      <Sfx name="crack" at={edit + 6} volume={0.18} />
      <Sfx name="counter" at={n - 14} volume={0.3} />
      <Sfx name="error-thud" at={failed} volume={0.25} />
    </>
  );
};

// ---- 2. Cached: 2 ms from the cache; building it is one query after another -------------------------------------------

const Cached: React.FC = () => {
  const frame = useCurrentFrame();
  const cached = useCue("cached", 10);
  const queries = useCue("queries", 50);
  const ticks = Math.round(44 * interpolate(frame, [queries - 10, queries + 30], [0, 1], clamp));
  return (
    <>
      <Stage phone="menu" cache="full" busy={0} reqs={stream(0, 6, 20, "cache")} />
      <Title text="A menu worth caching" />
      <Big top={BAND - 10} at={cached} n={`${data.cache_ms} ms`} label="cached" color={GREEN} size={110} />
      <div style={{ position: "absolute", left: L, top: BAND + 128, opacity: fade(frame, queries - 12, 8) }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
          <span style={{ ...T.number, fontSize: 72, color: FG }}>{data.build_ms} ms</span>
          <span style={T.label}>to build</span>
        </div>
        <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(44, 14px)", gap: 6 }}>
          {Array.from({ length: 44 }, (_, i) => (
            <div key={i} style={{ width: 14, height: 26, borderRadius: 4, background: i < ticks ? LIGHT : "#2b3038" }} />
          ))}
        </div>
      </div>
      <Sfx name="success" at={cached} volume={0.2} />
      <Sfx name="type" at={queries - 6} volume={0.15} />
    </>
  );
};

// ---- 3. Delete: an edit deletes the cached menu; the next request builds a new one --------------------------------------

const Delete: React.FC = () => {
  const frame = useCurrentFrame();
  const del = useCue("deletes", 15);
  const builds = useCue("builds", 60);
  const back = builds + 2 * LEG + 24; // the one request has built the new menu
  const cache: CacheState = frame >= back ? "fresh" : frame >= del ? "empty" : "full";
  const phone: PhoneState = frame >= back ? "menu" : frame >= builds ? "loading" : "menu";
  return (
    <>
      <Stage phone={phone} newPrice={frame >= back ? 1 : 0} cache={cache} busy={frame >= builds + 2 * LEG && frame < back ? 1 : 0} reqs={[{ at: builds, to: "db" }]} />
      <Title text="Delete on edit" />
      <PriceEdit at={del - 10} top={BAND + 10} />
      <div style={{ opacity: fade(frame, builds - 4, 8) }}>
        <Big top={BAND + 100} at={builds - 4} n={1} label="rebuild" size={110} />
      </div>
      <Sfx name="crack" at={del} volume={0.2} />
      <Sfx name="row-land" at={back} volume={0.2} />
    </>
  );
};

// ---- 4. Stampede: 200 requests a second, a build of a third of a second, dozens rebuild -----------------------------

const Stampede: React.FC = () => {
  const frame = useCurrentFrame();
  const rps = useCue("rps", 10);
  const third = useCue("third", 60);
  const again = useCue("again", 160);
  const busy = Math.round(DB_SLOTS * interpolate(frame, [rps + 2 * LEG, again + 30], [0.05, 1], clamp));
  const ring = 2 * Math.PI * 30;
  const tp = interpolate(frame, [third - 4, third + 26], [0, 1], clamp);
  const count = frame >= again + 24 ? REBUILDS : Math.floor((REBUILDS * interpolate(frame, [again - 6, again + 24], [0, 1], clamp)) / 5) * 5;
  return (
    <>
      <Stage phone="loading" cache="empty" busy={busy} dbBad={busy >= DB_SLOTS} reqs={stream(rps - 6, 40, 6, "db")} />
      <Title text="Dozens find it empty" />
      <Big top={BAND - 10} at={rps} n={data.rps} label="requests a second" size={110} />
      <div style={{ position: "absolute", left: L, top: BAND + 124, display: "flex", alignItems: "center", gap: 18, opacity: fade(frame, third - 6, 8) }}>
        <svg width={72} height={72} viewBox="0 0 72 72">
          <circle cx={36} cy={36} r={30} fill="none" stroke={EDGE} strokeWidth={9} />
          <circle cx={36} cy={36} r={30} fill="none" stroke={FG} strokeWidth={9} strokeDasharray={`${ring * tp} ${ring}`} transform="rotate(-90 36 36)" strokeLinecap="round" />
        </svg>
        <span style={{ ...T.number, fontSize: 64, color: FG }}>{data.build_ms} ms</span>
        <div style={{ marginLeft: 40, display: "flex", alignItems: "baseline", gap: 16, opacity: fade(frame, again - 8, 8) }}>
          <span style={{ ...T.number, fontSize: 64, color: RED }}>{count}</span>
          <span style={{ ...T.label, color: RED }}>rebuilds</span>
        </div>
      </div>
      <Sfx name="tick" at={third} volume={0.2} />
      <Sfx name="counter" at={again - 6} volume={0.25} />
    </>
  );
};

// ---- 5. Pool: all 20 database connections busy -------------------------------------------------------------------------

const Pool: React.FC = () => {
  const frame = useCurrentFrame();
  const pool = useCue("pool", 30);
  const busy = useCue("busy", 60);
  return (
    <>
      <Stage phone={frame >= busy + 20 ? "failed" : "loading"} cache="empty" busy={DB_SLOTS} dbBad reqs={stream(0, 14, 9, "cache", true)} />
      <Title text="In my test" />
      <Big top={BAND - 10} at={pool} n={`${DB_SLOTS}/${DB_SLOTS}`} label="busy" color={RED} />
      <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 150, color: FG, opacity: fade(frame, busy + 14) }}>
        the rest: <span style={{ fontFamily: MONO }}>5 s</span>, then an error
      </div>
      <Sfx name="lock" at={pool} volume={0.25} />
      <Sfx name="error-thud" at={busy + 20} volume={0.2} />
    </>
  );
};

// ---- 6. Fix: the edit builds the new menu and writes it over the old one; nobody waits -----------------------------------

const Fix: React.FC = () => {
  const frame = useCurrentFrame();
  const build = useCue("build", 30);
  const old = useCue("old", 80);
  const nobody = useCue("nobody", 140);
  const half = useCue("half", 190);
  const written = frame >= old + 4;
  const swap = written ? ease(interpolate(frame, [old + 4, old + 16], [0, 1], clamp)) : 1;
  // the edit's own path: pencil -> the new menu page -> into the cache
  const fly = interpolate(frame, [build, old + 4], [0, 1], clamp);
  return (
    <>
      <Stage phone="menu" newPrice={written ? 1 : 0} cache={written ? "fresh" : "full"} swap={swap} busy={frame >= build && !written ? 1 : 0} reqs={stream(0, 14, 18, "cache")} />
      <Title text="The fix" />
      <div style={{ opacity: 1 - fade(frame, nobody - 10, 8) }}>
        <PriceEdit at={build - 12} top={BAND + 10} color={GREEN} />
        <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 110, color: GREEN, opacity: fade(frame, old - 6, 8) }}>the edit writes the new menu</div>
      </div>
      {fly > 0 && fly < 1 ? (
        <div style={{ position: "absolute", left: interpolate(sine(fly), [0, 1], [L + 560, CA.left + CA.w / 2 - 40]), top: interpolate(sine(fly), [0, 1], [BAND + 10, CA.top + 110]), width: 80, height: 92, boxSizing: "border-box", borderRadius: 10, border: `4px solid ${GREEN}`, background: GREEN_BG, opacity: Math.min(1, fly * 5) }} />
      ) : null}
      <div style={{ position: "absolute", left: L, top: BAND - 10, display: "flex", alignItems: "center", gap: 22, opacity: fade(frame, nobody - 4, 8) }}>
        <Check color={GREEN} size={96} />
        <span style={{ ...T.number, fontSize: 130, color: GREEN }}>{data.pub_waited}</span>
        <span style={T.label}>waited</span>
      </div>
      <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 150, color: FG, opacity: fade(frame, half - 4, 8) }}>
        old menu for <span style={{ fontFamily: MONO }}>{data.pub_stale_s} s</span>
      </div>
      <Sfx name="row-land" at={old + 4} volume={0.2} />
      <Sfx name="success" at={nobody} volume={0.25} />
    </>
  );
};

export const SCENES: Record<string, React.FC> = { hook: Hook, cached: Cached, delete: Delete, stampede: Stampede, pool: Pool, fix: Fix, follow: Follow };
