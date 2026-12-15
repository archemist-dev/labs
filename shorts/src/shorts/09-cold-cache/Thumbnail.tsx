import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { CacheBox, DB_SLOTS, DbBox, Logo, Phone } from "./Short1";
import { Stage } from "./Stage3D";
import data from "./data.json";

// Covers for week 8 "Who pays the refill" (2D and 3D, CLAUDE.md 2026-12-06). Key content inside the centre 4:5 area
// (y 285-1635). The title is "One menu edit, 41 rebuilds of the same menu"; the covers share only the number with it.
// 41 = requests that each built the menu after one edit (lab median 41 and 42). Redis and PostgreSQL as one-color
// logos in a neutral gray, top right, away from the red (as in the article's diagrams).
const Words: React.FC = () => (
  <>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 16, background: GOLD }} />
    <div style={{ position: "absolute", left: 80, top: 300, fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 6, color: MUTED }}>SYSTEM DESIGN · CACHE</div>
    <div style={{ position: "absolute", right: 80, top: 286, display: "flex", gap: 22 }}>
      <Logo src="tech/redis.svg" size={68} />
      <Logo src="tech/postgresql-mono.svg" size={68} />
    </div>
    <div style={{ position: "absolute", left: 72, top: 372, fontFamily: MONO, fontWeight: 800, fontSize: 240, lineHeight: 1, color: RED, letterSpacing: -8 }}>41</div>
    <div style={{ position: "absolute", left: 80, top: 622, width: 920, fontFamily: SANS, fontWeight: 800, fontSize: 84, lineHeight: 1.1, color: FG }}>
      requests built
      <br />
      one cache refill
    </div>
    <div style={{ position: "absolute", left: 80, top: 830, fontFamily: MONO, fontSize: 40, color: LIGHT }}>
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

/** 2D: the Short's own stage held at the failure: the customer's phone can't load the menu, the cache is empty,
 *  every database connection is busy. */
export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Words />
    <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: "translate(80px, 916px) scale(0.78) translate(-80px, -668px)" }}>
      <Phone state="failed" />
      <CacheBox state="empty" />
      <DbBox busy={DB_SLOTS} bad />
    </div>
    <Footer top={1424} />
  </AbsoluteFill>
);

/** 3D: the Short's own stage held still at the stampede: the cache empty, requests walking in, every slot busy. */
export const Thumbnail3D: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill style={{ transform: "translateY(110px)" }}>
      <Stage menu={0} busy={DB_SLOTS} dbGlow={1} walkers={Array.from({ length: 9 }, (_, i) => ({ at: -12 - i * 4 }))} />
    </AbsoluteFill>
    <Words />
    <Footer top={1440} />
  </AbsoluteFill>
);
