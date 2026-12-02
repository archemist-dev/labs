// Shared helpers for the Saga long video (16:9, 2560x1440). The look and the small pieces are the payload video's
// (../01-payload/common); the word cues, scene lengths and the scene frame read this video's own timings.json
// (tools/long_timings.py from the takes; tools/long_script.py writes an estimate before they exist).
// One set of drawn objects for every scene: the bank card (the charge), the order ticket (the order), the pound coin
// (a refund), and the log table (the real "Totals for the year" rows from logs.json).
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BG, FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { cl } from "../01-payload/common";
import logs from "./logs.json";
import timings from "./timings.json";

export { AMBER, Appear, Block, Card, cl, ease, LH, LW, Muted, proj, Sfx, Stage, Stamp, Tag, Title, usePop, useT } from "../01-payload/common";
export { BankCard, Coin } from "../../shorts/06-saga-compensation/Short3";
export { BellIcon, Cable3D, CloudMark, SERVICE, Service3D, ServiceIcon, ProcessIcon, RBox, PROVIDER, Provider3D, ProviderIcon } from "./objects";
import { Sfx as SfxOne } from "../01-payload/common";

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
export const fmt = (n: number) => n.toLocaleString("en-US");
export const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
export const CARD_BG = "#262a30";
export const HATCH = "repeating-linear-gradient(135deg, rgba(229,72,77,0.42) 0 14px, rgba(229,72,77,0.12) 14px 28px)";
export const BASKET = pounds(logs.basket_pence);
export const KEY = "c42";
export const ORDER = "#1041";
export const ORDER2 = "#1042";
export type Tone = "plain" | "ok" | "bad" | "dup" | "ghost";
const toneColor = (t: Tone) => (t === "ok" ? GREEN : t === "bad" || t === "dup" ? RED : t === "ghost" ? GRAY : LIGHT);

/** An order ticket (torn lower edge), with its number and status written on it. */
export const Ticket: React.FC<{ width?: number; tone?: Tone; id?: string; status?: string }> = ({ width = 360, tone = "plain", id = ORDER, status }) => {
  const h = width * 0.78;
  const c = toneColor(tone);
  return (
    <div style={{ position: "relative", width, height: h, flexShrink: 0, opacity: tone === "ghost" ? 0.55 : 1 }}>
      <svg width={width} height={h} viewBox="0 0 120 94" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M4 3 H116 V91 L102 84 L88 91 L74 84 L60 91 L46 84 L32 91 L18 84 L4 91 Z" fill={tone === "dup" ? "#3a2224" : "#23272e"} stroke={c} strokeWidth={2.2} strokeLinejoin="round" strokeDasharray={tone === "ghost" ? "5 4" : undefined} vectorEffect="non-scaling-stroke" />
      </svg>
      {tone === "dup" ? <div style={{ position: "absolute", inset: "4% 4% 12% 4%", background: HATCH, borderRadius: 6 }} /> : null}
      <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.14, textAlign: "center" }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: width * 0.1, color: MUTED }}>{tone === "ghost" ? "no order" : "order"}</div>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: width * 0.17, color: tone === "ghost" ? GRAY : FG, lineHeight: 1.15 }}>{tone === "ghost" ? "—" : id}</div>
        {status ? <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: width * 0.1, color: c, marginTop: width * 0.02 }}>{status}</div> : null}
      </div>
    </div>
  );
};

/** A small rounded label. */
export const Chip: React.FC<{ children: React.ReactNode; color?: string; size?: number; mono?: boolean; fill?: string; style?: React.CSSProperties }> = ({ children, color = GRAY, size = 46, mono, fill, style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 16, padding: `${size * 0.3}px ${size * 0.6}px`, borderRadius: size, border: `4px solid ${color}`, background: fill ?? CARD_BG, fontFamily: mono ? MONO : SANS, fontWeight: mono ? 800 : 700, fontSize: size, color: FG, whiteSpace: "nowrap", ...style }}>{children}</div>
);

/** A message on a connection: a dim dashed track from (x1,y) to (x2,y), and a bead that travels along it between
 * `at` and `at + len`, leaving a solid line behind. It lands as an arrowhead; a lost message stops halfway. */
