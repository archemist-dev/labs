// Week 8 Short "Who pays the refill" (v1, 2026-12-13): one price edit deletes the cached menu; at 200 requests a second
// and a build of a third of a second, dozens find no menu and each builds it (41 rebuilds), all 20 database connections
// are busy and about 700 menu loads fail. The fix: the edit builds the new menu and writes it over the old one.
// Numbers from data.json (09-cold-cache/video_data.py). One stage for the whole Short, in the style of week 7: the cache
// (a glass box holding the menu) on the left, the database with its 20 connection slots on the right, requests as
// figures. Only the band above the stage changes. No camera motion. Everything read sits inside SAFE.
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Follow } from "../../components/Follow";
import { Title } from "../../components/parts";
import { Sfx, useCue } from "../../components/Shell";
import { FG, GREEN, GREEN_BG, LIGHT, MONO, RED } from "../../theme";
import { Canvas } from "../03-uuid-keys/Short1";
import { BAND, CAM, Check, Cross, Db3, EDGE, L, LOOK, RED_BG, T, cardStyle, clamp, ease, fade, sine, useProject } from "../08-table-bloat/Short2";
import data from "./data.json";

const REBUILDS = 41; // spoken; the two runs' medians are 42 and 41 (data.rebuilds)
const FAILED = data.failed; // [685, 748]

// ---- the stage ---------------------------------------------------------------------------------------------------------

const CX = -1.75; // the cache
const CW = 2.2;
const CH = 2.0;
const CD = 1.3;
const DX = 1.75; // the database
const DR = 0.95;
const DSEG = 0.56;
const DTOP = 3 * DSEG + 0.16;

type Walker = { at: number; fail?: boolean }; // a request walking from the front to the database

type StageProps = {
  menu: number; // 0..1 the menu card in the cache (0 = the cache is empty)
  menuNew?: number; // -1 none; 0..1 a new menu rising from the database into the cache
  fresh?: boolean; // the card in the cache is the new menu (green edge)
  busy: number; // connection slots busy, 0..20
  walkers?: Walker[];
  dbGlow?: number;
};

const Person: React.FC<{ x: number; z: number; color: string; opacity: number }> = ({ x, z, color, opacity }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0.32, 0]}>
      <cylinderGeometry args={[0.12, 0.15, 0.5, 20]} />
      <meshStandardMaterial color="#2a2f36" emissive={color} emissiveIntensity={0.55} transparent opacity={opacity} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.72, 0]}>
      <sphereGeometry args={[0.15, 20, 16]} />
      <meshStandardMaterial color="#2a2f36" emissive={color} emissiveIntensity={0.55} transparent opacity={opacity} roughness={0.5} />
    </mesh>
  </group>
);

export const DB_SLOTS = 20;
const WALK = 40; // frames from the front to the database (1.3 s, sine eased)
const START: [number, number] = [-0.2, 4.2];
const END: [number, number] = [DX - 0.95, 1.3];

