// Week 10 Short "The 5 ms server that takes 790 ms": one stage (Stage3D) in every scene; the band above it holds one
// number and one bar per idea. Red = a trip spent on setup, off-white = the request itself, green = the win.
// Numbers from data.json (11-edge-handshake/video_data.py).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Follow } from "../../components/Follow";
import { Title } from "../../components/parts";
import { Sfx, useCue } from "../../components/Shell";
import { FG, GREEN, LIGHT, RED } from "../../theme";
import { BAND, Check, EDGE as LINE, L, T, clamp, ease, fade, sine } from "../08-table-bloat/Short2";
import data from "./data.json";
import { roundTrip, Stage, type Line } from "./Stage3D";

const S = data.shown;
const PX = 800 / S.direct; // the band's bar: px per ms
const run = (frame: number, from: number, to: number) => interpolate(frame, [from, to], [0, 1], clamp);
const setup = (lane: number) => (lane < 2 ? RED : FG);

const Num: React.FC<{ n: React.ReactNode; label?: string; color?: string; opacity?: number; top?: number }> = ({ n, label, color = FG, opacity = 1, top = BAND - 10 }) => (
  <div style={{ position: "absolute", left: L, top, display: "flex", alignItems: "baseline", gap: 24, opacity, whiteSpace: "nowrap" }}>
    <span style={{ ...T.number, fontSize: 120, color }}>
      {n}
      <span style={{ fontSize: 60 }}> ms</span>
    </span>
    {label ? <span style={T.label}>{label}</span> : null}
  </div>
);

/** The wait as a bar, to scale: one piece per trip. */
const Bar: React.FC<{ top: number; parts: { ms: number; color: string; p: number; label?: string }[]; opacity?: number }> = ({ top, parts, opacity = 1 }) => (
  <div style={{ position: "absolute", left: L, top, display: "flex", gap: 6, opacity }}>
    {parts.map((s, i) => (
      <div key={i} style={{ width: Math.max(8, s.ms * PX) }}>
        <div style={{ width: `${100 * s.p}%`, height: 34, borderRadius: 8, background: s.color }} />
        {s.label ? <div style={{ ...T.note, marginTop: 10, color: FG, opacity: s.p > 0.3 ? 1 : 0 }}>{s.label}</div> : null}
      </div>
    ))}
  </div>
);

// ---- 1. Hook: 4.8 ms of work, 790 ms of waiting -----------------------------------------------------------------------------
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const five = useCue("five", 40);
  const syd = useCue("syd", 110);
  const n = useCue("n", 170);
  const start = -14; // the first trip is already on its way in the first frame
  const p = (frame - start) / (n - start);
  const trip = Math.min(2, Math.floor(p * 3));
  const u = roundTrip(p * 3 - trip);
  const count = frame >= n ? S.direct : Math.floor((S.direct * run(frame, syd, n)) / 50) * 50;
  return (
    <>
      <Stage phone={frame >= n ? "done" : "waiting"} serverLit={frame >= five && frame < syd} lines={[{ from: "phone", lane: 1, color: LIGHT, opacity: 0.55 }]} beads={p < 1 ? [{ path: "phone", lane: 1, u }] : []} />
      <Title text="A fast server, far away" />
      <Num n={S.app} label="server" color={GREEN} opacity={1 - fade(frame, syd - 8, 8)} />
      <Num n={count} label="user in Sydney" opacity={fade(frame, syd - 2, 8)} />
      <Bar top={BAND + 146} opacity={fade(frame, syd - 2, 8)} parts={[{ ms: S.direct, color: RED, p: run(frame, syd, n) }]} />
      <Sfx name="success" at={five} volume={0.2} />
      <Sfx name="counter" at={syd} volume={0.25} />
      <Sfx name="error-thud" at={n} volume={0.25} />
    </>
  );
};

