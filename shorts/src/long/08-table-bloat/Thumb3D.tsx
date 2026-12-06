// 3D covers for the table-bloat long video, 1920x1080 (studio CLAUDE.md, 2026-12-06: at least one 3D cover in the
// "Test & compare" set). Same headline words and numbers as the 2D covers in Thumb.tsx; the picture is the video's own
// 3D objects, held still: the orders table as a block with slabs of dead rows on top (A), the disk filled to the top
// (B), the time line with the report's wall (C). PostgreSQL logo and name: the topic tests that one technology.
// Feature names as pills with drawn icons. Every number is logs.json.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, GRAY, GREEN, LIGHT, MONO, RED, SANS } from "../../theme";
import { At, ClockIcon, Flask, Name, Pill, Pool, Shade, Svg, Tag } from "../07-saga/Thumb3D";
import { Block, fmt, proj, Stage } from "./common";
import logs from "./logs.json";
import { TH, TW } from "./Thumb";

type V3 = [number, number, number];
const H = logs.hour;
const LAST = H.rows[H.rows.length - 1];
const ADDED = H.table[1] - H.table[0];

const Head: React.FC = () => (
  <div style={{ position: "absolute", left: 100, top: 70, display: "flex", alignItems: "center", gap: 28 }}>
    <Img src={staticFile("tech/postgresql.svg")} style={{ width: 130, height: 130 }} />
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 84, color: FG }}>PostgreSQL</div>
  </div>
);
// Cleanup: a bin.
const BinIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg size={size}>
    <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6" />
  </Svg>
);
// Row versions: stacked layers.
const LayersIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg size={size}>
    <path d="M12 3 3 8l9 5 9-5-9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5" />
  </Svg>
);
const Pills: React.FC<{ left: number; children: React.ReactNode }> = ({ left, children }) => (
  <div style={{ position: "absolute", left, top: 40, display: "flex", gap: 18, alignItems: "center" }}>{children}</div>
);

