// Thumbnails for the Python Runtimes long video, 1920x1080, three concepts for YouTube "Test & compare".
//   ThumbNumbers (big numbers):   4.0 s -> 0.14 s, the machine with the Cython part on it (3D)
//   ThumbStakes  (stakes):        Rewrite? Not yet., the Rust part still hanging over the machine (3D)
//   ThumbLoop    (the mechanism): One loop fixed, the map with 50 distances per order, then 1
// v2 (Javlon, 2026-12-20, on v1: "texts looks a bit big and yelling", "icons and tech logos are not enough or not
// perfect fitted on their position"). v1 had 190 px all-caps headlines and a machine seen from the side, with flat
// logos laid over angled faces by eye. v2: sentence case, one type scale (label 44, headline 104, number 150), the
// machine seen from the front as in the video, and every logo and name measured onto the face it sits on (the
// plate's and the part's corners are projected, the logo is sized to the face). More logos: Python on the engine,
// Rust on its part, and a row of what was run (Python, PyPy, NumPy) where the cover says "12 ways".
// Cover look (CLAUDE.md, 2026-12-14): no Archemist logo or wordmark; the headline and its number are off-white; red
// and green are small cues (a frame, a thin line, a tag). Gold only as the line. Every number is from logs.json.
// Logos are the official marks (Simple Icons), one colour, light. Within a title and cover pair the two share no word.
import React from "react";
import { AbsoluteFill } from "remotion";
import { BG, FG, GOLD, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { proj, Stage } from "./common";
import logs from "./logs.json";
import { Logo, Machine3D, MACHINE, RUST, StoreMap } from "./objects";

export const TW = 1920;
export const TH = 1080;
type V3 = [number, number, number];
const B = logs.bars;
const OFF = 430; // the stage's canvas is shifted right, so the machine stands in the right half
const POS: V3 = [0, 3.0, 13.4];
const LOOK: V3 = [0, 2.3, 0];
const P = (pt: V3) => {
  const p = proj(POS, LOOK, 38, pt, TW, TH);
  return { x: p.x + OFF, y: p.y };
};
const { w, h, d, beltY } = MACHINE;
const TYPE = { label: 44, head: 104, num: 150 };

// The engine plate and the part on top of the machine, as rectangles on screen.
const face = (cx: number, cy: number, fw: number, fh: number, z: number) => {
  const a = P([cx - fw / 2, cy + fh / 2, z]);
  const b = P([cx + fw / 2, cy - fh / 2, z]);
  return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y };
};
const PLATE = face(0, beltY + 0.62, w - 0.4, 0.78, d / 2 + 0.1);
const part = (lift: number) => face(0.55, beltY + h + 0.34 + lift, 1.7, 0.62, 0.81);

const OnFace: React.FC<{ r: ReturnType<typeof face>; logo?: "python" | "rust"; text?: string; color?: string }> = ({ r, logo, text, color = FG }) => (
  <div style={{ position: "absolute", ...r, display: "flex", alignItems: "center", justifyContent: "center", gap: r.height * 0.2 }}>
    {logo ? <Logo name={logo} size={r.height * 0.62} /> : null}
    {text ? <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: r.height * 0.4, color, whiteSpace: "nowrap" }}>{text}</span> : null}
  </div>
);
const Pool: React.FC<{ color: string }> = ({ color }) => {
  const p = P([0, 0, 1.3]);
  return <div style={{ position: "absolute", left: p.x - 460, top: p.y - 130, width: 920, height: 260, borderRadius: "50%", background: `radial-gradient(closest-side, ${color}44, ${color}00)`, filter: "blur(8px)" }} />;
};
const Scene3D: React.FC<{ lit?: string; module: { color: string; drop: number; lift?: number }; light: string }> = ({ lit, module, light }) => (
  <div style={{ position: "absolute", left: OFF, top: 0, width: TW, height: TH }}>
    <Stage pos={POS} look={LOOK} fov={38} width={TW} height={TH}>
      <pointLight position={[2.6, 6, 6]} intensity={34} distance={22} color="#ffffff" />
      <pointLight position={[0, 3.6, 3.2]} intensity={9} distance={7} color={light} />
      <Machine3D feed={0.3} turn={0.5} lit={lit} module={module} />
    </Stage>
  </div>
);
const Shade: React.FC = () => <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 700, background: `linear-gradient(90deg, ${BG} 0%, ${BG} 80%, rgba(27,29,33,0) 100%)` }} />;
const Gold: React.FC<{ top: number }> = ({ top }) => <div style={{ position: "absolute", left: 104, top, width: 220, height: 10, borderRadius: 5, background: GOLD }} />;
const Line: React.FC<{ top: number; size?: number; color?: string; mono?: boolean; children: React.ReactNode }> = ({ top, size = TYPE.label, color = LIGHT, mono, children }) => (
  <div style={{ position: "absolute", left: 100, top, fontFamily: mono ? MONO : SANS, fontWeight: mono ? 800 : 700, fontSize: size, lineHeight: 1.05, color, whiteSpace: "nowrap" }}>{children}</div>
);
// What was run, as a row of logos: Python, PyPy, NumPy and Rust (Cython has no official one-colour mark).
const Tested: React.FC<{ top: number }> = ({ top }) => (
  <div style={{ position: "absolute", left: 100, top, display: "flex", gap: 30, alignItems: "center" }}>
    {(["python", "pypy", "numpy", "rust"] as const).map((n) => (
      <Logo key={n} name={n} size={84} />
    ))}
  </div>
);
const Note: React.FC<{ at: V3; dy?: number; color?: string; children: React.ReactNode }> = ({ at, dy = 0, color = LIGHT, children }) => {
  const p = P(at);
  return <div style={{ position: "absolute", left: p.x + 70, top: p.y + dy, transform: "translateX(-50%)", fontFamily: SANS, fontWeight: 700, fontSize: 38, color, whiteSpace: "nowrap" }}>{children}</div>;
};

