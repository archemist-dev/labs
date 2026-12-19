// Scene 1: the cold hook. The stage of the whole video, moving from frame 0: the stack of order tickets, the machine
// that prices them (its engine is the runtime) and the stopwatch, which stops at the start's 4.0 s. Then the ladder,
// to scale under the 4.0 s bar: one function in Rust 23x, the same function in Cython 28x and plain Python on another
// runtime 19x (both green). Every number is from logs.json (10-python-runtimes/long_video_data.py).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { GRAY, GREEN, LIGHT } from "../../theme";
import { Appear, cl, cue, Muted, Scene, Sounds, Tag } from "./common";
import logs from "./logs.json";
import { Bar, Ladder, RUST } from "./objects";
import { StageBand } from "./stage";

const B = logs.bars;

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("01", w, n);
  const at = { rust: c("Rust."), x23: c("23"), x28: c("28"), x19: c("19."), ways: c("twelve") };
  const stop = Math.min(at.rust - 6, 96); // the first run ends: the stopwatch stops at 4.0 s
  const shown = frame >= stop ? B.start.s : (B.start.s * frame) / stop;
  const bars: Bar[] = [
    { label: "CPython 3.12", note: "the start", s: B.start.s, at: stop, color: GRAY },
    { label: "one function in Rust", s: B.rust_fn.s, x: B.rust_fn.x, at: at.x23 - 6, color: LIGHT },
    { label: "the same function in Cython", s: B.cython_typed.s, x: B.cython_typed.x, at: at.x28 - 6, color: GREEN },
    { label: "plain Python", note: "another runtime", s: B.pypy_fixed.s, x: B.pypy_fixed.x, at: at.x19 - 6, color: GREEN },
  ];
  return (
    <Scene id="01" noFadeIn>
      <StageBand
        s={{
          frame,
          engine: "Python",
          lit: frame >= at.x28 ? GREEN : undefined,
          module: { name: "Rust", logo: "rust", color: RUST, drop: interpolate(frame, [at.rust - 4, at.rust + 16], [0, 1], cl) },
          watch: { value: `${shown.toFixed(1)} s`, p: shown / 6, running: frame < stop, label: "one run of the job" },
        }}
      />
      <Ladder bars={bars} frame={frame} full={B.start.s} barW={560} labelW={760} row={128} size={48} style={{ left: 830, top: 90 }} />
      <Appear at={at.x19 - 6} style={{ left: 830 + 760, top: 90 + 4 * 128 - 10 }}>
        <Muted size={38}>each with one loop fixed</Muted>
      </Appear>
      <Appear at={at.ways - 4} style={{ left: 140, top: 150 }}>
        <Tag size={84}>one job</Tag>
        <Tag size={84} color={LIGHT}>twelve ways</Tag>
      </Appear>
      <Sounds list={[["impact", 0, 0.3], ["tick", 4, 0.2], ["pop", stop, 0.3], ["stack", at.rust - 4, 0.25], ["reveal", at.x23 - 6, 0.35], ["reveal", at.x28 - 6, 0.4], ["reveal", at.x19 - 6, 0.35], ["pop", at.ways - 4, 0.25]]} />
    </Scene>
  );
};
