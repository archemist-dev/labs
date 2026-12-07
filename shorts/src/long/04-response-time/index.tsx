// The Response Time long video ("What's Inside a Response Time"), 16:9 at 2560x1440: one composition per scene for
// checking, and long-04-full, every scene in a Series, for the final render. Frames come from timings.json.
import React from "react";
import { Series } from "remotion";
import { Sting } from "../03-uuid-keys/g1-s02-s03";
import { sceneFrames } from "./common";
import { Hook } from "./s01";
import { Reuse, Waits } from "./s03-s05";
import { LabStages } from "./s04";
import { Load, Stall } from "./s06-s07";
import { Decision, Pages, Questions } from "./s08-s10";

const STING_FRAMES = 84;

export const L04_SCENES: { id: string; component: React.FC; frames: number }[] = [
  { id: "long-04-s01", component: Hook, frames: sceneFrames("01") },
  { id: "long-04-s02", component: Sting, frames: STING_FRAMES },
  { id: "long-04-s03", component: Waits, frames: sceneFrames("03") },
  { id: "long-04-s04", component: LabStages, frames: sceneFrames("04") },
  { id: "long-04-s05", component: Reuse, frames: sceneFrames("05") },
  { id: "long-04-s06", component: Load, frames: sceneFrames("06") },
  { id: "long-04-s07", component: Stall, frames: sceneFrames("07") },
  { id: "long-04-s08", component: Pages, frames: sceneFrames("08") },
  { id: "long-04-s09", component: Questions, frames: sceneFrames("09") },
  { id: "long-04-s10", component: Decision, frames: sceneFrames("10") },
];

export const L04_TOTAL = L04_SCENES.reduce((a, s) => a + s.frames, 0);

export const LongFull: React.FC = () => (
  <Series>
    {L04_SCENES.map((s) => (
      <Series.Sequence key={s.id} durationInFrames={s.frames}>
        <s.component />
      </Series.Sequence>
    ))}
  </Series>
);
