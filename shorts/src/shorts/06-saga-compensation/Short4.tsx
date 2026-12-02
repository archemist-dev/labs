// Week 6 Short "You can't retry a no" (2026-12-02, made after the Saga long video): retries with an idempotency key
// still left 2,182 paid checkouts with no order in the replayed year, because 1,804 times the order service answered
// no (the item was sold out). A retry is right for a timeout (unknown) and useless for a refusal; the fix is the step
// that makes up for the charge, a refund, run on every real no: the Saga pattern.
// Numbers: long/07-saga/logs.json (07-saga-compensation/long_video_data.py asserts them against the raw log).
// One stage for the whole Short (SagaStage.tsx); only the band above it changes. No camera motion.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Follow } from "../../components/Follow";
import { Title } from "../../components/parts";
import { Sfx, useCue } from "../../components/Shell";
import logs from "../../long/07-saga/logs.json";
import { FG, GREEN, GREEN_BG, LIGHT, MONO, RED } from "../../theme";
import { BAND, cardStyle, Check, clamp, Cross, ease, fade, fmt, L, RED_BG, steps, T } from "../08-table-bloat/Short2";
import { PX, SC, Stage, useProject } from "./SagaStage";
import { Coin } from "./Short3";

const KEYED = logs.rows[2]; // retry + idempotency key
const SAGA = logs.rows[3]; // saga, state in memory
const NO = logs.left.rejected;
if (KEYED.missing !== 2182 || KEYED.dupes !== 0 || NO !== 1804 || SAGA.refunds !== NO) throw new Error("Short4: logs.json no longer matches the script");

const Chip: React.FC<{ at: number; color?: string; bg?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, color = FG, bg, children, style }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ ...cardStyle(color, bg), ...T.label, display: "inline-flex", alignItems: "center", gap: 16, padding: "14px 26px", opacity: fade(frame, at, 8), transform: `translateY(${(1 - fade(frame, at, 8)) * 16}px)`, ...style }}>{children}</div>
  );
};

const Big: React.FC<{ value: number; at: number; color: string; label: string; note?: string; step?: number }> = ({ value, at, color, label, note, step = 100 }) => {
  const frame = useCurrentFrame();
  const p = ease(interpolate(frame, [at - 2, at + 14], [0, 1], clamp));
  return (
    <div style={{ position: "absolute", left: L, top: BAND, opacity: fade(frame, at - 4, 6) }}>
      <div style={{ ...T.number, color }}>{fmt(steps(value, p, step))}</div>
      <div style={{ ...T.label, marginTop: 14 }}>{label}</div>
      {note ? <div style={{ ...T.note, marginTop: 8 }}>{note}</div> : null}
    </div>
  );
};

// ---- 1. Hook: the card is charged, the request for the order keeps failing, 2,182 --------------------------------------

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const n = useCue("n", 110);
  const card = ease(interpolate(frame, [0, 22], [0, 1], clamp));
  const paid = frame >= 20;
  const t = frame - 28;
  const tries = t < 0 ? 0 : Math.floor(t / 34);
  const bead = t < 0 ? undefined : (t % 34) / 24;
  const failed = t >= 24;
  return (
    <>
      <Stage paid={paid} card={paid ? undefined : card} bead={bead} line={failed ? "bad" : "plain"} svc={failed ? "bad" : "idle"} ghost={failed} label={tries === 0 ? "POST /orders" : `retry ${Math.min(tries, 3)}`} />
      <Title text="A failed call? Retry it." />
      <Big value={KEYED.missing} at={n} color={RED} label="paid, with no order" note="a year of checkouts · 1,000 a day" />
      <Sfx name="register" at={20} volume={0.3} />
      <Sfx name="error-thud" at={52} volume={0.3} />
      <Sfx name="counter" at={n - 2} volume={0.3} />
    </>
  );
};

// ---- 2. The two steps ------------------------------------------------------------------------------------------------

const StepRow: React.FC<{ slot: number; at: number; n: number; text: string; tone?: "ok" | "plain" }> = ({ slot, at, n, text, tone = "plain" }) => {
  const frame = useCurrentFrame();
  const ok = tone === "ok";
  return (
    <div style={{ ...cardStyle(ok ? GREEN : FG, ok ? GREEN_BG : undefined), position: "absolute", left: L, top: BAND + slot * 150, width: 920, height: 128, padding: "0 30px", display: "flex", alignItems: "center", gap: 26, opacity: fade(frame, at - 4, 8) }}>
      <span style={{ ...T.number, fontSize: 76, color: ok ? GREEN : LIGHT, width: 60 }}>{n}</span>
      <span style={{ ...T.label, fontSize: 52 }}>{text}</span>
      {ok ? <Check color={GREEN} size={52} /> : null}
    </div>
  );
};