/** Big numbers: the job's time before and after, and the part that did it. */
export const ThumbNumbers: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Scene3D lit={GREEN} module={{ color: GREEN, drop: 1 }} light={GREEN} />
    <Pool color={GREEN} />
    <Shade />
    <OnFace r={PLATE} logo="python" text="CPython 3.12" />
    <OnFace r={part(0)} text="Cython" color="#10231a" />
    <Note at={[-MACHINE.belt / 2 + 0.45, 0, 1.3]} dy={30}>100,000 orders</Note>
    <Line top={190}>one pricing job</Line>
    <div style={{ position: "absolute", left: 100, top: 270, display: "flex", alignItems: "baseline", gap: 26 }}>
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 84, color: MUTED, textDecoration: "line-through", textDecorationThickness: 6 }}>{B.start.s.toFixed(1)} s</span>
    </div>
    <Line top={380} size={TYPE.num} color={FG} mono>{B.cython_typed.s.toFixed(2)} s</Line>
    <Gold top={580} />
    <Line top={630}>one function, with C types</Line>
    <Tested top={740} />
  </AbsoluteFill>
);

/** Stakes: the part in another language still hangs over the machine. */
export const ThumbStakes: React.FC = () => {
  const up = part(1.15);
  const slot = part(0);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Scene3D module={{ color: RUST, drop: 1, lift: 1.15 }} light={"#ff8a4d"} />
      <Pool color={"#ff8a4d"} />
      <Shade />
      <OnFace r={PLATE} logo="python" text="CPython 3.12" />
      <OnFace r={up} logo="rust" text="Rust" />
      {/* where the part would go */}
      <div style={{ position: "absolute", left: slot.left, top: slot.top, width: slot.width, height: slot.height, border: `5px dashed ${LIGHT}`, borderRadius: 14, boxSizing: "border-box", opacity: 0.8 }} />
      <Note at={[-MACHINE.belt / 2 + 0.45, 0, 1.3]} dy={30}>4.0 s per run</Note>
      <Line top={250} size={TYPE.head} color={FG}><span style={{ fontWeight: 800 }}>Rewrite?</span></Line>
      <Line top={370} size={TYPE.head}><span style={{ fontWeight: 800 }}>Not yet.</span></Line>
      <Gold top={520} />
      <Line top={570}>12 ways, measured</Line>
      <Tested top={670} />
    </AbsoluteFill>
  );
};

/** The mechanism: what the loop computed for one order, and what it needs. */
export const ThumbLoop: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <StoreMap size={820} full={1} fixed={0} style={{ position: "absolute", left: 1010, top: 130 }} />
    <div style={{ position: "absolute", left: 1010, top: 62, width: 820, display: "flex", justifyContent: "space-between", fontFamily: SANS, fontWeight: 700, fontSize: 40 }}>
      <span style={{ color: RED }}>50 distances per order</span>
      <span style={{ color: GREEN }}>needed: 1</span>
    </div>
    <Line top={200} size={TYPE.head} color={FG}><span style={{ fontWeight: 800 }}>One loop</span></Line>
    <Line top={320} size={TYPE.head}><span style={{ fontWeight: 800 }}>fixed</span></Line>
    <Gold top={470} />
    <Line top={520} size={TYPE.num} color={FG} mono>{B.fixed.x.toFixed(1)}x</Line>
    <Line top={710} color={GRAY}><span style={{ color: LIGHT }}>before any other change</span></Line>
    <Tested top={810} />
  </AbsoluteFill>
);
