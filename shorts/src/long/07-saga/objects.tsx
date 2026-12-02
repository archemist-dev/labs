// The drawn systems of the Saga long video, each in 2D (SVG, for the lanes and the step rows) and in 3D (for the hook
// and the two-systems scene), so a system looks the same wherever it stands:
//   payment provider = a box in another cloud (a cloud mark on its corner) with its transactions database inside; the
//                      charge is a new row on that database, green when the money is taken
//   order service    = an in-house service box (a window bar on top) with the orders database inside; a created order
//                      is a new row on it, a duplicate a second, red row, a missing order an empty red place
//   checkout process = a window with a gear that turns while the process lives and stops when it dies
//   the connection   = a cable with a message travelling along it; a lost message stops and the cable breaks
import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GRAY, GREEN, LIGHT, MUTED, RED } from "../../theme";

export type Lamp = "idle" | "ok" | "bad" | "dead";
const lampColor = (s: Lamp) => (s === "ok" ? GREEN : s === "bad" ? RED : s === "dead" ? "#3a3f47" : GRAY);
const BODY = "#2b3038";
const BODY_HI = "#3a404a";
const GLASS = "#101215";
const PAPER = "#e8e4dc";
const STROKE = 2.6;

// ---- 2D ---------------------------------------------------------------------------------------------------------

const INK = "#e8e4dc";
const DISC = "#59616d";
const boxLine = (s: Lamp) => (s === "ok" || s === "bad" ? lampColor(s) : s === "dead" ? GRAY : LIGHT);

/** One row of a database drawn as a cylinder slice: the band from `y` down `h`, with its top face. */
const Slice: React.FC<{ cx: number; rx: number; ry: number; y: number; h: number; fill: string; opacity?: number; dashed?: boolean }> = ({ cx, rx, ry, y, h, fill, opacity = 1, dashed }) => {
  const d = `M${cx - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${cx + rx} ${y + h} V${y} A${rx} ${ry} 0 0 0 ${cx - rx} ${y} Z`;
  if (dashed) return <path d={d} fill="none" stroke={fill} strokeWidth={2} strokeDasharray="5 4" />;
  return (
    <g opacity={opacity}>
      <path d={d} fill={fill} stroke={BODY} strokeWidth={1.6} />
      <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill={fill} stroke={BODY} strokeWidth={1.6} />
      <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill="#ffffff" opacity={0.16} />
    </g>
  );
};

/** The cloud mark alone, for the corner of the 3D provider box (a flat label over the stage). */
export const CloudMark: React.FC<{ size?: number; color?: string }> = ({ size = 110, color = LIGHT }) => (
  <svg width={size} height={size * 0.62} viewBox="4 6 44 27" style={{ display: "block", overflow: "visible" }}>
    <path d="M17 30 a9 9 0 0 1 1 -17.8 a12.5 12.5 0 0 1 23.6 1.6 a8.2 8.2 0 0 1 0.4 16.2 Z" fill={GLASS} stroke={color} strokeWidth={STROKE} strokeLinejoin="round" />
  </svg>
);

/** The payment provider: a box in another cloud with the transactions database inside. `state` colours the frame and
 * the newest row (the charge). */
export const ProviderIcon: React.FC<{ size?: number; state?: Lamp; style?: React.CSSProperties }> = ({ size = 220, state = "idle", style }) => {
  const lit = state === "ok" || state === "bad";
  const line = boxLine(state);
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      <rect x={8} y={18} width={104} height={96} rx={12} fill={BODY} stroke={line} strokeWidth={STROKE} />
      {/* the cloud mark: this box is in the cloud of another company */}
      <path d="M17 30 a9 9 0 0 1 1 -17.8 a12.5 12.5 0 0 1 23.6 1.6 a8.2 8.2 0 0 1 0.4 16.2 Z" fill={GLASS} stroke={line} strokeWidth={STROKE} strokeLinejoin="round" />
      <Slice cx={62} rx={29} ry={8} y={78} h={15} fill={DISC} />
      <Slice cx={62} rx={29} ry={8} y={63} h={15} fill={DISC} />
      <Slice cx={62} rx={29} ry={8} y={48} h={15} fill={lit ? lampColor(state) : "#8d939c"} />
    </svg>
  );
};

/** The order service: an in-house service box with the orders database inside. `print` (0..1) adds the order as a
 * new row; `dup` (0..1) a second, red row; `ghost` marks the place of the order that was never made. */
