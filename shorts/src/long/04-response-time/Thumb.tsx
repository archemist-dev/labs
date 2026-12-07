// Thumbnails for the Response Time long video, 1920x1080, three concepts for YouTube "Test & compare" (title and
// thumbnail pairs; see the studio note). No cover shares a word with its title.
//   ThumbCode  (stakes): the wait as a clock face, the code's 4.8 ms as a thin green slice: "99% NOT CODE"
//   ThumbRuns  (big numbers): the p99 of the two runs at 70% load: 56 ms and 270 ms
//   Thumb3D    (the mechanism, 3D): the video's own stage, phone, cable with its padlock and server: "3 ROUND TRIPS"
// Every number is from logs.json. No tech logo: the topic tests no single technology. Gold only as the line.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, GRAY, GREEN, LIGHT, MONO, RED, SANS } from "../../theme";
import { Cable3D } from "../07-saga/objects";
import { proj, Stage } from "./common";
import logs from "./logs.json";
import { ClockFace, Dial, Padlock, PHONE, Phone3D, PhoneScreen, SERVER, Server3D } from "./objects";

export const TW = 1920;
export const TH = 1080;
const NEW = logs.sydney.new;
const P99 = logs.steps.find((s) => s.load === 70)!.p99;

const Flask: React.FC = () => (
  <Img src={staticFile("long/archemist-logo-transparent-512.png")} style={{ position: "absolute", right: 70, bottom: 60, width: 150, height: 150, opacity: 0.9 }} />
);
const Line: React.FC<{ left: number; top: number }> = ({ left, top }) => <div style={{ position: "absolute", left, top, width: 300, height: 14, borderRadius: 7, background: GOLD }} />;

/** Stakes: of the 887 ms the user waited, the code worked 4.8 ms. */
export const ThumbCode: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <div style={{ position: "absolute", left: 92, top: 70, fontFamily: MONO, fontWeight: 800, fontSize: 330, color: RED, lineHeight: 1 }}>99%</div>
    <div style={{ position: "absolute", left: 96, top: 430, fontFamily: SANS, fontWeight: 800, fontSize: 190, color: FG, lineHeight: 1, whiteSpace: "nowrap" }}>NOT CODE</div>
    <Line left={104} top={660} />
    <div style={{ position: "absolute", left: 100, top: 730, fontFamily: MONO, fontWeight: 800, fontSize: 130, color: GREEN, lineHeight: 1 }}>{NEW.app} ms</div>
    <div style={{ position: "absolute", left: 104, top: 880, fontFamily: SANS, fontWeight: 700, fontSize: 76, color: LIGHT }}>of work</div>
    <div style={{ position: "absolute", left: 1170, top: 170 }}>
      <ClockFace size={680} total={NEW.total} wait={NEW.total} work={NEW.app} p={1} showWork minDeg={3.2} />
    </div>
    <Flask />
  </AbsoluteFill>
);

/** Big numbers: one load test, run twice. The slowest 1% at 70% load. */
export const ThumbRuns: React.FC = () => {
  const K = 1500 / P99[1];
  return (
    <AbsoluteFill style={{ background: BG }}>
      <div style={{ position: "absolute", left: 96, top: 70, fontFamily: SANS, fontWeight: 800, fontSize: 96, color: LIGHT }}>run 1</div>
      <div style={{ position: "absolute", left: 92, top: 170, fontFamily: MONO, fontWeight: 800, fontSize: 230, color: FG, lineHeight: 1, whiteSpace: "nowrap" }}>{P99[0]} ms</div>
      <div style={{ position: "absolute", left: 100, top: 420, width: P99[0] * K, height: 56, borderRadius: 12, background: GRAY }} />
      <Line left={104} top={530} />
      <div style={{ position: "absolute", left: 96, top: 580, fontFamily: SANS, fontWeight: 800, fontSize: 96, color: LIGHT }}>run 2</div>
      <div style={{ position: "absolute", left: 92, top: 680, fontFamily: MONO, fontWeight: 800, fontSize: 270, color: RED, lineHeight: 1, whiteSpace: "nowrap" }}>{P99[1]} ms</div>
      <div style={{ position: "absolute", left: 100, top: 962, width: P99[1] * K, height: 56, borderRadius: 12, background: RED }} />
      <div style={{ position: "absolute", left: 1330, top: 90 }}>
        <Dial value={70} size={440} />
      </div>
      <Flask />
    </AbsoluteFill>
  );
};

// ---- the 3D cover: the video's stage, held still ---------------------------------------------------------------
const CAM = { pos: [1.0, 3.5, 10.4] as [number, number, number], look: [1.0, 2.75, 0] as [number, number, number], fov: 38 };
const P = (pt: [number, number, number]) => proj(CAM.pos, CAM.look, CAM.fov, pt, TW, TH);
const PX = -3.6;
const SX = 3.9;
const PS = 1.1;
const SS = 1.15;
const X1 = PX + (PHONE.w / 2) * PS + 0.1;
const X2 = SX - (SERVER.w / 2) * SS;
const CY = PHONE.y * PS;

export const Thumb3D: React.FC = () => {
  const ph = P([PX, PHONE.y * PS, 0.12]);
  const phTop = P([PX - (PHONE.w / 2 - 0.1) * PS, (PHONE.y + PHONE.h / 2 - 0.1) * PS, 0.12]);
  const sv = P([SX, 0.62 * SS, (SERVER.d / 2 + 0.1) * SS]);
  const lock = P([X1 + (X2 - X1) * 0.5, CY, 0.3]);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage pos={CAM.pos} look={CAM.look} fov={CAM.fov} width={TW} height={TH}>
        <pointLight position={[1, 6, 6]} intensity={22} distance={22} />
        <Phone3D x={PX} scale={PS} lit={LIGHT} />
        <Cable3D x1={X1} x2={X2} y={CY} z={0.3} color={RED} />
        {[0.2, 0.5, 0.8].map((u) => (
          <mesh key={u} position={[X1 + (X2 - X1) * u, CY, 0.3]}>
            <sphereGeometry args={[0.24, 28, 20]} />
            <meshStandardMaterial color="#f2efe9" emissive="#f2efe9" emissiveIntensity={0.9} />
          </mesh>
        ))}
        <Server3D x={SX} scale={SS} state="ok" turn={0.3} />
      </Stage>
      <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 400, background: `linear-gradient(180deg, ${BG} 0%, ${BG} 80%, rgba(0,0,0,0) 100%)` }} />
      <PhoneScreen width={(ph.x - phTop.x) * 2} t={0} style={{ position: "absolute", left: phTop.x, top: phTop.y }} />
      <div style={{ position: "absolute", left: sv.x - 300, width: 600, top: sv.y - 26, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 36, color: GREEN, whiteSpace: "nowrap" }}>GET /order 200 {NEW.app} ms</div>
      <div style={{ position: "absolute", left: lock.x - 55, top: lock.y + 40 }}>
        <Padlock closed={1} size={110} color={RED} />
      </div>
      <div style={{ position: "absolute", left: 92, top: 44, fontFamily: SANS, fontWeight: 800, fontSize: 190, color: FG, lineHeight: 1, whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: MONO, color: RED }}>3</span> ROUND TRIPS
      </div>
      <Line left={104} top={254} />
      <div style={{ position: "absolute", left: 100, top: 284, fontFamily: MONO, fontWeight: 800, fontSize: 104, color: RED, lineHeight: 1, whiteSpace: "nowrap" }}>
        {logs.setup_ms} ms <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 70, color: LIGHT }}>of setup</span>
      </div>
      <Flask />
    </AbsoluteFill>
  );
};