// ---- 2. Three trips -----------------------------------------------------------------------------------------------------------
const Trips: React.FC = () => {
  const frame = useCurrentFrame();
  const three = useCue("three", 120);
  const cues = [useCue("tcp", 190), useCue("tls", 220), useCue("req", 260)];
  const each = useCue("each", 290);
  // one trip at a time: each ends before the next begins, the line, its bead and its piece of the bar together
  const from = cues.map((c) => c - 6);
  const to = [from[1] - 2, from[2] - 2, from[2] + 36];
  const trip = (i: number) => sine(run(frame, from[i], to[i]));
  return (
    <>
      <Stage
        phone="waiting"
        lines={cues.map((_, i): Line => ({ from: "phone", lane: i, color: setup(i), draw: trip(i) }))}
        beads={cues.map((_, i) => ({ path: "phone" as const, lane: i, u: frame < from[i] || frame > to[i] ? -1 : trip(i) }))}
      />
      <Title text="New HTTPS connection" />
      <div style={{ position: "absolute", left: L, top: BAND - 10, display: "flex", alignItems: "baseline", gap: 24, opacity: fade(frame, three - 4, 8) }}>
        <span style={{ ...T.number, fontSize: 120, color: FG }}>3</span>
        <span style={T.label}>round trips</span>
        <span style={{ ...T.label, opacity: fade(frame, each - 4, 8) }}>· about {S.trip} ms each</span>
      </div>
      <Bar top={BAND + 146} parts={["connect", "encrypt", "request"].map((label, i) => ({ ms: S.direct / 3 - 5, color: setup(i), label, p: trip(i) }))} />
      {cues.map((c, i) => (
        <Sfx key={i} name="whoosh-low" at={c - 8} volume={0.2} />
      ))}
      <Sfx name="tick" at={each} volume={0.2} />
    </>
  );
};

// ---- 3. The edge: two short trips, one long one ------------------------------------------------------------------------------
const Edge: React.FC = () => {
  const frame = useCurrentFrame();
  const edge = useCue("edge", 30);
  const two = useCue("two", 110);
  const keeps = useCue("keeps", 160);
  const cf = useCue("cf", 230);
  const n = useCue("n", 260);
  const hop = 26;
  const open = sine(run(frame, keeps - 4, keeps + 30));
  const go = keeps + 30; // the request on the open connection
  const done = frame >= n;
  const beads = [0, 1].map((i) => ({ path: "short" as const, u: frame < two + i * hop || frame >= two + (i + 1) * hop ? -1 : roundTrip(run(frame, two + i * hop, two + (i + 1) * hop)), color: RED }));
  const long = { path: "edge" as const, lane: 0, u: frame < go || done ? -1 : roundTrip(run(frame, go, n)) };
  return (
    <>
      <Stage phone={done ? "done" : "waiting"} edge={ease(run(frame, edge - 6, edge + 14))} icon={frame >= cf - 4 ? 1 : 0} lines={[{ from: "edge", lane: 0, color: GREEN, draw: open, thick: 1.4 }]} beads={[...beads, long]} />
      <Title text="An edge near the user" />
      <Num n={S.direct} color={LIGHT} opacity={1 - fade(frame, n - 6, 6)} />
      <Num n={S.edge} color={GREEN} opacity={fade(frame, n - 2, 8)} />
      <Bar top={BAND + 146} opacity={0.4} parts={[0, 1, 2].map((i) => ({ ms: S.direct / 3 - 5, color: setup(i), p: 1 }))} />
      <Bar
        top={BAND + 194}
        parts={[
          { ms: 1, color: RED, p: frame >= two + hop ? 1 : 0 },
          { ms: 3, color: RED, p: frame >= two + 2 * hop ? 1 : 0 },
          { ms: S.edge - 12, color: GREEN, p: run(frame, go, n) },
        ]}
      />
      <Sfx name="power-up" at={edge - 4} volume={0.25} />
      <Sfx name="pop" at={two} volume={0.2} />
      <Sfx name="pop" at={two + hop} volume={0.2} />
      <Sfx name="lock" at={keeps + 20} volume={0.2} />
      <Sfx name="success" at={n} volume={0.3} />
    </>
  );
};

/** Seconds without a request: the hand stops where the connection closes. */
const Clock: React.FC<{ s: number; closed: boolean; opacity: number }> = ({ s, closed, opacity }) => {
  const c = 2 * Math.PI * 62;
  return (
    <div style={{ position: "absolute", left: 840, top: BAND - 24, width: 150, height: 150, opacity }}>
      <svg width={150} height={150} viewBox="0 0 150 150">
        <circle cx={75} cy={75} r={62} fill="#14161a" stroke={LINE} strokeWidth={13} />
        <circle cx={75} cy={75} r={62} fill="none" stroke={closed ? RED : LIGHT} strokeWidth={13} strokeDasharray={`${(c * s) / 10} ${c}`} transform="rotate(-90 75 75)" />
      </svg>
      <div style={{ ...T.label, position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: closed ? RED : FG }}>{Math.floor(s)} s</div>
    </div>
  );
};