const Flow: React.FC = () => {
  const frame = useCurrentFrame();
  const pays = useCue("pays", 14);
  const create = useCue("create", 60);
  return (
    <>
      <Stage paid bead={interpolate(frame, [create - 6, create + 20], [0, 1], clamp)} />
      <Title text="Two steps" />
      <StepRow slot={0} at={pays} n={1} text="take the money" tone="ok" />
      <StepRow slot={1} at={create} n={2} text="create the order" />
      <Sfx name="pop" at={pays} volume={0.25} />
      <Sfx name="ping" at={create - 6} volume={0.25} />
    </>
  );
};

// ---- 3. A timeout: unknown, so a retry is right ------------------------------------------------------------------------

const Timeout: React.FC = () => {
  const frame = useCurrentFrame();
  const out = useCue("out", 30);
  const right = useCue("right", 60);
  const unknown = useCue("unknown", 90);
  const retried = frame >= right;
  const bead = retried ? interpolate(frame, [right, right + 20], [0, 1], clamp) : interpolate(frame, [4, out - 4], [0, 1], clamp);
  const row = fade(frame, right + 20, 14);
  return (
    <>
      <Stage paid bead={bead} rows={[row]} svc={row > 0.5 ? "ok" : "idle"} line={row > 0.5 ? "ok" : "plain"} label={retried ? "retry" : frame >= out ? "no reply" : "POST /orders"} />
      <Title text="A timeout" />
      <div style={{ position: "absolute", left: L, top: BAND, opacity: fade(frame, out - 4, 8) }}>
        <div style={{ ...T.number, color: FG }}>?</div>
        <div style={{ ...T.label, marginTop: 14, opacity: fade(frame, unknown - 4, 8) }}>a timeout means “unknown”</div>
      </div>
      <div style={{ position: "absolute", left: L + 220, top: BAND + 24 }}>
        <Chip at={right} color={GREEN} bg={GREEN_BG}>
          <Check color={GREEN} size={44} /> a retry is right
        </Chip>
      </div>
      <Sfx name="cricket" at={out} volume={0.22} />
      <Sfx name="row-land" at={right + 22} volume={0.3} />
    </>
  );
};

// ---- 4. A real no: asked again, still no; and the money is already taken -------------------------------------------------

const RealNo: React.FC = () => {
  const frame = useCurrentFrame();
  const n = useCue("n", 16);
  const no = useCue("no", 60);
  const sold = useCue("sold", 100);
  const again = useCue("again", 130);
  const still = useCue("still", 160);
  const taken = useCue("taken", 200);
  const second = frame >= again - 4;
  const go = second ? interpolate(frame, [again - 4, again + 10], [0, 1], clamp) : interpolate(frame, [n, no - 10], [0, 1], clamp);
  const back = second ? interpolate(frame, [again + 10, still], [0, 1], clamp) : interpolate(frame, [no - 10, no + 8], [0, 1], clamp);
  const refused = frame >= no;
  return (
    <>
      <Stage paid bead={go < 1 ? go : undefined} reply={go >= 1 ? back : undefined} replyBad svc={refused ? "bad" : "idle"} ghost={refused} line={refused ? "bad" : "plain"} label={second ? "ask again" : "POST /orders"} />
      <Title text="A real “no”" />
      <Big value={NO} at={n} color={RED} label="times, the order service said no" />
      <div style={{ position: "absolute", left: L, top: BAND + 236, display: "flex", gap: 18 }}>
        <Chip at={sold} color={RED} bg={RED_BG}>
          item sold out
        </Chip>
        <Chip at={still} color={RED} bg={RED_BG}>
          <Cross color={RED} size={40} /> asked again: still no
        </Chip>
      </div>
      <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 336, fontSize: 52, opacity: fade(frame, taken - 4, 8) }}>
        <span style={{ color: GREEN }}>money taken</span>
        <span style={{ color: LIGHT }}> · </span>
        <span style={{ color: RED }}>no order</span>
      </div>
      <Sfx name="counter" at={n - 2} volume={0.28} />
      <Sfx name="error-thud" at={no} volume={0.32} />
      <Sfx name="error-thud" at={still} volume={0.28} />
      <Sfx name="alarm" at={taken} volume={0.16} />
    </>
  );
};

