// Week 8 Short "Who pays the refill", visuals v2 (2026-12-15; Javlon on v1: "looks a bit irrelevant": a glass box, a
// cylinder and pawns did not look like a menu, a cache or customers). Same narration and cues as v1.
// One stage for the whole Short, drawn from the real things: the customer's phone with the menu app (menu, loading,
// "Couldn't load the menu"), the cache with its key and what it holds, the database with its 20 connections; requests
// travel phone -> cache -> database as dots. Only the band above the stage changes. No camera motion; everything read
// sits inside SAFE (right column stops at x 890 below y 900).
// Numbers from data.json (09-cold-cache/video_data.py).
import React from "react";
import { interpolate, staticFile, useCurrentFrame } from "remotion";
import { Follow } from "../../components/Follow";
import { Title } from "../../components/parts";
import { Sfx, useCue } from "../../components/Shell";
import { FG, GREEN, GREEN_BG, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { BAND, CARD, Check, Cross, EDGE, L, RED_BG, T, cardStyle, clamp, ease, fade, sine } from "../08-table-bloat/Short2";
import data from "./data.json";

const REBUILDS = 41; // spoken; the two runs' medians are 42 and 41 (data.rebuilds)
const FAILED = data.failed; // [685, 748]
export const DB_SLOTS = data.pool; // 20

// ---- the stage ---------------------------------------------------------------------------------------------------------

const PH = { left: L, top: 668, w: 330, h: 610 }; // the customer's phone
const CA = { left: 450, top: 668, w: 440, h: 236 }; // the cache
const DB = { left: 450, top: 964, w: 440, h: 314 }; // the database
const P_OUT: [number, number] = [PH.left + PH.w - 30, CA.top + 150]; // a request leaves the phone
const C_IN: [number, number] = [CA.left + 6, CA.top + 150]; // reaches the cache's key
const C_OUT: [number, number] = [CA.left + CA.w / 2, CA.top + CA.h - 10];
const D_IN: [number, number] = [DB.left + DB.w / 2, DB.top + 6]; // a database connection

export const Logo: React.FC<{ src: string; size: number; color?: string }> = ({ src, size, color = LIGHT }) => (
  <div style={{ width: size, height: size, flexShrink: 0, background: color, WebkitMaskImage: `url(${staticFile(src)})`, WebkitMaskSize: "contain", WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center" }} />
);

const ITEMS: [string, string][] = [
  ["Caesar salad", "£11.99"],
  ["Chicken wrap", "£8.49"],
  ["Tomato soup", "£5.99"],
  ["Fries", "£3.29"],
  ["Lemonade", "£2.49"],
];
const NEW_PRICE = "£12.49";

type PhoneState = "menu" | "loading" | "failed";

export const Phone: React.FC<{ state: PhoneState; newPrice?: number; badge?: string; spin?: number }> = ({ state, newPrice = 0, badge, spin = 0 }) => {
  const ring = 2 * Math.PI * 34;
  return (
    <div style={{ position: "absolute", left: PH.left, top: PH.top, width: PH.w, height: PH.h, boxSizing: "border-box", borderRadius: 44, border: `5px solid ${state === "failed" ? RED : LIGHT}`, background: "#101215", padding: "56px 20px 22px", boxShadow: "0 14px 40px rgba(0,0,0,0.55)" }}>
      <div style={{ position: "absolute", left: PH.w / 2 - 50, top: 20, width: 90, height: 14, borderRadius: 7, background: EDGE }} />
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 }}>
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, color: FG }}>Menu</span>
        {badge && state === "menu" ? <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 26, color: GREEN }}>{badge}</span> : null}
      </div>
      {state === "menu"
        ? ITEMS.map(([name, price], i) => (
            <div key={name} style={{ height: 78, boxSizing: "border-box", borderRadius: 14, background: "#1b1e23", border: `2px solid ${EDGE}`, marginBottom: 10, padding: "0 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 23, color: FG, whiteSpace: "nowrap" }}>{name}</span>
              <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 23, color: i === 0 && newPrice > 0.5 ? GREEN : LIGHT }}>{i === 0 && newPrice > 0.5 ? NEW_PRICE : price}</span>
            </div>
          ))
        : null}
      {state === "loading" ? (
        <>
          {[0, 1].map((i) => (
            <div key={i} style={{ height: 78, borderRadius: 14, background: "#1b1e23", marginBottom: 10, opacity: 0.6 }} />
          ))}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 34 }}>
            <svg width={84} height={84} viewBox="0 0 84 84">
              <circle cx={42} cy={42} r={34} fill="none" stroke={EDGE} strokeWidth={8} />
              <circle cx={42} cy={42} r={34} fill="none" stroke={FG} strokeWidth={8} strokeDasharray={`${ring * 0.28} ${ring}`} transform={`rotate(${spin} 42 42)`} strokeLinecap="round" />
            </svg>
            <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, color: LIGHT, marginTop: 16 }}>Loading…</span>
          </div>
        </>
      ) : null}
      {state === "failed" ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 110, textAlign: "center" }}>
          <Cross color={RED} size={84} />
          <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, lineHeight: 1.2, color: FG, marginTop: 18 }}>
            Couldn't load
            <br />
            the menu
          </span>
          <div style={{ marginTop: 26, padding: "10px 26px", borderRadius: 14, border: `3px solid ${LIGHT}`, fontFamily: SANS, fontWeight: 700, fontSize: 26, color: LIGHT }}>Try again</div>
        </div>
      ) : null}
    </div>
  );
};

