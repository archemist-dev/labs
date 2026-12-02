import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import logs from "../../long/07-saga/logs.json";
import { ProcessIcon, ProviderIcon, ServiceIcon } from "../../long/07-saga/objects";
import { BG, FG, GOLD, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";

// Covers for the two week 6 Shorts made after the Saga long video. Key content inside the centre 4:5 area
// (y 285-1635). Neither cover shares a word with its Short's title ("You can't retry a no", "The saga that forgot").
const fmt = (n: number) => n.toLocaleString("en-GB");
const Frame: React.FC<{ n: string; l1: string; l2: string; note: string; children: React.ReactNode }> = ({ n, l1, l2, note, children }) => (
  <AbsoluteFill style={{ background: BG }}>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 16, background: GOLD }} />
    <div style={{ position: "absolute", left: 80, top: 320, fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 6, color: MUTED }}>SYSTEM DESIGN · CHECKOUT</div>
    <div style={{ position: "absolute", left: 72, top: 390, fontFamily: MONO, fontWeight: 800, fontSize: 300, lineHeight: 1, color: RED, letterSpacing: -8 }}>{n}</div>
    <div style={{ position: "absolute", left: 80, top: 720, width: 920, fontFamily: SANS, fontWeight: 800, fontSize: 84, lineHeight: 1.1, color: FG }}>
      {l1}
      <br />
      {l2}
    </div>
    <div style={{ position: "absolute", left: 80, top: 950, fontFamily: MONO, fontSize: 40, color: LIGHT }}>{note}</div>
    <div style={{ position: "absolute", left: 80, top: 1050, display: "flex", alignItems: "center", gap: 36 }}>{children}</div>
    <div style={{ position: "absolute", left: 80, right: 80, top: 1390, display: "flex", alignItems: "center", gap: 18 }}>
      <Img src={staticFile("logo.svg")} style={{ width: 92, height: 92 }} />
      <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 40, letterSpacing: 10, color: GOLD }}>ARCHEMIST</div>
    </div>
  </AbsoluteFill>
);
const Dash: React.FC = () => <div style={{ width: 70, height: 14, borderRadius: 7, background: RED }} />;

/** "You can't retry a no": 1,804 refusals; the charge is in, the order row is missing. */
export const Thumbnail4: React.FC = () => (
  <Frame n={fmt(logs.left.rejected)} l1="refusals," l2="money already taken" note="asking again changes nothing">
    <ProviderIcon size={300} state="ok" />
    <Dash />
    <ServiceIcon size={300} state="bad" ghost />
  </Frame>
);

/** "The saga that forgot": 378 charges left with nothing behind them when the process died. */
export const Thumbnail5: React.FC = () => (
  <Frame n={String(logs.left.died)} l1="paid, then" l2="the app restarted" note="no order · no refund">
    <ProviderIcon size={300} state="ok" />
    <Dash />
    <ProcessIcon size={300} alive={false} />
  </Frame>
);
