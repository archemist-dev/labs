// The Python Runtimes long video ("Python Ran 28x Faster Without Rust"), 16:9 at 2560x1440: one composition per
// scene for checking, and long-10-full, every scene in a Series. Frames come from timings.json (an estimate from
// tools/long_script.py until the takes exist).
import React from "react";
import { Series } from "remotion";
import { Sting } from "../03-uuid-keys/g1-s02-s03";
import { Api, Decision, NoGil, Price } from "./api";
import { sceneFrames } from "./common";
import { AllRust, Job, LoopFixed, Rewritten, Runtimes } from "./job";
import { Hook } from "./s01";

const STING_FRAMES = 84;

export const L10_SCENES: { id: string; component: React.FC; frames: number }[] = [
  { id: "long-10-s01", component: Hook, frames: sceneFrames("01") },
  { id: "long-10-s02", component: Sting, frames: STING_FRAMES },
  { id: "long-10-s03", component: Job, frames: sceneFrames("03") },
  { id: "long-10-s04", component: Runtimes, frames: sceneFrames("04") },
  { id: "long-10-s05", component: LoopFixed, frames: sceneFrames("05") },
  { id: "long-10-s06", component: Rewritten, frames: sceneFrames("06") },
  { id: "long-10-s07", component: AllRust, frames: sceneFrames("07") },
  { id: "long-10-s08", component: Api, frames: sceneFrames("08") },
  { id: "long-10-s09", component: NoGil, frames: sceneFrames("09") },
  { id: "long-10-s10", component: Price, frames: sceneFrames("10") },
  { id: "long-10-s11", component: Decision, frames: sceneFrames("11") },
];

export const L10_TOTAL = L10_SCENES.reduce((a, s) => a + s.frames, 0);

export const LongFull: React.FC = () => (
  <Series>
    {L10_SCENES.map((s) => (
      <Series.Sequence key={s.id} durationInFrames={s.frames}>
        <s.component />
      </Series.Sequence>
    ))}
  </Series>
);