type CacheState = "full" | "empty" | "fresh";

export const CacheBox: React.FC<{ state: CacheState; swap?: number }> = ({ state, swap = 1 }) => {
  const empty = state === "empty";
  return (
    <div style={{ ...cardStyle(empty ? RED : EDGE), position: "absolute", left: CA.left, top: CA.top, width: CA.w, height: CA.h, padding: "18px 22px", boxShadow: "0 14px 40px rgba(0,0,0,0.45)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Logo src="tech/redis.svg" size={40} />
        <span style={{ ...T.name, textShadow: "none", color: empty ? RED : FG }}>cache</span>
      </div>
      <div style={{ ...T.note, fontSize: 26, marginTop: 12 }}>menu:store:42</div>
      <div
        style={{
          marginTop: 8,
          height: 76,
          boxSizing: "border-box",
          borderRadius: 14,
          border: empty ? `3px dashed ${RED}` : `3px solid ${state === "fresh" ? GREEN : LIGHT}`,
          background: empty ? "transparent" : state === "fresh" ? GREEN_BG : "#2b3038",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 18px",
          opacity: 0.35 + 0.65 * swap,
        }}
      >
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 32, color: empty ? RED : FG }}>{empty ? "empty" : state === "fresh" ? "new menu" : "menu"}</span>
        {empty ? null : <span style={{ fontFamily: MONO, fontSize: 26, color: LIGHT }}>{data.items} items</span>}
      </div>
    </div>
  );
};

