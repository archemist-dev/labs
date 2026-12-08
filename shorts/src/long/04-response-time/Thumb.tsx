// Thumbnails for the Response Time long video, 1920x1080, three concepts for YouTube "Test & compare".
// v2 (Javlon, 2026-12-08, on v1: "oversimplified", "big ambiguous visuals", "the idea or problem is not described",
// "without attraction"). v1 was three words and one flat object per cover (a red clock face, two bars, the stage seen
// straight on). v2 follows the Saga covers he approved: the problem as a two-colour headline (what looks fine in
// green, what is wrong in red), one measured number under the gold line, and the video's own 3D objects seen from an
// angle, lit by pools of colour, each with its name and a status tag, plus the topic's terms as pills.
//   ThumbLog   (stakes):    the log says 4.8 ms, the user waited 887 ms, 183x longer
//   ThumbSetup (mechanism): 588 ms of TCP and TLS before your code runs; a reused connection pays 0
//   ThumbTail  (numbers):   the p99 of one load test, run twice: 56 ms, then 270 ms
// v4 (Javlon, 2026-12-08: "improve the visuals, maybe try another ones"): each cover has its own picture now.
//   ThumbLog: the 887 ms as a row of blocks (TCP, TLS, the round trip) with the 4.8 ms of code as a thin green plate.
//   ThumbSetup: phone, cable and server, with a padlock on the cable for the TLS handshake.
//   ThumbTail: the p99 of both runs at every load step as 3D columns; the 70% pair carries the numbers.
// Numbers are mono with a smaller unit, so "887 ms" reads as one value and not as two shouted words.
// Every number is from logs.json. No tech logo: the topic tests no single product. Gold only as the line.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, GRAY, GREEN, LIGHT, MONO, RED, SANS } from "../../theme";
import { Cable3D } from "../07-saga/objects";
import { proj, RBox, Stage } from "./common";
import logs from "./logs.json";
import { PHONE, Phone3D, SERVER, Server3D } from "./objects";

export const TW = 1920;
export const TH = 1080;
type V3 = [number, number, number];
const NEW = logs.sydney.new;
const P99 = logs.steps.find((s) => s.load === 70)!.p99;
const POS: V3 = [-3.3, 3.9, 9.0];
const LOOK: V3 = [0.55, 1.5, 0];
type Cam = { pos: V3; look: V3 };
const P = (pt: V3, cam?: Cam) => proj(cam ? cam.pos : POS, cam ? cam.look : LOOK, 38, pt, TW, TH);

