// The drawn systems of the Saga long video, each in 2D (SVG, for the lanes and the step rows) and in 3D (for the hook
// and the two-systems scene), so a system looks the same wherever it stands:
//   payment provider = a cloud (a system of another company, reached over the network) with the bank card on it and
//                      a status badge that turns green when the money is taken
//   order service    = a service hexagon (your own service) with an order list on its face; the order ticket appears
//                      above it, and its place stays empty and red when the order fails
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

const CLOUD = (fill: string, stroke?: string) => {
  const s = stroke ? { stroke, strokeWidth: STROKE * 2 } : {};
  return (
    <g>
      <rect x={12} y={62} width={96} height={40} rx={20} fill={fill} {...s} />
      <circle cx={42} cy={60} r={22} fill={fill} {...s} />
      <circle cx={70} cy={50} r={28} fill={fill} {...s} />
      <circle cx={92} cy={70} r={17} fill={fill} {...s} />
    </g>
  );
};

/** The payment provider: a cloud with the bank card on it. `state` colours the outline and the badge. */
export const ProviderIcon: React.FC<{ size?: number; state?: Lamp; style?: React.CSSProperties }> = ({ size = 220, state = "idle", style }) => {
  const c = lampColor(state);
  const lit = state === "ok" || state === "bad";
  const line = lit ? c : state === "dead" ? GRAY : LIGHT;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      {CLOUD(line, line)}
      {CLOUD(BODY)}
      {/* the bank card */}
      <rect x={34} y={56} width={46} height={30} rx={4.5} fill="#c9ced6" />
      <rect x={34} y={63} width={46} height={6} fill="#6f757e" />
      <rect x={40} y={75} width={11} height={6} rx={1.5} fill="#8d939c" />
      {/* the status badge */}
      <circle cx={92} cy={92} r={13} fill={lit ? c : BODY_HI} stroke={GLASS} strokeWidth={2.4} />
      {state === "ok" ? <path d="M85.5 92 L90.5 97 L99 86.5" fill="none" stroke="#12251a" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {state === "bad" ? <path d="M87 87 L97 97 M97 87 L87 97" fill="none" stroke="#2a1214" strokeWidth={3.6} strokeLinecap="round" /> : null}
    </svg>
  );
};

const HEX = "60,46 90.3,63.5 90.3,98.5 60,116 29.7,98.5 29.7,63.5";

/** The order service: a service hexagon. `print` (0..1) brings the order ticket up above it; `dup` (0..1) a second,
 * red one; `ghost` marks the place of the order that was never made. */
export const ServiceIcon: React.FC<{ size?: number; state?: Lamp; print?: number; dup?: number; ghost?: boolean; style?: React.CSSProperties }> = ({ size = 220, state = "idle", print = 0, dup = 0, ghost, style }) => {
  const c = lampColor(state);
  const lit = state === "ok" || state === "bad";
  const ticket = (x: number, w: number, p: number, fill: string, ink: string) =>
    p > 0.02 ? (
      <g opacity={p} transform={`translate(0 ${(1 - p) * 12})`}>
        <rect x={x} y={2} width={w} height={36} rx={3.5} fill={fill} />
        <rect x={x + 5} y={10} width={w - 10} height={3.4} rx={1.7} fill={ink} />
        <rect x={x + 5} y={19} width={(w - 10) * 0.6} height={3.4} rx={1.7} fill={ink} />
        <rect x={x + 5} y={28} width={(w - 10) * 0.8} height={3.4} rx={1.7} fill={ink} />
      </g>
    ) : null;
  const two = dup > 0.02;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ flexShrink: 0, overflow: "visible", ...style }}>
      {ghost ? <rect x={38} y={2} width={44} height={36} rx={3.5} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="5 4" /> : null}
      {ticket(two ? 18 : 38, two ? 40 : 44, print, PAPER, "#8a8f98")}
      {ticket(62, 40, dup, "#f0b9bb", RED)}
      <polygon points={HEX} fill={BODY} stroke={lit ? c : state === "dead" ? GRAY : LIGHT} strokeWidth={STROKE} strokeLinejoin="round" />
      <rect x={43} y={66} width={34} height={4.4} rx={2.2} fill={BODY_HI} />
      <rect x={43} y={76} width={24} height={4.4} rx={2.2} fill={BODY_HI} />
      <rect x={43} y={86} width={29} height={4.4} rx={2.2} fill={BODY_HI} />
      <circle cx={60} cy={102} r={5} fill={c} />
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

/** World heights on the cloud of the provider, for flat labels and the cable (multiply by `scale`). */
export const PROVIDER = { top: 2.75, midY: 1.5, half: 1.45 };

const Ball: React.FC<{ p: [number, number, number]; r: number; color: string; glow: number }> = ({ p, r, color, glow }) => (
  <mesh position={p} scale={[1, 1, 0.72]}>
    <sphereGeometry args={[r, 40, 28]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.55} metalness={0.05} />
  </mesh>
);

const Shadow: React.FC<{ r: number }> = ({ r }) => (
  <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <circleGeometry args={[r, 40]} />
    <meshBasicMaterial color="#000000" transparent opacity={0.32} />
  </mesh>
);

/** The payment provider in 3D: a cloud that hangs above the floor. The bank card flies in from the left and docks on
 * its front as `card` goes 0..1; the badge turns green, with a check, when `paid`. */
