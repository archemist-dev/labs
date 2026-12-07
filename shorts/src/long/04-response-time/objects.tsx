// The drawn objects of the Response Time long video, built once and used in every scene:
//   the user's phone = a phone with the real order screen; a spinner turns until the answer arrives
//   the server box   = an in-house service box (a window bar on top) with its log line on the front and one worker
//                      inside: a gear that turns while it works and stops when it stalls
//   the cable        = the connection; drawn from nothing for a new one, a padlock closes on it after the TLS trip
//   two stopwatches  = "user waited" runs the whole time, "server worked" only while the request is in the box
// 3D for the stage (Phone3D, Server3D), 2D icons of the same drawings for the globe, rows and cards.
import React from "react";
import { BG, FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { RBox } from "../07-saga/objects";

const BODY = "#2b3038";
const BODY_HI = "#3a404a";
const GLASS = "#101215";

// ---- 3D ---------------------------------------------------------------------------------------------------------

export const PHONE = { w: 1.5, h: 2.9, y: 1.6 }; // centre height of the phone above the floor
export const SERVER = { w: 3.0, h: 2.7, d: 1.7 };

/** The user's phone, upright, facing the camera. Its screen content is flat HTML placed with `proj`. */
export const Phone3D: React.FC<{ x: number; z?: number; scale?: number; lit?: string }> = ({ x, z = 0, scale = 1, lit }) => (
  <group position={[x, 0, z]} scale={scale}>
    <RBox p={[0, PHONE.y, 0]} s={[PHONE.w, PHONE.h, 0.16]} r={0.14} color={lit ?? "#8d939c"} glow={lit ? 0.45 : 0.12} />
    <RBox p={[0, PHONE.y, 0.03]} s={[PHONE.w - 0.1, PHONE.h - 0.1, 0.16]} r={0.11} color={GLASS} glow={0.02} rough={0.25} />
    {/* a small stand, so the phone does not float */}
    <RBox p={[0, 0.07, 0]} s={[1.0, 0.14, 0.7]} r={0.06} color={BODY} />
  </group>
);

const TEETH = 8;
/** The worker: a gear on the front of the server box. `turn` is its angle in radians; `stalled` paints it red. */
const Gear3D: React.FC<{ p: [number, number, number]; r?: number; turn: number; color: string }> = ({ p, r = 0.42, turn, color }) => (
  <group position={p} rotation={[0, 0, turn]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r, r, 0.12, 40]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.4} />
    </mesh>
    {Array.from({ length: TEETH }, (_, i) => {
      const a = (i / TEETH) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * (r + 0.07), Math.sin(a) * (r + 0.07), 0]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.2, 0.17, 0.12]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.4} />
        </mesh>
      );
    })}
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.01]}>
      <cylinderGeometry args={[r * 0.36, r * 0.36, 0.14, 24]} />
      <meshStandardMaterial color={GLASS} roughness={0.3} />
    </mesh>
  </group>
);

export type Lamp = "idle" | "ok" | "bad";
const lamp = (s: Lamp) => (s === "ok" ? GREEN : s === "bad" ? RED : "#8d939c");

/** The server: a service box with a window bar, a glass log panel on its front (text is flat HTML on top) and the
 * worker's gear. `turn` drives the gear; `state` colours the frame. */
export const Server3D: React.FC<{ x: number; z?: number; scale?: number; state?: Lamp; turn?: number; stalled?: boolean }> = ({ x, z = 0, scale = 1, state = "idle", turn = 0, stalled }) => {
  const { w, h, d } = SERVER;
  const line = lamp(state);
  const lit = state !== "idle";
  return (
    <group position={[x, 0, z]} scale={scale}>
      {/* frame, then the body a little smaller in front of it, so the frame reads as an outline */}
      <RBox p={[0, h / 2, -0.06]} s={[w - 0.1, h - 0.1, d]} r={0.16} color={BODY} />
      <RBox p={[0, h / 2, d / 2 - 0.08]} s={[w, h, 0.1]} r={0.05} color={line} glow={lit ? 0.55 : 0.2} />
      <RBox p={[0, h / 2, d / 2 - 0.04]} s={[w - 0.14, h - 0.14, 0.12]} r={0.05} color={BODY} />
      {/* window bar with three dots */}
      <RBox p={[0, h - 0.3, d / 2 - 0.02]} s={[w - 0.14, 0.34, 0.12]} r={0.05} color={BODY_HI} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-w / 2 + 0.3 + i * 0.22, h - 0.3, d / 2 + 0.1]}>
          <sphereGeometry args={[0.06, 16, 12]} />
          <meshStandardMaterial color={i === 0 ? line : "#6b7380"} emissive={i === 0 ? line : "#6b7380"} emissiveIntensity={0.5} />
        </mesh>
      ))}
      {/* the log panel */}
      <RBox p={[0, 0.62, d / 2 + 0.06]} s={[w - 0.5, 0.62, 0.06]} r={0.05} color={GLASS} glow={0.02} rough={0.25} />
      {/* the worker */}
      <Gear3D p={[0, 1.62, d / 2 + 0.12]} turn={turn} color={stalled ? RED : lit ? line : LIGHT} />
    </group>
  );
};

