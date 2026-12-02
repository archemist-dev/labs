// Scene 1: the cold hook. 3D, moving from frame 0: the bank card flies to the payment provider (a box in another cloud, its transactions database inside) and a green row
// lands on that database; the order service beside it (an in-house box with the orders database) gets no row, and
// the request between them (POST /orders)
// breaks (3,997 times in the replayed year, 11 a day: logs.json). Then the retry: one payment, two order rows land
// on the orders database, the second one red.
// Scene 3: the problem. Two systems, two steps, and no transaction that covers both.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import logs from "./logs.json";
import { Appear, BASKET, Block, Cable3D, Chip, CloudMark, cl, cue, ease, fade, fmt, Muted, ORDER, ORDER2, SERVICE, Service3D, proj, Scene, Sounds, Stage, Stamp, Tag, PROVIDER, Provider3D, Title, useWin } from "./common";

const CAM = { pos: [1.55, 3.3, 9.6] as [number, number, number], look: [1.55, 2.05, 0] as [number, number, number], fov: 38 };
const P = (pt: [number, number, number]) => proj(CAM.pos, CAM.look, CAM.fov, pt);
const TX = 2.1; // the payment provider
const OX = 5.75; // the order service
const ONCE = logs.rows[0];

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("01", w, n);
  const at = { no: c("No"), replayed: c("replayed"), n: c("3,997"), day: c("Eleven"), fix: c("obvious"), retry: c("retry,"), dbl: c("double") };
  const slide = ease(interpolate(frame, [0, 26], [0, 1], cl));
  const paid = frame >= 24;
  const story = useWin(0, at.fix + 4);
  const turn = useWin(at.fix + 2);
  const drop = (t: number) => ease(interpolate(frame, [t, t + 20], [0, 1], cl));
  const d1 = drop(at.retry - 4);
  const d2 = drop(at.dbl - 4);
  const count = Math.round(ONCE.missing * ease(interpolate(frame, [at.n - 2, at.n + 14], [0, 1], cl)));
  const term = P([TX, PROVIDER.top * 0.78, 0]);
  const tray = P([OX, 0, 0.9]);
  const trayTop = P([OX, SERVICE.ticketTop * 0.78, 0]);
  const none = frame >= at.no && frame < at.retry - 4;
  const req = P([(TX + OX) / 2, 0.6, 0.3]);
  const corner = P([TX - 1.25 * 0.78, 2.8 * 0.78, -0.5 * 0.78]);
  const bead = frame < at.dbl - 24 ? interpolate(frame, [at.retry - 24, at.retry - 4], [0, 1], cl) : interpolate(frame, [at.dbl - 24, at.dbl - 4], [0, 1], cl);
  return (
    <Scene id="01" noFadeIn>
      <Stage pos={CAM.pos} look={CAM.look} fov={CAM.fov}>
        <pointLight position={[4, 7, 5]} intensity={18} distance={18} />
        <Provider3D x={TX} scale={0.78} paid={paid} card={slide} />
        <Cable3D x1={TX + 1.0} x2={OX - 1.0} y={0.6} z={0.3} broken={none} bead={none ? undefined : bead} color={GRAY} />
        <Service3D x={OX} scale={0.78} state={frame < at.no ? "idle" : frame < at.retry ? "bad" : frame < at.dbl ? "ok" : "bad"} tickets={[d1, d2]} ghost={none} />
      </Stage>
      <div style={{ position: "absolute", left: term.x - 270, width: 600, top: term.y - 150, textAlign: "center", opacity: fade(frame, 22) }}>
        <Tag size={64} color={GREEN} style={{ display: "inline-block" }}>paid {BASKET}</Tag>
      </div>
      <div style={{ position: "absolute", left: tray.x - 300, width: 600, top: tray.y + 30, textAlign: "center" }}>
        <Tag size={56} color={frame >= at.no && frame < at.retry ? RED : FG} style={{ display: "inline-block" }}>{frame < at.retry ? "order: none" : frame < at.dbl ? `order ${ORDER}` : `orders ${ORDER} + ${ORDER2}`}</Tag>
      </div>
      <div style={{ position: "absolute", left: req.x - 318, width: 600, top: req.y - 84, textAlign: "center" }}>
        <Tag size={31} mono color={none ? RED : LIGHT} style={{ display: "inline-block" }}>POST /orders</Tag>
      </div>
      <div style={{ position: "absolute", left: corner.x - 62, top: corner.y - 46 }}>
        <CloudMark size={120} color={paid ? GREEN : LIGHT} />
      </div>
      <Stamp at={at.dbl + 14} label="1 PAYMENT · 2 ORDERS" color={RED} size={56} style={{ left: trayTop.x - 420, top: trayTop.y - 150 }} />

      <div style={{ position: "absolute", inset: 0, opacity: story }}>
        <Appear at={0} style={{ left: 160, top: 250 }}>
          <Tag size={104}>The customer paid.</Tag>
        </Appear>
        <Appear at={at.no} style={{ left: 160, top: 400 }}>
          <Tag size={104} color={RED}>No order.</Tag>
        </Appear>
        <Appear at={at.n - 4} style={{ left: 160, top: 620 }}>
          <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 280, color: RED, lineHeight: 1 }}>{fmt(count)}</div>
          <Muted size={56} style={{ marginTop: 10 }}>times in a year of checkouts</Muted>
        </Appear>
        <Appear at={at.day} style={{ left: 160, top: 1040 }}>
          <Tag size={110} mono>
            {logs.a_day} <span style={{ fontFamily: SANS, fontWeight: 700, color: LIGHT }}>a day</span>
          </Tag>
        </Appear>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: turn }}>
        <Appear at={at.fix} style={{ left: 160, top: 300 }}>
          <Muted size={64}>the obvious fix</Muted>
          <Tag size={170}>a retry</Tag>
        </Appear>
        <Appear at={at.dbl} style={{ left: 160, top: 700 }}>
          <Tag size={104} color={RED}>double orders</Tag>
        </Appear>
      </div>
      <Sounds
        list={[
          ["impact", 0, 0.3], ["chime", 22, 0.3], ["buzz", at.no, 0.25], ["reveal", at.n, 0.4], ["pop", at.day, 0.3], ["whoosh", at.fix, 0.25],
          ["print", at.retry - 4, 0.35], ["print", at.dbl - 4, 0.35], ["stamp", at.dbl + 14, 0.5],
        ]}
      />
    </Scene>
  );
};