export const Stage: React.FC<StageProps> = ({ menu, menuNew = -1, fresh, busy, walkers = [], dbGlow = 0 }) => {
  const frame = useCurrentFrame();
  const project = useProject();
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(CW, CH, CD)), []);
  const cacheFoot = project(CX, 0, CD / 2);
  const dbFoot = project(DX, 0, DR);
  const cardY = CH / 2;
  const riseY = menuNew >= 0 ? interpolate(sine(menuNew), [0, 1], [DTOP + 0.6, cardY]) : 0;
  const riseX = menuNew >= 0 ? interpolate(sine(menuNew), [0, 1], [DX, CX]) : 0;
  const slots = Array.from({ length: 20 }, (_, i) => ({ x: DX - 0.6 + (i % 5) * 0.3, z: -0.45 + Math.floor(i / 5) * 0.3, on: i < busy }));
  const cardLabel = project(CX, cardY + 0.1, 0.1);
  return (
    <>
      <Canvas pos={CAM} look={LOOK}>
        <pointLight position={[0, 6, 6]} intensity={18} distance={18} color="#ffffff" />
        {/* the cache: a glass box */}
        <group position={[CX, 0, 0]}>
          <mesh position={[0, CH / 2, 0]}>
            <boxGeometry args={[CW, CH, CD]} />
            <meshStandardMaterial color="#2a3038" transparent opacity={0.22} depthWrite={false} roughness={0.2} metalness={0.1} />
          </mesh>
          <lineSegments geometry={boxEdges} position={[0, CH / 2, 0]}>
            <lineBasicMaterial color={menu < 0.5 && menuNew < 0 ? RED : LIGHT} />
          </lineSegments>
          {menu > 0.01 ? (
            <mesh position={[0, cardY - (1 - menu) * 0.5, 0]}>
              <boxGeometry args={[1.65, 1.35, 0.1]} />
              <meshStandardMaterial color="#d9d4ca" emissive={fresh ? GREEN : FG} emissiveIntensity={fresh ? 0.35 : 0.12} transparent={menu < 1} opacity={menu} roughness={0.6} />
            </mesh>
          ) : null}
        </group>
        {/* a new menu built by the database, rising into the cache */}
        {menuNew >= 0 && menuNew < 1 ? (
          <mesh position={[riseX, riseY, 0]}>
            <boxGeometry args={[1.65, 1.35, 0.1]} />
            <meshStandardMaterial color="#d9d4ca" emissive={GREEN} emissiveIntensity={0.35} transparent opacity={Math.min(1, menuNew * 4)} roughness={0.6} />
          </mesh>
        ) : null}
        {/* the database and its 20 connection slots */}
        <Db3 x={DX} r={DR} seg={DSEG} glow={dbGlow > 0 ? RED : LIGHT} glowAmount={0.1 + 0.25 * dbGlow} />
        {slots.map((s, i) => (
          <mesh key={i} position={[s.x, DTOP + 0.1, s.z]}>
            <boxGeometry args={[0.21, 0.16, 0.21]} />
            <meshStandardMaterial color={s.on ? "#7a2c30" : "#4a515b"} emissive={s.on ? RED : LIGHT} emissiveIntensity={s.on ? 0.6 : 0.08} roughness={0.5} />
          </mesh>
        ))}
        {/* requests walking to the database */}
        {walkers.map((w, i) => {
          const p = interpolate(frame, [w.at, w.at + WALK], [0, 1], clamp);
          if (frame < w.at - 2) return null;
          const q = sine(p);
          const out = interpolate(frame, [w.at + WALK + 6, w.at + WALK + 18], [1, 0], clamp);
          const x = START[0] + (END[0] - START[0]) * q + ((i % 3) - 1) * 0.35;
          const z = START[1] + (END[1] - START[1]) * q + ((i % 2) - 0.5) * 0.4;
          const color = w.fail && p >= 1 ? RED : LIGHT;
          return <Person key={i} x={x} z={z} color={color} opacity={Math.min(1, (frame - w.at + 2) / 8) * out} />;
        })}
      </Canvas>
      {/* names, always in the same place */}
      <div style={{ ...T.name, position: "absolute", left: cacheFoot.x - 200, top: cacheFoot.y + 22, width: 400, textAlign: "center", color: menu < 0.5 && menuNew < 0 ? RED : FG }}>
        {menu < 0.5 && menuNew < 0 ? "cache · empty" : "cache"}
      </div>
      <div style={{ ...T.name, position: "absolute", left: dbFoot.x - 200, top: dbFoot.y + 10, width: 400, textAlign: "center", color: dbGlow > 0.5 ? RED : FG }}>database</div>
      {menu > 0.5 ? <div style={{ ...T.note, position: "absolute", left: cardLabel.x - 100, top: cardLabel.y - 22, width: 200, textAlign: "center", color: "#2a2f36", fontWeight: 800, fontSize: 34, opacity: menu }}>menu</div> : null}
    </>
  );
};

/** Requests every `gap` frames from `from`, `n` of them. */
const stream = (from: number, n: number, gap: number, fail = false): Walker[] => Array.from({ length: n }, (_, i) => ({ at: from + i * gap, fail }));

const Counter: React.FC<{ from: number; to: number; value: number; color: string; top: number; size?: number }> = ({ from, to, value, color, top, size = 140 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [from, to], [0, 1], clamp);
  const shown = p >= 1 ? value : Math.floor((value * p) / 5) * 5;
  return <div style={{ ...T.number, fontSize: size, position: "absolute", left: L, top, color, opacity: fade(frame, from - 4, 6) }}>{shown}</div>;
};

