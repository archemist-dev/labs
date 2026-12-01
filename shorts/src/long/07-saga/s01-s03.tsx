// Scene 1: the cold hook. 3D, moving from frame 0: the card slides into the payment terminal and its lamp turns
// green; the order tray beside it stays empty (3,997 times in the replayed year, 11 a day: logs.json). Then the retry:
// one payment, two order slabs land in the tray, the second one red.
// Scene 3: the problem. Two systems, two steps, and no transaction that covers both.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import logs from "./logs.json";
import { Appear, BASKET, Block, Chip, cl, cue, ease, fade, fmt, Muted, ORDER, ORDER2, proj, Scene, Sfx, Stage, Stamp, Tag, Title, useWin } from "./common";

const CAM = { pos: [1.55, 3.3, 9.6] as [number, number, number], look: [1.55, 2.05, 0] as [number, number, number], fov: 38 };
const P = (pt: [number, number, number]) => proj(CAM.pos, CAM.look, CAM.fov, pt);
const TX = 2.2; // payment terminal
const OX = 5.0; // order tray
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
  const term = P([TX, 2.9, 0.8]);
  const tray = P([OX, 0, 0.9]);
  const trayTop = P([OX, 1.5, 0]);
  return (
    <Scene id="01" noFadeIn>
      <Stage pos={CAM.pos} look={CAM.look} fov={CAM.fov}>
        <pointLight position={[4, 7, 5]} intensity={18} distance={18} />
        {/* payment terminal with its slot and lamp */}
        <Block p={[TX, 1.2, 0]} s={[1.8, 2.4, 1.6]} color="#59616d" glow={0.08} />
        <Block p={[TX - 0.2, 1.62, 0.82]} s={[1.3, 0.1, 0.06]} color="#15171a" glow={0} />
        <Block p={[TX + 0.55, 2.1, 0.82]} s={[0.26, 0.26, 0.08]} color={paid ? GREEN : GRAY} glow={paid ? 0.9 : 0.05} />
        {/* the card: slides in from the left, the camera holds */}
        <Block p={[TX - 2.6 + 2.0 * slide, 1.62, 0.95]} s={[1.15, 0.07, 0.74]} color="#c9ced6" glow={0.12} />
        {/* the link to the order side */}
        <Block p={[(TX + OX) / 2, 0.5, 0]} s={[OX - TX - 2.2, 0.06, 0.06]} color={frame >= at.no ? RED : GRAY} glow={0.2} />
        {/* the order tray: a red frame, empty */}
        <Block p={[OX, 0.08, 0]} s={[2.2, 0.16, 1.7]} color="#2a2e35" glow={0.02} />
        {[
          [0, 0.2, 0.85, 2.2, 0.08],
          [0, 0.2, -0.85, 2.2, 0.08],
          [-1.1, 0.2, 0, 0.08, 1.7],
          [1.1, 0.2, 0, 0.08, 1.7],
        ].map(([x, y, z, w, d], i) => (
          <Block key={i} p={[OX + x, y, z]} s={[w, 0.1, d]} color={frame >= at.no && frame < at.retry ? RED : GRAY} glow={0.35} />
        ))}
        {frame >= at.retry - 4 ? <Block p={[OX, 0.3 + (1 - d1) * 2.2, 0]} s={[1.7, 0.16, 1.2]} color="#c9ced6" glow={0.1} opacity={0.3 + 0.7 * d1} /> : null}
        {frame >= at.dbl - 4 ? <Block p={[OX, 0.54 + (1 - d2) * 2.2, 0]} s={[1.7, 0.16, 1.2]} color={RED} glow={0.3} opacity={0.3 + 0.7 * d2} /> : null}
      </Stage>
      <div style={{ position: "absolute", left: term.x - 300, width: 600, top: term.y - 130, textAlign: "center", opacity: fade(frame, 22) }}>
        <Tag size={64} color={GREEN} style={{ display: "inline-block" }}>paid {BASKET}</Tag>
      </div>
      <div style={{ position: "absolute", left: tray.x - 300, width: 600, top: tray.y + 30, textAlign: "center" }}>
        <Tag size={56} color={frame >= at.no && frame < at.retry ? RED : FG} style={{ display: "inline-block" }}>{frame < at.retry ? "order: none" : frame < at.dbl ? `order ${ORDER}` : `orders ${ORDER} + ${ORDER2}`}</Tag>
      </div>
      <Stamp at={at.dbl + 14} label="1 PAYMENT · 2 ORDERS" color={RED} size={56} style={{ left: trayTop.x - 470, top: trayTop.y - 300 }} />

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
      <Sfx name="impact" from={0} volume={0.3} />
      <Sfx name="reveal" from={at.n} volume={0.4} />
      <Sfx name="stamp" from={at.dbl + 14} volume={0.5} />
    </Scene>
  );
};