// ---- Scene 3 ---------------------------------------------------------------------------------------------------

const CAM3 = { pos: [0, 3.6, 13.5] as [number, number, number], look: [0, 1.8, 0] as [number, number, number], fov: 38 };
const P3 = (pt: [number, number, number]) => proj(CAM3.pos, CAM3.look, CAM3.fov, pt);
const LX = -3.6;
const RX = 3.6;

export const Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("03", w, n);
  const at = {
    two: c("two"), systems: c("systems."), take: c("Take"), create: c("create"), tx: c("transaction"), both: c("both."), join: c("join"),
    fails: c("fails,"), times: c("times"), deploy: c("deploy"), taken: c("taken,"), none: c("no", 2),
  };
  const wrap = interpolate(frame, [at.tx - 6, at.tx + 8], [0, 1], cl);
  const brk = ease(interpolate(frame, [at.both, at.both + 24], [0, 1], cl)); // the transaction can't reach the provider
  const failed = frame >= at.fails;
  const l = P3([LX, 0, 1]);
  const r = P3([RX, 0, 1]);
  const lt = P3([LX, 3.55, 0]);
  const rt = P3([RX, 3.55, 0]);
  const callP = interpolate(frame, [at.create - 6, at.create + 20], [0, 1], cl);
  const mid = P3([0, 3.9, 0]);
  const reqm = P3([0, 0.82, 0.3]);
  const ldb = P3([LX, 2.6, -0.5]);
  const corner3 = P3([LX - 1.25 * 1.1, 2.8 * 1.1, -0.5 * 1.1]);
  const rdb = P3([RX, 2.25, -0.5]);
  const wrapX = RX * brk; // slides from the middle to the order side
  const wrapW = 11.4 - 7.4 * brk;
  return (
    <Scene id="03">
      <Title text="Two steps, two systems" at={0} />
      <Stage pos={CAM3.pos} look={CAM3.look} fov={CAM3.fov}>
        <pointLight position={[0, 7, 6]} intensity={16} distance={20} />
        <Provider3D x={LX} scale={1.1} paid={frame >= at.take} card={ease(interpolate(frame, [at.take - 22, at.take], [0, 1], cl))} />
        <Service3D x={RX} scale={1.1} state={failed ? "bad" : "idle"} />
        {/* the connection between them: the message for step 2 */}
        <Cable3D x1={LX + 1.42} x2={RX - 1.42} y={0.82} z={0.3} draw={ease(callP)} bead={failed ? undefined : callP * 0.5} broken={failed} />
        {/* the transaction: wraps both for a moment, then only reaches your own side */}
        {wrap > 0 ? <Block p={[wrapX, 1.95, 0]} s={[wrapW, 4.1, 2.6]} color={brk > 0.5 ? GRAY : GREEN} glow={0.25} opacity={0.16 * wrap} /> : null}
      </Stage>
      <div style={{ position: "absolute", left: l.x - 400, width: 800, top: l.y + 24, textAlign: "center" }}>
        <Tag size={60} style={{ display: "inline-block" }}>payment provider</Tag>
        <Muted size={40} style={{ marginTop: 6 }}>their cloud · e.g. Stripe, Adyen, PayPal</Muted>
      </div>
      <div style={{ position: "absolute", left: r.x - 400, width: 800, top: r.y + 24, textAlign: "center" }}>
        <Tag size={60} style={{ display: "inline-block" }}>order service</Tag>
        <Muted size={40} style={{ marginTop: 6 }}>in-house · your code</Muted>
      </div>
      <div style={{ position: "absolute", left: corner3.x - 70, top: corner3.y - 52 }}>
        <CloudMark size={136} color={frame >= at.take ? GREEN : LIGHT} />
      </div>
      <div style={{ position: "absolute", left: ldb.x - 300, width: 600, top: ldb.y - 30, textAlign: "center" }}>
        <Tag size={38} mono color={MUTED} style={{ display: "inline-block" }}>transactions</Tag>
      </div>
      <div style={{ position: "absolute", left: rdb.x - 300, width: 600, top: rdb.y - 30, textAlign: "center" }}>
        <Tag size={38} mono color={MUTED} style={{ display: "inline-block" }}>orders</Tag>
      </div>
      <Appear at={at.create - 6} style={{ left: mid.x - 300, width: 600, top: reqm.y - 96, textAlign: "center" }}>
        <Tag size={44} mono color={failed ? RED : LIGHT} style={{ display: "inline-block" }}>POST /orders</Tag>
      </Appear>
      <Appear at={at.take} style={{ left: lt.x - 400, width: 800, top: lt.y - 120, textAlign: "center" }}>
        <Chip size={52} color={GREEN}>1 · take the money</Chip>
      </Appear>
      <Appear at={at.create} style={{ left: rt.x - 400, width: 800, top: rt.y - 120, textAlign: "center" }}>
        <Chip size={52} color={failed ? RED : LIGHT}>2 · create the order</Chip>
      </Appear>
      <Appear at={at.tx} until={at.fails - 10} style={{ left: mid.x - 600, width: 1200, top: 232, textAlign: "center" }}>
        <Tag size={64} color={brk > 0.5 ? RED : FG} style={{ display: "inline-block" }}>{brk > 0.5 ? "no transaction covers both" : "one transaction?"}</Tag>
      </Appear>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1205, display: "flex", gap: 30, alignItems: "center", justifyContent: "center" }}>
        {[
          ["fails", at.fails],
          ["times out", at.times],
          ["never runs · a deploy", at.deploy],
        ].map(([label, t]) => (
          <div key={label as string} style={{ opacity: fade(frame, t as number) }}>
            <Chip size={52} color={RED}>step 2 {label}</Chip>
          </div>
        ))}
      </div>
      <Appear at={at.taken} style={{ left: 0, right: 0, top: 1318, textAlign: "center" }}>
        <Tag size={68} style={{ display: "inline-block" }}>
          <span style={{ color: GREEN }}>money taken</span>
          <span style={{ color: MUTED }}> · </span>
          <span style={{ color: RED, opacity: fade(frame, at.none) }}>no order</span>
        </Tag>
      </Appear>
      <Sounds list={[["chime", at.take, 0.3], ["pop", at.create, 0.3], ["whoosh", at.tx - 6, 0.25], ["buzz", at.fails, 0.3], ["pop", at.times, 0.25], ["pop", at.deploy, 0.25], ["alarm", at.taken, 0.18]]} />
    </Scene>
  );
};
