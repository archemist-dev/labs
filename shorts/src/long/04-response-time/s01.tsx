// Scene 1: the cold hook. The stage of the whole video, moving from frame 0: the user's phone (left), the server box
// (right), the cable between them. A request makes its three trips while the user's stopwatch runs; the server's
// stopwatch shows what the log says, 4.8 ms. Then 183x, then the same two numbers for 1,000 requests on a clock
// face of 15 minutes (4.8 s of work, 14 min 47 s of waiting, added up), then the wait splits into its parts.
// Every number is from logs.json (04-response-time/long_video_data.py).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { Cable3D } from "../07-saga/objects";
import { Appear, cl, cue, ease, fade, glide, Muted, proj, Scene, Sounds, Stage, Tag, useWin } from "./common";
import logs from "./logs.json";
import { ClockFace, PHONE, Phone3D, PhoneScreen, SERVER, Server3D, Stopwatch } from "./objects";

export const CAM = { pos: [0, 3.5, 11.5] as [number, number, number], look: [0, 2.9, 0] as [number, number, number], fov: 38 };
export const P = (pt: [number, number, number]) => proj(CAM.pos, CAM.look, CAM.fov, pt);
export const PX = -4.5; // the phone
export const SX = 4.2; // the server
export const PS = 1.25; // the scale of the phone on the stage
export const SS = 1.2; // and of the server
export const CABLE = { x1: PX + (PHONE.w / 2) * PS + 0.1, x2: SX - (SERVER.w / 2) * SS, y: PHONE.y * PS };

