// The second test and the ending, scenes 8 to 11.
//   8  the API did not get faster: one request as a bar (5 ms waiting for the database, then the code), the same
//      on every runtime; the same API in Rust; then the CPU each one needed
//   9  Python without the GIL: the lock, twice the CPU, what happened at 1,000 requests a second on two servers
//  10  the price: which of eight common packages still install, the memory, three options not tested
//  11  the decision, cheapest first, with each step's price; then the principle
// Every number is from logs.json (10-python-runtimes/long_video_data.py).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ProductionFace } from "../../components/Production";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { Padlock } from "../04-response-time/objects";
import { Appear, cl, cue, ease, Muted, Scene, Sounds, Tag, useWin } from "./common";
import logs from "./logs.json";
import { Chip, DbIcon, Gauge, Logo, Mark, ReqBar } from "./objects";

const A = logs.api;
const B = logs.bars;
const range = (v: number[]) => (Math.min(...v) === Math.max(...v) ? `${v[0]}%` : `${Math.min(...v)}–${Math.max(...v)}%`);

// ---- 8. The API did not get faster -----------------------------------------------------------------------------
export const Api: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("08", w, n);
  const at = { db: c("database,"), endpoint: c("endpoint."), wait: c("waits"), sent: c("thousand"), median: c("median"), rows: c("6.5"), five: c("5", 2), orjson: c("orjson,"), rust: c("Rust.", 2), prod: c("You"), s63: c("6.3"), same: c("standard"), saved: c("0.2"), cpu: c("CPU."), py: c("55"), pypy: c("35"), r20: c("20."), spare: c("spare") };
  const PX = 150; // px per millisecond
  const barsWin = useWin(at.endpoint, at.cpu - 6);
  const prod = useWin(at.prod - 6, at.s63 - 4);
  const cpuWin = useWin(at.cpu);
  const rows = A.rows.filter((r) => r.label !== "3.12 + orjson");
  const orjson = A.rows.find((r) => r.label === "3.12 + orjson")!;
  return (
    <Scene id="08">
      <Chip text="test 2 · one API endpoint" style={{ left: 110, top: 60 }} />
      <div style={{ position: "absolute", inset: 0, opacity: barsWin }}>
        {/* one request on a time scale */}
        <Appear at={at.wait - 6} style={{ left: 110 + 520, top: 200 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, width: 5 * PX }}>
            <DbIcon size={70} />
            <Tag size={46}>waiting for the database</Tag>
            <Tag size={60} mono color={LIGHT} style={{ marginLeft: 20 }}>5 ms</Tag>
          </div>
          <div style={{ width: 5 * PX, height: 0, borderTop: `5px solid ${LIGHT}`, marginTop: 12 }} />
        </Appear>
        <Appear at={at.wait - 6} style={{ left: 110 + 520 + 5 * PX + 12, top: 212 }}>
          <Tag size={46}>the code</Tag>
          <div style={{ width: 240, height: 0, borderTop: `5px solid ${FG}`, marginTop: 12 }} />
        </Appear>
        <Appear at={at.sent} style={{ left: 1900, top: 70 }}>
          <Tag size={84} mono>1,000</Tag>
          <Muted size={44}>requests a second</Muted>
        </Appear>
        <div style={{ position: "absolute", left: 110, top: 400 }}>
          {rows.map((r, i) => (
            <div key={r.label} style={{ opacity: interpolate(frame, [at.rows + i * 8, at.rows + i * 8 + 10], [0, 1], cl) }}>
              <ReqBar label={r.label} ms={r.p50} pxPerMs={PX} h={84} size={52} />
            </div>
          ))}
          <div style={{ opacity: interpolate(frame, [at.orjson, at.orjson + 10], [0, 1], cl) }}>
            <ReqBar label={orjson.label} ms={orjson.p50} pxPerMs={PX} h={84} size={52} />
          </div>
          <div style={{ opacity: interpolate(frame, [at.s63 - 6, at.s63 + 6], [0, 1], cl) }}>
            <ReqBar label="Rust, no Python" logo="rust" ms={A.rust_p50} pxPerMs={PX} color={FG} h={84} size={52} />
          </div>
        </div>
        <Appear at={at.median} until={at.orjson} style={{ left: 1960, top: 440 }}>
          <Tag size={56}>median</Tag>
          <Muted size={44}>half are faster</Muted>
        </Appear>
        <Appear at={at.saved - 6} style={{ left: 1900, top: 1010 }}>
          <Tag size={130} mono color={FG}>0.2 ms</Tag>
          <Muted size={44}>saved per request</Muted>
        </Appear>
      </div>
      {/* Production */}
      <div style={{ position: "absolute", right: 120, top: 330, opacity: prod, textAlign: "center" }}>
        <ProductionFace mood="deadpan" size={430} />
        <Muted size={44}>Production</Muted>
      </div>
      {/* the CPU each one needed */}
      <div style={{ position: "absolute", inset: 0, opacity: cpuWin }}>
        <div style={{ position: "absolute", left: 110, top: 220 }}>
          <Tag size={72}>what did change: the CPU</Tag>
          <Muted size={48}>at 1,000 requests a second, of one CPU</Muted>
        </div>
        <div style={{ position: "absolute", left: 560, top: 470, display: "flex", gap: 300 }}>
          {([[at.py, A.cpu312[1], `${A.cpu312[0]}–${A.cpu312[1]}%`, "CPython 3.12", GRAY], [at.pypy, A.cpu_pypy[1], range(A.cpu_pypy), "PyPy", GREEN], [at.r20, A.cpu_rust, `${A.cpu_rust}%`, "Rust", GREEN]] as [number, number, string, string, string][]).map(([f, pct, text, label, color]) => (
            <div key={label} style={{ opacity: interpolate(frame, [f - 6, f + 6], [0, 1], cl) }}>
              <Gauge pct={pct} text={text} label={label} color={color} h={480} w={220} p={ease(interpolate(frame, [f - 6, f + 18], [0, 1], cl))} />
            </div>
          ))}
        </div>
        <Appear at={at.spare} style={{ left: 110, top: 1240 }}>
          <Muted size={48}>a smaller server, not a faster response</Muted>
        </Appear>
      </div>
      <Sounds list={[["ping", at.endpoint, 0.25], ["disk", at.wait - 6, 0.25], ["reveal", at.rows, 0.3], ["pop", at.orjson, 0.25], ["whoosh", at.rust, 0.25], ["cricket", at.prod - 6, 0.2], ["reveal", at.s63 - 6, 0.35], ["reveal", at.saved - 6, 0.4], ["bar-rise", at.py - 6, 0.25], ["bar-rise", at.pypy - 6, 0.25], ["bar-rise", at.r20 - 6, 0.25]]} />
    </Scene>
  );
};