export const DbBox: React.FC<{ busy: number; bad?: boolean }> = ({ busy, bad }) => (
  <div style={{ ...cardStyle(bad ? RED : EDGE), position: "absolute", left: DB.left, top: DB.top, width: DB.w, height: DB.h, padding: "18px 22px", boxShadow: "0 14px 40px rgba(0,0,0,0.45)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <Logo src="tech/postgresql-mono.svg" size={40} />
      <span style={{ ...T.name, textShadow: "none", color: bad ? RED : FG }}>database</span>
    </div>
    <div style={{ ...T.note, fontSize: 26, marginTop: 12, display: "flex", justifyContent: "space-between" }}>
      <span>connections</span>
      <span style={{ fontWeight: 800, color: busy >= DB_SLOTS ? RED : LIGHT }}>
        {busy} / {DB_SLOTS} busy
      </span>
    </div>
    <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(10, 32px)", gap: 8 }}>
      {Array.from({ length: DB_SLOTS }, (_, i) => (
        <div key={i} style={{ width: 32, height: 32, boxSizing: "border-box", borderRadius: 7, border: `3px solid ${i < busy ? RED : EDGE}`, background: i < busy ? RED : "#1b1e23" }} />
      ))}
    </div>
    <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
      {["items", "sizes", "options"].map((t) => (
        <span key={t} style={{ fontFamily: MONO, fontSize: 24, color: LIGHT, border: `2px solid ${EDGE}`, borderRadius: 8, padding: "2px 10px" }}>
          {t}
        </span>
      ))}
    </div>
  </div>
);

type Req = { at: number; to: "cache" | "db"; fail?: boolean };
const LEG = 22; // frames per leg (0.73 s over about 110 px: calm)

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
        return <div key={i} style={{ position: "absolute", left: x - 11, top: y - 11, width: 22, height: 22, borderRadius: 11, background: color, boxShadow: `0 0 14px ${color}`, opacity: Math.min(1, t / 4) * out }} />;
      })}
    </>
  );
};

/** Requests every `gap` frames from `from`, `n` of them. */
const stream = (from: number, n: number, gap: number, to: "cache" | "db", fail = false): Req[] => Array.from({ length: n }, (_, i) => ({ at: from + i * gap, to, fail }));

type StageProps = { phone: PhoneState; newPrice?: number; badge?: string; cache: CacheState; swap?: number; busy: number; dbBad?: boolean; reqs?: Req[] };

const Stage: React.FC<StageProps> = ({ phone, newPrice, badge, cache, swap, busy, dbBad, reqs = [] }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {/* wires: phone -> cache, cache -> database */}
      <div style={{ position: "absolute", left: PH.left + PH.w, top: P_OUT[1] - 3, width: CA.left - PH.left - PH.w, height: 6, background: EDGE }} />
      <div style={{ position: "absolute", left: C_OUT[0] - 3, top: CA.top + CA.h, width: 6, height: DB.top - CA.top - CA.h, background: cache === "empty" ? RED : EDGE }} />
      <Phone state={phone} newPrice={newPrice} badge={badge} spin={(frame * 6) % 360} />
      <CacheBox state={cache} swap={swap} />
      <DbBox busy={busy} bad={dbBad} />
      <Requests reqs={reqs} />
      <div style={{ ...T.note, fontSize: 22, position: "absolute", left: PH.left, top: PH.top - 30, width: PH.w, textAlign: "center", color: MUTED }}>customer</div>
    </>
  );
};

// ---- shared band pieces --------------------------------------------------------------------------------------------------

const PencilIcon: React.FC<{ size: number; color?: string }> = ({ size, color = FG }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z" />
    <path d="m15 5 4 4" />
  </svg>
);

const EditCard: React.FC<{ at: number; top: number }> = ({ at, top }) => {
  const frame = useCurrentFrame();
  // on screen from frame 0 (the opening shows one row); the price changes on "edit"
  return (
    <div style={{ ...cardStyle(), position: "absolute", left: L, top, width: 920, height: 92, padding: "0 26px", display: "flex", alignItems: "center", gap: 18 }}>
      <PencilIcon size={44} />
      <span style={{ ...T.note, color: LIGHT, whiteSpace: "nowrap" }}>staff edit</span>
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 34, color: FG, whiteSpace: "nowrap" }}>
        Caesar salad £11.99 <span style={{ opacity: fade(frame, at - 2, 8) }}>→ <span style={{ color: GREEN }}>{NEW_PRICE}</span></span>
      </span>
    </div>
  );
};

