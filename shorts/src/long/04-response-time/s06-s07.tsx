// Scene 6: lab scene 2, the same request under load (London client). Left: the server with one worker and the line
// at its door, the load dial, and a hundred requests sorted by wait with the 50th, 95th and 99th marked, so a
// percentile is something to count. Right: the real rows of the load table (both runs) and the chart, drawn in step
// with the narration: the work flat at 4.8 ms, p50, p95, and the p99 of the two runs, which cross.
// Scene 7: why the slowest 1% jumps. The worker stalls for a second and the line behind it grows (165 requests at
// 165 a second); then the two events of the session, each drawn once: a lost packet sent again after 200 ms, and
// CPU taken by other virtual machines on the host.
// Every number is from logs.json (04-response-time/long_video_data.py). The length of the drawn line is a picture
// of a queue, not a measurement.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { Appear, Card, cl, cue, ease, fade, Muted, PANEL, Scene, Sounds, Tag, Title, useWin } from "./common";
import logs from "./logs.json";
import { Dial, Envelope, QueueLane, ServerIcon } from "./objects";

const STEPS = logs.steps;
const LX = 120;
const RX = 1300;
const RW = 1140;

// ---- the load table ---------------------------------------------------------------------------------------------
const TCOLS = ["load", "p50", "p95", "p99", "server app"];
const TW = [120, 250, 310, 240, 220];
const pair = (v: number[]) => `${v[0]} / ${v[1]}`;
const LoadTable: React.FC<{ rowAt: (i: number) => number; appAt: number; lit?: number }> = ({ rowAt, appAt, lit }) => {
  const frame = useCurrentFrame();
  const cell = (i: number): React.CSSProperties => ({ width: TW[i], textAlign: i === 0 ? "left" : "right", flexShrink: 0 });
  return (
    <div style={{ position: "absolute", left: RX, top: 250, width: RW + 60, boxSizing: "border-box", background: PANEL, border: `4px solid ${GRAY}`, borderRadius: 22, padding: "18px 30px 20px" }}>
      <div style={{ position: "absolute", right: 28, top: -50, fontFamily: MONO, fontSize: 34, color: MUTED }}>ms · run 1 / run 2</div>
      <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 30, color: MUTED }}>
        {TCOLS.map((h, i) => (
          <div key={h} style={{ ...cell(i), color: lit === i ? FG : MUTED }}>{h}</div>
        ))}
      </div>
      {STEPS.map((s, i) => {
        const at = rowAt(i);
        return (
          <div key={s.load} style={{ display: "flex", fontFamily: MONO, fontSize: 34, lineHeight: 1.55, opacity: fade(frame, at, 6), whiteSpace: "nowrap" }}>
            <div style={{ ...cell(0), color: FG }}>{s.load}%</div>
            <div style={{ ...cell(1), color: lit === 1 ? FG : LIGHT }}>{pair(s.p50)}</div>
            <div style={{ ...cell(2), color: lit === 2 ? FG : LIGHT }}>{pair(s.p95)}</div>
            <div style={{ ...cell(3), color: lit === 3 ? RED : LIGHT, fontWeight: lit === 3 && s.load === 70 ? 800 : 400 }}>{pair(s.p99)}</div>
            <div style={{ ...cell(4), color: GREEN, fontWeight: 800, opacity: frame >= Math.max(appAt, at) ? 1 : 0 }}>{s.app}</div>
          </div>
        );
      })}
    </div>
  );
};

// ---- the chart (log scale, so the p50's rise from 18 to 39 ms can be seen next to a p99 of 422) ------------------
const CH = { left: RX + 110, top: 800, w: RW - 90, h: 490, lo: 4, hi: 500 };
const cx = (load: number) => CH.left + ((load - 20) / 70) * CH.w;
const cy = (ms: number) => CH.top + CH.h * (1 - Math.log(ms / CH.lo) / Math.log(CH.hi / CH.lo));
const path = (pts: [number, number][]) => pts.map(([l, v], i) => `${i ? "L" : "M"}${cx(l).toFixed(1)} ${cy(v).toFixed(1)}`).join(" ");
const series = (key: "p50" | "p95" | "p99", run: number): [number, number][] => STEPS.map((s) => [s.load, s[key][run]]);

