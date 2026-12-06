// 3D covers for the Saga long video, 1920x1080 (studio CLAUDE.md, 2026-12-06: at least one 3D cover in the
// "Test & compare" set). Same headline words and numbers as the 2D covers in Thumb.tsx; the picture is the video's own
// 3D objects, held still, with their names on them. v2 (Javlon, 2026-12-06: "a bit too simple"): the bank card, name
// labels, status tags, the request's name, and the pattern names as pills with drawn icons. No product logo: the lab
// is a plain Python simulation, so no technology was tested (CLAUDE.md, Covers).
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, GRAY, GREEN, LIGHT, MONO, RED, SANS } from "../../theme";
import { BASKET, Cable3D, CloudMark, fmt, ORDER, ORDER2, proj, Provider3D, RBox, Service3D, Stage } from "./common";
import logs from "./logs.json";
import { TH, TW } from "./Thumb";

type V3 = [number, number, number];
export const Flask: React.FC = () => (
  <Img src={staticFile("long/archemist-logo-transparent-512.png")} style={{ position: "absolute", right: 70, bottom: 60, width: 150, height: 150, opacity: 0.9 }} />
);
// The text column sits on a left-to-right fade so the floor grid never runs under a letter.
export const Shade: React.FC<{ to: number }> = ({ to }) => (
  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: to, background: `linear-gradient(90deg, ${BG} 0%, ${BG} 78%, rgba(0,0,0,0) 100%)` }} />
);
// A soft pool of light on the floor under an object.
export const Pool: React.FC<{ x: number; y: number; w: number; color: string }> = ({ x, y, w, color }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.16, width: w, height: w * 0.32, borderRadius: "50%", background: `radial-gradient(closest-side, ${color}55, ${color}00)`, filter: "blur(6px)" }} />
);

// ---- drawn icons (no product logos) --------------------------------------------------------------------------------
export const Svg: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
export const RetryIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg size={size}>
    <path d="M20 12a8 8 0 1 1-2.6-5.9" />
    <path d="M20 3.5v5h-5" />
  </Svg>
);
export const KeyIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg size={size}>
    <circle cx="7.5" cy="14.5" r="4" />
    <path d="M10.5 11.5 20 2M16 6l3 3M13.5 8.5l2.5 2.5" />
  </Svg>
);
const SagaIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg size={size}>
    <path d="M3 8h17M16 4l4 4-4 4" />
    <path d="M21 16H4M8 12l-4 4 4 4" />
  </Svg>
);
export const Pill: React.FC<{ color?: string; children: React.ReactNode; size?: number }> = ({ color = LIGHT, children, size = 36 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 14, padding: `${size * 0.32}px ${size * 0.62}px`, borderRadius: size, border: `4px solid ${color}`, background: "#22262c", color, fontFamily: MONO, fontWeight: 800, fontSize: size, letterSpacing: 1, whiteSpace: "nowrap" }}>{children}</div>
);
// A tag centred on a screen point.
export const At: React.FC<{ p: { x: number; y: number }; dx?: number; dy?: number; children: React.ReactNode }> = ({ p, dx = 0, dy = 0, children }) => (
  <div style={{ position: "absolute", left: p.x + dx, top: p.y + dy, transform: "translate(-50%, -50%)", whiteSpace: "nowrap" }}>{children}</div>
);
export const Tag: React.FC<{ color: string; children: React.ReactNode; size?: number }> = ({ color, children, size = 46 }) => (
  <div style={{ padding: `${size * 0.22}px ${size * 0.5}px`, borderRadius: 14, background: color, color: "#15171a", fontFamily: MONO, fontWeight: 800, fontSize: size, boxShadow: "0 8px 26px rgba(0,0,0,.55)" }}>{children}</div>
);
export const Name: React.FC<{ color?: string; children: React.ReactNode }> = ({ color = FG, children }) => (
  <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 42, color, textShadow: "0 4px 14px rgba(0,0,0,.8)" }}>{children}</div>
);
// The bank card of the customer, standing tilted in front of the provider.
const Card3D: React.FC<{ p: V3; rot?: V3; scale?: number }> = ({ p, rot = [-0.25, 0.5, 0.12], scale = 1 }) => (
  <group position={p} rotation={rot} scale={scale}>
    <RBox p={[0, 0, 0]} s={[1.3, 0.84, 0.05]} r={0.02} color="#e8e4dc" glow={0.22} />
    <RBox p={[0, 0.17, 0.03]} s={[1.3, 0.16, 0.02]} r={0.005} color="#3a414c" glow={0} />
    <RBox p={[-0.36, -0.17, 0.03]} s={[0.3, 0.19, 0.02]} r={0.01} color="#8d939c" glow={0.04} />
  </group>
);

