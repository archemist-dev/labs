// The drawn systems of the Saga long video, each in 2D (SVG, for the lanes and the step rows) and in 3D (for the hook
// and the two-systems scene), so a system looks the same wherever it stands:
//   payment provider = a solid service tile with a bank card on its face (the way architecture diagrams draw a
//                      service); its frame and a check badge turn green when the money is taken
//   order service    = the same tile with an order receipt on its face; the order ticket appears above it, and its
//                      frame turns red when the order fails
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
const tileLine = (s: Lamp) => (s === "ok" || s === "bad" ? lampColor(s) : s === "dead" ? GRAY : LIGHT);

/** The payment provider: a service tile with a bank card on it. `state` colours the frame and the badge. */
export const ProviderIcon: React.FC<{ size?: number; state?: Lamp; style?: React.CSSProperties }> = ({ size = 220, state = "idle", style }) => {
  const c = lampColor(state);
  const lit = state === "ok" || state === "bad";
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      <rect x={10} y={10} width={100} height={100} rx={22} fill={BODY} stroke={tileLine(state)} strokeWidth={STROKE + 0.6} />
      {/* the bank card */}
      <rect x={27} y={39} width={66} height={43} rx={6} fill={INK} />
      <rect x={27} y={49} width={66} height={9} fill={BODY} />
      <rect x={34} y={66} width={15} height={9} rx={2} fill="#8d939c" />
      <rect x={56} y={69} width={28} height={4} rx={2} fill="#8d939c" />
      {/* the status badge */}
      {lit ? <circle cx={98} cy={98} r={15} fill={c} stroke={GLASS} strokeWidth={3} /> : null}
      {state === "ok" ? <path d="M90.5 98 L96 103.5 L106 92" fill="none" stroke="#12251a" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {state === "bad" ? <path d="M92 92 L104 104 M104 92 L92 104" fill="none" stroke="#2a1214" strokeWidth={4} strokeLinecap="round" /> : null}
    </svg>
  );
};

const RECEIPT = (x: number, y: number, w: number, h: number) => {
  const k = w / 6;
  let d = `M${x} ${y + 3} Q${x} ${y} ${x + 3} ${y} H${x + w - 3} Q${x + w} ${y} ${x + w} ${y + 3} V${y + h}`;
  for (let i = 0; i < 6; i++) d += ` L${(x + w - k * (i + 0.5)).toFixed(2)} ${y + h - (i % 2 ? 0 : 5)} L${(x + w - k * (i + 1)).toFixed(2)} ${y + h}`;
  return d + " Z";
};

/** The order service: a service tile with an order receipt on it. `print` (0..1) brings the order ticket up above
 * it; `dup` (0..1) a second, red one; `ghost` marks the place of the order that was never made. */
export const ServiceIcon: React.FC<{ size?: number; state?: Lamp; print?: number; dup?: number; ghost?: boolean; style?: React.CSSProperties }> = ({ size = 220, state = "idle", print = 0, dup = 0, ghost, style }) => {
  const ticket = (x: number, w: number, p: number, fill: string, ink: string) =>
    p > 0.02 ? (
      <g opacity={p} transform={`translate(0 ${(1 - p) * 12})`}>
        <rect x={x} y={0} width={w} height={32} rx={3.5} fill={fill} />
        <rect x={x + 5} y={7} width={w - 10} height={3.4} rx={1.7} fill={ink} />
        <rect x={x + 5} y={15} width={(w - 10) * 0.6} height={3.4} rx={1.7} fill={ink} />
        <rect x={x + 5} y={23} width={(w - 10) * 0.8} height={3.4} rx={1.7} fill={ink} />
      </g>
    ) : null;
  const two = dup > 0.02;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      {ghost ? <rect x={39} y={0} width={42} height={32} rx={3.5} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="5 4" /> : null}
      {ticket(two ? 18 : 39, two ? 40 : 42, print, PAPER, "#8a8f98")}
      {ticket(62, 40, dup, "#f0b9bb", RED)}
      <rect x={22} y={40} width={76} height={76} rx={17} fill={BODY} stroke={tileLine(state)} strokeWidth={STROKE + 0.4} />
      {/* the order receipt */}
      <path d={RECEIPT(42, 52, 36, 52)} fill={state === "dead" ? "#8d939c" : INK} />
      <rect x={48} y={61} width={24} height={4} rx={2} fill="#6f757e" />
      <rect x={48} y={70} width={16} height={4} rx={2} fill="#6f757e" />
      <rect x={48} y={79} width={20} height={4} rx={2} fill="#6f757e" />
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

/** World heights on the provider tile, for flat labels and the cable (multiply by `scale`). */
export const PROVIDER = { top: 2.2, midY: 1.08, half: 1.06 };

const TILE = "#3a414c";
const FACE = "#262b32";
const INK3 = "#e8e4dc";

/** The body both systems share: a solid tile that stands on the floor, a frame in the state colour behind it and a
 * darker face plate for the glyph. */
const Tile3D: React.FC<{ line: string; lit: boolean }> = ({ line, lit }) => (
  <group>
    <RBox p={[0, 1.08, -0.08]} s={[2.16, 2.16, 0.44]} r={0.3} color={line} glow={lit ? 0.7 : 0.12} rough={0.4} />
    <RBox p={[0, 1.08, 0]} s={[2.0, 2.0, 0.56]} r={0.26} color={TILE} glow={0.08} />
    <RBox p={[0, 1.08, 0.27]} s={[1.72, 1.72, 0.04]} r={0.02} color={FACE} glow={0.02} rough={0.7} />
  </group>
);

/** The payment provider in 3D: a service tile with the bank card on its face. The card flies in from the left and
 * lands on the face as `card` goes 0..1; the frame turns green and a check badge appears when `paid`. */
export const Provider3D: React.FC<{ x: number; z?: number; scale?: number; paid?: boolean; card?: number; showCard?: boolean }> = ({ x, z = 0, scale = 1, paid, card = 1, showCard = true }) => (
  <group position={[x, 0, z]} scale={scale}>
    <Tile3D line={paid ? GREEN : "#8d939c"} lit={!!paid} />
    {/* the place of the card on the face */}
    <RBox p={[0, 1.08, 0.3]} s={[1.3, 0.84, 0.02]} r={0.01} color="#3a414c" glow={0.02} />
    {showCard ? (
      <group position={[-3.0 + 3.0 * card, 1.08, 0.34]}>
        <RBox p={[0, 0, 0]} s={[1.3, 0.84, 0.05]} r={0.02} color={INK3} glow={0.18} />
        <RBox p={[0, 0.17, 0.03]} s={[1.3, 0.16, 0.02]} r={0.005} color="#3a414c" glow={0} />
        <RBox p={[-0.36, -0.17, 0.03]} s={[0.3, 0.19, 0.02]} r={0.01} color="#8d939c" glow={0.04} />
        <RBox p={[0.24, -0.17, 0.03]} s={[0.5, 0.07, 0.02]} r={0.01} color="#8d939c" glow={0.04} />
      </group>
    ) : null}
    {paid ? (
      <group position={[0.92, 0.42, 0.36]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.33, 0.33, 0.08, 40]} />
          <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={0.9} roughness={0.3} />
        </mesh>
        <group position={[0, 0, 0.06]}>
          <mesh position={[-0.11, -0.05, 0]} rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.18, 0.07, 0.02]} />
            <meshBasicMaterial color="#12251a" />
          </mesh>
          <mesh position={[0.05, 0.01, 0]} rotation={[0, 0, Math.PI / 3.6]}>
            <boxGeometry args={[0.34, 0.07, 0.02]} />
            <meshBasicMaterial color="#12251a" />
          </mesh>
        </group>
      </group>
    ) : null}
  </group>
);