const Flask: React.FC = () => (
  <Img src={staticFile("long/archemist-logo-transparent-512.png")} style={{ position: "absolute", right: 70, bottom: 60, width: 150, height: 150, opacity: 0.9 }} />
);
// The text column sits on a left-to-right fade so the floor grid never runs under a letter.
const Shade: React.FC<{ to: number }> = ({ to }) => (
  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: to, background: `linear-gradient(90deg, ${BG} 0%, ${BG} 78%, rgba(0,0,0,0) 100%)` }} />
);
// A soft pool of light on the floor under an object.
const Pool: React.FC<{ at: V3; w: number; color: string; cam?: Cam }> = ({ at, w, color, cam }) => {
  const p = P(at, cam);
  return <div style={{ position: "absolute", left: p.x - w / 2, top: p.y - w * 0.16, width: w, height: w * 0.32, borderRadius: "50%", background: `radial-gradient(closest-side, ${color}55, ${color}00)`, filter: "blur(6px)" }} />;
};
const Svg: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const LinkIcon: React.FC = () => (
  <Svg size={44}>
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
  </Svg>
);
const LockIcon: React.FC = () => (
  <Svg size={44}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
  </Svg>
);
const LoopIcon: React.FC = () => (
  <Svg size={44}>
    <path d="M20 12a8 8 0 1 1-2.6-5.9" />
    <path d="M20 3.5v5h-5" />
  </Svg>
);
const LineIcon: React.FC = () => (
  <Svg size={44}>
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </Svg>
);
const ChartIcon: React.FC = () => (
  <Svg size={44}>
    <path d="M3 20h18M4 16l5-4 4 2 7-9" />
  </Svg>
);
const Pill: React.FC<{ color?: string; children: React.ReactNode; size?: number }> = ({ color = LIGHT, children, size = 36 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 14, padding: `${size * 0.32}px ${size * 0.62}px`, borderRadius: size, border: `4px solid ${color}`, background: "#22262c", color, fontFamily: MONO, fontWeight: 800, fontSize: size, letterSpacing: 1, whiteSpace: "nowrap" }}>{children}</div>
);
const Pills: React.FC<{ left: number; children: React.ReactNode }> = ({ left, children }) => <div style={{ position: "absolute", left, top: 40, display: "flex", gap: 18, alignItems: "center" }}>{children}</div>;
// A tag centred on a screen point.
const At: React.FC<{ p: V3; dx?: number; dy?: number; cam?: Cam; children: React.ReactNode }> = ({ p, dx = 0, dy = 0, cam, children }) => {
  const q = P(p, cam);
  return <div style={{ position: "absolute", left: q.x + dx, top: q.y + dy, transform: "translate(-50%, -50%)", whiteSpace: "nowrap" }}>{children}</div>;
};
const Tag: React.FC<{ color: string; children: React.ReactNode; size?: number }> = ({ color, children, size = 46 }) => (
  <div style={{ padding: `${size * 0.22}px ${size * 0.5}px`, borderRadius: 14, background: color, color: "#15171a", fontFamily: MONO, fontWeight: 800, fontSize: size, boxShadow: "0 8px 26px rgba(0,0,0,.55)" }}>{children}</div>
);
const Name: React.FC<{ color?: string; children: React.ReactNode }> = ({ color = FG, children }) => (
  <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 42, color, textShadow: "0 4px 14px rgba(0,0,0,.8)" }}>{children}</div>
);
const Gold: React.FC<{ top: number }> = ({ top }) => <div style={{ position: "absolute", left: 104, top, width: 300, height: 14, borderRadius: 7, background: GOLD }} />;
const Head: React.FC<{ top: number; size: number; color: string; mono?: boolean; children: React.ReactNode }> = ({ top, size, color, mono, children }) => (
  <div style={{ position: "absolute", left: mono ? 92 : 96, top, fontFamily: mono ? MONO : SANS, fontWeight: mono ? 800 : 700, fontSize: size, color, lineHeight: 1, whiteSpace: "nowrap" }}>{children}</div>
);
/** A value: the number in mono, its unit smaller beside it. */
const Num: React.FC<{ top: number; size: number; color: string; v: React.ReactNode; unit?: string }> = ({ top, size, color, v, unit = "ms" }) => (
  <div style={{ position: "absolute", left: 94, top, display: "flex", alignItems: "baseline", gap: size * 0.14, color, lineHeight: 1, whiteSpace: "nowrap" }}>
    <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: size, letterSpacing: -2 }}>{v}</span>
    <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: size * 0.5 }}>{unit}</span>
  </div>
);
/** Dark text printed on the front face of a block. */
const Face: React.FC<{ p: V3; title: string; value: string }> = ({ p, title, value }) => (
  <At p={p}>
    <div style={{ textAlign: "center", color: "#15171a", fontFamily: MONO, fontWeight: 800, lineHeight: 1.1 }}>
      <div style={{ fontSize: 42 }}>{title}</div>
      <div style={{ fontSize: 50 }}>{value}</div>
    </div>
  </At>
);

// ---- 3D pieces --------------------------------------------------------------------------------------------------
/** What is on the phone's screen, as 3D pieces (flat HTML would not follow the angled camera): a title, two lines
 * and the spinner of a page that is still waiting. */