export const ServiceIcon: React.FC<{ size?: number; state?: Lamp; print?: number; dup?: number; ghost?: boolean; style?: React.CSSProperties }> = ({ size = 220, state = "idle", print = 0, dup = 0, ghost, style }) => {
  const line = boxLine(state);
  const dead = state === "dead";
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      <rect x={8} y={8} width={104} height={106} rx={12} fill={BODY} stroke={line} strokeWidth={STROKE} />
      <line x1={8} y1={25} x2={112} y2={25} stroke={line} strokeWidth={1.6} opacity={0.6} />
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={19 + k * 9} cy={16.5} r={2.6} fill={dead ? GRAY : MUTED} />
      ))}
      <Slice cx={60} rx={28} ry={7} y={90} h={13} fill={dead ? "#3a3f47" : DISC} />
      <Slice cx={60} rx={28} ry={7} y={77} h={13} fill={dead ? "#3a3f47" : DISC} />
      {ghost ? <Slice cx={60} rx={28} ry={7} y={64} h={13} fill={RED} dashed /> : null}
      {print > 0.02 ? <Slice cx={60} rx={28} ry={7} y={64 - (1 - print) * 10} h={13} fill={state === "ok" ? GREEN : INK} opacity={print} /> : null}
      {dup > 0.02 ? <Slice cx={60} rx={28} ry={7} y={51 - (1 - dup) * 10} h={13} fill={RED} opacity={dup} /> : null}
    </svg>
  );
};

const GEAR = (() => {
  const pts: string[] = [];
  const teeth = 8;
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? 25 : 18.5;
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
})();

/** The checkout process: a window with a gear. The gear turns while `alive`; a dead process is dark, with a cross. */
export const ProcessIcon: React.FC<{ size?: number; alive?: boolean; color?: string; style?: React.CSSProperties }> = ({ size = 220, alive = true, color, style }) => {
  const frame = useCurrentFrame();
  const c = color ?? (alive ? LIGHT : RED);
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      <rect x={8} y={12} width={104} height={98} rx={11} fill={alive ? BODY : "#191b1f"} stroke={c} strokeWidth={STROKE} />
      <line x1={8} y1={30} x2={112} y2={30} stroke={c} strokeWidth={1.6} opacity={0.6} />
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={19 + k * 9} cy={21} r={2.6} fill={alive ? MUTED : GRAY} />
      ))}
      <g transform={`translate(60 70) rotate(${alive ? frame * 1.2 : 22})`} opacity={alive ? 1 : 0.35}>
        <path d={GEAR} fill={alive ? "#c9ced6" : GRAY} />
        <circle r={8.5} fill={alive ? BODY : "#191b1f"} />
      </g>
      {alive ? null : <path d="M40 50 L80 90 M80 50 L40 90" fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" />}
    </svg>
  );
};

/** A bell, for the "notify" step. */
export const BellIcon: React.FC<{ size?: number; color?: string }> = ({ size = 90, color = LIGHT }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0 }}>
    <path d="M60 14 C38 14 32 34 32 54 C32 74 22 80 20 90 H100 C98 80 88 74 88 54 C88 34 82 14 60 14 Z" fill={BODY} stroke={color} strokeWidth={5} strokeLinejoin="round" />
    <path d="M48 98 C50 108 70 108 72 98" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
  </svg>
);

// ---- 3D ---------------------------------------------------------------------------------------------------------

/** A box with rounded edges. */
export const RBox: React.FC<{ p: [number, number, number]; s: [number, number, number]; r?: number; color: string; glow?: number; opacity?: number; rough?: number }> = ({ p, s, r = 0.08, color, glow = 0.1, opacity = 1, rough = 0.5 }) => {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 4, Math.min(r, s[0] / 2, s[1] / 2, s[2] / 2)), [s[0], s[1], s[2], r]);
  return (
    <mesh position={p} geometry={g}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={rough} metalness={0.1} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
};

/** World sizes of a system box (multiply by `scale`): the top of its frame, half its width, the height of the
 * cable, and the top-left corner of the frame for a small flat label. */
export const PROVIDER = { top: 2.8, midY: 0.75, half: 1.25 };
export const SERVICE = { top: 2.8, midY: 0.75, half: 1.25, ticketY: 2.0, ticketTop: 2.8 };

const BAR = 0.07;
const ROW_H = 0.36;

/** The box a system lives in: a floor plate and an upright frame behind the database. `bar` adds a solid window bar
 * on top (an in-house service). */
const Zone3D: React.FC<{ line: string; lit: boolean; bar?: boolean }> = ({ line, lit, bar }) => {
  const g = lit ? 0.7 : 0.14;
  return (
    <group>
      <RBox p={[0, 0.05, 0]} s={[2.5, 0.1, 1.3]} r={0.04} color="#2b3038" glow={0.04} />
      <RBox p={[0, 1.45, -0.52]} s={[2.5, 2.7, 0.04]} r={0.02} color="#3a414c" glow={0.03} opacity={0.38} />
      <RBox p={[-1.25, 1.45, -0.5]} s={[BAR, 2.7, BAR]} r={0.02} color={line} glow={g} />
      <RBox p={[1.25, 1.45, -0.5]} s={[BAR, 2.7, BAR]} r={0.02} color={line} glow={g} />
      <RBox p={[0, 2.8, -0.5]} s={[2.5 + BAR, BAR, BAR]} r={0.02} color={line} glow={g} />
      <RBox p={[0, 0.1, -0.5]} s={[2.5 + BAR, BAR, BAR]} r={0.02} color={line} glow={g} />
      {bar ? <RBox p={[0, 2.62, -0.5]} s={[2.5, 0.3, 0.06]} r={0.02} color={line} glow={g * 0.6} opacity={0.55} /> : null}
    </group>
  );
};