// ---- 2D ---------------------------------------------------------------------------------------------------------

/** A stopwatch: a dial whose hand has swept `p` (0..1) of the way round, the value under it and what it measures.
 * `running` keeps the rim bright; a stopped one gets a solid rim in its colour. */
export const Stopwatch: React.FC<{ p: number; value: string; label: string; color: string; size?: number; running?: boolean; style?: React.CSSProperties }> = ({ p, value, label, color, size = 230, running, style }) => {
  const r = 40;
  const a = Math.min(0.999, Math.max(0, p)) * Math.PI * 2;
  const big = a > Math.PI ? 1 : 0;
  const hx = 50 + r * Math.sin(a);
  const hy = 56 - r * Math.cos(a);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.14, ...style }}>
      <svg width={size} height={size * 1.08} viewBox="0 0 100 108" style={{ flexShrink: 0 }}>
        <rect x={44} y={2} width={12} height={10} rx={2.5} fill={LIGHT} />
        <path d="M76 20 L83 13" stroke={LIGHT} strokeWidth={5} strokeLinecap="round" />
        <circle cx={50} cy={56} r={46} fill="#23272e" stroke={running ? FG : color} strokeWidth={4} />
        {p > 0.002 ? <path d={`M50 56 L50 16 A${r} ${r} 0 ${big} 1 ${hx} ${hy} Z`} fill={color} opacity={0.85} /> : null}
        <line x1={50} y1={56} x2={50 + 34 * Math.sin(a)} y2={56 - 34 * Math.cos(a)} stroke={FG} strokeWidth={3.4} strokeLinecap="round" />
        <circle cx={50} cy={56} r={4.5} fill={FG} />
      </svg>
      <div>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: size * 0.48, color, lineHeight: 1.05, whiteSpace: "nowrap", textShadow: "0 4px 18px #000" }}>{value}</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: size * 0.2, color: MUTED, whiteSpace: "nowrap" }}>{label}</div>
      </div>
    </div>
  );
};

/** A padlock: the shackle is open until `closed` reaches 1. */
export const Padlock: React.FC<{ closed: number; size?: number; color?: string }> = ({ closed, size = 90, color = GREEN }) => {
  const c = closed >= 1 ? color : LIGHT;
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" style={{ overflow: "visible" }}>
      <g transform={`rotate(${-34 * (1 - closed)} 20 30)`}>
        <path d="M20 30 V19 a10 10 0 0 1 20 0 V30" fill="none" stroke={c} strokeWidth={5.5} strokeLinecap="round" />
      </g>
      <rect x={12} y={28} width={36} height={27} rx={6} fill={BG} stroke={c} strokeWidth={5} />
      <circle cx={30} cy={41} r={4} fill={c} />
    </svg>
  );
};

/** A spinner (the phone is waiting): `t` is the frame. */
export const Spinner: React.FC<{ t: number; size?: number; color?: string }> = ({ t, size = 90, color = LIGHT }) => (
  <svg width={size} height={size} viewBox="0 0 50 50" style={{ transform: `rotate(${t * 9}deg)` }}>
    <circle cx={25} cy={25} r={19} fill="none" stroke="#3a3f47" strokeWidth={6} />
    <path d="M25 6 a19 19 0 0 1 19 19" fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />
  </svg>
);

