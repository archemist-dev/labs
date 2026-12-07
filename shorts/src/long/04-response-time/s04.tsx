// Scene 4: lab scene 1, one request split into stages. The first row of the real log lands before anything is
// explained (new connection: 887 ms, server app 4.8 ms). Then the three trips Sydney to Frankfurt fly on the globe
// one at a time, each filling its block of a timeline drawn to scale: open the connection (293 ms), make it secure
// (295 ms, the padlock closes), the request (299 ms, with the 4.8 ms of work inside it as a hairline). Then the
// same request on the open connection (one trip, 299 ms), and London on the same scale (44 ms and 17.6 ms).
// Every number is from logs.json (04-response-time/long_video_data.py), run 1, p50.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { Appear, Card, cl, cue, fade, glide, PANEL, Scene, Sounds, Tag, Title } from "./common";
import { arcPoint, CITY, Globe, mixView, project, Trip, View } from "./Globe";
import logs from "./logs.json";
import { Padlock, PhoneIcon, ServerIcon, Stopwatch } from "./objects";

const GW = 1240; // the globe's canvas (left part of the frame)
const GH = 1440;
const rad = Math.PI / 180;
const midFace = (() => {
  const m = CITY.sydney.clone().add(CITY.frankfurt).normalize();
  return [Math.asin(m.y) / rad, Math.atan2(m.x, m.z) / rad] as [number, number];
})();
const FAR: View = { dist: 4.5, face: midFace, dy: 0.05 };
const EUROPE: View = { dist: 2.2, face: [49, 4], dy: 0 };
const S = logs.sydney;
const L = logs.london;
const SCALE = 1150 / S.new.total; // px per ms, one scale for every timeline
const X0 = 1290;
const ms = (v: number) => (v >= 100 ? `${Math.round(v)}` : `${v}`);

const COLS = ["connection", "tcp", "tls", "wait", "total ms", "server app"];
const CW = [250, 140, 140, 150, 180, 250];
const LogRows: React.FC<{ rows: { name: string; r: typeof S.new; at: number; good?: boolean }[]; appAt: number }> = ({ rows, appAt }) => {
  const frame = useCurrentFrame();
  const cell = (i: number): React.CSSProperties => ({ width: CW[i], textAlign: i === 0 ? "left" : "right", flexShrink: 0 });
  return (
    <div style={{ position: "absolute", left: X0, top: 290, width: 1190, boxSizing: "border-box", background: PANEL, border: `4px solid ${GRAY}`, borderRadius: 22, padding: "22px 30px 24px" }}>
      <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 32, color: MUTED, marginBottom: 6 }}>
        {COLS.map((h, i) => (
          <div key={h} style={cell(i)}>{h}</div>
        ))}
      </div>
      {rows.map(({ name, r, at, good }) => {
        const typed = Math.round(interpolate(frame, [at, at + 10], [0, name.length], cl));
        const show = frame >= at + 8;
        return (
          <div key={name} style={{ display: "flex", fontFamily: MONO, fontSize: 44, lineHeight: 1.55, opacity: fade(frame, at, 6), whiteSpace: "nowrap" }}>
            <div style={{ ...cell(0), color: FG }}>{name.slice(0, typed)}</div>
            {[r.tcp, r.tls, r.wait].map((v, i) => (
              <div key={i} style={{ ...cell(i + 1), color: v === 0 ? MUTED : LIGHT, opacity: show ? 1 : 0 }}>{ms(v)}</div>
            ))}
            <div style={{ ...cell(4), fontWeight: 800, color: good ? GREEN : RED, opacity: show ? 1 : 0 }}>{ms(r.total)}</div>
            <div style={{ ...cell(5), fontWeight: 800, color: GREEN, opacity: frame >= Math.max(appAt, at + 8) ? 1 : 0 }}>{r.app}</div>
          </div>
        );
      })}
    </div>
  );
};

