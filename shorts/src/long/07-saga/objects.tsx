// The drawn systems of the Saga long video, each in 2D (SVG, for the lanes and the step rows) and in 3D (for the hook
// and the two-systems scene), so a system looks the same wherever it stands:
//   payment provider = a card terminal (screen, keypad, the card in its slot; the screen turns green when it is paid)
//   order service    = a ticket printer (an order ticket comes out of it; nothing comes out when the order fails)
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

/** The payment provider: a card terminal. `state` lights the screen; `card` (0..1) slides the card into the slot. */
export const TerminalIcon: React.FC<{ size?: number; state?: Lamp; card?: number; style?: React.CSSProperties }> = ({ size = 220, state = "idle", card = 1, style }) => {
  const c = lampColor(state);
  const lit = state === "ok" || state === "bad";
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      {/* the card, half inside the slot under the keypad */}
      <g transform={`translate(0 ${(1 - card) * 26})`} opacity={card > 0.02 ? 1 : 0}>
        <rect x={40} y={92} width={40} height={27} rx={4} fill="#c9ced6" />
        <rect x={45} y={105} width={10} height={7} rx={1.5} fill="#8d939c" />
      </g>
      <rect x={24} y={3} width={72} height={100} rx={11} fill={BODY} stroke={state === "dead" ? GRAY : LIGHT} strokeWidth={STROKE} />
      <rect x={33} y={12} width={54} height={34} rx={5} fill={lit ? c : GLASS} opacity={lit ? 0.95 : 1} stroke={lit ? c : GRAY} strokeWidth={1.6} />
      {state === "ok" ? <path d="M49 29 L57 37 L72 21" fill="none" stroke="#12251a" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {state === "bad" ? <path d="M51 21 L69 37 M69 21 L51 37" fill="none" stroke="#2a1214" strokeWidth={5} strokeLinecap="round" /> : null}
      {[0, 1, 2].map((r) => [0, 1, 2].map((k) => <rect key={`${r}${k}`} x={36 + k * 17} y={54 + r * 13} width={12} height={8} rx={2.5} fill={BODY_HI} />))}
      <rect x={36} y={95} width={48} height={3.2} rx={1.6} fill={GLASS} />
    </svg>
  );
};

/** The order service: a ticket printer. `print` (0..1) pushes the order ticket out; `dup` (0..1) a second, red one. */
export const PrinterIcon: React.FC<{ size?: number; state?: Lamp; print?: number; dup?: number; ghost?: boolean; style?: React.CSSProperties }> = ({ size = 220, state = "idle", print = 0, dup = 0, ghost, style }) => {
  const c = lampColor(state);
  const paper = (x: number, w: number, p: number, fill: string, ink: string) => {
    const h = 46 * p;
    return p > 0.02 ? (
      <g>
        <rect x={x} y={56 - h} width={w} height={h + 4} rx={2.5} fill={fill} />
        {h > 16 ? <rect x={x + 5} y={56 - h + 8} width={w - 10} height={3.4} rx={1.7} fill={ink} /> : null}
        {h > 28 ? <rect x={x + 5} y={56 - h + 17} width={(w - 10) * 0.6} height={3.4} rx={1.7} fill={ink} /> : null}
      </g>
    ) : null;
  };
  const two = dup > 0.02;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      {ghost ? <rect x={36} y={10} width={48} height={48} rx={3} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="5 4" /> : null}
      {paper(two ? 22 : 36, two ? 34 : 48, print, PAPER, "#8a8f98")}
      {paper(64, 34, dup, "#f0b9bb", RED)}
      <rect x={8} y={54} width={104} height={60} rx={11} fill={BODY} stroke={state === "dead" ? GRAY : LIGHT} strokeWidth={STROKE} />
      <rect x={18} y={58} width={84} height={4} rx={2} fill={GLASS} />
      <rect x={20} y={76} width={46} height={4} rx={2} fill={BODY_HI} />
      <rect x={20} y={88} width={34} height={4} rx={2} fill={BODY_HI} />
      <circle cx={94} cy={94} r={7} fill={c} />
      {state === "ok" || state === "bad" ? <circle cx={94} cy={94} r={11} fill="none" stroke={c} strokeWidth={1.4} opacity={0.5} /> : null}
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

/** World height of the terminal's screen centre and its top, for flat labels (multiply by `scale`). */
export const TERMINAL = { screenY: 2.42, top: 3.15, slotY: 1.2 };

/** The payment provider in 3D: a card terminal on a short stand, leaning back a little. The card (drawn facing the
 * camera) slides into the slot on its left side as `card` goes 0..1; the screen turns green when `paid`. */
export const Terminal3D: React.FC<{ x: number; z?: number; scale?: number; paid?: boolean; card?: number; showCard?: boolean }> = ({ x, z = 0, scale = 1, paid, card = 1, showCard = true }) => (
  <group position={[x, 0, z]} scale={scale}>
    <RBox p={[0, 0.2, 0]} s={[1.5, 0.4, 1.1]} r={0.1} color="#3a404a" glow={0.05} />
    <RBox p={[0, 0.55, -0.1]} s={[0.5, 0.5, 0.4]} r={0.08} color="#2b3038" glow={0.04} />
    <group position={[0, 1.9, 0]} rotation={[-0.14, 0, 0]}>
      <RBox p={[0, 0, 0]} s={[1.75, 2.5, 0.42]} r={0.16} color="#59616d" glow={0.08} />
      {/* screen */}
      <RBox p={[0, 0.58, 0.2]} s={[1.4, 0.95, 0.06]} r={0.03} color={paid ? GREEN : "#14171b"} glow={paid ? 0.85 : 0.02} rough={0.25} />
      {/* keypad */}
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((k) => <RBox key={`${r}${k}`} p={[-0.45 + k * 0.45, -0.22 - r * 0.33, 0.22]} s={[0.32, 0.2, 0.06]} r={0.03} color="#2b3038" glow={0.03} />),
      )}
      {/* the slot on the left side, and the card */}
      <RBox p={[-0.86, -0.7, 0.02]} s={[0.06, 0.2, 0.3]} r={0.02} color="#14171b" glow={0} />
      {showCard ? (
        <group position={[-2.9 + 1.55 * card, -0.7, 0.03]}>
          <RBox p={[0, 0, 0]} s={[1.25, 0.8, 0.05]} r={0.02} color="#c9ced6" glow={0.14} />
          <RBox p={[-0.3, 0.12, 0.03]} s={[0.26, 0.2, 0.02]} r={0.01} color="#8d939c" glow={0.05} />
        </group>
      ) : null}
    </group>
  </group>
);