/** The phone's screen, flat: the order (3 items, the example address) and a spinner or a green tick under it. */
export const PhoneScreen: React.FC<{ width: number; t: number; done?: boolean; style?: React.CSSProperties }> = ({ width, t, done, style }) => {
  const u = width / 100;
  const line = (wd: number, key: number) => <div key={key} style={{ height: 5 * u, width: `${wd}%`, borderRadius: 3 * u, background: "#3a404a", marginTop: 4.5 * u }} />;
  return (
    <div style={{ width, boxSizing: "border-box", padding: `${7 * u}px ${8 * u}px`, ...style }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 14 * u, color: FG }}>Your order</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 9.5 * u, color: MUTED, marginTop: 2 * u, lineHeight: 1.25 }}>3 items</div>
      <div style={{ opacity: done ? 1 : 0.35 }}>{[92, 70, 82].map(line)}</div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 9 * u }}>
        {done ? (
          <svg width={38 * u} height={38 * u} viewBox="0 0 36 36">
            <circle cx={18} cy={18} r={15} fill="none" stroke={GREEN} strokeWidth={3.5} />
            <path d="M10 19 L16 25 L27 12" fill="none" stroke={GREEN} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <Spinner t={t} size={38 * u} color={FG} />
        )}
      </div>
    </div>
  );
};

/** The phone as a 2D icon (pins on the globe, rows, cards): the same drawing as Phone3D. */
export const PhoneIcon: React.FC<{ size?: number; color?: string }> = ({ size = 90, color = LIGHT }) => (
  <svg width={size * 0.56} height={size} viewBox="0 0 56 100" style={{ flexShrink: 0 }}>
    <rect x={3} y={3} width={50} height={94} rx={10} fill={GLASS} stroke={color} strokeWidth={5} />
    <rect x={13} y={18} width={30} height={5} rx={2.5} fill={color} />
    <rect x={13} y={30} width={22} height={5} rx={2.5} fill="#59616d" />
    <rect x={13} y={42} width={26} height={5} rx={2.5} fill="#59616d" />
    <circle cx={28} cy={74} r={9} fill="none" stroke={color} strokeWidth={4} strokeDasharray="34 23" />
  </svg>
);

const GEAR_PATH = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const a1 = ((i + 1) / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 15 : 11;
    pts.push(`${i === 0 ? "M" : "L"}${(r * Math.cos(a0)).toFixed(2)} ${(r * Math.sin(a0)).toFixed(2)} L${(r * Math.cos(a1)).toFixed(2)} ${(r * Math.sin(a1)).toFixed(2)}`);
  }
  return `${pts.join(" ")} Z`;
})();

/** The server box as a 2D icon: window bar, the gear, the log panel. */
export const ServerIcon: React.FC<{ size?: number; color?: string; turn?: number }> = ({ size = 90, color = LIGHT, turn = 0 }) => (
  <svg width={size * 1.1} height={size} viewBox="0 0 110 100" style={{ flexShrink: 0 }}>
    <rect x={3} y={3} width={104} height={94} rx={12} fill={BODY} stroke={color} strokeWidth={5} />
    <path d="M3 24 H107" stroke={color} strokeWidth={4} />
    <circle cx={16} cy={14} r={4} fill={color} />
    <circle cx={29} cy={14} r={4} fill="#6b7380" />
    <g transform={`translate(55 50) rotate(${(turn * 180) / Math.PI})`}>
      <path d={GEAR_PATH} fill={color} />
      <circle r={5} fill={BODY} />
    </g>
    <rect x={14} y={74} width={82} height={14} rx={4} fill={GLASS} stroke={GRAY} strokeWidth={2} />
  </svg>
);

/** A clock face that stands for `total` seconds. A red sweep fills `wait` of it, and the `work` seconds are a thin
 * green slice at the top, drawn to scale (never thinner than `minDeg`, so it can be seen). */
export const ClockFace: React.FC<{ size: number; total: number; wait: number; work: number; p: number; showWork?: boolean; minDeg?: number }> = ({ size, total, wait, work, p, showWork, minDeg = 1.4 }) => {
  const R = 44;
  const arc = (deg: number) => {
    const a = (Math.min(359.9, deg) * Math.PI) / 180;
    return `M50 50 L50 ${50 - R} A${R} ${R} 0 ${deg > 180 ? 1 : 0} 1 ${50 + R * Math.sin(a)} ${50 - R * Math.cos(a)} Z`;
  };
  const waitDeg = (wait / total) * 360 * p;
  const workDeg = Math.max(minDeg, (work / total) * 360);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={48} fill="#23272e" stroke={LIGHT} strokeWidth={2} />
      {Array.from({ length: 15 }, (_, i) => {
        const a = (i / 15) * Math.PI * 2;
        return <line key={i} x1={50 + 44 * Math.sin(a)} y1={50 - 44 * Math.cos(a)} x2={50 + 47.5 * Math.sin(a)} y2={50 - 47.5 * Math.cos(a)} stroke={i % 5 === 0 ? FG : GRAY} strokeWidth={i % 5 === 0 ? 1.6 : 1} />;
      })}
      {waitDeg > 0.2 ? <path d={arc(waitDeg)} fill={RED} opacity={0.9} /> : null}
      {showWork ? <path d={arc(workDeg)} fill={GREEN} /> : null}
      <circle cx={50} cy={50} r={3} fill={FG} />
    </svg>
  );
};