// ---- 9. Python without the GIL ---------------------------------------------------------------------------------
export const NoGil: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("09", w, n);
  const at = { lock: c("lock"), without: c("without"), twice: c("twice"), keep: c("keep"), one: c("8"), second: c("second", 2), none: c("none"), med: c("0.12"), limits: c("limits."), core: c("physical"), real: c("real"), job: c("pricing"), slow: c("12") };
  const open = ease(interpolate(frame, [at.without, at.without + 20], [0, 1], cl));
  const lockWin = useWin(-12, at.twice - 6);
  const cpuWin = useWin(at.twice, at.limits - 6);
  const endWin = useWin(at.limits);
  const mx = (v: number[]) => Math.max(...v);
  return (
    <Scene id="09">
      <Chip text="Python without the GIL" style={{ left: 110, top: 60 }} />
      <div style={{ position: "absolute", inset: 0, opacity: lockWin }}>
        <div style={{ position: "absolute", left: 560, top: 420, display: "flex", alignItems: "center", gap: 120 }}>
          {[0, 1].map((i) => {
            const runs = open > 0.5 || Math.floor(frame / 40) % 2 === i;
            return (
              <div key={i} style={{ textAlign: "center" }}>
                <div style={{ width: 360, height: 360, borderRadius: 40, background: "#15171a", border: `8px solid ${runs ? GREEN : GRAY}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Logo name="python" size={170} style={{ opacity: runs ? 1 : 0.3 }} />
                </div>
                <Tag size={56} style={{ marginTop: 16 }}>thread {i + 1}</Tag>
                <Muted size={44}>{runs ? "runs" : "waits"}</Muted>
              </div>
            );
          })}
        </div>
        <Appear at={at.lock - 6} style={{ left: 1560, top: 430 }}>
          <Padlock closed={1 - open} size={300} color={open > 0.5 ? LIGHT : RED} />
          <Tag size={64} style={{ marginTop: 20 }}>{open > 0.5 ? "no lock" : "the GIL"}</Tag>
          <Muted size={44}>{open > 0.5 ? "Python 3.14, free-threaded" : "one thread at a time"}</Muted>
        </Appear>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: cpuWin }}>
        <div style={{ position: "absolute", left: 110, top: 200 }}>
          <Muted size={48}>the same API · CPU needed</Muted>
        </div>
        <div style={{ position: "absolute", left: 110, top: 300, display: "flex", gap: 40 }}>
          {(["100", "500", "1000"] as const).map((rps, i) => {
            const t = A.nogil[rps].t;
            const py = A.nogil[rps].py;
            const hot = rps === "1000" && frame >= at.keep;
            return (
              <div key={rps} style={{ opacity: interpolate(frame, [at.twice + i * 14, at.twice + i * 14 + 10], [0, 1], cl), textAlign: "center" }}>
                <div style={{ display: "flex" }}>
                  <Gauge pct={mx(py)} text={range(py)} label="normal" color={GRAY} max={150} h={420} w={130} pad={110} size={46} />
                  <Gauge pct={mx(t)} text={range(t)} label="no GIL" color={hot ? RED : LIGHT} max={150} h={420} w={130} pad={110} size={46} />
                </div>
                <Tag size={52} mono style={{ marginTop: 14 }}>{Number(rps).toLocaleString("en-US")}</Tag>
                <Muted size={40}>requests a second</Muted>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 1780, top: 300, width: 700 }}>
          <Appear at={at.one - 6} style={{ left: 0, top: 0 }}>
            <Muted size={44}>server 1</Muted>
            <Tag size={96} mono color={RED}>{A.nogil_failed_pct[0]}–{A.nogil_failed_pct[1]}%</Tag>
            <Muted size={44}>of requests failed</Muted>
          </Appear>
          <Appear at={at.second - 6} style={{ left: 0, top: 290 }}>
            <Muted size={44}>server 2, same type</Muted>
            <div style={{ opacity: interpolate(frame, [at.none - 4, at.none + 6], [0, 1], cl) }}>
              <Tag size={64} mono color={FG}>0 failed</Tag>
            </div>
            <div style={{ opacity: interpolate(frame, [at.med - 6, at.med + 6], [0, 1], cl) }}>
              <Tag size={84} mono color={RED}>{A.nogil_p50_s[0]}–{A.nogil_p50_s[1]} s</Tag>
              <Muted size={44}>median · normal Python: {A.py_same_run_p50} ms</Muted>
            </div>
          </Appear>
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: endWin }}>
        <div style={{ position: "absolute", left: 300, top: 330, textAlign: "center" }}>
          <div style={{ width: 760, height: 420, borderRadius: 40, border: `8px solid ${LIGHT}`, background: "#15171a", display: "flex", alignItems: "center", justifyContent: "center", gap: 30 }}>
            {[0, 1].map((i) => (
              <div key={i} style={{ width: 300, height: 300, borderRadius: 26, border: `6px dashed ${LIGHT}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontWeight: 800, fontSize: 60, color: LIGHT }}>vCPU</div>
            ))}
          </div>
          <Appear at={at.core - 6} style={{ left: 0, width: 760, top: 450 }}>
            <Tag size={64} style={{ display: "inline-block" }}>one physical core</Tag>
          </Appear>
          <Appear at={at.real} style={{ left: 0, width: 760, top: 550 }}>
            <Muted size={48}>real cores: not tested</Muted>
          </Appear>
        </div>
        <Appear at={at.job} style={{ left: 1420, top: 400 }}>
          <Muted size={48}>the pricing job, one thread</Muted>
          <div style={{ opacity: interpolate(frame, [at.slow - 6, at.slow + 6], [0, 1], cl) }}>
            <Tag size={150} mono color={RED}>12–17%</Tag>
            <Muted size={48}>slower without the GIL</Muted>
          </div>
        </Appear>
      </div>
      <Sounds list={[["lock", at.lock - 6, 0.3], ["unlock", at.without, 0.3], ["bar-rise", at.twice, 0.25], ["alarm", at.keep, 0.2], ["error-thud", at.one - 6, 0.3], ["pop", at.second - 6, 0.2], ["reveal", at.med - 6, 0.3], ["pop", at.core - 6, 0.25], ["reveal", at.slow - 6, 0.3]]} />
    </Scene>
  );
};