export const Provider3D: React.FC<{ x: number; z?: number; scale?: number; paid?: boolean; card?: number; showCard?: boolean }> = ({ x, z = 0, scale = 1, paid, card = 1, showCard = true }) => {
  const body = "#59616d";
  const badge = paid ? GREEN : "#2b3038";
  return (
    <group position={[x, 0, z]} scale={scale}>
      <Shadow r={1.25} />
      <Ball p={[-0.78, 1.42, 0]} r={0.64} color={body} glow={0.09} />
      <Ball p={[-0.05, 1.85, 0]} r={0.88} color={body} glow={0.09} />
      <Ball p={[0.8, 1.5, 0]} r={0.66} color={body} glow={0.09} />
      <Ball p={[-0.2, 1.22, 0.05]} r={0.6} color={body} glow={0.09} />
      <Ball p={[0.38, 1.2, 0.05]} r={0.6} color={body} glow={0.09} />
      {showCard ? (
        <group position={[-3.1 + 3.0 * card, 1.62, 0.74]}>
          <RBox p={[0, 0, 0]} s={[1.12, 0.72, 0.05]} r={0.02} color="#c9ced6" glow={0.16} />
          <RBox p={[0, 0.14, 0.03]} s={[1.12, 0.13, 0.02]} r={0.005} color="#6f757e" glow={0.02} />
          <RBox p={[-0.3, -0.14, 0.03]} s={[0.26, 0.17, 0.02]} r={0.01} color="#8d939c" glow={0.05} />
        </group>
      ) : null}
      {/* the status badge */}
      <group position={[0.92, 0.98, 0.72]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.31, 0.31, 0.08, 40]} />
          <meshStandardMaterial color={badge} emissive={badge} emissiveIntensity={paid ? 0.9 : 0.03} roughness={0.3} />
        </mesh>
        {paid ? (
          <group position={[0, 0, 0.06]}>
            <mesh position={[-0.1, -0.05, 0]} rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[0.17, 0.065, 0.02]} />
              <meshBasicMaterial color="#12251a" />
            </mesh>
            <mesh position={[0.05, 0.01, 0]} rotation={[0, 0, Math.PI / 3.6]}>
              <boxGeometry args={[0.32, 0.065, 0.02]} />
              <meshBasicMaterial color="#12251a" />
            </mesh>
          </group>
        ) : null}
      </group>
    </group>
  );
};

/** World heights on the order service (multiply by `scale`): its top, its middle, and the order ticket above it. */
export const SERVICE = { top: 2.42, midY: 1.5, half: 0.82, ticketY: 2.98, ticketTop: 3.36 };

/** The order service in 3D: a service hexagon that hangs above the floor, with an order list on its face. `tickets`
 * are how far each order ticket has come up (0..1), left to right; the second one is the duplicate (red). `ghost`
 * shows the place of the order that was never made. */
export const Service3D: React.FC<{ x: number; z?: number; scale?: number; state?: Lamp; tickets?: number[]; ghost?: boolean }> = ({ x, z = 0, scale = 1, state = "idle", tickets = [], ghost }) => {
  const c = lampColor(state);
  const lit = state === "ok" || state === "bad";
  const n = tickets.filter((t) => t > 0.01).length;
  const w = n > 1 ? 0.8 : 1.0;
  return (
    <group position={[x, 0, z]} scale={scale}>
      <Shadow r={0.95} />
      {tickets.map((t, i) => {
        if (t <= 0.01) return null;
        const px = n > 1 ? -0.46 + i * 0.92 : 0;
        const dup = i > 0;
        const o = Math.min(1, t * 2.5);
        return (
          <group key={i} position={[px, 2.2 + 0.78 * t, 0]}>
            <RBox p={[0, 0, 0]} s={[w, 0.76, 0.05]} r={0.02} color={dup ? RED : PAPER} glow={dup ? 0.35 : 0.12} opacity={o} />
            <RBox p={[0, 0.17, 0.03]} s={[w * 0.7, 0.075, 0.02]} r={0.01} color={dup ? "#5a1c1f" : "#8a8f98"} glow={0} opacity={o} />
            <RBox p={[-w * 0.12, -0.05, 0.03]} s={[w * 0.46, 0.075, 0.02]} r={0.01} color={dup ? "#5a1c1f" : "#8a8f98"} glow={0} opacity={o} />
          </group>
        );
      })}
      {ghost ? <RBox p={[0, 2.98, 0]} s={[1.0, 0.76, 0.05]} r={0.02} color={RED} glow={0.5} opacity={0.2} /> : null}
      {/* the hexagon: a rim in the state colour, the body in front of it */}
      <mesh position={[0, 1.5, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.0, 1.0, 0.5, 6]} />
        <meshStandardMaterial color={lit ? c : "#8d939c"} emissive={lit ? c : "#8d939c"} emissiveIntensity={lit ? 0.6 : 0.1} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.5, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.92, 0.92, 0.56, 6]} />
        <meshStandardMaterial color="#59616d" emissive="#59616d" emissiveIntensity={0.08} roughness={0.5} metalness={0.1} />
      </mesh>
      <RBox p={[0, 1.82, 0.33]} s={[0.78, 0.09, 0.03]} r={0.01} color="#2b3038" glow={0} />
      <RBox p={[-0.12, 1.6, 0.33]} s={[0.54, 0.09, 0.03]} r={0.01} color="#2b3038" glow={0} />
      <RBox p={[-0.06, 1.38, 0.33]} s={[0.66, 0.09, 0.03]} r={0.01} color="#2b3038" glow={0} />
      <mesh position={[0, 1.02, 0.34]}>
        <sphereGeometry args={[0.12, 24, 16]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={lit ? 0.95 : 0.05} roughness={0.3} />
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
