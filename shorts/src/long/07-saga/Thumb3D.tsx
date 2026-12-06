// 3D covers for the Saga long video, 1920x1080 (studio CLAUDE.md, 2026-12-06: at least one 3D cover in the
// "Test & compare" set). Same words and numbers as the 2D covers in Thumb.tsx; the picture is the video's own 3D
// objects, held still: the provider's database with the charge as a green row, the order service with the order's
// empty red place (A) or the same order as two rows (B).
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, GREEN, LIGHT, MONO, RED, SANS } from "../../theme";
import { BASKET, Cable3D, fmt, Provider3D, Service3D, Stage } from "./common";
import logs from "./logs.json";
import { TH, TW } from "./Thumb";

const Flask: React.FC = () => (
  <Img src={staticFile("long/archemist-logo-transparent-512.png")} style={{ position: "absolute", right: 70, bottom: 60, width: 150, height: 150, opacity: 0.9 }} />
);
// The text column sits on a left-to-right fade so the floor grid never runs under a letter.
const Shade: React.FC<{ to: number }> = ({ to }) => (
  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: to, background: `linear-gradient(90deg, ${BG} 0%, ${BG} 78%, rgba(0,0,0,0) 100%)` }} />
);

/** A in 3D: paid, and nothing arrived. */
export const Thumb3D: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Stage pos={[-4.6, 4.3, 10.2]} look={[-1.3, 1.45, 0]} fov={38} width={TW} height={TH}>
      <pointLight position={[2.6, 6, 6]} intensity={30} distance={22} color="#ffffff" />
      <Provider3D x={0.9} scale={1.15} paid showCard={false} />
      <Cable3D x1={0.9 + 1.5} x2={5.2 - 1.5} y={0.86} z={0.3} broken />
      <Service3D x={5.2} scale={1.15} state="bad" ghost />
    </Stage>
    <Shade to={900} />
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

const RETRY = logs.rows[1];

/** B in 3D: the plain retry; the orders database holds the same order as two rows. */
export const ThumbStakes3D: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Stage pos={[-3.4, 4.6, 8.4]} look={[-0.9, 1.75, 0]} fov={38} width={TW} height={TH}>
      <pointLight position={[3.2, 6, 6]} intensity={30} distance={22} color="#ffffff" />
      <Service3D x={2.6} scale={1.5} state="bad" tickets={[1, 1]} />
    </Stage>
    <Shade to={980} />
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