// ---- 5. The fix: the step that makes up for the charge -------------------------------------------------------------------

const Fix: React.FC = () => {
  const frame = useCurrentFrame();
  const project = useProject();
  const fix = useCue("fix", 6);
  const refund = useCue("refund", 80);
  const no = useCue("no", 130);
  const from = project(PX, 2.1 * SC, 0.8);
  const p = ease(interpolate(frame, [refund, refund + 30], [0, 1], clamp));
  const to = { x: L + 800, y: BAND + 64 };
  return (
    <>
      <Stage paid svc="bad" ghost line="bad" broken label="" />
      <Title text="The fix" />
      <div style={{ ...cardStyle(FG), position: "absolute", left: L, top: BAND, width: 920, height: 128, padding: "0 30px", display: "flex", alignItems: "center", gap: 22, opacity: fade(frame, fix, 8) }}>
        <span style={{ ...T.label, fontSize: 52 }}>the charge</span>
        <span style={{ ...T.note }}>can't be undone</span>
      </div>
      <div style={{ ...cardStyle(GREEN, GREEN_BG), position: "absolute", left: L, top: BAND + 150, width: 920, height: 128, padding: "0 30px", display: "flex", alignItems: "center", gap: 22, opacity: fade(frame, refund - 4, 8) }}>
        <span style={{ ...T.label, fontSize: 52, color: GREEN }}>a refund</span>
        <span style={{ ...T.note, color: FG }}>makes up for it</span>
      </div>
      <div style={{ position: "absolute", left: L, top: BAND + 310 }}>
        <Chip at={no} color={GREEN}>
          run it on every real “no”
        </Chip>
      </div>
      {frame >= refund ? (
        <div style={{ position: "absolute", left: from.x + (to.x - from.x) * p - 55, top: from.y + (to.y - from.y + 150) * p - 55 }}>
          <Coin size={110} />
        </div>
      ) : null}
      <Sfx name="whoosh" at={fix} volume={0.2} />
      <Sfx name="coins" at={refund} volume={0.3} />
      <Sfx name="pop" at={no} volume={0.22} />
    </>
  );
};

// ---- 6. The pattern, named -----------------------------------------------------------------------------------------------

const Saga: React.FC = () => {
  const frame = useCurrentFrame();
  const it = useCue("it", 60);
  const saga = useCue("saga", 90);
  return (
    <>
      <Stage paid svc="bad" ghost line="none" />
      <Title text="A step, and its undo step" />
      <div style={{ ...cardStyle(FG), position: "absolute", left: L, top: BAND, width: 440, height: 128, display: "flex", alignItems: "center", justifyContent: "center", opacity: fade(frame, 4, 8) }}>
        <span style={{ ...T.label, fontSize: 52 }}>charge</span>
      </div>
      <div style={{ ...T.number, position: "absolute", left: L + 452, top: BAND + 20, width: 76, textAlign: "center", fontSize: 76, color: LIGHT, opacity: fade(frame, it - 6, 8) }}>↔</div>
      <div style={{ ...cardStyle(GREEN, GREEN_BG), position: "absolute", left: L + 540, top: BAND, width: 380, height: 128, display: "flex", alignItems: "center", justifyContent: "center", opacity: fade(frame, it - 6, 8) }}>
        <span style={{ ...T.label, fontSize: 52, color: GREEN }}>refund</span>
      </div>
      <div style={{ position: "absolute", left: L, top: BAND + 170, opacity: fade(frame, saga - 4, 8) }}>
        <div style={{ ...T.label, fontSize: 84 }}>the Saga pattern</div>
        <div style={{ ...T.note, marginTop: 14, color: GREEN, fontFamily: MONO, fontWeight: 800 }}>{fmt(SAGA.refunds)} refunded in the test</div>
      </div>
      <Sfx name="pop" at={it - 6} volume={0.22} />
      <Sfx name="stamp" at={saga} volume={0.3} />
    </>
  );
};

export const SCENES4: Record<string, React.FC> = { hook: Hook, flow: Flow, timeout: Timeout, no: RealNo, fix: Fix, saga: Saga, follow: Follow };