const PhoneFace: React.FC<{ x: number; scale: number; color: string }> = ({ x, scale, color }) => (
  <group position={[x, 0, 0]} scale={scale}>
    <RBox p={[-0.12, PHONE.y + 1.0, 0.125]} s={[0.9, 0.16, 0.02]} r={0.01} color="#e8e4dc" glow={0.5} />
    <RBox p={[-0.2, PHONE.y + 0.7, 0.125]} s={[0.74, 0.09, 0.02]} r={0.01} color="#59616d" glow={0.1} />
    <RBox p={[-0.3, PHONE.y + 0.5, 0.125]} s={[0.54, 0.09, 0.02]} r={0.01} color="#59616d" glow={0.1} />
    <mesh position={[0, PHONE.y - 0.3, 0.13]}>
      <torusGeometry args={[0.3, 0.07, 14, 40, Math.PI * 1.5]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} />
    </mesh>
  </group>
);
const Bead: React.FC<{ p: V3; color?: string; r?: number }> = ({ p, color = "#f2efe9", r = 0.22 }) => (
  <mesh position={p}>
    <sphereGeometry args={[r, 28, 18]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} />
  </mesh>
);
/** A request waiting in line: an envelope standing on the floor. */
const Envelope3D: React.FC<{ p: V3; color: string }> = ({ p, color }) => (
  <group position={p} rotation={[0, 0.5, 0]}>
    <RBox p={[0, 0.3, 0]} s={[0.78, 0.54, 0.08]} r={0.03} color="#e8e4dc" glow={0.2} />
    <RBox p={[0, 0.41, 0.045]} s={[0.78, 0.07, 0.02]} r={0.01} color={color} glow={0.6} />
  </group>
);

/** A padlock hanging on the cable: the TLS handshake. */
const Padlock3D: React.FC<{ p: V3; color: string; scale?: number }> = ({ p, color, scale = 1 }) => (
  <group position={p} scale={scale}>
    <mesh position={[0, 0.34, 0]}>
      <torusGeometry args={[0.24, 0.07, 14, 40, Math.PI]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
    </mesh>
    <RBox p={[0, 0, 0]} s={[0.82, 0.66, 0.26]} r={0.09} color={color} glow={0.45} />
    <RBox p={[0, 0, 0.14]} s={[0.12, 0.24, 0.04]} r={0.03} color="#15171a" glow={0} />
  </group>
);

const PXa = 0.45; // the phone
const SXa = 5.45; // the server
const PSa = 0.92;
const SSa = 0.92;
const CYa = PHONE.y * PSa;
const CX1 = PXa + (PHONE.w / 2) * PSa + 0.1;
const CX2 = SXa - (SERVER.w / 2) * SSa;
const TOP_PHONE: V3 = [PXa, (PHONE.y + PHONE.h / 2) * PSa, 0];
const TOP_SERVER: V3 = [SXa, SERVER.h * SSa, 0];

// The wait as blocks on the floor, left to right, widths in proportion to the milliseconds.
const BX0 = -0.35;
const BW = 7.1; // the whole 887 ms
const BH = 1.9;
const BD = 1.3;
const GAPB = 0.14;
const wOf = (ms: number) => (ms / NEW.total) * (BW - 2 * GAPB);
const W1 = wOf(NEW.tcp);
const W2 = wOf(NEW.tls);
const W3 = wOf(NEW.wait);
const X1b = BX0 + W1 / 2;
const X2b = BX0 + W1 + GAPB + W2 / 2;
const X3b = BX0 + W1 + GAPB + W2 + GAPB + W3 / 2;
const PLATE = 0.11; // the 4.8 ms, drawn about twice its true width so it can be seen at all

/** Stakes: the server log sees the thin green plate; the user waits for the whole row. */
export const ThumbLog: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Stage pos={POS} look={LOOK} fov={38} width={TW} height={TH}>
      <pointLight position={[2.6, 6, 6]} intensity={36} distance={22} color="#ffffff" />
      <pointLight position={[X1b, 2.6, 3.0]} intensity={8} distance={7} color={RED} />
      <pointLight position={[X3b, 3.4, 2.6]} intensity={10} distance={6} color={GREEN} />
      <RBox p={[X1b, BH / 2, 0]} s={[W1, BH, BD]} r={0.12} color={RED} glow={0.42} />
      <RBox p={[X2b, BH / 2, 0]} s={[W2, BH, BD]} r={0.12} color={RED} glow={0.42} />
      <RBox p={[X3b - W3 / 4 - PLATE / 2, BH / 2, 0]} s={[W3 / 2 - PLATE, BH, BD]} r={0.12} color="#aeb4bd" glow={0.3} />
      <RBox p={[X3b + W3 / 4 + PLATE / 2, BH / 2, 0]} s={[W3 / 2 - PLATE, BH, BD]} r={0.12} color="#aeb4bd" glow={0.3} />
      <RBox p={[X3b, (BH + 0.45) / 2, 0.14]} s={[PLATE, BH + 0.45, BD + 0.28]} r={0.04} color={GREEN} glow={1.1} />
    </Stage>
    <Pool at={[(X1b + X2b) / 2, 0, 0.9]} w={900} color={RED} />
    <Pool at={[X3b, 0, 1.0]} w={420} color={GREEN} />
    <Shade to={700} />
    <Face p={[X1b, BH / 2, BD / 2]} title="TCP" value={`${Math.round(NEW.tcp)} ms`} />
    <Face p={[X2b, BH / 2, BD / 2]} title="TLS" value={`${Math.round(NEW.tls)} ms`} />
    <At p={[X3b, BH + 0.45, 0.1]} dx={-20} dy={-70}>
      <Tag color={GREEN}>your code: {NEW.app} ms ✓</Tag>
    </At>
    <At p={[X3b, 0, BD / 2 + 0.5]} dx={-50} dy={66}>
      <Name color={LIGHT}>round trip {Math.round(NEW.wait)} ms</Name>
    </At>
    <At p={[(X1b + X2b) / 2, 0, BD / 2 + 0.5]} dy={70}>
      <Name color={RED}>before your code runs</Name>
    </At>
    <Pills left={820}>
      <Pill><LinkIcon />TCP</Pill>
      <Pill><LockIcon />TLS</Pill>
      <Pill><LineIcon />QUEUE</Pill>
    </Pills>
    <Head top={170} size={56} color={LIGHT}>the server log says</Head>
    <Num top={244} size={132} color={GREEN} v={NEW.app} />
    <Head top={440} size={56} color={LIGHT}>the user waited</Head>
    <Num top={514} size={132} color={RED} v={Math.round(NEW.total)} />
    <Gold top={706} />
    <div style={{ position: "absolute", left: 98, top: 752, fontFamily: SANS, fontWeight: 700, fontSize: 72, color: FG, whiteSpace: "nowrap" }}>
      <span style={{ fontFamily: MONO }}>{logs.ratio}x</span> longer
    </div>
    <Flask />
  </AbsoluteFill>
);