const NEW = logs.sydney.new;
const TRIP = 72; // frames for one round trip on the stage: 1.2 s each way
const PARTS = [NEW.tcp, NEW.tls, NEW.wait];

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("01", w, n);
  const at = { log: c("log."), mine: c("4.8"), user: c("user"), x: c("183"), over: c("Over"), five: c("five"), fifteen: c("fifteen"), split: c("split"), parts: c("parts.") };
  const stop = Math.max(TRIP * 3, at.x + 8); // the answer arrives; the user's stopwatch stops
  // the request: three trips there and back, then it rests
  const tp = interpolate(frame, [0, stop], [0, 3], cl);
  const leg = tp % 1;
  const bead = frame >= stop ? undefined : leg < 0.5 ? glide(leg, 0, 0.5) : 1 - glide(leg, 0.5, 1);
  const working = frame < stop && leg > 0.42 && leg < 0.58; // the request is inside the box
  const turn = interpolate(frame, [0, stop], [0, 3], cl) * 1.4 + (working ? 0.4 : 0);
  const waited = frame >= stop ? NEW.total : Math.round((NEW.total * frame) / stop / 10) * 10;
  const pairWin = useWin(-12, at.over - 2); // there from frame 0: the first frame already shows the running stopwatch
  const clockWin = useWin(at.over, at.split - 2);
  const sweep = ease(interpolate(frame, [at.fifteen - 22, at.fifteen + 14], [0, 1], cl));
  const splitP = ease(interpolate(frame, [at.split, at.parts], [0, 1], cl));

  const ph = P([PX, PHONE.y * PS, 0.12]);
  const phTop = P([PX - (PHONE.w / 2 - 0.1) * PS, (PHONE.y + PHONE.h / 2 - 0.1) * PS, 0.12]);
  const phFoot = P([PX, 0, 0.5]);
  const sv = P([SX, 0.62 * SS, (SERVER.d / 2 + 0.1) * SS]);
  const svFoot = P([SX, 0, 1.0]);
  const screenW = (ph.x - phTop.x) * 2;
  const total = PARTS.reduce((a, b) => a + b, 0);
  const BAR = { left: 330, width: 1900, top: 300, h: 90 }; // in the top band, where the clock was
  return (
    <Scene id="01" noFadeIn>
      <Stage pos={CAM.pos} look={CAM.look} fov={CAM.fov}>
        <pointLight position={[0, 7, 6]} intensity={16} distance={22} />
        <Phone3D x={PX} scale={PS} lit={frame >= stop ? GREEN : undefined} />
        <Cable3D x1={CABLE.x1} x2={CABLE.x2} y={CABLE.y} z={0.3} bead={bead} color={GRAY} />
        <Server3D x={SX} scale={SS} state={frame >= at.mine ? "ok" : "idle"} turn={turn} />
      </Stage>

      {/* the phone's screen and the two names */}
      <PhoneScreen width={screenW} t={frame} done={frame >= stop} style={{ position: "absolute", left: phTop.x, top: phTop.y }} />
      <div style={{ position: "absolute", left: phFoot.x - 300, width: 600, top: phFoot.y + 18, textAlign: "center" }}>
        <Tag size={56} style={{ display: "inline-block" }}>the user</Tag>
      </div>
      <div style={{ position: "absolute", left: svFoot.x - 300, width: 600, top: svFoot.y + 4, textAlign: "center" }}>
        <Tag size={56} style={{ display: "inline-block" }}>the server</Tag>
      </div>
      {/* the log line on the server's front panel */}
      <div style={{ position: "absolute", left: sv.x - 300, width: 600, top: sv.y - 24, textAlign: "center", opacity: 0.35 + 0.65 * fade(frame, at.log - 6) }}>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 38, color: frame >= at.mine ? GREEN : LIGHT, whiteSpace: "nowrap" }}>GET /order 200 {NEW.app} ms</span>
      </div>

      {/* the two stopwatches and the ratio */}
      <div style={{ position: "absolute", inset: 0, opacity: pairWin }}>
        <Stopwatch style={{ position: "absolute", left: 150, top: 130 }} p={frame / stop} running={frame < stop} value={`${waited} ms`} label="the user waited" color={frame >= at.user ? RED : FG} size={250} />
        <Appear at={at.mine - 4} style={{ left: 1560, top: 130 }}>
          <Stopwatch p={NEW.app / NEW.total} value={`${NEW.app} ms`} label="the server worked · its log" color={GREEN} size={250} />
        </Appear>
        <Appear at={at.x - 4} style={{ left: 0, right: 0, top: 470, textAlign: "center" }}>
          <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 190, color: FG, textShadow: "0 6px 24px #000" }}>{logs.ratio}x</span>
          <Muted size={48} style={{ marginTop: -8 }}>longer</Muted>
        </Appear>
      </div>

      {/* the same two numbers for 1,000 requests */}
      <div style={{ position: "absolute", inset: 0, opacity: clockWin }}>
        <div style={{ position: "absolute", left: 1060, top: 70 }}>
          <ClockFace size={440} total={900} wait={logs.per_1000.wait_s} work={logs.per_1000.work_s} p={sweep} showWork={frame >= at.five - 4} />
        </div>
        <Appear at={at.over} style={{ left: 120, width: 880, top: 80, textAlign: "right" }}>
          <Tag size={84} mono>1,000</Tag>
          <Muted size={56}>requests</Muted>
        </Appear>
        <Appear at={at.five - 4} style={{ left: 120, width: 880, top: 310, textAlign: "right" }}>
          <Tag size={110} mono color={GREEN}>{logs.per_1000.work_s} s</Tag>
          <Muted size={48}>the server worked</Muted>
        </Appear>
        <Appear at={at.fifteen - 4} style={{ left: 1560, top: 170 }}>
          <Tag size={130} mono color={RED}>{logs.per_1000.wait_min} min {logs.per_1000.wait_sec} s</Tag>
          <Muted size={48}>the users waited, added up</Muted>
        </Appear>
      </div>

      {/* the wait splits into its parts */}
      <Appear at={at.split - 4} style={{ left: BAR.left, top: BAR.top, width: BAR.width, height: BAR.h }}>
        {PARTS.map((v, i) => {
          const x0 = (PARTS.slice(0, i).reduce((a, b) => a + b, 0) / total) * BAR.width;
          const gap = i * 26 * splitP;
          return <div key={i} style={{ position: "absolute", left: x0 + gap - 26 * splitP, top: 0, width: (v / total) * BAR.width, height: BAR.h, borderRadius: 12, background: RED, opacity: 0.85 }} />;
        })}
        {/* the 4.8 ms of work, to scale, inside the last part */}
        <div style={{ position: "absolute", left: BAR.width + 26 * splitP - (NEW.app / total) * BAR.width - 80, top: -8, width: Math.max(8, (NEW.app / total) * BAR.width), height: BAR.h + 16, borderRadius: 4, background: GREEN, opacity: splitP }} />
        <div style={{ position: "absolute", left: BAR.width + 26 * splitP - 430, top: -68, width: 700, textAlign: "center", opacity: splitP }}>
          <Tag size={44} color={GREEN} style={{ display: "inline-block" }}>your code</Tag>
        </div>
      </Appear>
      <Sounds list={[["impact", 0, 0.3], ["ping", 2, 0.25], ["pop", at.mine - 4, 0.3], ["tick", at.user, 0.25], ["reveal", at.x - 4, 0.4], ["whoosh", at.over, 0.25], ["pop", at.five - 4, 0.25], ["counter", at.fifteen - 22, 0.3], ["success", stop, 0.2], ["pop", at.split, 0.3]]} />
    </Scene>
  );
};