/** One timeline, drawn to scale: blocks [ms, label, 0..1 filled]. */
const Line: React.FC<{ top: number; name: string; total: string; at: number; color: string; blocks: { v: number; label?: string; p: number }[]; work?: number }> = ({ top, name, total, at, color, blocks, work = 0 }) => {
  const frame = useCurrentFrame();
  let x = 0;
  const sum = blocks.reduce((a, b) => a + b.v, 0);
  return (
    <div style={{ position: "absolute", left: X0, top, opacity: fade(frame, at) }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
        <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: LIGHT }}>{name}</span>
        <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 48, color, opacity: blocks[blocks.length - 1].p >= 1 ? 1 : 0 }}>{total}</span>
      </div>
      <div style={{ position: "relative", height: 62, marginTop: 6 }}>
        {blocks.map((b, i) => {
          const left = x;
          const w = b.v * SCALE;
          x += w;
          return (
            <div key={i} style={{ position: "absolute", left, top: 0, width: w - 6, height: 62, borderRadius: 10, border: `3px solid ${GRAY}`, boxSizing: "border-box", overflow: "hidden" }}>
              <div style={{ width: `${b.p * 100}%`, height: "100%", background: color, opacity: 0.85 }} />
              {b.label && w > 200 ? <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 700, fontSize: 34, color: FG, opacity: b.p > 0.05 ? 1 : 0.5, whiteSpace: "nowrap" }}>{b.label}</div> : null}
            </div>
          );
        })}
        {work > 0 ? <div style={{ position: "absolute", left: sum * SCALE - 170, top: -8, width: Math.max(6, S.new.app * SCALE), height: 78, borderRadius: 3, background: GREEN, opacity: work }} /> : null}
      </div>
    </div>
  );
};

