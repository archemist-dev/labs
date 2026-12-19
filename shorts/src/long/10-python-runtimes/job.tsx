// The pricing job, scenes 3 to 7. One stage (stage.tsx) stands in the lower band of every scene; the band above it
// is the scene's own picture on the left and the ladder on the right, always on the start's time scale.
//   3  the job and the start: the order as a receipt, the nearest of 50 stores, 4.0 s
//   4  step 1, same code, another runtime: the engine is swapped (3.14, its JIT, PyPy)
//   5  step 2, one loop fixed: the map (50 full distances, then one), the same file compiled, PyPy again
//   6  step 3, the hot function rewritten: numpy, Rust and Cython with its types, each lowered onto the machine
//   7  step 4, everything in Rust: the border between the two languages, then the rewrite against the rest
// Every number is from logs.json (10-python-runtimes/long_video_data.py).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, RED } from "../../theme";
import { Appear, cl, cue, ease, Muted, Scene, Sounds, Tag, useWin } from "./common";
import logs from "./logs.json";
import { Bar, Border, Chip, CodePanel, Ladder, Mark, RUST, StoreMap, Ticket2D } from "./objects";
import { StageBand, StageState } from "./stage";

const B = logs.bars;
const LAD = { left: 1300, top: 150 }; // the ladder's place in every scene
const watch = (s: number, label: string, color?: string) => ({ value: `${s >= 1 ? s.toFixed(1) : s.toFixed(2)} s`, p: s / 6, label, color });
const drop = (frame: number, at: number) => interpolate(frame, [at - 4, at + 16], [0, 1], cl);
/** The newest state whose frame has come. */
const now = <T,>(frame: number, steps: [number, T][]) => steps.reduce((cur, [f, v]) => (frame >= f ? v : cur), steps[0][1]);