/** A request as an envelope (the line at the server's door, the sorted hundred). */
export const Envelope: React.FC<{ size?: number; color?: string; fill?: string; opacity?: number }> = ({ size = 60, color = LIGHT, fill = "#23272e", opacity = 1 }) => (
  <svg width={size} height={size * 0.7} viewBox="0 0 60 42" style={{ flexShrink: 0, opacity }}>
    <rect x={3} y={3} width={54} height={36} rx={5} fill={fill} stroke={color} strokeWidth={4} />
    <path d="M5 6 L30 24 L55 6" fill="none" stroke={color} strokeWidth={4} strokeLinejoin="round" />
  </svg>
);

/** The load dial: how busy the server is, 0 to 100%. The needle turns red past `knee`. */
export const Dial: React.FC<{ value: number; size?: number; knee?: number; label?: string }> = ({ value, size = 220, knee = 70, label = "load" }) => {
  const a = Math.PI * (1 - Math.min(100, Math.max(0, value)) / 100);
  const k = Math.PI * (1 - knee / 100);
  const hot = value > knee;
  const pt = (ang: number, r: number) => `${50 + r * Math.cos(ang)} ${52 - r * Math.sin(ang)}`;
  return (
    <div style={{ width: size, textAlign: "center" }}>
      <svg width={size} height={size * 0.6} viewBox="0 0 100 60">
        <path d={`M${pt(Math.PI, 42)} A42 42 0 0 1 ${pt(k, 42)}`} fill="none" stroke={GRAY} strokeWidth={7} strokeLinecap="round" />
        <path d={`M${pt(k, 42)} A42 42 0 0 1 ${pt(0, 42)}`} fill="none" stroke={RED} strokeWidth={7} strokeLinecap="round" opacity={0.75} />
        <line x1={50} y1={52} x2={50 + 34 * Math.cos(a)} y2={52 - 34 * Math.sin(a)} stroke={hot ? RED : FG} strokeWidth={4} strokeLinecap="round" />
        <circle cx={50} cy={52} r={5} fill={hot ? RED : FG} />
      </svg>
      <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: size * 0.3, color: hot ? RED : FG, lineHeight: 1 }}>{Math.round(value)}%</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: size * 0.17, color: MUTED }}>{label}</div>
    </div>
  );
};

/** The server and the line at its door, seen from the side: one worker takes one request at a time; the others
 * wait. `n` requests wait (the drawing of a queue, not a measured length); `stalled` stops the gear and the line. */
export const QueueLane: React.FC<{ t: number; n: number; width: number; size?: number; stalled?: boolean; hot?: boolean; label?: string }> = ({ t, n, width, size = 260, stalled, hot, label = "1 worker · one request at a time" }) => {
  const gap = size * 0.34;
  const door = width - size * 1.1 - 26;
  const phase = stalled ? 0 : (t % 24) / 24;
  const count = Math.min(Math.floor(door / gap) - 1, Math.round(n));
  const color = stalled || hot ? RED : LIGHT;
  return (
    <div style={{ position: "relative", width, height: size + 60 }}>
      <div style={{ position: "absolute", left: 0, right: size * 1.1 + 10, top: size * 0.62, height: 4, background: GRAY, opacity: 0.6 }} />
      {Array.from({ length: count }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: door - (i + 1) * gap + (count > 0 ? phase * 6 : 0), top: size * 0.3 }}>
          <Envelope size={size * 0.27} color={color} />
        </div>
      ))}
      {/* the request the worker has now */}
      {!stalled ? (
        <div style={{ position: "absolute", left: door - gap * (1 - phase) * 0.9 + gap * 0.9, top: size * 0.3, opacity: 1 - phase }}>
          <Envelope size={size * 0.27} color={GREEN} />
        </div>
      ) : null}
      <div style={{ position: "absolute", right: 0, top: 0 }}>
        <ServerIcon size={size} color={stalled ? RED : GREEN} turn={stalled ? 0.4 : t * 0.12} />
      </div>
      <div style={{ position: "absolute", right: 0, top: size + 6, fontFamily: SANS, fontWeight: 700, fontSize: 34, color: stalled ? RED : MUTED, whiteSpace: "nowrap" }}>{label}</div>
    </div>
  );
};