export const LabStages: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("04", w, n);
  const at = {
    row1: c("0.89"), app: c("4.8"), same: c("same:"), here: c("Here"), rt: c("293"), open: c("Opening"), secure: c("secure,"), setup: c("588"),
    round: c("round"), third: c("travels"), inside: c("inside"), again: c("again,"), row2: c("0.3"), far: c("far"), london: c("London,"), twelve: c("12"), l44: c("44"), l17: c("17.6."), half: c("half"),
  };
  const D = 84; // one trip on the globe: 1.4 s each way
  const syd = (start: number, color: string): Trip => ({ a: CITY.sydney, b: CITY.frankfurt, start, dur: D, color });
  const t0 = syd(at.round, LIGHT);
  const t1 = syd(at.open, LIGHT);
  const t2 = syd(at.secure - 6, LIGHT);
  const t3 = syd(at.third, FG);
  const t4 = syd(at.again - 20, GREEN);
  const turn = glide(frame, at.london - 12, at.london + 33);
  const v = mixView(FAR, EUROPE, turn);
  const lon = (start: number): Trip => ({ a: CITY.london, b: CITY.frankfurt, h: 0.06, start, dur: 44, color: LIGHT, size: 0.4 });
  const lt = [lon(at.twelve - 10), lon(at.twelve + 38), lon(at.l44 - 4), lon(at.l17 - 10)];
  const prog = (t: Trip) => interpolate(frame, [t.start, t.start + t.dur], [0, 1], cl);
  const locked = interpolate(frame, [t2.start + D - 8, t2.start + D + 4], [0, 1], cl);
  const connected = prog(t1) >= 1;
  const pS = project(CITY.sydney, v, GW, GH);
  const pF = project(CITY.frankfurt, v, GW, GH);
  const pL = project(CITY.london, v, GW, GH);
  const pM = project(arcPoint(0.5, CITY.sydney, CITY.frankfurt), v, GW, GH);
  const farLabels = 1 - turn;
  const trips: [Trip, string, string, string][] = [
    [t0, "a round trip", "to the server  →   ←  and back", `${ms(S.new.tcp)} ms`],
    [t1, "1 · open the connection", "SYN  →   ←  SYN-ACK", `${ms(S.new.tcp)} ms`],
    [t2, "2 · make it secure", "ClientHello  →   ←  ServerHello", `${ms(S.new.tls)} ms`],
    [t3, "3 · the request", "GET /order  →   ←  200 OK", `${ms(S.new.wait)} ms`],
    [t4, "the same request, again", "GET /order  →   ←  200 OK", `${ms(S.reused.wait)} ms`],
  ];
  const now = [...trips].reverse().find(([t]) => frame >= t.start - 6);
  const userMs = frame < at.row1 ? 0 : S.new.total;
  return (
    <Scene id="04">
      <Globe
        v={v}
        w={GW}
        h={GH}
        pins={[{ at: CITY.sydney, opacity: farLabels }, { at: CITY.frankfurt, color: GREEN, size: 1 - 0.6 * turn }, { at: CITY.london, opacity: turn, size: 0.4 }]}
        routes={[
          { a: CITY.sydney, b: CITY.frankfurt, draw: glide(frame, 0, 40), color: connected ? FG : LIGHT, opacity: (connected ? 0.9 : 0.4) * farLabels, width: connected ? 0.009 : 0.005 },
          { a: CITY.london, b: CITY.frankfurt, h: 0.06, draw: glide(frame, at.london + 20, at.london + 50), color: FG, opacity: 0.8 * turn, width: 0.004 },
        ]}
        trips={[t0, t1, t2, t3, t4, ...lt]}
        style={{ WebkitMaskImage: "linear-gradient(90deg, #000 82%, transparent 100%)", maskImage: "linear-gradient(90deg, #000 82%, transparent 100%)" }}
      />
      <Title text="One request, in parts" at={0} style={{ left: X0, top: 70 }} />

      {/* the two ends of the test, named on the globe */}
      <div style={{ position: "absolute", left: pS.x - 560, width: 520, top: pS.y - 60, textAlign: "right", opacity: farLabels }}>
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 18 }}>
          <div>
            <Tag size={52}>Sydney</Tag>
          </div>
          <PhoneIcon size={96} color={FG} />
        </div>
      </div>
      <div style={{ position: "absolute", left: pF.x + 44 + 30 * turn, top: pF.y - 46 - 60 * (1 - turn) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <ServerIcon size={88} color={GREEN} turn={frame * 0.05} />
          <div>
            <Tag size={52}>Frankfurt</Tag>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: pL.x - 470, width: 420, top: pL.y - 50, textAlign: "right", opacity: turn }}>
        <Tag size={52}>London</Tag>
        <Tag size={40} mono color={LIGHT}>round trip {Math.round(L.new.tcp)} ms</Tag>
      </div>
      {/* the padlock on the connection */}
      <div style={{ position: "absolute", left: pM.x - 50, top: pM.y - 120, opacity: fade(frame, t2.start + 20) * farLabels }}>
        <Padlock closed={locked} size={100} />
      </div>
      {/* the order the phone asks for */}
      <Appear at={at.same - 4} until={at.open - 14} style={{ left: X0, top: 760, width: 1190 }}>
        <Card style={{ display: "flex", alignItems: "center", gap: 44 }}>
          <PhoneIcon size={230} color={FG} />
          <div>
            <Tag size={52} mono color={LIGHT}>GET /order</Tag>
            <Tag size={52} style={{ marginTop: 10 }}>3 items · East Rd, Cambridge CB1 1PT</Tag>
            <Tag size={44} color={MUTED} style={{ marginTop: 10 }}>{logs.bytes} bytes and {S.new.app} ms of work, every time</Tag>
          </div>
        </Card>
      </Appear>
      {/* the trip that is flying now */}
      {now && frame < at.far ? (
        <div key={now[1]} style={{ position: "absolute", left: 110, top: 1215, opacity: fade(frame, now[0].start - 6) }}>
          <Tag size={60} color={now[0] === t4 ? GREEN : FG}>
            {now[1]} <span style={{ fontFamily: MONO, fontWeight: 800, color: now[0] === t4 ? GREEN : RED, marginLeft: 18, opacity: prog(now[0]) >= 1 ? 1 : 0 }}>{now[3]}</span>
          </Tag>
        </div>
      ) : null}

      {/* the real log rows */}
      <LogRows appAt={at.app} rows={[{ name: "new", r: S.new, at: at.row1 - 14 }, { name: "reused", r: S.reused, at: at.row2 - 14, good: true }]} />

      {/* the two stopwatches */}
      <Appear at={at.row1 - 6} until={at.far - 4} style={{ left: X0, top: 520 }}>
        <Stopwatch p={frame >= at.row2 ? S.reused.total / S.new.total : 1} value={frame >= at.row2 ? `${(S.reused.total / 1000).toFixed(1)} s` : `${(userMs / 1000).toFixed(2)} s`} label="the user waited" color={frame >= at.row2 ? GREEN : RED} size={170} />
      </Appear>
      <Appear at={at.app - 4} until={at.far - 4} style={{ left: X0 + 640, top: 520 }}>
        <Stopwatch p={S.new.app / S.new.total} value={`${S.new.app} ms`} label="the server worked" color={GREEN} size={170} />
      </Appear>
      <Appear at={at.half - 4} style={{ left: X0, top: 566 }}>
        <Tag size={48} color={MUTED}>a new connection costs</Tag>
        <Tag size={64}>
          <span style={{ fontFamily: MONO, color: RED }}>3x</span> from Sydney <span style={{ color: MUTED }}>·</span> <span style={{ fontFamily: MONO, color: RED }}>2.5x</span> from London
        </Tag>
      </Appear>

      {/* the timelines, one scale */}
      <Line top={740} name="Sydney · new connection" total={`${ms(S.new.total)} ms`} at={at.open - 10} color={RED} work={fade(frame, at.inside)}
        blocks={[{ v: S.new.tcp, label: `open · ${ms(S.new.tcp)}`, p: prog(t1) }, { v: S.new.tls, label: `secure · ${ms(S.new.tls)}`, p: prog(t2) }, { v: S.new.wait, label: `request · ${ms(S.new.wait)}`, p: prog(t3) }]} />
      <Appear at={at.setup - 4} until={at.london - 10} style={{ left: X0, top: 876, width: (S.new.tcp + S.new.tls) * SCALE - 6 }}>
        <div style={{ height: 16, borderLeft: `4px solid ${RED}`, borderRight: `4px solid ${RED}`, borderBottom: `4px solid ${RED}`, borderRadius: "0 0 10px 10px" }} />
        <div style={{ textAlign: "center", marginTop: 4, whiteSpace: "nowrap" }}>
          <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 48, color: RED }}>{logs.setup_ms} ms</span>
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 38, color: MUTED }}> · your code has seen nothing yet</span>
        </div>
      </Appear>
      <Appear at={at.inside} style={{ left: X0 + S.new.total * SCALE - 560, top: 742, width: 560, textAlign: "right" }}>
        <Tag size={38} color={GREEN} style={{ display: "inline-block" }}>{S.new.app} ms of work, to scale</Tag>
      </Appear>
      <Line top={990} name="Sydney · the connection reused" total={`${ms(S.reused.total)} ms`} at={at.again - 20} color={GREEN} blocks={[{ v: S.reused.wait, label: `request · ${ms(S.reused.wait)}`, p: prog(t4) }]} />
      <Line top={1120} name="London · new connection" total={`${Math.round(L.new.total)} ms`} at={at.l44 - 6} color={RED} blocks={[{ v: L.new.total, p: frame >= at.l44 ? 1 : 0 }]} />
      <Line top={1250} name="London · reused" total={`${L.reused.total} ms`} at={at.l17 - 6} color={GREEN} blocks={[{ v: L.reused.total, p: frame >= at.l17 ? 1 : 0 }]} />
      <Sounds
        list={[
          ["type", at.row1 - 14, 0.3], ["reveal", at.row1, 0.35], ["pop", at.app, 0.3], ["ping", t1.start, 0.25], ["ping", t2.start, 0.25], ["lock", t2.start + D - 6, 0.35],
          ["error-thud", at.setup, 0.25], ["ping", t3.start, 0.25], ["pop", at.inside, 0.25], ["ping", t4.start, 0.25], ["type", at.row2 - 14, 0.3], ["success", at.row2, 0.3],
          ["whoosh", at.london - 12, 0.2], ["pop", at.l44, 0.25], ["pop", at.l17, 0.25],
        ]}
      />
    </Scene>
  );
};
