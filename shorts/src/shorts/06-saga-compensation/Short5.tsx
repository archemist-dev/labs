// Week 6 Short "The saga that forgot" (2026-12-02, made after the Saga long video): a refund step covers every order
// that fails, except when the checkout process itself dies right after the charge. Which step it had reached was kept
// in its memory, so nothing knows a paid checkout is waiting: 378 a year in the replay, with no order and no refund.
// The fix: save the progress to a table before each step, and let a job finish whatever stopped halfway: 0 missing.
// Numbers: long/07-saga/logs.json (saga with state in memory: 378; saga with saved state: 0).
// One stage for the whole Short (SagaStage.tsx); only the band above it changes. No camera motion.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Follow } from "../../components/Follow";
import { Title } from "../../components/parts";
import { Sfx, useCue } from "../../components/Shell";
import logs from "../../long/07-saga/logs.json";
import { ProcessIcon } from "../../long/07-saga/objects";
import { FG, GRAY, GREEN, GREEN_BG, LIGHT, MONO, RED } from "../../theme";
import { BAND, CARD, cardStyle, Check, clamp, Cross, ease, EDGE, fade, L, RED_BG, T } from "../08-table-bloat/Short2";
import { Stage } from "./SagaStage";

const MEM = logs.rows[3]; // saga, state in memory
const SAVED = logs.rows[4]; // saga, saved state
if (MEM.missing !== 378 || logs.left.died !== 378 || SAVED.missing !== 0) throw new Error("Short5: logs.json no longer matches the script");

const Flag: React.FC<{ at: number; ok?: boolean; text: string }> = ({ at, ok, text }) => {
  const frame = useCurrentFrame();
  const c = ok ? GREEN : RED;
  return (
    <div style={{ ...cardStyle(c, ok ? GREEN_BG : RED_BG), ...T.label, display: "inline-flex", alignItems: "center", gap: 14, padding: "12px 24px", whiteSpace: "nowrap", opacity: fade(frame, at, 8) }}>
      {ok ? <Check color={c} size={40} /> : <Cross color={c} size={40} />}
      {text}
    </div>
  );
};