/** Mechanism: a new connection pays two round trips before your code sees a byte. */
export const ThumbSetup: React.FC = () => {
  const u1 = 0.27, u2 = 0.7;
  const at = (u: number): V3 => [CX1 + (CX2 - CX1) * u, CYa, 0.3];
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={POS} look={LOOK} fov={38} width={TW} height={TH}>
        <pointLight position={[2.6, 6, 6]} intensity={34} distance={22} color="#ffffff" />
        <pointLight position={[(CX1 + CX2) / 2, 2.4, 2.4]} intensity={12} distance={7} color={RED} />
        <Phone3D x={PXa} scale={PSa} lit={LIGHT} />
        <PhoneFace x={PXa} scale={PSa} color={LIGHT} />
        <Cable3D x1={CX1} x2={CX2} y={CYa} z={0.3} color={RED} />
        <Bead p={at(u1)} color={RED} r={0.3} />
        <Padlock3D p={[at(u2)[0], CYa - 0.08, 0.42]} color={RED} scale={1.25} />
        <Server3D x={SXa} scale={SSa} state="idle" turn={0.3} />
      </Stage>
      <Pool at={[(CX1 + CX2) / 2, 0, 0.5]} w={760} color={RED} />
      <Shade to={700} />
      <At p={at(u1)} dx={40} dy={-140}>
        <Tag color={RED} size={40}>1 · TCP {Math.round(NEW.tcp)} ms</Tag>
      </At>
      <At p={at(u2)} dx={-30} dy={150}>
        <Tag color={RED} size={40}>2 · TLS {Math.round(NEW.tls)} ms</Tag>
      </At>
      <At p={TOP_SERVER} dx={-70} dy={-62}>
        <Tag color={LIGHT}>your code: waiting</Tag>
      </At>
      <At p={[PXa, 0, 0.6]} dy={62}>
        <Name>the user</Name>
      </At>
      <At p={[SXa, 0, 0.9]} dy={64}>
        <Name>your server</Name>
      </At>
      <Pills left={820}>
        <Pill color={RED}><LinkIcon />TCP HANDSHAKE</Pill>
        <Pill color={RED}><LockIcon />TLS HANDSHAKE</Pill>
      </Pills>
      <Head top={170} size={56} color={LIGHT}>a new connection costs</Head>
      <Num top={244} size={132} color={RED} v={logs.setup_ms} />
      <Head top={410} size={64} color={FG}>before your code runs</Head>
      <Gold top={530} />
      <Head top={584} size={56} color={LIGHT}>a reused one</Head>
      <Num top={658} size={132} color={GREEN} v={0} />
      <Flask />
    </AbsoluteFill>
  );
};

