// Shared helpers for the Python Runtimes long video (16:9, 2560x1440). The look and the small pieces are the earlier
// long videos'; word cues, scene lengths and the scene frame read this video's own timings.json (an estimate from
// tools/long_script.py until the takes exist, then tools/long_timings.py).
// One stage for every scene (objects.tsx): the stack of order tickets, the machine that prices them with its engine
// (the runtime), the stopwatch on it, and the ladder: one bar per way of running the job, all on one time scale.
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BG } from "../../theme";
import { cl } from "../01-payload/common";
import timings from "./timings.json";

export { AMBER, Appear, Block, Card, cl, ease, LH, LW, Muted, proj, Stage, Stamp, Tag, Title, usePop, useT } from "../01-payload/common";
export { CARD_BG, fade, glide, PANEL, Sounds, TS, useWin } from "../04-response-time/common";
export { RBox } from "../07-saga/objects";

type Word = { w: string; start: number; end: number };
const T = timings as unknown as Record<string, { audio: string | null; seconds: number; frames: number; words: Word[] }>;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Frame where the nth (1-based) spoken word `w` starts in scene `id`; throws if the take has no such word.
 * Digits only are compared, so "1.9" and "19" are the same word here: count them in the order they are spoken. */
export const cue = (id: string, w: string, nth = 1, offsetSec = 0) => {
  const hits = T[id].words.filter((x) => norm(x.w) === norm(w));
  if (hits.length < nth) throw new Error(`scene ${id}: word "${w}" #${nth} not in the take`);
  return Math.round((hits[nth - 1].start + offsetSec) * 30);
};
export const sceneFrames = (id: string) => T[id].frames;

/** The scene frame: charcoal, the take, a short fade in and out so the cut between scenes is a breath. */
export const Scene: React.FC<{ id: string; children: React.ReactNode; noFadeIn?: boolean }> = ({ id, children, noFadeIn }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const op = interpolate(frame, [0, 6, durationInFrames - 6, durationInFrames], [noFadeIn ? 1 : 0, 1, 1, 0], cl);
  const a = T[id]?.audio;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {a ? <Audio src={staticFile(a)} /> : null}
      <AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