/** The checkout process: the window with the gear, and what it holds in memory. */
const Proc: React.FC<{ alive: boolean; note?: string[]; noteGone?: number; at?: number; top?: number }> = ({ alive, note, noteGone = 0, at = 0, top = BAND }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: L, top, display: "flex", alignItems: "center", gap: 34, opacity: fade(frame, at, 8) }}>
      <ProcessIcon size={250} alive={alive} />
      <div>
        <div style={{ ...T.label, fontSize: 52, color: alive ? FG : RED }}>the checkout process</div>
        {note ? (
          <div style={{ ...cardStyle(alive ? EDGE : RED, CARD), marginTop: 16, padding: "14px 22px", borderStyle: "dashed", opacity: 1 - 0.75 * noteGone }}>
            <div style={{ ...T.note, color: LIGHT }}>in memory</div>
            {note.map((n) => (
              <div key={n} style={{ ...T.note, color: FG, fontWeight: 800, textDecoration: noteGone > 0.5 ? "line-through" : "none" }}>{n}</div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ---- 1. Hook: paid, the process dies, 378 ------------------------------------------------------------------------------

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const n = useCue("n", 110);
  const no = useCue("no", 150);
  const refund = useCue("refund", 180);
  const card = ease(interpolate(frame, [0, 22], [0, 1], clamp));
  const paid = frame >= 20;
  const dead = frame >= n - 8;
  return (
    <>
      <Stage paid={paid} card={paid ? undefined : card} ghost={dead} svc={dead ? "bad" : "idle"} line={dead ? "bad" : "plain"} broken={dead} label={dead ? "" : "POST /orders"} />
      <Title text="A refund step covers a failed order" />
      <div style={{ position: "absolute", left: L, top: BAND + 40, opacity: fade(frame, n - 4, 6) }}>
        <div style={{ ...T.number, color: RED }}>{MEM.missing}</div>
        <div style={{ ...T.label, marginTop: 12 }}>a year, not covered</div>
      </div>
      <div style={{ position: "absolute", left: L + 420, top: BAND + 40, display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
        <Flag at={n} ok text="paid" />
        <Flag at={no} text="no order" />
        <Flag at={refund} text="no refund" />
      </div>
      <Sfx name="register" at={20} volume={0.3} />
      <Sfx name="power-down" at={n - 8} volume={0.3} />
      <Sfx name="error-thud" at={no} volume={0.25} />
      <Sfx name="error-thud" at={refund} volume={0.25} />
    </>
  );
};

// ---- 2. The steps ------------------------------------------------------------------------------------------------------

const StepRow: React.FC<{ slot: number; at: number; n: number; text: string; note?: string }> = ({ slot, at, n, text, note }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ ...cardStyle(FG), position: "absolute", left: L, top: BAND + slot * 138, width: 920, height: 120, padding: "0 30px", display: "flex", alignItems: "center", gap: 24, opacity: fade(frame, at - 4, 8) }}>
      <span style={{ ...T.number, fontSize: 70, color: LIGHT, width: 56 }}>{n}</span>
      <span style={{ ...T.label, fontSize: 50 }}>{text}</span>
      {note ? <span style={{ ...T.note }}>{note}</span> : null}
    </div>
  );
};

const Steps: React.FC = () => {
  const money = useCue("money", 20);
  const order = useCue("order", 60);
  const fails = useCue("fails", 110);
  return (
    <>
      <Stage paid />
      <Title text="The checkout's steps" />
      <StepRow slot={0} at={money} n={1} text="take the money" />
      <StepRow slot={1} at={order} n={2} text="create the order" />
      <StepRow slot={2} at={fails - 16} n={3} text="refund" note="if the order fails" />
      <Sfx name="pop" at={money} volume={0.22} />
      <Sfx name="pop" at={order} volume={0.22} />
      <Sfx name="pop" at={fails - 16} volume={0.22} />
    </>
  );
};

// ---- 3. Where the progress is kept, and what happens to it ---------------------------------------------------------------

const Memory: React.FC = () => {
  const frame = useCurrentFrame();
  const memory = useCue("memory", 50);
  return (
    <>
      <Stage paid />
      <Title text="Which step is it on?" />
      <Proc alive at={4} note={frame >= memory - 4 ? ["step 1 done", "step 2 next"] : undefined} />
      <Sfx name="tick" at={memory - 4} volume={0.25} />
    </>
  );
};

const Dies: React.FC = () => {
  const frame = useCurrentFrame();
  const dies = useCue("dies", 24);
  const charge = useCue("charge", 60);
  const crash = useCue("crash", 110);
  const dead = frame >= dies;
  return (
    <>
      <Stage paid ghost={dead} svc={dead ? "bad" : "idle"} line={dead ? "bad" : "plain"} broken={dead} label={dead ? "" : "POST /orders"} />
      <Title text="Then the process dies" />
      <Proc alive={!dead} note={["step 1 done", "step 2 next"]} noteGone={fade(frame, dies + 6, 16)} />
      <div style={{ position: "absolute", left: L, top: BAND + 290, display: "flex", gap: 18 }}>
        <Flag at={charge} ok text="after the charge" />
        <div style={{ ...cardStyle(GRAY), ...T.label, padding: "12px 24px", whiteSpace: "nowrap", opacity: fade(frame, crash - 20, 8) }}>a deploy · a crash</div>
      </div>
      <Sfx name="power-down" at={dies} volume={0.32} />
    </>
  );
};

const Nothing: React.FC = () => {
  const frame = useCurrentFrame();
  const gone = useCue("gone", 20);
  const waiting = useCue("waiting", 90);
  return (
    <>
      <Stage paid ghost svc="bad" line="bad" broken label="" />
      <Title text="Nothing knows" />
      <Proc alive={false} note={["step 1 done", "step 2 next"]} noteGone={1} />
      <div style={{ position: "absolute", left: L, top: BAND + 290, display: "flex", gap: 18, opacity: fade(frame, waiting - 6, 8) }}>
        <Flag at={0} ok text="paid" />
        <Flag at={0} text="no order" />
        <Flag at={0} text="no refund" />
      </div>
      <Sfx name="cricket" at={gone} volume={0.22} />
    </>
  );
};

// ---- 4. The fix: a table, and a job that resumes -------------------------------------------------------------------------

const Fix: React.FC = () => {
  const frame = useCurrentFrame();
  const fix = useCue("fix", 6);
  const table = useCue("table", 70);
  const job = useCue("job", 110);
  const halfway = useCue("halfway", 190);
  const bead = interpolate(frame, [halfway - 26, halfway - 6], [0, 1], clamp);
  const row = fade(frame, halfway - 6, 14);
  const done = row > 0.5;
  const Row: React.FC<{ at: number; step: string; ok?: boolean }> = ({ at, step, ok }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 18, height: 62, opacity: fade(frame, at, 8), transform: `translateY(${(1 - fade(frame, at, 8)) * -14}px)` }}>
      <span style={{ ...T.note, color: LIGHT, width: 150 }}>c42</span>
      <span style={{ ...T.note, color: ok ? GREEN : FG, fontWeight: 800, width: 380 }}>{step}</span>
      <Check color={ok ? GREEN : LIGHT} size={34} />
    </div>
  );
  return (
    <>
      <Stage paid bead={bead} rows={[row]} svc={done ? "ok" : "idle"} line={done ? "ok" : "plain"} label={frame >= halfway - 28 ? "POST /orders" : ""} />
      <Title text="The fix: write it down" />
      <div style={{ ...cardStyle(done ? GREEN : FG), position: "absolute", left: L, top: BAND, width: 620, padding: "16px 26px 14px", opacity: fade(frame, fix + 4, 8) }}>
        <div style={{ ...T.note, fontFamily: MONO, color: LIGHT, marginBottom: 6 }}>saga_progress · a table</div>
        <Row at={table - 6} step="1 · money taken" />
        <Row at={halfway - 4} step="2 · order created" ok />
      </div>
      <div style={{ position: "absolute", left: L + 660, top: BAND + 4, opacity: fade(frame, job - 6, 8), textAlign: "center", width: 260 }}>
        <ProcessIcon size={170} color={done ? GREEN : LIGHT} />
        <div style={{ ...T.label, marginTop: 6, color: done ? GREEN : FG }}>a job</div>
        <div style={{ ...T.note }}>finishes it</div>
      </div>
      <Sfx name="whoosh" at={fix} volume={0.2} />
      <Sfx name="row-land" at={table - 6} volume={0.28} />
      <Sfx name="power-up" at={job - 6} volume={0.25} />
      <Sfx name="row-land" at={halfway - 4} volume={0.3} />
      <Sfx name="success" at={halfway + 8} volume={0.25} />
    </>
  );
};

// ---- 5. The result and the principle -------------------------------------------------------------------------------------

const Result: React.FC = () => {
  const frame = useCurrentFrame();
  const zero = useCue("zero", 24);
  const outlive = useCue("outlive", 110);
  return (
    <>
      <Stage paid rows={[1]} svc="ok" line="ok" />
      <Title text="Missing orders" />
      <div style={{ position: "absolute", left: L, top: BAND, display: "flex", alignItems: "baseline", gap: 30 }}>
        <span style={{ ...T.number, color: RED, opacity: 0.55 }}>{MEM.missing}</span>
        <span style={{ ...T.number, fontSize: 96, color: LIGHT, opacity: fade(frame, zero - 6, 6) }}>→</span>
        <span style={{ ...T.number, color: GREEN, opacity: fade(frame, zero - 2, 6) }}>{SAVED.missing}</span>
      </div>
      <div style={{ ...T.label, position: "absolute", left: L, top: BAND + 210, width: 920, fontSize: 56, lineHeight: 1.2, opacity: fade(frame, outlive - 30, 10) }}>
        the progress must outlive <span style={{ color: GREEN }}>the process</span>
      </div>
      <Sfx name="success" at={zero - 2} volume={0.28} />
      <Sfx name="stamp" at={outlive - 30} volume={0.25} />
    </>
  );
};

export const SCENES5: Record<string, React.FC> = { hook: Hook, steps: Steps, memory: Memory, dies: Dies, nothing: Nothing, fix: Fix, result: Result, follow: Follow };