/** A in 3D: 235 cleanups, removed 0. The table block: 120 MB of rows, 217 MB of dead copies on top. */
export const Thumb3D: React.FC = () => {
  const pos: V3 = [-6.2, 6.4, 13.2];
  const look: V3 = [-1.6, 2.75, 0];
  const BX = 3.1, BW = 3.2, BD = 2.2, LIVE = 2.0, SLABS = 9;
  const SLAB = (LIVE * ADDED) / H.table[0] / SLABS;
  const P = (pt: V3) => proj(pos, look, 38, pt, TW, TH);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={pos} look={look} fov={38} width={TW} height={TH}>
        <pointLight position={[BX, 8, 6]} intensity={30} distance={22} />
        <pointLight position={[BX + 1, 4, 4]} intensity={10} distance={9} color={RED} />
        <Block p={[BX, LIVE / 2, 0]} s={[BW, LIVE, BD]} color="#6b7480" glow={0.12} />
        {Array.from({ length: SLABS }, (_, i) => (
          <Block key={i} p={[BX, LIVE + SLAB * (i + 0.5), 0]} s={[BW, SLAB * 0.86, BD]} color={RED} glow={0.26} />
        ))}
      </Stage>
      <Pool x={P([BX, 0, 0.8]).x} y={P([BX, 0, 0.8]).y} w={760} color={RED} />
      <Shade to={900} />
      <At p={P([BX + BW / 2, LIVE + (SLAB * SLABS) / 2, BD / 2])} dx={150}>
        <Tag color={RED} size={40}>
          dead rows
          <br />+{ADDED} MB
        </Tag>
      </At>
      <At p={P([BX + BW / 2, LIVE / 2, BD / 2])} dx={150}>
        <Tag color="#f2efe9" size={40}>
          live rows
          <br />
          {H.table[0]} MB
        </Tag>
      </At>
      <At p={P([BX, 0, BD / 2])} dy={62}>
        <Name>table: orders</Name>
      </At>
      <Pills left={1000}>
        <Pill color={RED}>
          <BinIcon />
          AUTOVACUUM
        </Pill>
        <Pill>
          <LayersIcon />
          MVCC
        </Pill>
      </Pills>
      <Head />
      <div style={{ position: "absolute", left: 100, top: 250, fontFamily: SANS, fontWeight: 800, fontSize: 116, color: FG }}>
        <span style={{ fontFamily: MONO }}>{LAST.av}</span> cleanups
      </div>
      <div style={{ position: "absolute", left: 92, top: 420, fontFamily: MONO, fontWeight: 800, fontSize: 170, color: RED, lineHeight: 1 }}>removed 0</div>
      <div style={{ position: "absolute", left: 104, top: 660, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
      <div style={{ position: "absolute", left: 100, top: 720, fontFamily: MONO, fontWeight: 800, fontSize: 96, color: LIGHT }}>
        {H.table[0]} → <span style={{ color: RED }}>{H.table[1]} MB</span>
      </div>
      <Flask />
    </AbsoluteFill>
  );
};

/** B in 3D: the story's result. The disk is the hour run's file: 120 MB of rows under 217 MB added, to the top. */
export const ThumbStakes3D: React.FC = () => {
  const pos: V3 = [-5.6, 6.6, 12.6];
  const look: V3 = [-1.7, 3.5, 0];
  const DX = 3.4, R = 1.45, N = 14, DH = 5.2 / N;
  const liveN = Math.round((N * H.table[0]) / H.table[1]);
  const P = (pt: V3) => proj(pos, look, 38, pt, TW, TH);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={pos} look={look} fov={38} width={TW} height={TH}>
        <pointLight position={[DX, 9, 6]} intensity={30} distance={22} />
        <pointLight position={[DX + 1, 4, 4]} intensity={10} distance={9} color={RED} />
        {Array.from({ length: N }, (_, i) => {
          const live = i < liveN;
          return (
            <mesh key={i} position={[DX, DH * (i + 0.5), 0]}>
              <cylinderGeometry args={[R, R, DH * 0.84, 64]} />
              <meshStandardMaterial color={live ? "#6b7480" : RED} emissive={live ? "#6b7480" : RED} emissiveIntensity={live ? 0.1 : 0.28} roughness={0.45} metalness={0.1} />
            </mesh>
          );
        })}
      </Stage>
      <Pool x={P([DX, 0, 0.6]).x} y={P([DX, 0, 0.6]).y} w={700} color={RED} />
      <Shade to={900} />
      <At p={P([DX, DH * N, 0])} dy={-70}>
        <Tag color={RED} size={52}>
          disk full
        </Tag>
      </At>
      <At p={P([DX + R, DH * (liveN + (N - liveN) / 2), 0])} dx={140}>
        <Tag color={RED} size={38}>
          dead rows
          <br />+{ADDED} MB
        </Tag>
      </At>
      <At p={P([DX + R, (DH * liveN) / 2, 0])} dx={140}>
        <Tag color="#f2efe9" size={38}>
          live rows
          <br />
          {H.table[0]} MB
        </Tag>
      </At>
      <Pills left={1040}>
        <Pill color={RED}>
          <BinIcon />
          AUTOVACUUM
        </Pill>
        <Pill>
          <LayersIcon />
          DEAD ROWS
        </Pill>
      </Pills>
      <Head />
      <div style={{ position: "absolute", left: 96, top: 300, transform: "rotate(-4deg)", background: RED, color: BG, fontFamily: SANS, fontWeight: 800, fontSize: 150, lineHeight: 1, padding: "24px 40px 30px", borderRadius: 22, boxShadow: "0 18px 50px rgba(0,0,0,.55)" }}>READ-ONLY</div>
      <div style={{ position: "absolute", left: 100, top: 600, fontFamily: SANS, fontWeight: 800, fontSize: 124, color: FG }}>writes stopped</div>
      <div style={{ position: "absolute", left: 104, top: 790, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
      <div style={{ position: "absolute", left: 100, top: 840, fontFamily: SANS, fontWeight: 700, fontSize: 80, color: LIGHT }}>it started with a search</div>
      <Flask />
    </AbsoluteFill>
  );
};

/** C in 3D: the time line. Left of the report's start the old copies are gone; right of it they pile up. */
export const ThumbWall3D: React.FC = () => {
  const pos: V3 = [0.6, 6.6, 17.5];
  const look: V3 = [1.85, 3.75, 0];
  const X = (k: number) => k * 1.25 + 0.6;
  const P = (pt: V3) => proj(pos, look, 38, pt, TW, TH);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={pos} look={look} fov={38} width={TW} height={TH}>
        <pointLight position={[4, 8, 6]} intensity={30} distance={24} />
        <pointLight position={[X(3), 4, 4]} intensity={12} distance={10} color={RED} />
        {[-4, -3, -2, -1].map((k) => (
          <Block key={k} p={[X(k), 0.04, 0]} s={[1.0, 0.06, 1.0]} color={GRAY} glow={0.04} opacity={0.6} />
        ))}
        {[0, 1, 2, 3, 4, 5, 6].map((k) =>
          [0, 1, 2].map((j) => <Block key={`${k}-${j}`} p={[X(k), 0.5 + j * 1.05, 0]} s={[1.0, 0.95, 1.0]} color={RED} glow={0.24} />),
        )}
        {/* cleanup: stopped at the wall */}
        <Block p={[X(-0.5) - 0.32, 1.7, 0]} s={[0.14, 3.4, 1.5]} color={GREEN} glow={0.6} opacity={0.9} />
        {/* the wall: where the report started */}
        <Block p={[X(-0.5), 2.2, 0]} s={[0.09, 4.4, 2.6]} color={FG} glow={0.5} opacity={0.92} />
      </Stage>
      <Pool x={P([X(3), 0, 0.8]).x} y={P([X(3), 0, 0.8]).y} w={1100} color={RED} />
      <At p={P([X(-0.5), 4.4, 0])} dy={-50}>
        <Tag color="#f2efe9" size={38}>
          report started
        </Tag>
      </At>
      <At p={P([X(-3.6), 1.7, 0])}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 60, color: GREEN, textShadow: "0 4px 14px rgba(0,0,0,.8)" }}>cleanup stops here</div>
      </At>
      <At p={P([X(3), 0, 0.9])} dy={72}>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 76, color: RED, textShadow: "0 4px 14px rgba(0,0,0,.8)" }}>kept: {fmt(LAST.dead)}</div>
      </At>
      <Pills left={1000}>
        <Pill color={RED}>
          <BinIcon />
          AUTOVACUUM
        </Pill>
        <Pill>
          <ClockIcon />
          LONG TRANSACTION
        </Pill>
      </Pills>
      <Head />
      <div style={{ position: "absolute", left: 100, top: 240, fontFamily: SANS, fontWeight: 800, fontSize: 116, color: FG, whiteSpace: "nowrap" }}>1 report, still open</div>
      <div style={{ position: "absolute", left: 104, top: 400, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
      <Flask />
    </AbsoluteFill>
  );
};