/** One row of a database: a disc. `i` is its place from the bottom; `drop` (0..1) lowers it into place. */
const Row3D: React.FC<{ i: number; color: string; glow?: number; drop?: number; opacity?: number }> = ({ i, color, glow = 0.08, drop = 1, opacity = 1 }) => (
  <mesh position={[0, 0.1 + ROW_H * (i + 0.5) + (1 - drop) * 0.9, 0]}>
    <cylinderGeometry args={[0.72, 0.72, ROW_H * 0.86, 56]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.45} metalness={0.1} transparent={opacity < 1} opacity={opacity} />
  </mesh>
);

/** The payment provider in 3D: a box in another cloud with the transactions database inside. The bank card flies in
 * from the left as `card` goes 0..1; when `paid`, the charge is a new green row on the database. */
export const Provider3D: React.FC<{ x: number; z?: number; scale?: number; paid?: boolean; card?: number; showCard?: boolean }> = ({ x, z = 0, scale = 1, paid, card = 1, showCard = true }) => (
  <group position={[x, 0, z]} scale={scale}>
    <Zone3D line={paid ? GREEN : "#8d939c"} lit={!!paid} />
    <Row3D i={0} color="#59616d" />
    <Row3D i={1} color="#59616d" />
    <Row3D i={2} color="#6b7480" />
    {paid ? <Row3D i={3} color={GREEN} glow={0.75} /> : null}
    {showCard && !paid ? (
      <group position={[-3.2 + 3.2 * card, 1.75, 0.2]} scale={1 - 0.35 * card}>
        <RBox p={[0, 0, 0]} s={[1.3, 0.84, 0.05]} r={0.02} color="#e8e4dc" glow={0.18} />
        <RBox p={[0, 0.17, 0.03]} s={[1.3, 0.16, 0.02]} r={0.005} color="#3a414c" glow={0} />
        <RBox p={[-0.36, -0.17, 0.03]} s={[0.3, 0.19, 0.02]} r={0.01} color="#8d939c" glow={0.04} />
      </group>
    ) : null}
  </group>
);

/** The order service in 3D: an in-house service box with the orders database inside. `tickets` are how far each new
 * order row has dropped into place (0..1); the second one is the duplicate (red). `ghost` shows the empty place of
 * the order that was never made. */
export const Service3D: React.FC<{ x: number; z?: number; scale?: number; state?: Lamp; tickets?: number[]; ghost?: boolean }> = ({ x, z = 0, scale = 1, state = "idle", tickets = [], ghost }) => {
  const lit = state === "ok" || state === "bad";
  return (
    <group position={[x, 0, z]} scale={scale}>
      <Zone3D line={lit ? lampColor(state) : "#8d939c"} lit={lit} bar />
      <Row3D i={0} color="#59616d" />
      <Row3D i={1} color="#59616d" />
      {ghost ? <Row3D i={2} color={RED} glow={0.5} opacity={0.24} /> : null}
      {tickets.map((t, i) => (t > 0.01 ? <Row3D key={i} i={2 + i} color={i > 0 ? RED : PAPER} glow={i > 0 ? 0.4 : 0.16} drop={t} opacity={Math.min(1, t * 2.5)} /> : null))}
    </group>
  );
};

/** The connection in 3D: a cable along x at height `y`. It grows from x1 as `draw` goes 0..1; a message (a glowing
 * bead) sits at `bead` (0..1 of the way); `broken` opens a gap in the middle and turns the ends red. */
export const Cable3D: React.FC<{ x1: number; x2: number; y?: number; z?: number; draw?: number; bead?: number; broken?: boolean; color?: string }> = ({ x1, x2, y = 0.14, z = 0.3, draw = 1, bead, broken, color = LIGHT }) => {
  const len = (x2 - x1) * draw;
  if (Math.abs(len) < 0.02) return null;
  const col = broken ? RED : color;
  const seg = (a: number, b: number, key: string) => (
    <mesh key={key} position={[(a + b) / 2, y, z]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.07, 0.07, Math.abs(b - a), 20]} />
      <meshStandardMaterial color={col} emissive={col} emissiveIntensity={broken ? 0.5 : 0.25} roughness={0.4} />
    </mesh>
  );
  const end = x1 + len;
  const mid = (x1 + x2) / 2;
  const gap = Math.min(0.34, Math.abs(x2 - x1) * 0.14);
  return (
    <group>
      {broken && Math.abs(end - x1) > Math.abs(mid - x1) + gap ? [seg(x1, mid - gap, "a"), seg(mid + gap, end, "b")] : seg(x1, broken ? Math.min(end, mid - gap) : end, "a")}
      {bead !== undefined && bead > 0 && bead < 1 ? (
        <mesh position={[x1 + (x2 - x1) * bead, y, z]}>
          <sphereGeometry args={[0.2, 24, 16]} />
          <meshStandardMaterial color={broken ? RED : "#f2efe9"} emissive={broken ? RED : "#f2efe9"} emissiveIntensity={0.9} />
        </mesh>
      ) : null}
    </group>
  );
};