/** World heights on the printer (multiply by `scale`): the top of the body and the middle of a printed ticket. */
export const PRINTER = { top: 1.3, ticketY: 2.0, ticketTop: 2.65 };

/** The order service in 3D: a ticket printer. `tickets` are how far each order ticket is out (0..1), left to right;
 * the second one is the duplicate (red). `ghost` shows the place of the ticket that never came. */
export const Printer3D: React.FC<{ x: number; z?: number; scale?: number; state?: Lamp; tickets?: number[]; ghost?: boolean }> = ({ x, z = 0, scale = 1, state = "idle", tickets = [], ghost }) => {
  const c = lampColor(state);
  const n = tickets.filter((t) => t > 0.01).length;
  const w = n > 1 ? 0.92 : 1.3;
  return (
    <group position={[x, 0, z]} scale={scale}>
      {tickets.map((t, i) => {
        if (t <= 0.01) return null;
        const px = n > 1 ? -0.52 + i * 1.04 : 0;
        const dup = i > 0;
        return (
          <group key={i} position={[px, 0.62 + 1.38 * t, -0.15]}>
            <RBox p={[0, 0, 0]} s={[w, 1.3, 0.05]} r={0.02} color={dup ? RED : PAPER} glow={dup ? 0.35 : 0.12} />
            <RBox p={[0, 0.3, 0.03]} s={[w * 0.7, 0.09, 0.02]} r={0.01} color={dup ? "#5a1c1f" : "#8a8f98"} glow={0} />
            <RBox p={[-w * 0.12, 0.08, 0.03]} s={[w * 0.46, 0.09, 0.02]} r={0.01} color={dup ? "#5a1c1f" : "#8a8f98"} glow={0} />
          </group>
        );
      })}
      {ghost ? <RBox p={[0, 2.0, -0.15]} s={[1.3, 1.3, 0.05]} r={0.02} color={RED} glow={0.5} opacity={0.16} /> : null}
      <RBox p={[0, 0.65, 0]} s={[2.4, 1.3, 1.5]} r={0.14} color="#59616d" glow={0.08} />
      <RBox p={[0, 1.3, -0.15]} s={[1.9, 0.04, 0.16]} r={0.01} color="#14171b" glow={0} />
      <RBox p={[-0.45, 0.78, 0.76]} s={[1.1, 0.08, 0.03]} r={0.01} color="#2b3038" glow={0} />
      <RBox p={[-0.6, 0.52, 0.76]} s={[0.8, 0.08, 0.03]} r={0.01} color="#2b3038" glow={0} />
      <mesh position={[0.82, 0.62, 0.76]}>
        <sphereGeometry args={[0.14, 24, 16]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={state === "ok" || state === "bad" ? 0.95 : 0.05} roughness={0.3} />
      </mesh>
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