// ---- 1. Hook: the edit, the cache empties, 41 rebuilds, about 700 failed ---------------------------------------------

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
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 36, color: FG }}>
        Caesar salad · £11.99 <span style={{ opacity: fade(frame, at - 2, 8) }}>→ <span style={{ color: GREEN }}>£12.49</span></span>
      </span>
    </div>
  );
};

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const edit = useCue("edit", 10);
  const n = useCue("n", 40);
  const failed = useCue("failed", 110);
  const menu = 1 - ease(interpolate(frame, [edit + 4, edit + 20], [0, 1], clamp));
  const busy = Math.round(20 * interpolate(frame, [edit + 20, n + 30], [0, 1], clamp));
  return (
    <>
      <Stage menu={menu} busy={busy} walkers={[{ at: -20 }, ...stream(edit + 10, 14, 7)]} dbGlow={busy / 20} />
      <Title text="One price edit" />
      <EditCard at={edit} top={BAND} />
      <Counter from={n - 14} to={n} value={REBUILDS} color={FG} top={BAND + 120} />
      <div style={{ ...T.label, position: "absolute", left: L + 220, top: BAND + 168, opacity: fade(frame, n - 4) }}>rebuilds of the same menu</div>
      <div style={{ ...cardStyle(RED, RED_BG), position: "absolute", left: L, top: BAND + 300, width: 920, height: 92, padding: "0 26px", display: "flex", alignItems: "center", gap: 16, opacity: fade(frame, failed - 4, 8) }}>
        <Cross color={RED} />
        <span style={{ ...T.label, color: FG }}>
          {FAILED[0]}–{FAILED[1]} menu loads failed
        </span>
      </div>
      <Sfx name="click" at={edit} volume={0.3} />
      <Sfx name="whoosh-low" at={edit + 6} volume={0.15} />
      <Sfx name="counter" at={n - 14} volume={0.3} />
      <Sfx name="error-thud" at={failed} volume={0.25} />
    </>
  );
};

// ---- 2. Cached: building the menu takes many queries; from the cache it is 2 ms ---------------------------------------

const Cached: React.FC = () => {
  const frame = useCurrentFrame();
  const cached = useCue("cached", 10);
  const queries = useCue("queries", 50);
  const lines = ["SELECT … FROM items", "SELECT … FROM sizes WHERE item = 1", "SELECT … FROM options WHERE item = 1", "SELECT … FROM sizes WHERE item = 2"];
  return (
    <>
      <Stage menu={1} busy={0} />
      <Title text="A menu worth caching" />
      <div style={{ ...cardStyle(GREEN, GREEN_BG), position: "absolute", left: L, top: BAND, width: 920, height: 92, padding: "0 26px", display: "flex", alignItems: "center", justifyContent: "space-between", opacity: fade(frame, cached - 4, 8) }}>
        <span style={T.label}>from the cache</span>
        <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 44, color: GREEN }}>{data.cache_ms} ms</span>
      </div>
      <div style={{ ...cardStyle(), position: "absolute", left: L, top: BAND + 112, width: 920, padding: "18px 26px", opacity: fade(frame, queries - 10, 8) }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={T.label}>building it</span>
          <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 44, color: FG }}>{data.build_ms} ms</span>
        </div>
        {lines.map((l, i) => (
          <div key={l} style={{ ...T.note, fontSize: 28, opacity: fade(frame, queries - 8 + i * 5, 6) }}>
            {l}
          </div>
        ))}
        <div style={{ ...T.note, fontSize: 28, color: FG, opacity: fade(frame, queries + 14, 6) }}>… for each of {data.items} items</div>
      </div>
      <Sfx name="success" at={cached} volume={0.2} />
      <Sfx name="type" at={queries - 8} volume={0.15} />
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
  const menu = 1 - ease(interpolate(frame, [del, del + 16], [0, 1], clamp));
  const rise = frame < builds + WALK ? -1 : interpolate(frame, [builds + WALK, builds + WALK + 30], [0, 1], clamp);
  const busy = frame >= builds + WALK - 4 && rise < 1 ? 1 : 0;
  return (
    <>
      <Stage menu={rise >= 1 ? 1 : menu} menuNew={rise >= 1 ? -1 : rise} fresh={rise >= 1} busy={busy} walkers={[{ at: builds - 6 }]} />
      <Title text="Delete on edit" />
      <Step slot={0} at={del} who="an edit" what="deletes the cached menu" color={RED} />
      <Step slot={1} at={builds} who="next request" what="builds a new one" />
      <div style={{ ...T.note, position: "absolute", left: L, top: BAND + 236, opacity: fade(frame, builds + 10) }}>cache-aside</div>
      <Sfx name="crack" at={del} volume={0.2} />
      <Sfx name="row-land" at={builds + WALK + 30} volume={0.2} />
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
  const busy = Math.round(20 * interpolate(frame, [empty, again + 40], [0.1, 1], clamp));
  const ring = 2 * Math.PI * 54;
  const tp = interpolate(frame, [third - 4, third + 26], [0, 1], clamp);
  return (
    <>
      <Stage menu={0} busy={busy} walkers={stream(empty - 30, 16, 6)} dbGlow={busy / 20} />
      <Title text="Dozens find it empty" />
      <div style={{ position: "absolute", left: L, top: BAND - 10, display: "flex", alignItems: "baseline", gap: 22, opacity: fade(frame, rps - 4, 8) }}>
        <span style={{ ...T.number, color: FG }}>{data.rps}</span>
        <span style={T.label}>requests a second</span>
      </div>
      <div style={{ position: "absolute", left: L, top: BAND + 150, display: "flex", alignItems: "center", gap: 22, opacity: fade(frame, third - 6, 8) }}>
        <svg width={120} height={120} viewBox="0 0 120 120">
          <circle cx={60} cy={60} r={54} fill="none" stroke={EDGE} strokeWidth={10} />
          <circle cx={60} cy={60} r={54} fill="none" stroke={FG} strokeWidth={10} strokeDasharray={`${ring * tp} ${ring}`} transform="rotate(-90 60 60)" strokeLinecap="round" />
        </svg>
        <div>
          <div style={T.label}>one build</div>
          <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 44, color: FG }}>{data.build_ms} ms</div>
        </div>
      </div>
      <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 300, color: RED, display: "flex", alignItems: "center", gap: 14, opacity: fade(frame, again - 4, 8) }}>
        <Cross color={RED} />
        each one builds it again
      </div>
      <Sfx name="tick" at={third} volume={0.2} />
      <Sfx name="whoosh-low" at={empty - 10} volume={0.15} />
      <Sfx name="stack" at={again} volume={0.2} />
    </>
  );
};