/** Big numbers: one load test, run twice. The p99 of both runs at every load step; the work stays 4.8 ms. */
export const ThumbTail: React.FC = () => {
  const steps = logs.steps as { load: number; p99: number[] }[];
  const top = Math.max(...steps.flatMap((s) => s.p99));
  const H = 2.75 / top;
  const gx = (i: number) => 0.1 + i * 1.22;
  const CW = 0.44;
  const hot = steps.findIndex((s) => s.load === 70);
  const cam: Cam = { pos: [-0.3, 3.0, 9.4], look: [1.2, 0.8, 0] };
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={cam.pos} look={cam.look} fov={38} width={TW} height={TH}>
        <pointLight position={[2.6, 6, 6]} intensity={36} distance={22} color="#ffffff" />
        <pointLight position={[gx(hot), 2.4, 2.6]} intensity={10} distance={6} color={RED} />
        <RBox p={[gx(2.5), 0.03, 0]} s={[7.3, 0.06, 1.5]} r={0.03} color="#2b3038" glow={0.04} />
        {steps.map((s, i) => {
          const on = i === hot;
          return (
            <group key={s.load}>
              <RBox p={[gx(i) - CW / 2 - 0.03, Math.max(0.06, (s.p99[0] * H) / 2), 0]} s={[CW, Math.max(0.12, s.p99[0] * H), CW]} r={0.05} color={on ? "#f2efe9" : "#5a616c"} glow={on ? 0.5 : 0.1} />
              <RBox p={[gx(i) + CW / 2 + 0.03, Math.max(0.06, (s.p99[1] * H) / 2), 0]} s={[CW, Math.max(0.12, s.p99[1] * H), CW]} r={0.05} color={on ? RED : "#8a343b"} glow={on ? 0.9 : 0.12} />
            </group>
          );
        })}
      </Stage>
      <Pool cam={cam} at={[gx(hot), 0, 0.8]} w={520} color={RED} />
      <Shade to={700} />
      {steps.map((s, i) => (
        <At cam={cam} key={s.load} p={[gx(i), 0, 0.75]} dy={40}>
          <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: i === hot ? 44 : 34, color: i === hot ? FG : GRAY, textShadow: "0 4px 14px rgba(0,0,0,.9)" }}>{s.load}%</div>
        </At>
      ))}
      <At cam={cam} p={[gx(2.5), 0, 0.75]} dy={118}>
        <Name color={LIGHT}>load on one worker</Name>
      </At>
      <At cam={cam} p={[gx(hot) - CW / 2, steps[hot].p99[0] * H, 0]} dx={-120} dy={-80}>
        <Tag color="#f2efe9" size={40}>run 1: {P99[0]} ms</Tag>
      </At>
      <At cam={cam} p={[gx(hot) + CW / 2, steps[hot].p99[1] * H, 0]} dy={-56}>
        <Tag color={RED}>run 2: {P99[1]} ms ✕</Tag>
      </At>
      <Pills left={820}>
        <Pill><ChartIcon />LOAD TEST</Pill>
        <Pill><LoopIcon />RUN TWICE</Pill>
      </Pills>
      <Head top={170} size={56} color={LIGHT}>p99, first run</Head>
      <Num top={244} size={132} color={FG} v={P99[0]} />
      <Head top={440} size={56} color={LIGHT}>p99, second run</Head>
      <Num top={514} size={132} color={RED} v={P99[1]} />
      <Gold top={706} />
      <Head top={752} size={64} color={FG}>no code changed</Head>
      <Flask />
    </AbsoluteFill>
  );
};