const Chart: React.FC<{ p50: number; p95: number; p99: number; knee: number; at: number }> = ({ p50, p95, p99, knee, at }) => {
  const frame = useCurrentFrame();
  const clip = (p: number, id: string) => (
    <clipPath id={id}>
      <rect x={CH.left - 10} y={CH.top - 20} width={(CH.w + 20) * p} height={CH.h + 40} />
    </clipPath>
  );
  const band = `${path(series("p95", 0))} ${series("p95", 1).reverse().map(([l, v]) => `L${cx(l).toFixed(1)} ${cy(v).toFixed(1)}`).join(" ")} Z`;
  const head = (p: number, key: "p50" | "p95" | "p99", run: number, color: string) => {
    if (p <= 0.01 || p >= 0.99) return null;
    const x = 20 + 70 * p;
    const i = Math.min(STEPS.length - 2, STEPS.findIndex((s) => s.load > x) - 1);
    const a = STEPS[Math.max(0, i)];
    const b = STEPS[Math.max(0, i) + 1];
    const t = (x - a.load) / (b.load - a.load);
    const v = Math.exp(Math.log(a[key][run]) * (1 - t) + Math.log(b[key][run]) * t);
    return <circle cx={cx(x)} cy={cy(v)} r={11} fill={color} opacity={0.9} />;
  };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade(frame, at) }}>
      <svg width={2560} height={1440} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          {clip(p50, "c50")}
          {clip(p95, "c95")}
          {clip(p99, "c99")}
        </defs>
        {[5, 10, 20, 50, 100, 200, 500].map((v) => (
          <g key={v}>
            <line x1={CH.left} y1={cy(v)} x2={CH.left + CH.w} y2={cy(v)} stroke="#2c3036" strokeWidth={3} />
            <text x={CH.left - 18} y={cy(v) + 11} textAnchor="end" fontFamily={MONO} fontSize={30} fill={MUTED}>{v}</text>
          </g>
        ))}
        {STEPS.map((s) => (
          <text key={s.load} x={cx(s.load)} y={CH.top + CH.h + 46} textAnchor="middle" fontFamily={MONO} fontSize={30} fill={MUTED}>{s.load}%</text>
        ))}
        <line x1={CH.left} y1={cy(STEPS[0].app)} x2={CH.left + CH.w} y2={cy(STEPS[0].app)} stroke={GREEN} strokeWidth={7} />
        {knee > 0 ? <line x1={cx(70)} y1={CH.top} x2={cx(70)} y2={CH.top + CH.h} stroke={FG} strokeWidth={4} strokeDasharray="10 12" opacity={knee} /> : null}
        <g clipPath="url(#c95)">
          <path d={band} fill={RED} opacity={0.22} />
          <path d={path(series("p95", 0))} fill="none" stroke={RED} strokeWidth={5} opacity={0.7} />
          <path d={path(series("p95", 1))} fill="none" stroke={RED} strokeWidth={5} opacity={0.7} />
        </g>
        <g clipPath="url(#c50)">
          <path d={path(series("p50", 0))} fill="none" stroke={FG} strokeWidth={7} strokeLinejoin="round" />
          <path d={path(series("p50", 1))} fill="none" stroke={LIGHT} strokeWidth={5} strokeLinejoin="round" />
        </g>
        <g clipPath="url(#c99)">
          <path d={path(series("p99", 0))} fill="none" stroke={RED} strokeWidth={8} strokeLinejoin="round" />
          <path d={path(series("p99", 1))} fill="none" stroke={RED} strokeWidth={8} strokeLinejoin="round" strokeDasharray="18 12" />
        </g>
        {head(p50, "p50", 0, FG)}
        {head(p95, "p95", 0, RED)}
        {head(p99, "p99", 0, RED)}
      </svg>
      <div style={{ position: "absolute", left: CH.left + 16, top: cy(STEPS[0].app) - 54, fontFamily: SANS, fontWeight: 700, fontSize: 34, color: GREEN }}>the work · {STEPS[0].app} ms</div>
      <div style={{ position: "absolute", left: CH.left, top: CH.top - 62, display: "flex", gap: 44, alignItems: "center", fontFamily: SANS, fontWeight: 700, fontSize: 36, whiteSpace: "nowrap" }}>
        <span style={{ color: FG, opacity: p50 > 0.05 ? 1 : 0 }}>━ p50</span>
        <span style={{ color: RED, opacity: p95 > 0.05 ? 0.8 : 0 }}>▆ p95, both runs</span>
        <span style={{ color: RED, opacity: p99 > 0.05 ? 1 : 0 }}>━ p99: run 1 solid, run 2 dashed</span>
      </div>
      <div style={{ position: "absolute", left: cx(70) + 16, top: CH.top + CH.h - 130, fontFamily: SANS, fontWeight: 800, fontSize: 38, color: FG, opacity: knee }}>the knee</div>
      <div style={{ position: "absolute", left: CH.left - 110, top: CH.top - 52, fontFamily: MONO, fontSize: 28, color: MUTED }}>ms</div>
    </div>
  );
};