/** A in 3D: paid, and nothing arrived. */
export const Thumb3D: React.FC = () => {
  const pos: V3 = [-4.4, 4.2, 10.0];
  const look: V3 = [-1.2, 1.55, 0];
  const S = 1.05, PX = 0.55, SX = 4.25;
  const P = (pt: V3) => proj(pos, look, 38, pt, TW, TH);
  const corner = P([PX - 1.25 * S, 2.8 * S, -0.5 * S]);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={pos} look={look} fov={38} width={TW} height={TH}>
        <pointLight position={[2.6, 6, 6]} intensity={34} distance={22} color="#ffffff" />
        <pointLight position={[PX, 2.2, 2.2]} intensity={9} distance={7} color={GREEN} />
        <pointLight position={[SX, 2.2, 2.2]} intensity={9} distance={7} color={RED} />
        <Provider3D x={PX} scale={S} paid showCard={false} />
        <Card3D p={[PX - 1.75, 1.0, 1.5]} scale={0.95} />
        <Cable3D x1={PX + 1.38} x2={SX - 1.38} y={0.86} z={0.3} broken />
        <Service3D x={SX} scale={S} state="bad" ghost />
      </Stage>
      <Pool x={P([PX, 0, 0.4]).x} y={P([PX, 0, 0.4]).y} w={620} color={GREEN} />
      <Pool x={P([SX, 0, 0.4]).x} y={P([SX, 0, 0.4]).y} w={560} color={RED} />
      <Shade to={900} />
      {/* names and status, on the objects */}
      <div style={{ position: "absolute", left: corner.x - 20, top: corner.y - 62 }}>
        <CloudMark size={120} color={GREEN} />
      </div>
      <At p={P([PX + 0.25, 2.8 * S, -0.5 * S])} dy={-52}>
        <Tag color={GREEN}>charge ✓</Tag>
      </At>
      <At p={P([SX, 2.8 * S, -0.5 * S])} dy={-56}>
        <Tag color={RED}>no order ✕</Tag>
      </At>
      <At p={P([PX, 0, 0.75 * S])} dy={62}>
        <Name>payment provider</Name>
      </At>
      <At p={P([SX, 0, 0.75 * S])} dy={58}>
        <Name color={RED}>order service</Name>
      </At>
      {/* the pattern names */}
      <div style={{ position: "absolute", left: 905, top: 40, display: "flex", gap: 18, alignItems: "center" }}>
        <Pill>
          <RetryIcon />
          RETRY
        </Pill>
        <Pill>
          <KeyIcon />
          IDEMPOTENCY KEY
        </Pill>
        <Pill>
          <SagaIcon />
          SAGA
        </Pill>
      </div>
      <div style={{ position: "absolute", left: 96, top: 56, fontFamily: SANS, fontWeight: 800, fontSize: 230, color: GREEN, lineHeight: 1 }}>PAID</div>
      <div style={{ position: "absolute", left: 104, top: 292, fontFamily: MONO, fontWeight: 800, fontSize: 88, color: LIGHT }}>{BASKET}</div>
      <div style={{ position: "absolute", left: 96, top: 428, fontFamily: SANS, fontWeight: 800, fontSize: 150, color: RED, lineHeight: 1.0 }}>
        NOTHING
        <br />
        ARRIVED
      </div>
      <div style={{ position: "absolute", left: 104, top: 770, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
      <div style={{ position: "absolute", left: 100, top: 820, fontFamily: SANS, fontWeight: 800, fontSize: 124, color: FG }}>
        <span style={{ fontFamily: MONO }}>{logs.a_day}</span> a day
      </div>
      <Flask />
    </AbsoluteFill>
  );
};

const RETRY = logs.rows[1];

/** B in 3D: the plain retry; the orders database holds the same order as two rows. */
export const ThumbStakes3D: React.FC = () => {
  const pos: V3 = [-3.4, 4.5, 9.4];
  const look: V3 = [-1.0, 1.75, 0];
  const S = 1.4, SX = 2.35;
  const CY = (0.1 + 0.36 * 2.5) * S;
  const X1 = SX - 4.6, X2 = SX - 1.25 * S - 0.06;
  const P = (pt: V3) => proj(pos, look, 38, pt, TW, TH);
  const rowY = (i: number) => (0.1 + 0.36 * (i + 0.5)) * S;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={pos} look={look} fov={38} width={TW} height={TH}>
        <pointLight position={[3.2, 6, 6]} intensity={32} distance={22} color="#ffffff" />
        <pointLight position={[SX, 2.4, 2.6]} intensity={10} distance={7} color={RED} />
        <Service3D x={SX} scale={S} state="bad" tickets={[1, 1]} />
        {/* the request, sent twice: two messages on the way in */}
        <Cable3D x1={X1} x2={X2} y={CY} z={0.6} color={GRAY} />
        {[0.42, 0.74].map((t, i) => (
          <mesh key={i} position={[X1 + (X2 - X1) * t, CY, 0.6]}>
            <sphereGeometry args={[0.24, 28, 18]} />
            <meshStandardMaterial color={i ? "#f2efe9" : RED} emissive={i ? "#f2efe9" : RED} emissiveIntensity={0.9} />
          </mesh>
        ))}
      </Stage>
      <Pool x={P([SX, 0, 0.5]).x} y={P([SX, 0, 0.5]).y} w={760} color={RED} />
      <Shade to={960} />
      <At p={P([SX + 0.72 * S, rowY(2), 0.3])} dx={158}>
        <Tag color="#f2efe9" size={36}>
          {ORDER} {BASKET}
        </Tag>
      </At>
      <At p={P([SX + 0.72 * S, rowY(3), 0.3])} dx={158} dy={-10}>
        <Tag color={RED} size={36}>
          {ORDER2} {BASKET}
        </Tag>
      </At>
      <At p={P([SX, 0, 0.75 * S])} dy={64}>
        <Name color={RED}>order service</Name>
      </At>
      <At p={P([X1 + (X2 - X1) * 0.36, CY, 0.6])} dx={52} dy={64}>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 32, color: LIGHT, textShadow: "0 4px 14px rgba(0,0,0,.9)" }}>POST /orders ×2</div>
      </At>
      <div style={{ position: "absolute", left: 1010, top: 44, display: "flex", gap: 18, alignItems: "center" }}>
        <Pill color={RED}>
          <RetryIcon />
          RETRY
        </Pill>
        <Pill>
          <KeyIcon />
          NO IDEMPOTENCY KEY
        </Pill>
      </div>
      <div style={{ position: "absolute", left: 92, top: 60, fontFamily: SANS, fontWeight: 800, fontSize: 270, color: RED, lineHeight: 0.98 }}>
        SENT
        <br />
        TWICE
      </div>
      <div style={{ position: "absolute", left: 104, top: 640, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
      <div style={{ position: "absolute", left: 96, top: 690, fontFamily: MONO, fontWeight: 800, fontSize: 170, color: FG, lineHeight: 1 }}>£{fmt(RETRY.dup_pounds)}</div>
      <div style={{ position: "absolute", left: 104, top: 890, fontFamily: SANS, fontWeight: 700, fontSize: 84, color: LIGHT }}>of food, in a year</div>
      <Flask />
    </AbsoluteFill>
  );
};