/** World heights on the order service (multiply by `scale`): its top, its middle, and the order ticket above it. */
export const SERVICE = { top: 2.2, midY: 1.08, half: 1.06, ticketY: 2.78, ticketTop: 3.16 };

/** The order service in 3D: the same tile with an order receipt on its face. `tickets` are how far each order ticket
 * has come up (0..1), left to right; the second one is the duplicate (red). `ghost` shows the place of the order that
 * was never made. */
export const Service3D: React.FC<{ x: number; z?: number; scale?: number; state?: Lamp; tickets?: number[]; ghost?: boolean }> = ({ x, z = 0, scale = 1, state = "idle", tickets = [], ghost }) => {
  const lit = state === "ok" || state === "bad";
  const n = tickets.filter((t) => t > 0.01).length;
  const w = n > 1 ? 0.86 : 1.0;
  return (
    <group position={[x, 0, z]} scale={scale}>
      {tickets.map((t, i) => {
        if (t <= 0.01) return null;
        const px = n > 1 ? -0.5 + i * 1.0 : 0;
        const dup = i > 0;
        const o = Math.min(1, t * 2.5);
        return (
          <group key={i} position={[px, 2.1 + 0.68 * t, 0]}>
            <RBox p={[0, 0, 0]} s={[w, 0.76, 0.05]} r={0.02} color={dup ? RED : PAPER} glow={dup ? 0.35 : 0.12} opacity={o} />
            <RBox p={[0, 0.17, 0.03]} s={[w * 0.7, 0.075, 0.02]} r={0.01} color={dup ? "#5a1c1f" : "#8a8f98"} glow={0} opacity={o} />
            <RBox p={[-w * 0.12, -0.05, 0.03]} s={[w * 0.46, 0.075, 0.02]} r={0.01} color={dup ? "#5a1c1f" : "#8a8f98"} glow={0} opacity={o} />
          </group>
        );
      })}
      {ghost ? <RBox p={[0, 2.78, 0]} s={[1.0, 0.76, 0.05]} r={0.02} color={RED} glow={0.5} opacity={0.22} /> : null}
      <Tile3D line={lit ? lampColor(state) : "#8d939c"} lit={lit} />
      {/* the order receipt */}
      <RBox p={[0, 1.08, 0.31]} s={[0.92, 1.26, 0.04]} r={0.02} color={INK3} glow={0.16} />
      <RBox p={[0, 1.42, 0.34]} s={[0.62, 0.09, 0.02]} r={0.01} color="#6f757e" glow={0} />
      <RBox p={[-0.1, 1.19, 0.34]} s={[0.42, 0.09, 0.02]} r={0.01} color="#6f757e" glow={0} />
      <RBox p={[-0.05, 0.96, 0.34]} s={[0.52, 0.09, 0.02]} r={0.01} color="#6f757e" glow={0} />
      <RBox p={[0.16, 0.7, 0.34]} s={[0.3, 0.11, 0.02]} r={0.01} color="#3a414c" glow={0} />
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