// ---- 4. One request every 10 s: the connection is gone ------------------------------------------------------------------------
const Quiet: React.FC = () => {
  const frame = useCurrentFrame();
  const ten = useCue("ten", 60);
  const n = useCue("n", 110);
  const closes = useCue("closes", 200);
  const idle = useCue("idle", 250);
  const makes = useCue("makes", 310);
  const step = 21;
  const seconds = frame < closes - 10 ? 10 * run(frame, ten - 20, n - 6) : 5 * run(frame, closes, idle);
  const closed = frame >= idle;
  const gone = 1 - fade(frame, idle, 10);
  return (
    <>
      <Stage
        phone={frame >= n && frame < closes - 10 ? "done" : "waiting"}
        edge={1}
        icon={1}
        edgeBad={closed}
        lines={[
          // neutral until the narration explains it: the 760 comes from this line being closed, so it is not green there
          { from: "edge", lane: 0, color: frame < closes - 10 ? LIGHT : GREEN, thick: 1.4, opacity: frame < closes - 10 ? 0.45 : gone },
          ...[0, 1, 2].map((i): Line => ({ from: "edge", lane: i, color: setup(i), draw: sine(run(frame, makes + i * step, makes + (i + 1) * step)) })),
        ]}
        beads={[{ path: "short", u: frame < n - 34 || frame > n ? -1 : roundTrip(run(frame, n - 34, n)) }]}
      />
      <Title text="One request every 10 s" />
      <Num n={S.quiet} opacity={fade(frame, n - 2, 8)} />
      <Clock s={seconds} closed={closed} opacity={fade(frame, ten - 24, 8)} />
      <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 146, color: RED, opacity: fade(frame, idle, 8) * (1 - fade(frame, makes - 6, 6)) }}>connection closed</div>
      <Bar top={BAND + 146} opacity={frame >= makes ? 1 : 0} parts={[0, 1, 2].map((i) => ({ ms: S.quiet / 3 - 5, color: setup(i), p: run(frame, makes + i * step, makes + (i + 1) * step) }))} />
      <Sfx name="tick" at={ten} volume={0.2} />
      <Sfx name="error-thud" at={n} volume={0.25} />
      <Sfx name="power-down" at={idle} volume={0.3} />
      {[0, 1, 2].map((i) => (
        <Sfx key={i} name="whoosh-low" at={makes + i * step} volume={0.16} />
      ))}
    </>
  );
};

// ---- 5. The setting -------------------------------------------------------------------------------------------------------------
const Setting: React.FC = () => {
  const frame = useCurrentFrame();
  const timeout = useCue("timeout", 20);
  const sixty = useCue("sixty", 40);
  const n = useCue("n", 70);
  const set = frame >= sixty;
  const open = sine(run(frame, sixty, sixty + 24));
  // after the result: requests keep passing on the open connection
  const loop = ((frame - sixty - 24) % 76) / 76;
  return (
    <>
      <Stage phone={frame >= n ? "done" : "waiting"} edge={1} icon={1} edgeBad={!set} lines={[{ from: "edge", lane: 0, color: GREEN, draw: open, thick: 1.4 }]} beads={frame >= sixty + 24 ? [{ path: "edge", lane: 0, u: roundTrip(loop) }] : []} />
      <Title text="One setting" />
      <div style={{ position: "absolute", left: L, top: BAND, opacity: fade(frame, timeout - 12, 8) }}>
        <div style={T.note}>Origin keep-alive timeout</div>
        <div style={{ marginTop: 8, fontFamily: T.number.fontFamily, fontWeight: 800, fontSize: 60, lineHeight: 1 }}>
          <span style={{ color: set ? LIGHT : FG, textDecoration: set ? "line-through" : "none" }}>5 s</span>
          <span style={{ color: GREEN, marginLeft: 40, opacity: fade(frame, sixty - 2, 8) }}>60 s</span>
        </div>
      </div>
      <div style={{ opacity: fade(frame, n - 2, 8) }}>
        <div style={{ position: "absolute", left: 490, top: 0 }}>
          <Num n={S.fixed} color={GREEN} />
        </div>
        <div style={{ position: "absolute", left: 926, top: BAND + 26 }}>
          <Check color={GREEN} size={70} />
        </div>
      </div>
      <Bar top={BAND + 146} opacity={0.4} parts={[0, 1, 2].map((i) => ({ ms: S.quiet / 3 - 5, color: setup(i), p: 1 }))} />
      <Bar top={BAND + 194} parts={[{ ms: 1, color: RED, p: set ? 1 : 0 }, { ms: 3, color: RED, p: set ? 1 : 0 }, { ms: S.fixed - 12, color: GREEN, p: run(frame, sixty + 8, n) }]} />
      <Sfx name="click" at={sixty} volume={0.35} />
      <Sfx name="success" at={n} volume={0.3} />
    </>
  );
};

export const SCENES: Record<string, React.FC> = { hook: Hook, trips: Trips, edge: Edge, quiet: Quiet, set: Setting, follow: Follow };
