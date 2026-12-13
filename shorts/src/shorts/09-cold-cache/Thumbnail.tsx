import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { DB_SLOTS, Stage } from "./Short1";
import data from "./data.json";

// Covers for week 8 "Who pays the refill" (2D and 3D, CLAUDE.md 2026-12-06). Key content inside the centre 4:5 area
// (y 285-1635). The title is "One menu edit, 41 rebuilds of the same menu"; the covers share only the number with it.
// 41 = requests that each built the menu after one edit (lab median 41 and 42). Redis and PostgreSQL as one-color
// logos in a neutral gray, top right, away from the red (as in the article's diagrams).
const Logo: React.FC<{ src: string; size: number }> = ({ src, size }) => (
  <div style={{ width: size, height: size, background: LIGHT, WebkitMaskImage: `url(${staticFile(src)})`, WebkitMaskSize: "contain", WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center" }} />
);

const Words: React.FC = () => (
  <>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 16, background: GOLD }} />
    <div style={{ position: "absolute", left: 80, top: 300, fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 6, color: MUTED }}>SYSTEM DESIGN · CACHE</div>
    <div style={{ position: "absolute", right: 80, top: 286, display: "flex", gap: 22 }}>
      <Logo src="tech/redis.svg" size={68} />
      <Logo src="tech/postgresql-mono.svg" size={68} />
    </div>
    <div style={{ position: "absolute", left: 72, top: 370, fontFamily: MONO, fontWeight: 800, fontSize: 300, lineHeight: 1, color: RED, letterSpacing: -8 }}>41</div>
    <div style={{ position: "absolute", left: 80, top: 690, width: 920, fontFamily: SANS, fontWeight: 800, fontSize: 84, lineHeight: 1.1, color: FG }}>
      requests built
      <br />
      one cache refill
    </div>
    <div style={{ position: "absolute", left: 80, top: 910, fontFamily: MONO, fontSize: 40, color: LIGHT }}>
      {data.pool} of {data.pool} database connections busy
    </div>
  </>
);

const Footer: React.FC<{ top: number }> = ({ top }) => (
  <div style={{ position: "absolute", left: 80, top, display: "flex", alignItems: "center", gap: 16 }}>
    <Img src={staticFile("logo.svg")} style={{ width: 64, height: 64 }} />
    <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 8, color: GOLD }}>ARCHEMIST</div>
  </div>
);

/** 2D: the empty cache, 41 requests as figures, the database with its 20 slots full. */
const Figure: React.FC<{ color: string }> = ({ color }) => (
  <svg width={30} height={50} viewBox="0 0 30 50">
    <circle cx={15} cy={9} r={8} fill={color} />
    <path d="M4 48 L6 24 Q15 18 24 24 L26 48 Z" fill={color} />
  </svg>
);

export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Words />
    <div style={{ position: "absolute", left: 80, top: 1020, display: "flex", alignItems: "center", gap: 20 }}>
      <div style={{ width: 180, height: 200, boxSizing: "border-box", border: `6px solid ${RED}`, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontWeight: 800, fontSize: 32, color: RED }}>empty</div>
      <div style={{ width: 306, display: "flex", flexWrap: "wrap", gap: 4 }}>
        {Array.from({ length: 41 }, (_, i) => (
          <Figure key={i} color={LIGHT} />
        ))}
      </div>
      <div style={{ boxSizing: "border-box", width: 272, display: "grid", gridTemplateColumns: "repeat(5, 40px)", gap: 8, padding: 14, border: `6px solid ${RED}`, borderRadius: 18 }}>
        {Array.from({ length: DB_SLOTS }, (_, i) => (
          <div key={i} style={{ width: 40, height: 40, borderRadius: 6, background: RED }} />
        ))}
      </div>
    </div>
    <div style={{ position: "absolute", left: 80, top: 1306, width: 180, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 30, color: FG }}>cache</div>
    <div style={{ position: "absolute", left: 606, top: 1306, width: 272, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 30, color: FG }}>database</div>
    <Footer top={1430} />
  </AbsoluteFill>
);

/** 3D: the Short's own stage held still at the stampede: the cache empty, requests walking in, every slot busy. */
export const Thumbnail3D: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill style={{ transform: "translateY(150px)" }}>
      <Stage menu={0} busy={DB_SLOTS} dbGlow={1} walkers={Array.from({ length: 9 }, (_, i) => ({ at: -12 - i * 4 }))} />
    </AbsoluteFill>
    <Words />
    <Footer top={1440} />
  </AbsoluteFill>
);
