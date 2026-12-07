// Shared helpers for the Response Time long video (16:9, 2560x1440). The look and the small pieces are the payload
// video's (../01-payload/common); word cues, scene lengths and the scene frame read this video's own timings.json
// (tools/long_timings.py from the takes; tools/long_script.py writes an estimate before they exist).
// One stage for every scene (objects.tsx): the user's phone, the server box with its log line and one worker, the
// cable between them with its padlock, and two stopwatches: "user waited" and "server worked".
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BG } from "../../theme";
import { cl, Sfx as SfxOne } from "../01-payload/common";
import timings from "./timings.json";

export { AMBER, Appear, Block, Card, cl, ease, LH, LW, Muted, proj, Stage, Stamp, Tag, Title, usePop, useT } from "../01-payload/common";
export { RBox } from "../07-saga/objects";

/** Several sound effects at once: [name, frame, volume]. Volumes stay low: the voice is always on top. */
export const Sounds: React.FC<{ list: [string, number, number?][] }> = ({ list }) => (
  <>
    {list.map(([name, from, volume], i) => (
      <SfxOne key={`${name}${i}`} name={name} from={from} volume={volume ?? 0.3} />
    ))}
  </>
);

type Word = { w: string; start: number; end: number };
const T = timings as unknown as Record<string, { audio: string | null; seconds: number; frames: number; words: Word[] }>;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Frame where the nth (1-based) spoken word `w` starts in scene `id`; throws if the take has no such word. */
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

/** Opacity 0..1: in at `from`, out at `to` (10 frames each); no `to` = stays. */
export const useWin = (from: number, to?: number) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [from, from + 10], [0, 1], cl);
  return to === undefined ? a : a * interpolate(frame, [to - 10, to], [1, 0], cl);
};
export const fade = (frame: number, at: number, len = 10) => interpolate(frame, [at, at + len], [0, 1], cl);
/** 0..1 between two frames, sine eased: calm starts and stops for anything that travels. */
export const glide = (frame: number, from: number, to: number) => 0.5 - 0.5 * Math.cos(Math.PI * interpolate(frame, [from, to], [0, 1], cl));
export const CARD_BG = "#262a30";
export const PANEL = "#15171a";

// One type scale for the whole video.
export const TS = { num: 150, title: 96, label: 56, note: 40 };