// ---- a hundred requests, sorted by how long each waited ----------------------------------------------------------
const Hundred: React.FC<{ at: number; marks: { i: number; at: number; label: string; note: string; color: string }[] }> = ({ at, marks }) => {
  const frame = useCurrentFrame();
  const W = 42;
  return (
    <div style={{ position: "absolute", left: LX, top: 790, opacity: fade(frame, at) }}>
      <Muted size={38} style={{ marginBottom: 12 }}>100 requests, fastest first</Muted>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(25, ${W}px)`, gap: "8px 2px" }}>
        {Array.from({ length: 100 }, (_, i) => {
          const m = marks.find((k) => k.i === i && frame >= k.at);
          return <Envelope key={i} size={W - 4} color={m ? m.color : GRAY} fill={m ? m.color : "#23272e"} />;
        })}
      </div>
      <div style={{ marginTop: 22 }}>
        {marks.map((m) => (
          <div key={m.label} style={{ display: "flex", alignItems: "baseline", gap: 18, opacity: fade(frame, m.at), marginTop: 4 }}>
            <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 48, color: m.color, width: 120 }}>{m.label}</span>
            <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: FG, whiteSpace: "nowrap" }}>{m.note}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const lineFor = (load: number) => (load < 30 ? 0 : load < 50 ? 1 : load < 65 ? 2 : load < 75 ? 3 : load < 85 ? 5 : 8);

export const Load: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("06", w, n);
  const at = {
    next: c("Next,"), limit: c("205"), sent: c("sent"), never: c("never"), line: c("line."), one: c("works"), half: c("Half"), a50: c("18"), b50: c("33"),
    knee: c("knee."), p95: c("p95"), a95: c("26"), b95: c("131"), p99: c("p99,"), r1: c("56"), r2: c("270"), nothing: c("Nothing"),
  };
  const rowAt = (i: number) => at.sent + i * 26;
  const load = frame < at.sent ? 0 : STEPS[Math.min(STEPS.length - 1, Math.floor((frame - at.sent) / 26))].load;
  const n = frame < at.line ? Math.min(1, lineFor(load)) : lineFor(load);
  const lit = frame >= at.p99 ? 3 : frame >= at.p95 ? 2 : frame >= at.half ? 1 : frame >= at.never ? 4 : undefined;
  const draw = (a: number, b: number) => ease(interpolate(frame, [a, b + 24], [0, 1], cl));
  const runs = useWin(at.r1 - 6);
  const p99 = logs.steps.find((s) => s.load === 70)!.p99;
  return (
    <Scene id="06">
      <Title text="The same request, under load" at={0} />
      {/* the server, its one worker and the line at the door */}
      <div style={{ position: "absolute", left: LX, top: 300 }}>
        <Dial value={load} size={230} />
      </div>
      <div style={{ position: "absolute", left: LX + 280, top: 290 }}>
        <QueueLane t={frame} n={n} width={800} size={270} hot={load > 70} />
      </div>
      <Appear at={at.limit - 4} style={{ left: LX, top: 690 }}>
        <Tag size={44} color={LIGHT}>
          limit about <span style={{ fontFamily: MONO, color: FG }}>{Math.round((logs.max_rps[0] + logs.max_rps[1]) / 2)}</span> requests a second · sent from London
        </Tag>
      </Appear>
      <Appear at={at.never} style={{ left: LX, top: 630 }}>
        <Tag size={44} color={GREEN}>
          the work · <span style={{ fontFamily: MONO }}>{STEPS[0].app} ms</span> for every request
        </Tag>
      </Appear>
      <Hundred
        at={at.half - 6}
        marks={[
          { i: 49, at: at.half, label: "p50", note: "the typical request", color: FG },
          { i: 94, at: at.p95, label: "p95", note: "95 of 100 are faster", color: RED },
          { i: 98, at: at.p99, label: "p99", note: "the slowest 1 in 100", color: RED },
        ]}
      />
      {/* the two runs, the same load */}
      <div style={{ position: "absolute", left: LX, top: 1245, opacity: runs }}>
        {[0, 1].map((r) => (
          <div key={r} style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 6, opacity: fade(frame, r ? at.r2 - 4 : at.r1 - 4) }}>
            <span style={{ width: 470, flexShrink: 0, fontFamily: SANS, fontWeight: 700, fontSize: 40, color: LIGHT, whiteSpace: "nowrap" }}>p99 at 70% load, run {r + 1}</span>
            <div style={{ width: p99[r] * 1.7, height: 40, borderRadius: 8, background: r ? RED : GRAY }} />
            <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 48, color: r ? RED : FG }}>{p99[r]} ms</span>
          </div>
        ))}
      </div>
      <LoadTable rowAt={rowAt} appAt={at.never} lit={lit} />
      <Chart at={at.a50 - 10} p50={draw(at.a50, at.b50)} p95={draw(at.a95, at.b95)} p99={draw(at.r1 - 10, at.r2)} knee={fade(frame, at.knee - 4)} />
      <Sounds
        list={[
          ["pop", at.limit, 0.25], ...STEPS.map((_, i): [string, number, number] => ["type", rowAt(i), 0.2]), ["success", at.never, 0.25], ["pop", at.half, 0.25], ["bar-rise", at.a50, 0.25],
          ["pop", at.knee, 0.3], ["pop", at.p95, 0.25], ["bar-rise", at.a95, 0.25], ["pop", at.p99, 0.25], ["reveal", at.r1, 0.3], ["error-thud", at.r2, 0.3],
        ]}
      />
    </Scene>
  );
};

// ---- Scene 7 ----------------------------------------------------------------------------------------------------

export const Stall: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("07", w, n);
  const at = { stalled: c("stalled"), every: c("Every"), rps: c("165"), delays: c("165", 2), p99: c("p99."), lost: c("34"), wait: c("200"), cpu: c("6"), tie: c("tie"), code: c("code,"), log: c("log."), more: c("more", 2), range: c("range.") };
  const STALL = 30; // one second
  const Q = 360; // the size of the server in the line
  const resume = at.every + 46;
  const stalled = frame >= at.stalled && frame < resume;
  const grown = Math.round(interpolate(frame, [at.stalled, resume], [1, 11], cl));
  const n = frame < at.stalled ? 2 : stalled ? grown : Math.max(2, 11 - Math.floor((frame - resume) / 16));
  const hot = frame >= at.stalled && n > 2;
  const count = Math.round(165 * ease(interpolate(frame, [at.delays - 4, at.delays + 14], [0, 1], cl)));
  const ring = interpolate(frame, [at.stalled, at.stalled + STALL + 16], [0, 1], cl);
  const cards = useWin(at.lost - 8);
  // a lost packet: it falls off the line, waits 200 ms, is sent again
  const lp = interpolate(frame, [at.lost, at.lost + 110], [0, 1], cl);
  const resend = lp > 0.62;
  const steal = Math.floor((frame - at.cpu) / 26) % 2 === 0 && frame >= at.cpu;
  const p99 = logs.steps.find((s) => s.load === 70)!.p99;
  return (
    <Scene id="07">
      <Title text="Why the slowest 1% jumps" at={0} />
      <div style={{ position: "absolute", left: 120, top: 270 }}>
        <QueueLane t={frame} n={n} width={1560} size={Q} stalled={stalled} hot={hot} label={stalled ? "stalled" : ""} />
      </div>
      {stalled || (frame >= at.stalled && frame < resume + 20) ? (
        <svg width={200} height={200} viewBox="0 0 100 100" style={{ position: "absolute", left: 120 + 1560 - Q * 0.55 - 100, top: 270 + Q * 0.5 - 100 }}>
          <circle cx={50} cy={50} r={44} fill="none" stroke="#3a3f47" strokeWidth={8} />
          <circle cx={50} cy={50} r={44} fill="none" stroke={RED} strokeWidth={8} strokeDasharray={`${276 * ring} 276`} transform="rotate(-90 50 50)" strokeLinecap="round" />
        </svg>
      ) : null}
      <Appear at={at.stalled} style={{ left: 1790, top: 270 }}>
        <Tag size={56} color={RED}>a stall</Tag>
        <Muted size={44}>up to 1 second</Muted>
      </Appear>
      <Appear at={at.rps - 4} style={{ left: 1790, top: 440 }}>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 200, color: RED, lineHeight: 1 }}>{count}</div>
        <Muted size={44}>requests delayed</Muted>
      </Appear>
      <Appear at={at.p99 - 20} until={at.lost - 12} style={{ left: 120, top: 860 }}>
        <Tag size={56}>
          more than <span style={{ fontFamily: MONO, color: RED }}>1%</span> of a minute of traffic
        </Tag>
        <Muted size={44}>so it becomes the p99</Muted>
      </Appear>

      {/* the two events of the session, each drawn once */}
      <div style={{ position: "absolute", inset: 0, opacity: cards }}>
        <Card style={{ position: "absolute", left: 120, top: 810, width: 1090, height: 330, boxSizing: "border-box", overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
            <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 96, color: RED, lineHeight: 1 }}>{logs.session.retransmits}</span>
            <Tag size={52}>lost packets, sent again</Tag>
          </div>
          <div style={{ position: "relative", height: 150, marginTop: 14 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 44, height: 6, borderRadius: 3, background: GRAY }} />
            <div style={{ position: "absolute", left: lp < 0.3 ? lp * 1500 : 450, top: lp < 0.3 ? 20 : 20 + Math.min(70, (lp - 0.3) * 500), opacity: resend ? 0 : 1 }}>
              <Envelope size={76} color={lp < 0.3 ? LIGHT : RED} />
            </div>
            {resend ? (
              <div style={{ position: "absolute", left: ((lp - 0.62) / 0.38) * 900, top: 20 }}>
                <Envelope size={76} color={GREEN} />
              </div>
            ) : null}
            <div style={{ position: "absolute", right: 0, top: 78, fontFamily: SANS, fontWeight: 700, fontSize: 40, color: MUTED, opacity: fade(frame, at.wait - 4) }}>
              each waits at least <span style={{ fontFamily: MONO, color: FG }}>200 ms</span> first
            </div>
          </div>
        </Card>
        <Card style={{ position: "absolute", left: 1270, top: 810, width: 1170, height: 330, boxSizing: "border-box", opacity: fade(frame, at.cpu - 8) }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
            <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 96, color: RED, lineHeight: 1, letterSpacing: -10 }}>{Math.round(logs.session.steal_s)} s</span>
            <Tag size={52}>of CPU went to other machines</Tag>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 20, padding: "14px 22px", border: `4px dashed ${GRAY}`, borderRadius: 18 }}>
            <ServerIcon size={104} color={steal ? RED : GREEN} turn={steal ? 0.3 : frame * 0.12} />
            <ServerIcon size={104} color={steal ? FG : GRAY} turn={steal ? frame * 0.12 : 0} />
            <ServerIcon size={104} color={GRAY} />
            <Muted size={40} style={{ marginLeft: 10, lineHeight: 1.2 }}>
              one host,
              <br />
              several virtual machines
            </Muted>
          </div>
        </Card>
      </div>
      <Appear at={at.tie} until={at.more - 10} style={{ left: 120, top: 1180 }}>
        <Muted size={44}>the cause of each spike: not proven here</Muted>
        <div style={{ display: "flex", gap: 30, marginTop: 14 }}>
          <div style={{ opacity: fade(frame, at.code - 4) }}><Tag size={60} color={RED}>not in your code</Tag></div>
          <div style={{ opacity: fade(frame, at.log - 14) }}><Tag size={60} color={RED}>· not in the server log</Tag></div>
        </div>
      </Appear>
      <Appear at={at.more - 6} style={{ left: 120, top: 1180 }}>
        <Tag size={64}>measure the p99 more than once</Tag>
        <div style={{ marginTop: 8, opacity: fade(frame, at.range - 12), fontFamily: SANS, fontWeight: 700, fontSize: 52, color: LIGHT, whiteSpace: "nowrap" }}>
          and read it as a range: <span style={{ fontFamily: MONO, fontWeight: 800, color: RED }}>{p99[0]} to {p99[1]} ms</span>
        </div>
      </Appear>
      <Sounds list={[["power-down", at.stalled, 0.3], ["counter", at.delays - 4, 0.3], ["power-up", resume, 0.25], ["error-thud", at.lost + 34, 0.3], ["ping", at.lost + 70, 0.2], ["pop", at.cpu, 0.25], ["pop", at.code, 0.25], ["pop", at.log - 14, 0.25], ["reveal", at.more, 0.3]]} />
    </Scene>
  );
};