// ---- 10. The price ---------------------------------------------------------------------------------------------
export const Price: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("10", w, n);
  const at = { eight: c("eight"), all: c("all"), six: c("six."), one: c("one.", 2), mem: c("twice"), v311: c("3.11,"), three: c("Three"), polars: c("Polars"), numba: c("Numba"), procs: c("processes") };
  const colAt = [at.all, at.all + 10, at.six, at.one];
  const gridWin = useWin(-12, at.three - 6);
  const G = logs.packages;
  const CELL = { w: 330, h: 92, left: 430 };
  const M = logs.memory_mb;
  return (
    <Scene id="10">
      <Chip text="the price of a faster runtime" style={{ left: 110, top: 60 }} />
      <div style={{ position: "absolute", inset: 0, opacity: gridWin }}>
        <div style={{ position: "absolute", left: 110, top: 230 }}>
          {G.grid.map((g, j) => (
            <div key={g.label} style={{ position: "absolute", left: CELL.left + j * CELL.w, top: 0, width: CELL.w, textAlign: "center", opacity: interpolate(frame, [colAt[j], colAt[j] + 10], [0.25, 1], cl) }}>
              <Tag size={42} style={{ display: "inline-block" }}>{g.label}</Tag>
            </div>
          ))}
          {G.names.map((n, i) => (
            <div key={n} style={{ position: "absolute", left: 0, top: 90 + i * CELL.h, opacity: interpolate(frame, [at.eight + i * 4, at.eight + i * 4 + 8], [0, 1], cl) }}>
              <div style={{ position: "absolute", left: 0, top: 10, width: CELL.left - 40, textAlign: "right", fontFamily: MONO, fontWeight: 700, fontSize: 48, color: FG }}>{n}</div>
              {G.grid.map((g, j) => (
                <div key={j} style={{ position: "absolute", left: CELL.left + j * CELL.w + CELL.w / 2 - 38, top: 4, opacity: interpolate(frame, [colAt[j] + i * 3, colAt[j] + i * 3 + 6], [0, 1], cl) }}>
                  <Mark ok={g.ok[i]} size={76} />
                </div>
              ))}
            </div>
          ))}
          {G.grid.map((g, j) => (
            <div key={`n${j}`} style={{ position: "absolute", left: CELL.left + j * CELL.w, top: 90 + 8 * CELL.h + 10, width: CELL.w, textAlign: "center", opacity: interpolate(frame, [colAt[j] + 24, colAt[j] + 34], [0, 1], cl) }}>
              <Tag size={84} mono color={g.ok.filter(Boolean).length === 8 ? GREEN : g.ok.filter(Boolean).length === 1 ? RED : LIGHT} style={{ display: "inline-block" }}>{g.ok.filter(Boolean).length}/8</Tag>
            </div>
          ))}
        </div>
        <Appear at={at.mem - 6} style={{ left: 1920, top: 300 }}>
          <Muted size={48}>memory for the job</Muted>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 60, marginTop: 20 }}>
            {([["CPython", M.cpython, GRAY], ["PyPy", M.pypy, RED]] as [string, number, string][]).map(([l, mb, col]) => (
              <div key={l} style={{ textAlign: "center" }}>
                <div style={{ width: 200, height: mb * 1.25, borderRadius: 16, background: col, margin: "0 auto" }} />
                <Tag size={56} mono style={{ marginTop: 10 }}>{mb} MB</Tag>
                <Muted size={44}>{l}</Muted>
              </div>
            ))}
          </div>
        </Appear>
        <Appear at={at.v311 - 6} style={{ left: 1920, top: 1020 }}>
          <Muted size={48}>PyPy is on Python 3.11</Muted>
        </Appear>
      </div>
      <Appear at={at.three} style={{ left: 110, top: 240 }}>
        <Tag size={72}>not tested</Tag>
        <Muted size={48}>each changes more than the runtime</Muted>
      </Appear>
      {([[at.polars, "Polars", "whole columns"], [at.numba, "Numba", "a JIT for numeric functions"], [at.procs, "more processes", "more cores, more memory"]] as [number, string, string][]).map(([f, name, note], i) => (
        <Appear key={name} at={f - 6} style={{ left: 110 + i * 790, top: 520 }}>
          <div style={{ width: 730, height: 360, borderRadius: 36, border: `6px dashed ${GRAY}`, background: "#1f2226", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <Tag size={80} color={LIGHT}>{name}</Tag>
            <Muted size={46} style={{ marginTop: 12 }}>{note}</Muted>
          </div>
        </Appear>
      ))}
      <Sounds list={[["row-land", at.eight, 0.25], ["success", at.all, 0.2], ["pop", at.six, 0.25], ["error-thud", at.one, 0.3], ["bar-rise", at.mem - 6, 0.25], ["page", at.three, 0.2], ["pop", at.polars - 6, 0.2], ["pop", at.numba - 6, 0.2], ["pop", at.procs - 6, 0.2]]} />
    </Scene>
  );
};