// ---- Scene 3 ---------------------------------------------------------------------------------------------------

const CAM3 = { pos: [0, 3.9, 13.5] as [number, number, number], look: [0, 2.15, 0] as [number, number, number], fov: 38 };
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
  const lt = P3([LX, 3.5, 0]);
  const rt = P3([RX, 3.5, 0]);
  const mid = P3([0, 3.9, 0]);
  const wrapX = RX * brk; // slides from the middle to the order side
  const wrapW = 11.4 - 7.4 * brk;
  return (
    <Scene id="03">
      <Title text="Two steps, two systems" at={0} />
      <Stage pos={CAM3.pos} look={CAM3.look} fov={CAM3.fov}>
        <pointLight position={[0, 7, 6]} intensity={16} distance={20} />
        <Block p={[LX, 1.5, 0]} s={[2.6, 3.0, 1.8]} color="#59616d" glow={0.08} />
        <Block p={[RX, 1.5, 0]} s={[2.6, 3.0, 1.8]} color="#59616d" glow={0.08} />
        {[0.7, 1.5, 2.3].map((y) => (
          <React.Fragment key={y}>
            <Block p={[LX, y, 0.92]} s={[2.0, 0.08, 0.04]} color="#2a2e35" glow={0} />
            <Block p={[RX, y, 0.92]} s={[2.0, 0.08, 0.04]} color="#2a2e35" glow={0} />
          </React.Fragment>
        ))}
        <Block p={[LX + 0.9, 2.65, 0.93]} s={[0.22, 0.22, 0.06]} color={frame >= at.take ? GREEN : GRAY} glow={frame >= at.take ? 0.9 : 0.05} />
        <Block p={[RX + 0.9, 2.65, 0.93]} s={[0.22, 0.22, 0.06]} color={failed ? RED : GRAY} glow={failed ? 0.9 : 0.05} />
        {/* the call between them */}
        <Block p={[0, 1.5, 0]} s={[4.4 * ease(interpolate(frame, [at.create - 6, at.create + 16], [0, 1], cl)), 0.07, 0.07]} color={failed ? RED : LIGHT} glow={0.3} />
        {/* the transaction: wraps both for a moment, then only reaches your own side */}
        {wrap > 0 ? <Block p={[wrapX, 1.6, 0]} s={[wrapW, 3.6, 2.4]} color={brk > 0.5 ? GRAY : GREEN} glow={0.25} opacity={0.16 * wrap} /> : null}
      </Stage>
      <div style={{ position: "absolute", left: l.x - 400, width: 800, top: l.y + 24, textAlign: "center" }}>
        <Tag size={60} style={{ display: "inline-block" }}>payment provider</Tag>
      </div>
      <div style={{ position: "absolute", left: r.x - 400, width: 800, top: r.y + 24, textAlign: "center" }}>
        <Tag size={60} style={{ display: "inline-block" }}>order service</Tag>
      </div>
      <Appear at={at.take} style={{ left: lt.x - 400, width: 800, top: lt.y - 120, textAlign: "center" }}>
        <Chip size={52} color={GREEN}>1 · take the money</Chip>
      </Appear>
      <Appear at={at.create} style={{ left: rt.x - 400, width: 800, top: rt.y - 120, textAlign: "center" }}>
        <Chip size={52} color={failed ? RED : LIGHT}>2 · create the order</Chip>
      </Appear>
      <Appear at={at.tx} until={at.fails - 10} style={{ left: mid.x - 600, width: 1200, top: 250, textAlign: "center" }}>
        <Tag size={64} color={brk > 0.5 ? RED : FG} style={{ display: "inline-block" }}>{brk > 0.5 ? "no transaction covers both" : "one transaction?"}</Tag>
      </Appear>
      <div style={{ position: "absolute", left: 120, right: 120, top: 250, display: "flex", gap: 30, alignItems: "center" }}>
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
      <Appear at={at.taken} style={{ left: 0, right: 0, top: 1290, textAlign: "center" }}>
        <Tag size={76} style={{ display: "inline-block" }}>
          <span style={{ color: GREEN }}>money taken</span>
          <span style={{ color: MUTED }}> · </span>
          <span style={{ color: RED, opacity: fade(frame, at.none) }}>no order</span>
        </Tag>
      </Appear>
      <Sfx name="buzz" from={at.fails} volume={0.3} />
    </Scene>
  );
};
