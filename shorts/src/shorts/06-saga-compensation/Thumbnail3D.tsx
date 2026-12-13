import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import logs from "../../long/07-saga/logs.json";
import { BG, FG, GOLD, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { Stage } from "./SagaStage";

// 3D covers for the two week 6 Shorts made after the Saga long video (CLAUDE.md, 2026-12-06: every Short also gets a
// 3D cover). Same words and number as the 2D covers in Thumbnail45.tsx; the picture is the Short's own 3D stage, held still.
const fmt = (n: number) => n.toLocaleString("en-GB");
const Frame3D: React.FC<{ n: string; l1: string; l2: string; note: string; children: React.ReactNode }> = ({ n, l1, l2, note, children }) => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill style={{ transform: "translateY(100px)" }}>{children}</AbsoluteFill>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 16, background: GOLD }} />
    <div style={{ position: "absolute", left: 80, top: 270, fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 6, color: MUTED }}>SYSTEM DESIGN · CHECKOUT</div>
    <div style={{ position: "absolute", left: 72, top: 330, fontFamily: MONO, fontWeight: 800, fontSize: 260, lineHeight: 1, color: RED, letterSpacing: -8 }}>{n}</div>
    <div style={{ position: "absolute", left: 80, top: 610, width: 920, fontFamily: SANS, fontWeight: 800, fontSize: 80, lineHeight: 1.1, color: FG }}>
      {l1}
      <br />
      {l2}
    </div>
    <div style={{ position: "absolute", left: 80, top: 820, fontFamily: MONO, fontSize: 40, color: LIGHT }}>{note}</div>
    <div style={{ position: "absolute", left: 80, right: 80, top: 1400, display: "flex", alignItems: "center", gap: 18 }}>
      <Img src={staticFile("logo.svg")} style={{ width: 84, height: 84 }} />
      <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 40, letterSpacing: 10, color: GOLD }}>ARCHEMIST</div>
    </div>
  </AbsoluteFill>
);

/** "You can't retry a no": the charge row is green in the provider's database, the order's place is empty and red. */
export const Thumbnail4_3D: React.FC = () => (
  <Frame3D n={fmt(logs.left.rejected)} l1="refusals," l2="money already taken" note="asking again changes nothing">
    <Stage paid svc="bad" ghost line="bad" label="" />
  </Frame3D>
);

/** "The saga that forgot": the hook's last state held still: the charge is a green row, the request line is broken,
 *  the order's place is empty and red. Same words as Thumbnail5 in Thumbnail45.tsx. */
export const Thumbnail5_3D: React.FC = () => (
  <Frame3D n={String(logs.left.died)} l1="paid, then" l2="the app restarted" note="no order · no refund">
    <Stage paid ghost svc="bad" line="bad" broken label="" />
  </Frame3D>
);