export const ClockIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  </Svg>
);
// The checkout app that makes the call: a window standing on a plate, three dots in its title bar.
const App3D: React.FC<{ x: number; scale?: number }> = ({ x, scale = 1 }) => (
  <group position={[x, 0, 0]} scale={scale}>
    <RBox p={[0, 0.05, 0]} s={[2.5, 0.1, 1.3]} r={0.04} color="#2b3038" glow={0.04} />
    <RBox p={[0, 1.3, -0.1]} s={[2.2, 2.2, 0.22]} r={0.08} color="#3a414c" glow={0.06} />
    <RBox p={[0, 2.22, 0.02]} s={[2.2, 0.36, 0.06]} r={0.03} color="#8d939c" glow={0.12} />
    {[0, 1, 2].map((k) => (
      <mesh key={k} position={[-0.85 + k * 0.24, 2.22, 0.08]}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshStandardMaterial color="#22262c" />
      </mesh>
    ))}
  </group>
);

/** C in 3D: a timeout is a question. The request went out, no reply came back, and the caller can't know. */
export const ThumbQuestion3D: React.FC = () => {
  const pos: V3 = [-4.6, 4.3, 10.6];
  const look: V3 = [-1.3, 1.55, 0];
  const S = 1.05, AX = 0.3, SX = 4.6;
  const A2 = AX + 1.2, S1 = SX - 1.38;
  const P = (pt: V3) => proj(pos, look, 38, pt, TW, TH);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={pos} look={look} fov={38} width={TW} height={TH}>
        <pointLight position={[2.6, 6, 6]} intensity={34} distance={22} color="#ffffff" />
        <pointLight position={[SX, 2.2, 2.4]} intensity={7} distance={7} color="#ffffff" />
        <App3D x={AX} scale={S} />
        {/* the request arrives */}
        <Cable3D x1={A2} x2={S1} y={1.5} z={0.3} color={LIGHT} bead={0.93} />
        {/* the reply never comes back */}
        <Cable3D x1={A2} x2={S1} y={0.7} z={0.3} broken />
        <Service3D x={SX} scale={S} state="idle" tickets={[1]} />
      </Stage>
      <Pool x={P([AX, 0, 0.4]).x} y={P([AX, 0, 0.4]).y} w={560} color={RED} />
      <Shade to={860} />
      <At p={P([AX, 1.35 * S, 0.1])}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 190, color: FG, lineHeight: 1, textShadow: "0 8px 30px rgba(0,0,0,.7)" }}>?</div>
      </At>
      <At p={P([SX, 2.8 * S, -0.5 * S])} dy={-54}>
        <Tag color="#f2efe9">order: ?</Tag>
      </At>
      <At p={P([AX, 0, 0.75 * S])} dy={60}>
        <Name>checkout app</Name>
      </At>
      <At p={P([SX, 0, 0.75 * S])} dy={58}>
        <Name>order service</Name>
      </At>
      <At p={P([(A2 + S1) / 2, 1.5, 0.3])} dy={-46}>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 34, color: LIGHT, textShadow: "0 4px 14px rgba(0,0,0,.9)" }}>POST /orders</div>
      </At>
      <At p={P([(A2 + S1) / 2, 0.7, 0.3])} dy={50}>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 34, color: RED, textShadow: "0 4px 14px rgba(0,0,0,.9)" }}>no reply ✕</div>
      </At>
      <div style={{ position: "absolute", left: 1080, top: 40, display: "flex", gap: 18, alignItems: "center" }}>
        <Pill color={RED}>
          <ClockIcon />
          TIMEOUT
        </Pill>
        <Pill>
          <RetryIcon />
          RETRY?
        </Pill>
      </div>
      <div style={{ position: "absolute", left: 92, top: 60, fontFamily: SANS, fontWeight: 800, fontSize: 230, color: FG, lineHeight: 0.98 }}>
        DID IT
        <br />
        WORK?
      </div>
      <div style={{ position: "absolute", left: 104, top: 560, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
      <div style={{ position: "absolute", left: 96, top: 620, fontFamily: SANS, fontWeight: 800, fontSize: 150, color: RED, lineHeight: 1 }}>no reply</div>
      <div style={{ position: "absolute", left: 100, top: 830, fontFamily: SANS, fontWeight: 700, fontSize: 100, color: LIGHT }}>
        <span style={{ fontFamily: MONO, fontWeight: 800 }}>1</span> call in <span style={{ fontFamily: MONO, fontWeight: 800 }}>100</span>
      </div>
      <Flask />
    </AbsoluteFill>
  );
};