// ---- 5. Pool: all 20 database connections busy -------------------------------------------------------------------------

const Pool: React.FC = () => {
  const frame = useCurrentFrame();
  const pool = useCue("pool", 30);
  const busy = useCue("busy", 60);
  const filled = Math.round(20 * interpolate(frame, [pool - 10, busy], [0, 1], clamp));
  return (
    <>
      <Stage menu={0} busy={20} walkers={stream(-20, 8, 10, true)} dbGlow={1} />
      <Title text="In my test" />
      <div style={{ position: "absolute", left: L, top: BAND, display: "grid", gridTemplateColumns: "repeat(10, 78px)", gap: 14, opacity: fade(frame, pool - 12, 8) }}>
        {Array.from({ length: 20 }, (_, i) => (
          <div key={i} style={{ width: 78, height: 54, borderRadius: 10, border: `4px solid ${i < filled ? RED : EDGE}`, background: i < filled ? RED_BG : "#1b1e23", boxSizing: "border-box" }} />
        ))}
      </div>
      <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 150, opacity: fade(frame, pool - 4) }}>
        <span style={{ fontFamily: MONO, color: RED }}>{filled} / {data.pool}</span> database connections busy
      </div>
      <div style={{ ...T.note, position: "absolute", left: L, top: BAND + 226, color: FG, opacity: fade(frame, busy + 10) }}>everyone else waits 5 s, then fails</div>
      <Sfx name="counter" at={pool - 10} volume={0.25} />
      <Sfx name="lock" at={busy} volume={0.25} />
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
  const rise = frame < build ? -1 : interpolate(frame, [build, old + 4], [0, 1], clamp);
  const swapped = rise >= 1;
  return (
    <>
      <Stage menu={1} menuNew={swapped ? -1 : rise} fresh={swapped} busy={rise > 0 && !swapped ? 1 : 0} />
      <Title text="The fix" />
      <div style={{ ...cardStyle(GREEN, GREEN_BG), position: "absolute", left: L, top: BAND, width: 920, padding: "20px 26px", display: "flex", alignItems: "center", gap: 18, opacity: fade(frame, build - 8, 8) }}>
        <PencilIcon size={48} color={GREEN} />
        <div>
          <div style={T.label}>the edit builds the new menu</div>
          <div style={{ ...T.label, opacity: fade(frame, old - 6, 8) }}>and writes it over the old one</div>
          <div style={{ ...T.note, marginTop: 4, opacity: fade(frame, old + 6, 8) }}>write-through · rebuild on publish</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: L, top: BAND + 220, display: "flex", alignItems: "center", gap: 18, opacity: fade(frame, nobody - 4, 8) }}>
        <Check color={GREEN} size={52} />
        <span style={{ ...T.label, color: FG }}>
          <span style={{ fontFamily: MONO, color: GREEN }}>{data.pub_waited}</span> requests waited
        </span>
      </div>
      <div style={{ ...T.note, position: "absolute", left: L, top: BAND + 300, color: FG, opacity: fade(frame, half - 4, 8) }}>old menu shown for {data.pub_stale_s} s</div>
      <Sfx name="row-land" at={old + 4} volume={0.2} />
      <Sfx name="success" at={nobody} volume={0.25} />
    </>
  );
};

export const SCENES: Record<string, React.FC> = { hook: Hook, cached: Cached, delete: Delete, stampede: Stampede, pool: Pool, fix: Fix, follow: Follow };
