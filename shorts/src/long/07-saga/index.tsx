// The Saga long video ("Payment Succeeded, Order Failed"), 16:9 at 2560x1440: one composition per scene for
// checking, and long-07-full, every scene in a Series, for the final render. Frames come from timings.json.
import React from "react";
import { Series } from "remotion";
import { Sting } from "../03-uuid-keys/g1-s02-s03";
import { sceneFrames } from "./common";
import { Hook, Problem } from "./s01-s03";
import { LabYear } from "./s04";
import { NoRetry, Timeout } from "./s05-s06";
import { Story } from "./s07";
import { OrderFirst, Questions } from "./s08-s09";
import { Decision } from "./s10";

const STING_FRAMES = 84;

export const L07_SCENES: { id: string; component: React.FC; frames: number }[] = [
  { id: "long-07-s01", component: Hook, frames: sceneFrames("01") },
  { id: "long-07-s02", component: Sting, frames: STING_FRAMES },
  { id: "long-07-s03", component: Problem, frames: sceneFrames("03") },
  { id: "long-07-s04", component: LabYear, frames: sceneFrames("04") },
  { id: "long-07-s05", component: Timeout, frames: sceneFrames("05") },
  { id: "long-07-s06", component: NoRetry, frames: sceneFrames("06") },
  { id: "long-07-s07", component: Story, frames: sceneFrames("07") },
  { id: "long-07-s08", component: OrderFirst, frames: sceneFrames("08") },
  { id: "long-07-s09", component: Questions, frames: sceneFrames("09") },
  { id: "long-07-s10", component: Decision, frames: sceneFrames("10") },
];

export const L07_TOTAL = L07_SCENES.reduce((a, s) => a + s.frames, 0);

export const LongFull: React.FC = () => (
  <Series>
    {L07_SCENES.map((s) => (
      <Series.Sequence key={s.id} durationInFrames={s.frames}>
        <s.component />
      </Series.Sequence>
    ))}
  </Series>
);