// ---- 11. Decision, trade-off, principle ------------------------------------------------------------------------
type StepRow = { at: number; n: string; text: string; gain?: string; cost?: string; costAt?: number; color?: string };
export const Decision: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("11", w, n);
  const at = { find: c("Find"), stop: c("stop"), fix: c("fix"), mypyc: c("mypyc,"), pypy: c("PyPy"), rewrite: c("rewrite"), full: c("full"), trade: c("trade-off:"), hints: c("hints", 2), longer: c("longer"), takes: c("takes"), platform: c("platform."), costs: c("costs"), principle: c("Find", 2), code: c("description."), where: c("Where", 3) };
  const rows: StepRow[] = [
    { at: at.find, n: "1", text: "find where the time goes", gain: "waiting? stop here", color: FG },
    { at: at.fix, n: "2", text: "fix the loop", gain: `${B.fixed.x.toFixed(1)}x` },
    { at: at.mypyc, n: "3", text: "compile it with mypyc", gain: `${B.mypyc.x.toFixed(1)}x`, cost: "type hints, a compile step", costAt: at.hints },
    { at: at.pypy, n: "4", text: "PyPy, no code change", gain: `${Math.round(B.pypy_fixed.x)}x`, cost: "most compiled packages", costAt: at.takes, color: GREEN },
    { at: at.rewrite, n: "5", text: "rewrite the hot function: Cython", gain: `${Math.round(B.cython_typed.x)}x`, cost: "no longer plain Python", costAt: at.longer, color: GREEN },
    { at: at.full, n: "6", text: "the full rewrite in Rust", gain: `${Math.round(B.rust_program.x)}x`, cost: "every line of the service", costAt: at.costs },
  ];
  const listWin = useWin(-12, at.principle - 8);
  return (
    <Scene id="11">
      <div style={{ position: "absolute", inset: 0, opacity: listWin }}>
        <Chip text={frame >= at.trade ? "the trade-off" : "the order to try them · cheapest first"} style={{ left: 110, top: 60 }} />
        {rows.map((r, i) => (
          <Appear key={r.n} at={r.at - 6} style={{ left: 110, top: 220 + i * 190, width: 2340, height: 164 }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 30, background: "#23272e", border: `5px solid ${r.color === GREEN ? GREEN : "#3a3f47"}` }} />
            <div style={{ position: "absolute", left: 40, top: 30, width: 104, height: 104, borderRadius: 52, background: "#15171a", border: `5px solid ${LIGHT}`, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 64, lineHeight: "100px", color: FG }}>{r.n}</div>
            <div style={{ position: "absolute", left: 190, top: 40, fontFamily: SANS, fontWeight: 800, fontSize: 64, color: FG, whiteSpace: "nowrap" }}>{r.text}</div>
            <div style={{ position: "absolute", left: 1300, top: 28, fontFamily: r.n === "1" ? SANS : MONO, fontWeight: 800, fontSize: r.n === "1" ? 52 : 88, lineHeight: "108px", color: r.color ?? LIGHT, whiteSpace: "nowrap" }}>{r.gain}</div>
            {r.cost && r.costAt !== undefined ? (
              <div style={{ position: "absolute", left: 1640, top: 50, fontFamily: SANS, fontWeight: 700, fontSize: 50, color: RED, whiteSpace: "nowrap", opacity: interpolate(frame, [r.costAt - 6, r.costAt + 6], [0, 1], cl) }}>{r.cost}</div>
            ) : null}
          </Appear>
        ))}
        <Appear at={at.platform - 30} until={at.costs - 10} style={{ left: 1750, top: 1360 }}>
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: RED }}>Rust: a second language, a build per platform</span>
        </Appear>
      </div>
      <Appear at={at.principle} style={{ left: 200, right: 200, top: 330, textAlign: "center" }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 132, lineHeight: 1.18, color: FG }}>Find where the time goes<br />before you change the runtime.</div>
      </Appear>
      <Appear at={at.code - 20} style={{ left: 200, right: 200, top: 820, textAlign: "center" }}>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 52, color: LIGHT }}>github.com/archemist-dev/labs · 10-python-runtimes</span>
      </Appear>
      <Appear at={at.where} style={{ left: 200, right: 200, top: 1010, textAlign: "center" }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 68, color: MUTED }}>Your slowest Python path: computing, or waiting?</div>
      </Appear>
      <Sounds list={[...rows.map((r): [string, number, number] => ["row-land", r.at - 6, 0.25]), ["page", at.trade, 0.2], ["reveal", at.principle, 0.35], ["pop", at.where, 0.2]]} />
    </Scene>
  );
};