const Big: React.FC<{ top: number; at: number; n: React.ReactNode; label: string; color?: string }> = ({ top, at, n, label, color = FG }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: L, top, display: "flex", alignItems: "baseline", gap: 22, opacity: fade(frame, at - 4, 8) }}>
      <span style={{ ...T.number, fontSize: 110, color }}>{n}</span>
      <span style={T.label}>{label}</span>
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
  const count = Math.min(REBUILDS, Math.floor((REBUILDS * interpolate(frame, [n - 14, n], [0, 1], clamp)) / 5) * 5 + (frame >= n ? REBUILDS : 0));
  const phone: PhoneState = frame >= failed ? "failed" : emptied ? "loading" : "menu";
  return (
    <>
      <Stage phone={phone} badge="2 ms" cache={emptied ? "empty" : "full"} busy={busy} dbBad={busy >= DB_SLOTS} reqs={[{ at: -8, to: "cache" }, ...stream(edit + 6, 16, 6, "db"), ...stream(n + 34, 8, 9, "cache", true)]} />
      <Title text="One price edit" />
      <EditCard at={edit} top={BAND} />
      <Big top={BAND + 92} at={n - 14} n={count} label="rebuilds of the same menu" />
      <div style={{ ...T.label, fontSize: 36, position: "absolute", left: L, top: BAND + 208, color: RED, display: "flex", alignItems: "center", gap: 12, opacity: fade(frame, failed - 4, 8) }}>
        <Cross color={RED} size={34} />
        {FAILED[0]}–{FAILED[1]} menu loads failed
      </div>
      <Sfx name="click" at={edit} volume={0.3} />
      <Sfx name="crack" at={edit + 6} volume={0.18} />
      <Sfx name="counter" at={n - 14} volume={0.3} />
      <Sfx name="error-thud" at={failed} volume={0.25} />
    </>
  );
};

// ---- 2. Cached: building the menu takes many queries; from the cache it is 2 ms ---------------------------------------

const Row: React.FC<{ slot: number; at: number; left: React.ReactNode; right: React.ReactNode; color?: string; bg?: string; sub?: string }> = ({ slot, at, left, right, color = EDGE, bg = CARD, sub }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ ...cardStyle(color, bg), position: "absolute", left: L, top: BAND + slot * 124, width: 920, height: 108, padding: "0 26px", display: "flex", alignItems: "center", justifyContent: "space-between", opacity: fade(frame, at - 6, 8) }}>
      <div>
        <div style={T.label}>{left}</div>
        {sub ? <div style={{ ...T.note, fontSize: 26 }}>{sub}</div> : null}
      </div>
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 48, color: color === EDGE ? FG : color }}>{right}</span>
    </div>
  );
};

const Cached: React.FC = () => {
  const cached = useCue("cached", 10);
  const queries = useCue("queries", 50);
  return (
    <>
      <Stage phone="menu" badge="2 ms" cache="full" busy={0} reqs={stream(0, 6, 20, "cache")} />
      <Title text="A menu worth caching" />
      <Row slot={0} at={cached} left="from the cache" right={`${data.cache_ms} ms`} color={GREEN} bg={GREEN_BG} />
      <Row slot={1} at={queries - 6} left="building it" sub={`a query per item · ${data.items} items`} right={`${data.build_ms} ms`} />
      <Sfx name="success" at={cached} volume={0.2} />
      <Sfx name="type" at={queries - 6} volume={0.15} />
    </>
  );
};

// ---- 3. Delete: an edit deletes the cached menu; the next request builds a new one --------------------------------------

