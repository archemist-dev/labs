// The stage, as one component: the user's phone (left), the server box (right) and the cable between them, in 3D,
// with the flat labels on top (the phone's screen, the log line, the padlock, the message's name). Scenes 3 and 5
// place it at any size; scene 1 has its own copy with the hook's extra pieces.
import React from "react";
import { GRAY, GREEN, LIGHT, MONO, RED } from "../../theme";
import { Cable3D } from "../07-saga/objects";
import { LH, LW, proj, Stage, Tag } from "./common";
import logs from "./logs.json";
import { Lamp, Padlock, PHONE, Phone3D, PhoneScreen, SERVER, Server3D } from "./objects";

const PX = -4.5;
const SX = 4.2;
const PS = 1.25;
const SS = 1.2;
const X1 = PX + (PHONE.w / 2) * PS + 0.1;
const X2 = SX - (SERVER.w / 2) * SS;
const CY = PHONE.y * PS;

export type StageState = {
  t: number; // the frame, for the spinner
  bead?: number; // 0..1 along the cable, phone to server
  cable?: number; // 0..1 of the cable drawn (a new connection is drawn from nothing)
  lock?: number; // 0..1 the padlock closing; undefined = no padlock
  turn?: number; // the gear's angle
  state?: Lamp;
  done?: boolean; // the answer is on the phone
  message?: string; // the name of the message that is flying
  logLit?: boolean;
  names?: boolean;
  cableColor?: string;
};

export const StageView: React.FC<{ s: StageState; left?: number; top?: number; width?: number; height?: number; dist?: number; lookY?: number; lookX?: number }> = ({ s, left = 0, top = 0, width = LW, height = LH, dist = 11.5, lookY = 2.9, lookX = 0 }) => {
  const pos: [number, number, number] = [lookX, lookY + 0.6, dist];
  const look: [number, number, number] = [lookX, lookY, 0];
  const P = (pt: [number, number, number]) => proj(pos, look, 38, pt, width, height);
  const k = (height / LH) * (11.5 / dist); // label scale: follows the height of the view and the camera's distance
  const ph = P([PX, PHONE.y * PS, 0.12]);
  const phTop = P([PX - (PHONE.w / 2 - 0.1) * PS, (PHONE.y + PHONE.h / 2 - 0.1) * PS, 0.12]);
  const phFoot = P([PX, 0, 0.5]);
  const sv = P([SX, 0.62 * SS, (SERVER.d / 2 + 0.1) * SS]);
  const svFoot = P([SX, 0, 1.0]);
  const mid = P([(X1 + X2) / 2, CY, 0.3]);
  const cable = s.cable ?? 1;
  return (
    <div style={{ position: "absolute", left, top, width, height }}>
      <Stage pos={pos} look={look} fov={38} width={width} height={height}>
        <pointLight position={[0, 7, 6]} intensity={16} distance={22} />
        <Phone3D x={PX} scale={PS} lit={s.done ? GREEN : undefined} />
        <Cable3D x1={X1} x2={X2} y={CY} z={0.3} draw={cable} bead={cable >= 1 ? s.bead : undefined} color={s.cableColor ?? GRAY} />
        <Server3D x={SX} scale={SS} state={s.state ?? "idle"} turn={s.turn ?? 0} />
      </Stage>
      <PhoneScreen width={(ph.x - phTop.x) * 2} t={s.t} done={s.done} style={{ position: "absolute", left: phTop.x, top: phTop.y }} />
      {s.names !== false ? (
        <>
          <div style={{ position: "absolute", left: phFoot.x - 300, width: 600, top: phFoot.y + 18 * k, textAlign: "center" }}>
            <Tag size={56 * k} style={{ display: "inline-block" }}>the user</Tag>
          </div>
          <div style={{ position: "absolute", left: svFoot.x - 300, width: 600, top: svFoot.y + 4 * k, textAlign: "center" }}>
            <Tag size={56 * k} style={{ display: "inline-block" }}>the server</Tag>
          </div>
        </>
      ) : null}
      <div style={{ position: "absolute", left: sv.x - 300, width: 600, top: sv.y - 24 * k, textAlign: "center", opacity: s.logLit ? 1 : 0.4 }}>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 38 * k, color: s.logLit ? GREEN : LIGHT, whiteSpace: "nowrap" }}>GET /order 200 {logs.sydney.new.app} ms</span>
      </div>
      {s.lock !== undefined && cable > 0.5 ? (
        <div style={{ position: "absolute", left: mid.x - 45 * k, top: mid.y + 24 * k }}>
          <Padlock closed={s.lock} size={90 * k} color={s.lock >= 1 ? GREEN : RED} />
        </div>
      ) : null}
    </div>
  );
};

/** One request on a connection: `p` 0..1 over a round trip gives the bead's place and whether it is in the box. */
export const tripBead = (p: number) => {
  const q = Math.min(1, Math.max(0, p));
  const u = q < 0.5 ? q * 2 : 2 - q * 2;
  return { bead: 0.5 - 0.5 * Math.cos(Math.PI * u), inBox: q > 0.44 && q < 0.56 };
};
