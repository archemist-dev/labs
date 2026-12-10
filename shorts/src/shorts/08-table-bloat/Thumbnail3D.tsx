import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { DISCS } from "./Short2";
import { Stage } from "./Short3";

// 3D cover for week 7 "The search that made the database read-only" (CLAUDE.md, 2026-12-06: every Short also gets a
// 3D cover). Same words as the 2D cover in Thumbnail3.tsx, no number (the story has no published metrics); the picture
// is the Short's own stage at the hook's last state, held still: the database with its dead rows stacked and the red
// lock, the disk full. The Postgres logo stays away from the red.
export const Thumbnail3_3D: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill style={{ transform: "translateY(227px) scale(0.85)" }}>
      <Stage stack={DISCS} dead={1} full locked={1} search="none" />
    </AbsoluteFill>
    {/* the stage is drawn at 0.85: fade its floor edges into the page */}
    <AbsoluteFill style={{ background: `linear-gradient(90deg, ${BG} 0px, ${BG} 82px, transparent 200px, transparent 880px, ${BG} 998px, ${BG} 1080px)` }} />
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 16, background: GOLD }} />
    <div style={{ position: "absolute", left: 80, top: 300, display: "flex", alignItems: "center", gap: 22 }}>
      <Img src={staticFile("tech/postgresql.svg")} style={{ width: 96, height: 96 }} />
      <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 6, color: MUTED }}>UNDER THE HOOD</div>
    </div>
    <div style={{ position: "absolute", left: 80, top: 410, width: 920, fontFamily: SANS, fontWeight: 800, fontSize: 150, lineHeight: 1.02, color: RED, letterSpacing: -4 }}>
      Writes
      <br />
      stopped.
    </div>
    <div style={{ position: "absolute", left: 80, top: 730, width: 920, fontFamily: SANS, fontWeight: 800, fontSize: 68, lineHeight: 1.12, color: FG }}>
      Disk full of rows nobody needed
    </div>
    <div style={{ position: "absolute", left: 80, top: 900, fontFamily: MONO, fontSize: 40, color: LIGHT }}>slow reads kept cleanup waiting</div>
    <div style={{ position: "absolute", left: 80, top: 1430, display: "flex", alignItems: "center", gap: 16 }}>
      <Img src={staticFile("logo.svg")} style={{ width: 64, height: 64 }} />
      <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 8, color: GOLD }}>ARCHEMIST</div>
    </div>
  </AbsoluteFill>
);