const Step: React.FC<{ slot: number; at: number; who: string; what: string; color?: string }> = ({ slot, at, who, what, color = FG }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ ...cardStyle(color === FG ? EDGE : color), position: "absolute", left: L, top: BAND + slot * 112, width: 920, height: 92, padding: "0 26px", display: "flex", alignItems: "center", gap: 20, opacity: fade(frame, at - 6, 8) }}>
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 34, color: LIGHT, width: 270 }}>{who}</span>
      <span style={{ ...T.label, color }}>{what}</span>
    </div>
  );
};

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
      <Step slot={0} at={del} who="an edit" what="deletes the cached menu" color={RED} />
      <Step slot={1} at={builds} who="next request" what="builds a new one" />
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
  const empty = useCue("empty", 120);
  const again = useCue("again", 160);
  const busy = Math.round(DB_SLOTS * interpolate(frame, [rps + 2 * LEG, again + 30], [0.05, 1], clamp));
  const ring = 2 * Math.PI * 30;
  const tp = interpolate(frame, [third - 4, third + 26], [0, 1], clamp);
  return (
    <>
      <Stage phone="loading" cache="empty" busy={busy} dbBad={busy >= DB_SLOTS} reqs={stream(rps - 6, 40, 6, "db")} />
      <Title text="Dozens find it empty" />
      <Big top={BAND - 10} at={rps} n={data.rps} label="requests a second" />
      <div style={{ position: "absolute", left: L, top: BAND + 116, display: "flex", alignItems: "center", gap: 18, opacity: fade(frame, third - 6, 8) }}>
        <svg width={72} height={72} viewBox="0 0 72 72">
          <circle cx={36} cy={36} r={30} fill="none" stroke={EDGE} strokeWidth={9} />
          <circle cx={36} cy={36} r={30} fill="none" stroke={FG} strokeWidth={9} strokeDasharray={`${ring * tp} ${ring}`} transform="rotate(-90 36 36)" strokeLinecap="round" />
        </svg>
        <span style={T.label}>
          one build: <span style={{ fontFamily: MONO }}>{data.build_ms} ms</span>
        </span>
      </div>
      <div style={{ ...T.label, fontSize: 36, position: "absolute", left: L, top: BAND + 208, color: RED, display: "flex", alignItems: "center", gap: 12, opacity: fade(frame, again - 4, 8) }}>
        <Cross color={RED} size={34} />
        each one builds the menu again
      </div>
      <Sfx name="tick" at={third} volume={0.2} />
      <Sfx name="stack" at={again} volume={0.2} />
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
      <Big top={BAND - 10} at={pool} n={`${DB_SLOTS}/${DB_SLOTS}`} label="connections busy" color={RED} />
      <div style={{ ...T.label, fontSize: 36, position: "absolute", left: L, top: BAND + 130, color: FG, opacity: fade(frame, busy + 10) }}>everyone else waits 5 s, then fails</div>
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
  return (
    <>
      <Stage phone="menu" newPrice={written ? 1 : 0} badge="2 ms" cache={written ? "fresh" : "full"} swap={swap} busy={frame >= build && !written ? 1 : 0} reqs={stream(0, 14, 18, "cache")} />
      <Title text="The fix" />
      <div style={{ ...cardStyle(GREEN, GREEN_BG), position: "absolute", left: L, top: BAND, width: 920, padding: "16px 26px", display: "flex", alignItems: "center", gap: 18, opacity: fade(frame, build - 8, 8) }}>
        <PencilIcon size={48} color={GREEN} />
        <div>
          <div style={T.label}>the edit builds the new menu</div>
          <div style={{ ...T.label, opacity: fade(frame, old - 6, 8) }}>and writes it over the old one</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: L, top: BAND + 164, display: "flex", alignItems: "center", gap: 16, opacity: fade(frame, nobody - 4, 8) }}>
        <Check color={GREEN} size={48} />
        <span style={T.label}>
          <span style={{ fontFamily: MONO, color: GREEN }}>{data.pub_waited}</span> requests waited
        </span>
        <span style={{ ...T.note, color: FG, marginLeft: 14, opacity: fade(frame, half - 4, 8) }}>old menu for {data.pub_stale_s} s</span>
      </div>
      <Sfx name="row-land" at={old + 4} volume={0.2} />
      <Sfx name="success" at={nobody} volume={0.25} />
    </>
  );
};

export const SCENES: Record<string, React.FC> = { hook: Hook, cached: Cached, delete: Delete, stampede: Stampede, pool: Pool, fix: Fix, follow: Follow };