// ---- 3. The job and the start ----------------------------------------------------------------------------------
export const Job: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("03", w, n);
  const at = { items: c("items,"), promo: c("promo"), fee: c("delivery"), vat: c("VAT."), nearest: c("nearest"), plain: c("plain"), took: c("took"), four: c("4"), server: c("server"), ratios: c("ratios,"), same: c("same"), sum: c("checksum.") };
  const lines = now(frame, [[0, 0], [at.items, 2], [at.promo, 3], [at.fee, 4], [at.vat, 6]] as [number, number][]);
  const run = Math.min(1, Math.max(0, (frame - at.took) / Math.max(1, at.four - at.took)));
  const bars: Bar[] = [{ label: "CPython 3.12", note: "the start", s: B.start.s, at: at.four, color: GRAY }];
  return (
    <Scene id="03">
      <StageBand s={{ frame, engine: "CPython 3.12", watch: frame >= at.took ? { ...watch(B.start.s * run, "standard Python"), running: run < 1 } : undefined }} />
      <Ticket2D width={640} lines={lines} style={{ left: 120, top: 70 }} />
      <Appear at={at.nearest - 6} style={{ left: 850, top: 70 }}>
        <StoreMap size={470} full={0} fixed={1} />
        <Muted size={40} style={{ marginTop: 8 }}>nearest of 50 stores</Muted>
      </Appear>
      <Ladder bars={bars} frame={frame} full={B.start.s} barW={440} labelW={400} row={140} size={50} style={LAD} />
      <Appear at={at.server} until={at.same - 8} style={{ left: LAD.left + 400, top: 330 }}>
        <div style={{ display: "flex", gap: 18 }}>
          {[0, 1].map((i) => (
            <div key={i} style={{ width: 110, height: 110, borderRadius: 18, background: "#23272e", border: `5px solid ${LIGHT}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontWeight: 800, fontSize: 34, color: LIGHT }}>CPU</div>
          ))}
        </div>
        <Muted size={40} style={{ marginTop: 10 }}>a small cloud server</Muted>
        <Appear at={at.ratios} style={{ left: 0, top: 200 }}>
          <Tag size={52}>compare the ratios</Tag>
        </Appear>
      </Appear>
      <Appear at={at.same} style={{ left: LAD.left + 400, top: 330 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark ok size={84} />
          <Tag size={52}>same totals, every version</Tag>
        </div>
        <Appear at={at.sum - 6} style={{ left: 102, top: 96 }}>
          <Tag size={46} mono color={GREEN}>checksum 02624b82cad5efb4</Tag>
        </Appear>
      </Appear>
      <Sounds list={[["page", at.items, 0.2], ["type", at.promo, 0.15], ["type", at.fee, 0.15], ["register", at.vat, 0.25], ["ping", at.nearest - 6, 0.25], ["tick", at.took, 0.2], ["reveal", at.four, 0.35], ["pop", at.server, 0.2], ["success", at.sum - 6, 0.25]]} />
    </Scene>
  );
};

// ---- 4. Step 1: same code, another runtime ---------------------------------------------------------------------
export const Runtimes: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("04", w, n);
  const at = { swap: c("swap"), up: c("3.14."), s41: c("4.1"), jit: c("JIT."), x11: c("1.1"), pypy: c("PyPy,"), s06: c("0.6"), x66: c("6.6"), chr: c("character") };
  const eng = now<Pick<StageState, "engine" | "x" | "lit"> & { s: number }>(frame, [
    [0, { engine: "CPython 3.12", x: 1, s: B.start.s }],
    [at.up, { engine: "CPython 3.14", x: 1, s: B.py314.s }],
    [at.jit, { engine: "3.14 + JIT", x: B.jit.x, s: B.jit.s }],
    [at.pypy, { engine: "PyPy", x: B.pypy.x, s: B.pypy.s, lit: frame >= at.s06 ? GREEN : undefined }],
  ]);
  const bars: Bar[] = [
    { label: "CPython 3.12", note: "the start", s: B.start.s, at: 0, color: GRAY },
    { label: "CPython 3.14", note: "the upgrade", s: B.py314.s, at: at.s41 - 6, color: LIGHT },
    { label: "3.14 + JIT", s: B.jit.s, x: B.jit.x, at: at.x11 - 6, color: LIGHT },
    { label: "PyPy", note: "another runtime", s: B.pypy.s, x: B.pypy.x, at: at.s06 - 6, color: GREEN },
  ];
  return (
    <Scene id="04">
      <Chip text="step 1 · same code, another runtime" style={{ left: 110, top: 60 }} />
      <StageBand s={{ frame, ...eng, watch: watch(eng.s, eng.engine, eng.lit), swaps: [at.up, at.jit, at.pypy] }} />
      <CodePanel width={1000} typed={0} size={34} style={{ left: 110, top: 190 }} />
      <Appear at={at.chr - 10} style={{ left: 640, top: 210 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, background: "#1b1d21", border: `4px solid ${GREEN}`, borderRadius: 18, padding: "10px 24px" }}>
          <Mark ok size={56} />
          <Tag size={46} color={GREEN}>not changed</Tag>
        </div>
      </Appear>
      <Ladder bars={bars} frame={frame} full={B.start.s} barW={440} labelW={400} row={132} size={50} style={LAD} />
      <Sounds list={[["whoosh", at.up, 0.25], ["reveal", at.s41 - 6, 0.3], ["click", at.jit, 0.3], ["reveal", at.x11 - 6, 0.3], ["whoosh", at.pypy, 0.25], ["reveal", at.s06 - 6, 0.4], ["success", at.chr - 10, 0.2]]} />
    </Scene>
  );
};

// ---- 5. Step 2: one loop fixed ---------------------------------------------------------------------------------
export const LoopFixed: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("05", w, n);
  // "1.9" and "19" are the same word for cue(): 1.9 is the first, 19 the second
  const at = { every: c("every"), stores: c("50"), smallest: c("smallest."), compare: c("Compare"), real: c("real"), two: c("2"), compile: c("compile"), s12: c("1.2"), cython: c("Cython"), s18: c("1.8"), types: c("types,"), route: c("runtime"), s02: c("0.2"), warm: c("warm"), first: c("0.25") };
  const mapWin = useWin(-12, at.compile - 4);
  const codeWin = useWin(at.compile, at.route - 4);
  const full = interpolate(frame, [at.every, at.smallest], [0, 1], cl);
  const fixed = ease(interpolate(frame, [at.compare, at.real + 20], [0, 1], cl));
  const eng = now<{ engine: string; x: number; s: number; lit?: string }>(frame, [
    [0, { engine: "CPython 3.12", x: 1, s: B.start.s }],
    [at.two - 6, { engine: "CPython 3.12", x: B.fixed.x, s: B.fixed.s }],
    [at.s12 - 6, { engine: "3.12 + mypyc", x: B.mypyc.x, s: B.mypyc.s }],
    [at.s18 - 6, { engine: "3.12 + Cython", x: B.cython.x, s: B.cython.s }],
    [at.route, { engine: "PyPy", x: B.pypy_fixed.x, s: B.pypy_fixed.s, lit: frame >= at.s02 - 6 ? GREEN : undefined }],
  ]);
  const bars: Bar[] = [
    { label: "CPython 3.12", note: "the start", s: B.start.s, at: 0, color: GRAY },
    { label: "loop fixed", s: B.fixed.s, x: B.fixed.x, at: at.two - 6, color: LIGHT },
    { label: "mypyc", note: "compiled", s: B.mypyc.s, x: B.mypyc.x, at: at.s12 - 6, color: LIGHT },
    { label: "Cython", note: "compiled, file as it was", s: B.cython.s, x: B.cython.x, at: at.s18 - 6, color: LIGHT },
    { label: "PyPy", note: "another runtime", s: B.pypy_fixed.s, x: B.pypy_fixed.x, at: at.s02 - 6, color: GREEN },
  ];
  return (
    <Scene id="05">
      <Chip text="step 2 · one loop fixed" second="then the same file, compiled" secondOpacity={interpolate(frame, [at.compile - 4, at.compile + 8], [0, 1], cl)} style={{ left: 110, top: 50 }} />
      <StageBand s={{ frame, engine: eng.engine, x: eng.x, lit: eng.lit, watch: watch(eng.s, eng.engine, eng.lit), swaps: [at.s12 - 6, at.s18 - 6, at.route] }} />

      {/* the map: what the loop computes for one order, and the same count for the whole job (arithmetic) */}
      <div style={{ position: "absolute", inset: 0, opacity: mapWin }}>
        <StoreMap size={470} full={full} fixed={fixed} style={{ position: "absolute", left: 110, top: 200 }} />
        <div style={{ position: "absolute", left: 630, top: 200 }}>
          <Tag size={130} mono color={fixed > 0.5 ? GREEN : RED} style={{ lineHeight: 1.05 }}>{fixed > 0.5 ? 1 : Math.max(1, Math.round(full * 50))}</Tag>
          <Muted size={44} style={{ lineHeight: 1.2 }}>full {fixed > 0.5 ? "distance" : "distances"}<br />per order</Muted>
        </div>
        <Appear at={at.stores} style={{ left: 630, top: 480 }}>
          <Tag size={84} mono color={fixed > 0.5 ? GREEN : RED}>{fixed > 0.5 ? "100,000" : "5,000,000"}</Tag>
          <Muted size={44}>for the whole job</Muted>
        </Appear>
      </div>

      {/* the same file, compiled: no line changes */}
      <div style={{ position: "absolute", inset: 0, opacity: codeWin }}>
        <CodePanel width={1000} typed={0} size={32} style={{ left: 110, top: 250 }} />
        <div style={{ position: "absolute", left: 640, top: 270, display: "flex", alignItems: "center", gap: 14, background: "#1b1d21", border: `4px solid ${GREEN}`, borderRadius: 18, padding: "10px 24px" }}>
          <Mark ok size={56} />
          <Tag size={46} color={GREEN}>no line changed</Tag>
        </div>
        <Appear at={at.types} style={{ left: 640, top: 380 }}>
          <Muted size={40}>Cython's own types: step 3</Muted>
        </Appear>
      </div>

      <Appear at={at.first - 10} style={{ left: 110, top: 300 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
          <Muted size={48}>first run</Muted>
          <Tag size={84} mono color={LIGHT}>{logs.pypy_first_s.toFixed(2)} s</Tag>
          <Muted size={48}>then</Muted>
          <Tag size={84} mono color={GREEN}>{B.pypy_fixed.s.toFixed(2)} s</Tag>
        </div>
        <Muted size={40} style={{ marginTop: 6 }}>a JIT warms up</Muted>
      </Appear>

      <Ladder bars={bars} frame={frame} full={B.start.s} barW={440} labelW={400} row={110} size={46} style={LAD} />
      <Sounds list={[["page", at.every, 0.2], ["sweep", at.compare, 0.25], ["success", at.real + 20, 0.2], ["reveal", at.two - 6, 0.3], ["stamp", at.compile, 0.25], ["reveal", at.s12 - 6, 0.3], ["reveal", at.s18 - 6, 0.3], ["whoosh", at.route, 0.25], ["reveal", at.s02 - 6, 0.4], ["tick", at.first - 10, 0.2]]} />
    </Scene>
  );
};

// ---- 6. Step 3: the hot function, rewritten --------------------------------------------------------------------
export const Rewritten: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("06", w, n);
  const at = { numpy: c("numpy,"), x11: c("11"), rust: c("Rust."), port: c("0.26"), x23: c("23"), cython: c("Cython's"), ctype: c("C"), s014: c("0.14"), all: c("All"), compare: c("Compare"), pypy: c("PyPy"), combine: c("combine."), s14: c("1.4") };
  const jam = frame >= at.combine;
  const mod = now<StageState["module"] & { s: number; x: number; eng?: string }>(frame, [
    [0, { name: "", color: GRAY, drop: 0, s: B.fixed.s, x: B.fixed.x }],
    [at.numpy, { name: "numpy", color: "#4d6a91", drop: drop(frame, at.numpy), s: B.numpy.s, x: B.numpy.x }],
    [at.rust, { name: "Rust", logo: "rust", color: RUST, drop: drop(frame, at.rust), s: frame >= at.x23 - 6 ? B.rust_fn.s : B.rust_port.s, x: frame >= at.x23 - 6 ? B.rust_fn.x : B.rust_port.x }],
    [at.cython, { name: "Cython", color: GREEN, drop: drop(frame, at.cython), s: B.cython_typed.s, x: B.cython_typed.x }],
    [at.combine, { name: "Rust", logo: "rust", color: RUST, drop: drop(frame, at.combine), s: B.rust_on_pypy.s, x: B.rust_on_pypy.x, eng: "PyPy" }],
  ]);
  const bars: Bar[] = [
    { label: "numpy", note: "whole arrays", s: B.numpy.s, x: B.numpy.x, at: at.x11 - 6, color: LIGHT },
    { label: "Rust", note: "a direct port", s: B.rust_port.s, x: B.rust_port.x, at: at.port - 6, color: LIGHT },
    { label: "Rust", note: "loop fixed", s: B.rust_fn.s, x: B.rust_fn.x, at: at.x23 - 6, color: LIGHT },
    { label: "Cython", note: "with its types", s: B.cython_typed.s, x: B.cython_typed.x, at: at.s014 - 6, color: GREEN },
    { label: "PyPy", note: "nothing rewritten", s: B.pypy_fixed.s, x: B.pypy_fixed.x, at: at.pypy - 6, color: GREEN },
    { label: "Rust on PyPy", s: B.rust_on_pypy.s, at: at.s14 - 6, color: RED },
  ];
  const typed = ease(interpolate(frame, [at.ctype - 10, at.s014 - 10], [0, 1], cl));
  const numpyWin = useWin(at.numpy, at.rust - 4);
  const rustWin = useWin(at.rust, at.cython - 4);
  const cyWin = useWin(at.cython, at.compare - 4);
  return (
    <Scene id="06">
      <Chip text="step 3 · the hot function, rewritten" style={{ left: 110, top: 50 }} />
      <StageBand s={{ frame, engine: mod.eng ?? "CPython 3.12", x: mod.x, lit: jam ? RED : frame >= at.s014 - 6 && frame < at.compare ? GREEN : undefined, module: mod.drop > 0 ? mod : undefined, watch: watch(mod.s, mod.name ? `function in ${mod.name}` : "loop fixed", jam ? RED : mod.color === GREEN ? GREEN : undefined), swaps: [at.combine] }} />
      <div style={{ position: "absolute", inset: 0, opacity: numpyWin }}>
        <CodePanel width={1000} typed={0} numpy size={46} style={{ left: 110, top: 200 }} />
        <Appear at={at.numpy + 30} style={{ left: 110, top: 540 }}>
          <Muted size={44}>100,000 orders × 50 stores, as arrays</Muted>
        </Appear>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: rustWin }}>
        <Border width={1080} t={frame} style={{ left: 110, top: 220 }} />
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: cyWin }}>
        <CodePanel width={1080} typed={typed} size={34} style={{ left: 110, top: 190 }} />
      </div>
      <Appear at={at.compare} until={at.combine - 8} style={{ left: 110, top: 240 }}>
        <Tag size={64}>one run, one server</Tag>
        <Muted size={48}>all three read the same dictionaries</Muted>
      </Appear>
      <Appear at={at.combine} style={{ left: 110, top: 240 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Mark ok={false} size={110} />
          <Tag size={72} color={RED}>Rust + PyPy</Tag>
        </div>
      </Appear>
      <Ladder bars={bars} frame={frame} full={B.rust_on_pypy.s} barW={440} labelW={400} row={96} size={44} style={{ left: LAD.left, top: 110 }} />
      <Sounds list={[["stack", at.numpy, 0.25], ["reveal", at.x11 - 6, 0.3], ["stack", at.rust, 0.25], ["reveal", at.port - 6, 0.3], ["reveal", at.x23 - 6, 0.35], ["stack", at.cython, 0.25], ["type", at.ctype - 10, 0.25], ["reveal", at.s014 - 6, 0.4], ["reveal", at.pypy - 6, 0.3], ["error-thud", at.combine, 0.35], ["buzz", at.s14 - 6, 0.25]]} />
    </Scene>
  );
};

// ---- 7. Step 4: everything in Rust -----------------------------------------------------------------------------
export const AllRust: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("07", w, n);
  const at = { whole: c("whole"), s007: c("0.07"), x53: c("53"), border: c("0.1"), reading: c("reading"), full: c("full"), fix: c("matters"), s016: c("0.16"), x19: c("19"), x28: c("28") };
  const whole = frame >= at.whole;
  const bars: Bar[] = [
    { label: "one function in Rust", s: B.rust_fn.s, x: B.rust_fn.x, at: 0, color: LIGHT },
    { label: "everything in Rust", s: B.rust_program.s, x: B.rust_program.x, at: at.s007 - 6, color: LIGHT },
    { label: "everything in Rust", note: "first version of the loop", s: B.rust_program_port.s, x: B.rust_program_port.x, at: at.s016 - 6, color: LIGHT },
    { label: "PyPy", note: "loop fixed", s: B.pypy_fixed.s, x: B.pypy_fixed.x, at: at.x19 - 6, color: GREEN },
    { label: "Cython", note: "with its types", s: B.cython_typed.s, x: B.cython_typed.x, at: at.x28 - 6, color: GREEN },
  ];
  const split = ease(interpolate(frame, [at.border - 6, at.border + 24], [0, 1], cl));
  return (
    <Scene id="07">
      <Chip text="step 4 · everything in Rust" style={{ left: 110, top: 50 }} />
      <StageBand
        s={{
          frame,
          engine: whole ? "Rust" : "CPython 3.12",
          logo: whole ? "rust" : "python",
          x: whole ? B.rust_program.x : B.rust_fn.x,
          module: whole ? undefined : { name: "Rust", logo: "rust", color: RUST, drop: 1 },
          watch: whole ? watch(frame >= at.s007 - 6 ? B.rust_program.s : 0, "no Python left") : watch(B.rust_fn.s, "function in Rust"),
          swaps: [at.whole],
        }}
      />
      <Border width={980} t={frame} split={split} borderS={0.1} workS={B.rust_program.s} style={{ left: 110, top: 175 }} />
      <Appear at={at.full} until={at.fix - 8} style={{ left: 1240, top: 610 }}>
        <Muted size={44}>the full 53x: the data lives in Rust too</Muted>
      </Appear>
      <Ladder bars={bars} frame={frame} full={B.pypy_fixed.s} barW={420} labelW={520} row={104} size={44} style={{ left: LAD.left - 60, top: 130 }} />
      <Sounds list={[["whoosh", at.whole, 0.25], ["reveal", at.s007 - 6, 0.4], ["sweep", at.border - 6, 0.25], ["reveal", at.s016 - 6, 0.3], ["reveal", at.x19 - 6, 0.3], ["reveal", at.x28 - 6, 0.35]]} />
    </Scene>
  );
};