export const Arrow: React.FC<{ x1: number; x2: number; y: number; at: number; len?: number; color?: string; label?: string; lostAt?: number; dashed?: boolean }> = ({ x1, x2, y, at, len = 36, color = LIGHT, label, lostAt, dashed }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = 0.5 - 0.5 * Math.cos(Math.PI * interpolate(frame, [at, at + len], [0, 1], cl));
  const lost = lostAt !== undefined && frame >= lostAt;
  const stop = lostAt !== undefined ? Math.min(p, 0.55) : p; // a lost message stops halfway
  const xe = x1 + (x2 - x1) * stop;
  const dir = x2 > x1 ? 1 : -1;
  const col = lost ? RED : color;
  return (
    <div style={{ position: "absolute", left: 0, top: 0 }}>
      <svg width={2560} height={1440} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={x1} y1={y} x2={x2} y2={y} stroke={GRAY} strokeWidth={4} strokeLinecap="round" strokeDasharray="4 16" opacity={0.7 * fade(frame, at, 8)} />
        <line x1={x1} y1={y} x2={xe} y2={y} stroke={col} strokeWidth={8} strokeLinecap="round" strokeDasharray={dashed ? "18 16" : undefined} />
        {!lost && p < 0.99 ? (
          <>
            <circle cx={xe} cy={y} r={30} fill={col} opacity={0.18} />
            <circle cx={xe} cy={y} r={16} fill={FG} />
          </>
        ) : null}
        {lost ? (
          <path d={`M${xe - 22} ${y - 22} L${xe + 22} ${y + 22} M${xe + 22} ${y - 22} L${xe - 22} ${y + 22}`} stroke={RED} strokeWidth={9} strokeLinecap="round" />
        ) : p < 0.99 ? null : (
          <path d={`M${xe - dir * 26} ${y - 20} L${xe} ${y} L${xe - dir * 26} ${y + 20}`} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
      {label ? (
        <div style={{ position: "absolute", left: Math.min(x1, x2), width: Math.abs(x2 - x1), top: y - 74, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 44, color: lost ? RED : FG, opacity: fade(frame, at, 8), whiteSpace: "nowrap" }}>{label}</div>
      ) : null}
    </div>
  );
};

/** A down arrow of height h at (x, y). */
export const Down: React.FC<{ x: number; y: number; h: number; at: number; color?: string }> = ({ x, y, h, at, color = LIGHT }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = interpolate(frame, [at, at + 14], [0, 1], cl);
  return (
    <svg width={60} height={h} style={{ position: "absolute", left: x - 30, top: y, overflow: "visible" }}>
      <line x1={30} y1={0} x2={30} y2={h * p} stroke={color} strokeWidth={8} strokeLinecap="round" />
      <path d={`M10 ${h * p - 22} L30 ${h * p} L50 ${h * p - 22}`} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// ---- the log table ----------------------------------------------------------------------------------------------

const R = logs.rows;
const HEAD = ["strategy", "paid, no order", "duplicate orders", "refunds"];
export type LogRow = { i: number; at: number; dupAt?: number; refAt?: number };

/** The real rows of the log's "Totals for the year" table. A row types in at `at`; a cell can wait for its own cue.
 * Paid-no-order is red above 0 and green at 0; duplicates are hatched red (a silent failure); refunds stay neutral. */
export const LogTable: React.FC<{ rows: LogRow[]; left?: number; top: number; size?: number; lit?: number; showFile?: boolean; width?: number }> = ({ rows, left = 120, top, size = 56, lit, showFile = true, width = 2320 }) => {
  const frame = useCurrentFrame();
  const cw = [width * 0.36, width * 0.2, width * 0.22, width * 0.16];
  const cell = (ci: number): React.CSSProperties => ({ width: cw[ci], textAlign: ci === 0 ? "left" : "right", flexShrink: 0 });
  return (
    <div style={{ position: "absolute", left, top, width, boxSizing: "border-box", background: "#15171a", border: `5px solid ${GRAY}`, borderRadius: 26, padding: `${size * 0.45}px ${size * 0.7}px ${size * 0.5}px` }}>
      {showFile ? <div style={{ position: "absolute", right: size * 0.7, top: -size * 0.95, fontFamily: MONO, fontSize: size * 0.56, color: MUTED }}>{logs.file}</div> : null}
      <div style={{ display: "flex", fontFamily: MONO, fontSize: size * 0.68, fontWeight: 700, color: MUTED, marginBottom: size * 0.2 }}>
        {HEAD.map((h, ci) => (
          <div key={h} style={{ ...cell(ci), color: lit === ci ? FG : MUTED }}>{h}</div>
        ))}
      </div>
      {rows.map(({ i, at, dupAt, refAt }) => {
        const r = R[i];
        const o = fade(frame, at, 8);
        const typed = Math.round(interpolate(frame, [at, at + 16], [0, r.name.length], cl));
        const num = (v: number, ci: number, show: boolean) => {
          const color = ci === 1 ? (v > 0 ? RED : GREEN) : ci === 2 ? (v > 0 ? RED : MUTED) : v > 0 ? FG : MUTED;
          return (
            <div style={{ ...cell(ci), fontWeight: 800, color, opacity: show ? 1 : 0 }}>
              <span style={ci === 2 && v > 0 ? { background: HATCH, borderRadius: 8, padding: "0 12px" } : undefined}>{fmt(v)}</span>
            </div>
          );
        };
        return (
          <div key={i} style={{ display: "flex", fontFamily: MONO, fontSize: size, lineHeight: 1.6, opacity: o, whiteSpace: "nowrap" }}>
            <div style={{ ...cell(0), color: FG }}>{r.name.slice(0, typed)}</div>
            {num(r.missing, 1, frame >= at + 14)}
            {num(r.dupes, 2, frame >= (dupAt ?? at + 14))}
            {num(r.refunds, 3, frame >= (refAt ?? at + 14))}
          </div>
        );
      })}
    </div>
  );
};

/** A big number with a caption under it. */
export const Num: React.FC<{ value: string; note: string; color?: string; size?: number }> = ({ value, note, color = FG, size = 150 }) => (
  <div>
    <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: size, color, lineHeight: 1.05, whiteSpace: "nowrap" }}>{value}</div>
    <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 48, color: MUTED, marginTop: 6 }}>{note}</div>
  </div>
);

export const Check: React.FC<{ color?: string; size?: number }> = ({ color = GREEN, size = 56 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" style={{ flexShrink: 0 }}>
    <path d="M7 19 L15 27 L29 10" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Cross: React.FC<{ color?: string; size?: number }> = ({ color = RED, size = 56 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" style={{ flexShrink: 0 }}>
    <path d="M9 9 L27 27 M27 9 L9 27" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
  </svg>
);
