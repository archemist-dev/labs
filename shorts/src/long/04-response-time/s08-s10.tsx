// Scene 8: one slow call, many slow pages. The phone shows one page of 10 tiles, each filled by its own server;
// the page is ready only when the slowest tile fills. Production's one line, then a hundred pages as a hundred
// phones: 1, 10 and 39 of them red for 1, 10 and 50 calls per page. Then the page against one call at 40% and 90%.
// Scene 9: three questions, each card drawn with the stage's own objects.
// Scene 10: the decision as five illustrated steps, the trade-off as a balance, the principle, the labs link and
// the one ask: the comment question.
// Every number is from logs.json (04-response-time/long_video_data.py).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ProductionFace } from "../../components/Production";
import { FG, GOLD, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { AMBER, Appear, Block, Card, CARD_BG, cl, cue, ease, fade, Muted, Scene, Sounds, Stage, Tag, Title, useWin } from "./common";
import logs from "./logs.json";
import { Dial, Padlock, PhoneIcon, ServerIcon, Spinner, Stopwatch } from "./objects";

const F = logs.fanout;
const range = (v: number[]) => (v[0] === v[1] ? `${v[0]}` : `${Math.min(...v)} to ${Math.max(...v)}`);

/** The phone, large, with one page made of tiles. A tile is empty, filled, or still waiting (the slow call). */
const PagePhone: React.FC<{ t: number; tiles: number; filled: (i: number) => "no" | "yes" | "slow"; ready: boolean; width?: number }> = ({ t, tiles, filled, ready, width = 470 }) => {
  const cols = tiles > 10 ? 5 : 2;
  const gap = tiles > 10 ? 8 : 16;
  const tw = (width - 60 - gap * (cols - 1)) / cols;
  const th = tiles > 10 ? tw * 0.5 : tw * 0.42;
  return (
    <div style={{ width, boxSizing: "border-box", borderRadius: 44, border: `8px solid ${ready ? GREEN : LIGHT}`, background: "#101215", padding: "26px 26px 30px" }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, color: FG, marginBottom: 16 }}>one page</div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${tw}px)`, gap }}>
        {Array.from({ length: tiles }, (_, i) => {
          const s = filled(i);
          return (
            <div key={i} style={{ height: th, borderRadius: 10, border: `3px solid ${s === "slow" ? RED : s === "yes" ? GREEN : GRAY}`, background: s === "yes" ? "#20352a" : "#1b1d21", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {s === "slow" ? <Spinner t={t} size={Math.min(th * 0.7, 60)} color={RED} /> : null}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 18, fontFamily: SANS, fontWeight: 800, fontSize: 40, color: ready ? GREEN : MUTED }}>{ready ? "ready" : "waiting…"}</div>
    </div>
  );
};

/** A hundred pages as a hundred phones; the first `red` of them hit a slow call. */
const HundredPages: React.FC<{ red: number }> = ({ red }) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(20, 44px)", gap: "12px 8px" }}>
    {Array.from({ length: 100 }, (_, i) => (
      <PhoneIcon key={i} size={74} color={i < red ? RED : GRAY} />
    ))}
  </div>
);

export const Pages: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("08", w, n);
  const at = {
    page: c("page"), slowest: c("slowest"), prod: c("Every"), hundred: c("hundred"), ten: c("ten"), tenPct: c("ten", 2), fifty: c("fifty"), n39: c("39"), built: c("built"),
    l40: c("40"), p25: c("25"), o19: c("19"), l90: c("90"), p109: c("109"), o33: c("33"),
  };
  // the ten calls: nine come back, one is slow
  const go = at.page + 6;
  const tile = (i: number): "no" | "yes" | "slow" => {
    if (i === 6) return frame >= at.prod - 10 ? "yes" : frame >= go + 30 ? "slow" : "no";
    return frame >= go + 26 + i * 5 ? "yes" : "no";
  };
  const fifty = frame >= at.fifty;
  const PR = useWin(at.prod - 8, c("One", 2) - 6);
  const main = 1 - PR * 0.9;
  const grid = useWin(at.hundred - 8);
  const red = frame >= at.n39 ? F.slow_pct["50"] : frame >= at.tenPct ? F.slow_pct["10"] : 1;
  const per = frame >= at.fifty ? 50 : frame >= at.ten ? 10 : 1;
  const cmp = useWin(at.l40 - 8);
  return (
    <Scene id="08">
      <Title text="One slow call, many slow pages" at={0} />
      <div style={{ position: "absolute", inset: 0, opacity: main }}>
        {/* the page and its servers */}
        <div style={{ position: "absolute", left: 120, top: 270, opacity: fade(frame, at.page - 8) }}>
          <PagePhone t={frame} tiles={fifty ? 50 : 10} filled={fifty ? (i) => (i === 33 ? "slow" : "yes") : tile} ready={!fifty && frame >= at.prod - 10} />
        </div>
        <div style={{ position: "absolute", left: 660, top: 290, width: 600, display: "grid", gridTemplateColumns: fifty ? "repeat(10, 54px)" : "repeat(5, 108px)", gap: fifty ? "14px 6px" : "26px 12px", opacity: fade(frame, at.page) }}>
          {Array.from({ length: fifty ? 50 : 10 }, (_, i) => {
            const slow = fifty ? i === 33 : i === 6 && frame < at.prod - 10;
            return <ServerIcon key={i} size={fifty ? 46 : 92} color={slow && frame >= go + 30 ? RED : GREEN} turn={frame * 0.1 + i} />;
          })}
        </div>
        <Appear at={at.slowest - 6} style={{ left: 660, top: 660 }}>
          <Tag size={52}>the page waits</Tag>
          <Tag size={52}>for the slowest call</Tag>
        </Appear>

        {/* a hundred pages */}
        <div style={{ position: "absolute", left: 1400, top: 270, opacity: grid }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginBottom: 20 }}>
            <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 130, color: RED, lineHeight: 1 }}>{red}%</span>
            <div>
              <Tag size={52}>of pages hit a slow call</Tag>
              <Muted size={44}>
                <span style={{ fontFamily: MONO, color: FG }}>{per}</span> {per === 1 ? "call" : "calls"} per page
              </Muted>
            </div>
          </div>
          <HundredPages red={red} />
          <Appear at={at.built} style={{ position: "relative", marginTop: 22 }}>
            <Muted size={44}>100 pages · calls assumed independent</Muted>
          </Appear>
        </div>

        {/* the page against one call, at two loads */}
        <div style={{ position: "absolute", left: 120, top: 1050, opacity: cmp, display: "flex", gap: 120 }}>
          {[
            { load: 40, at: at.l40, one: F.p50_40["1"], page: F.p50_40["10"], oneAt: at.o19, pageAt: at.p25, bad: false },
            { load: 90, at: at.l90, one: F.p50_90["1"], page: F.p50_90["10"], oneAt: at.o33, pageAt: at.p109, bad: true },
          ].map((r) => (
            <div key={r.load} style={{ display: "flex", alignItems: "center", gap: 40, opacity: fade(frame, r.at - 6) }}>
              <Dial value={r.load} size={210} />
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: LIGHT, whiteSpace: "nowrap" }}>
                <div style={{ opacity: fade(frame, r.pageAt - 4) }}>
                  a page of 10 calls <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 64, color: r.bad ? RED : FG, marginLeft: 14 }}>{range(r.page)} ms</span>
                </div>
                <div style={{ opacity: fade(frame, r.oneAt - 4), marginTop: 8 }}>
                  one call <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 52, color: FG, marginLeft: 14 }}>{range(r.one)} ms</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Production */}
      <div style={{ position: "absolute", inset: 0, opacity: PR }}>
        <div style={{ position: "absolute", left: 420, top: 400 }}>
          <ProductionFace mood="deadpan" size={520} />
        </div>
        <div style={{ position: "absolute", left: 1040, top: 500, padding: "34px 44px", borderRadius: 32, background: CARD_BG, border: `4px solid ${LIGHT}` }}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 72, color: FG, whiteSpace: "nowrap", lineHeight: 1.35 }}>
            Every service is fast,
            <br />
            <span style={{ opacity: fade(frame, c("page", 2) - 14) }}>
              and the page <span style={{ color: RED }}>isn't</span>.
            </span>
          </div>
        </div>
      </div>
      <Sounds list={[["ping", go, 0.2], ["success", go + 60, 0.2], ["error-thud", go + 30, 0.25], ["cricket", at.prod, 0.2], ["pop", at.hundred, 0.25], ["pop", at.tenPct, 0.3], ["reveal", at.n39, 0.4], ["pop", at.l40, 0.2], ["pop", at.l90, 0.25], ["error-thud", at.p109, 0.3]]} />
    </Scene>
  );
};

// ---- Scene 9 ----------------------------------------------------------------------------------------------------

const QCard: React.FC<{ at: number; top: number; q: string; lines: { text: React.ReactNode; at: number; color?: string }[]; children: React.ReactNode }> = ({ at, top, q, lines, children }) => {
  const frame = useCurrentFrame();
  return (
    <Appear at={at} style={{ left: 120, top, width: 2320 }}>
      <Card style={{ display: "flex", alignItems: "center", gap: 50, height: 330, boxSizing: "border-box" }}>
        <div style={{ width: 620, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
        <div>
          <Tag size={64}>{q}</Tag>
          {lines.map((l, i) => (
            <div key={i} style={{ opacity: fade(frame, l.at), fontFamily: SANS, fontWeight: 700, fontSize: 46, color: l.color ?? LIGHT, marginTop: 10, whiteSpace: "nowrap" }}>{l.text}</div>
          ))}
        </div>
      </Card>
    </Appear>
  );
};

export const Questions: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("09", w, n);
  const at = {
    q1: c("tracing,"), arrives: c("arrives."), client: c("client."), q2: c("small"), worker: c("worker,"), ratios: c("ratios,"), knee: c("knee"), q3: c("HTTP/3,"), h3: c("HTTP/3", 2), cdn: c("CDN", 2), neither: c("neither"), behind: c("behind"),
  };
  return (
    <Scene id="09">
      <Title text="Three questions" at={0} />
      <QCard at={at.q1 - 6} top={270} q="You have tracing?" lines={[{ text: "a trace that starts on the server starts when the request arrives", at: at.arrives - 50 }, { text: "it misses the connection setup too · measure from the client", at: at.client - 60, color: FG }]}>
        <div style={{ position: "relative", width: 580, height: 200 }}>
          <div style={{ position: "absolute", left: 0, top: 40 }}><PhoneIcon size={130} color={FG} /></div>
          <div style={{ position: "absolute", left: 90, width: 320, top: 100, height: 8, borderRadius: 4, background: RED, opacity: 0.8 }} />
          <div style={{ position: "absolute", left: 100, width: 300, top: 50, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 32, color: RED }}>not in the trace</div>
          <div style={{ position: "absolute", right: 0, top: 30 }}><ServerIcon size={140} color={GREEN} turn={frame * 0.1} /></div>
          <div style={{ position: "absolute", right: 0, width: 154, top: 182, height: 14, borderRadius: 7, background: GREEN }} />
        </div>
      </QCard>
      <QCard at={at.q2 - 20} top={630} q="Is one small server a fair test?" lines={[{ text: <>1 Python worker · limit <span style={{ fontFamily: MONO, color: FG }}>205</span> requests a second</>, at: at.worker - 20 }, { text: "compare the ratios, not the milliseconds", at: at.ratios - 20, color: FG }, { text: "more workers move the knee to a higher load · it is still there", at: at.knee - 30 }]}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <ServerIcon size={170} color={GREEN} turn={frame * 0.1} />
          <Dial value={70} size={190} label="the knee" />
        </div>
      </QCard>
      <QCard at={at.q3 - 26} top={990} q="HTTP/3, or a CDN?" lines={[{ text: "HTTP/3: opens and secures a connection in 1 round trip", at: at.h3 - 6 }, { text: "a CDN: ends TLS close to the user", at: at.cdn - 8 }, { text: <>not tested here · <span style={{ color: FG }}>your server still has its line</span></>, at: at.neither - 10 }]}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <PhoneIcon size={130} color={FG} />
          <Padlock closed={1} size={86} />
          <div style={{ width: 150, height: 8, borderRadius: 4, background: GRAY }} />
          <ServerIcon size={130} color={GREEN} turn={frame * 0.1} />
        </div>
      </QCard>
      <Sounds list={[["pop", at.q1 - 6, 0.25], ["pop", at.q2 - 20, 0.25], ["pop", at.q3 - 26, 0.25]]} />
    </Scene>
  );
};

// ---- Scene 10 ---------------------------------------------------------------------------------------------------

const BCAM = { pos: [0, 4.6, 11.5] as [number, number, number], look: [0, 3.3, 0] as [number, number, number], fov: 38 };

export const Decision: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("10", w, n);
  const rows: { icon: React.ReactNode; who: string; what: string; at: number }[] = [
    { icon: <Stopwatch p={0.7} value="" label="" color={GREEN} size={120} />, who: "measure at the client", what: "p50, p95, p99 · by stage · more than once", at: c("Measure") },
    { icon: <Padlock closed={1} size={110} />, who: "reuse connections", what: "one pool · everywhere", at: c("Reuse") },
    { icon: <Dial value={60} size={150} label="" />, who: "find your knee", what: "keep normal traffic below it", at: c("Load-test") },
    { icon: <PhoneIcon size={120} color={GREEN} />, who: "fewer calls per page", what: "each call can be the slow one", at: c("fewer") },
    { icon: <ServerIcon size={104} color={GREEN} />, who: "move closer", what: "a CDN or a second region · last", at: c("closer") },
  ];
  const tradeAt = c("trade-off:");
  const prinAt = c("Measure", 2);
  const linkAt = c("code");
  const qAt = c("How");
  const A = interpolate(frame, [tradeAt - 10, tradeAt], [1, 0], cl);
  const B = interpolate(frame, [tradeAt - 10, tradeAt, prinAt - 8, prinAt + 2], [0, 1, 1, 0], cl);
  const C = interpolate(frame, [prinAt - 8, prinAt + 2], [0, 1], cl);
  const costs = [
    { label: "measuring at the client is extra work", at: c("extra") },
    { label: "a pool to size, and dead connections to handle", at: c("sized,") },
    { label: "paying for capacity that is idle most of the day", at: c("idle") },
  ];
  const nCost = costs.filter((k) => frame >= k.at).length;
  const tilt = ease(interpolate(frame, [tradeAt, tradeAt + 30], [0, 1], cl)) * 0.12 - nCost * 0.04;
  return (
    <Scene id="10">
      <div style={{ position: "absolute", inset: 0, opacity: A }}>
        <Title text="The decision, cheapest first" at={0} />
        {rows.map((r, i) => (
          <Appear key={r.who} at={r.at} style={{ left: 120, top: 300 + i * 204, display: "flex", alignItems: "center", height: 180 }}>
            <div style={{ width: 70, fontFamily: MONO, fontWeight: 800, fontSize: 64, color: MUTED }}>{i + 1}</div>
            <div style={{ width: 230, display: "flex", justifyContent: "center", alignItems: "center", overflow: "hidden", height: 170 }}>{r.icon}</div>
            <div style={{ width: 800, fontFamily: SANS, fontWeight: 700, fontSize: 60, color: FG, whiteSpace: "nowrap" }}>{r.who}</div>
            <div style={{ padding: "18px 34px", borderRadius: 22, border: `5px solid ${GREEN}`, background: "#20352a", fontFamily: SANS, fontWeight: 800, fontSize: 50, color: GREEN, whiteSpace: "nowrap" }}>{r.what}</div>
          </Appear>
        ))}
      </div>

      <div style={{ position: "absolute", inset: 0, opacity: B }}>
        <Stage pos={BCAM.pos} look={BCAM.look} fov={BCAM.fov}>
          <Block p={[0, 0.9, 0]} s={[0.5, 1.8, 0.5]} color={GRAY} glow={0.05} />
          <group position={[0, 1.9, 0]} rotation={[0, 0, tilt]}>
            <Block p={[0, 0, 0]} s={[7.6, 0.16, 0.4]} color={LIGHT} glow={0.06} />
            <group position={[-3.4, 0.1, 0]}>
              <Block p={[0, 0, 0]} s={[2.2, 0.1, 1.4]} color="#2a2e35" glow={0.02} />
              {[0, 1, 2].map((k) => (
                <Block key={k} p={[-0.6 + k * 0.6, 0.3, 0]} s={[0.5, 0.5, 0.5]} color={GREEN} glow={0.16} />
              ))}
            </group>
            <group position={[3.4, 0.1, 0]}>
              <Block p={[0, 0, 0]} s={[2.2, 0.1, 1.4]} color="#2a2e35" glow={0.02} />
              {costs.slice(0, nCost).map((_, k) => (
                <Block key={k} p={[-0.6 + k * 0.6, 0.3, 0]} s={[0.5, 0.5, 0.5]} color={GRAY} glow={0.1} />
              ))}
            </group>
          </group>
        </Stage>
        <Title text="The trade-off" at={tradeAt} />
        <Appear at={tradeAt + 6} style={{ left: 140, top: 330 }}>
          <div style={{ width: 900 }}>
            <Tag size={56} color={GREEN}>gains</Tag>
            {["you fix what the user waits for", "not what the server log shows"].map((g) => (
              <Muted key={g} size={46} style={{ color: FG, marginTop: 6 }}>{g}</Muted>
            ))}
          </div>
        </Appear>
        <div style={{ position: "absolute", left: 1400, top: 330, width: 1100 }}>
          <Appear at={costs[0].at - 6} style={{ position: "relative" }}>
            <Tag size={56} color={LIGHT}>costs</Tag>
          </Appear>
          {costs.map((k) => (
            <Appear key={k.label} at={k.at} style={{ position: "relative", marginTop: 6 }}>
              <Muted size={46} style={{ color: FG }}>{k.label}</Muted>
            </Appear>
          ))}
        </div>
      </div>

      <div style={{ position: "absolute", inset: 0, opacity: C }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 340, textAlign: "center" }}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 96, color: FG, lineHeight: 1.2 }}>
            Measure response time where the user waits,
            <br />
            not where the server works.
          </div>
          <div style={{ margin: "34px auto 0", width: 260 * interpolate(frame, [prinAt + 10, prinAt + 30], [0, 1], cl), height: 10, borderRadius: 5, background: GOLD }} />
        </div>
        <Appear at={linkAt} style={{ left: 0, right: 0, top: 800, textAlign: "center" }}>
          <Muted size={48}>
            Code and results: <span style={{ fontFamily: MONO, color: FG }}>github.com/archemist-dev/labs</span> · 04-response-time
          </Muted>
        </Appear>
        <Appear at={qAt} style={{ left: 0, right: 0, top: 970, display: "flex", justifyContent: "center" }}>
          <Card color={AMBER} style={{ padding: "28px 48px", textAlign: "center" }}>
            <Tag size={56}>How far apart are your server log</Tag>
            <Tag size={56}>and what your users wait for?</Tag>
          </Card>
        </Appear>
      </div>
      <Sounds list={[...rows.map((r): [string, number, number] => ["pop", r.at, 0.25]), ["whoosh", tradeAt - 8, 0.25], ...costs.map((k): [string, number, number] => ["slap", k.at, 0.2]), ["reveal", prinAt, 0.4], ["pop", qAt, 0.25]]} />
    </Scene>
  );
};
