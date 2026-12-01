// Scene 5: a timeout is a question. Two lanes with the same three messages (create order, the lost reply, the retry):
// without a key the retry creates a second order; with the same key it returns the first one. Then log row 3.
// Scene 6: you can't retry a "no". What is left after the key (order rejected / process died, logs.json "left"), the
// refund as the step that makes up for the charge, and the chain of steps that is the Saga pattern.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GOLD, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import logs from "./logs.json";
import { Appear, Arrow, BankCard, BASKET, Card, CARD_BG, Chip, cl, Coin, Cross, cue, ease, fade, fmt, KEY, LogTable, Muted, Num, ORDER, ORDER2, Scene, Sfx, Stamp, Tag, Ticket, Title, useWin } from "./common";

const NODE_W = 430;
const AX1 = 120 + NODE_W + 30; // arrows run between the two nodes
const AX2 = 1330;
const TX = AX2 + NODE_W + 50; // tickets

const Node: React.FC<{ left: number; top: number; title: string; note: string; color?: string }> = ({ left, top, title, note, color = LIGHT }) => (
  <div style={{ position: "absolute", left, top, width: NODE_W, height: 290, boxSizing: "border-box", borderRadius: 28, border: `5px solid ${color}`, background: CARD_BG, padding: "30px 34px" }}>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, color: FG, whiteSpace: "nowrap" }}>{title}</div>
    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 40, color: MUTED, marginTop: 14, whiteSpace: "pre-line", lineHeight: 1.4 }}>{note}</div>
  </div>
);

type LaneAt = { show: number; call: number; made: number; lost: number; retry: number; again: number };
const Lane: React.FC<{ top: number; name: string; keyed: boolean; at: LaneAt }> = ({ top, name, keyed, at }) => {
  const frame = useCurrentFrame();
  const k = keyed ? ` · key=${KEY}` : "";
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade(frame, at.show) }}>
      <Tag size={52} color={keyed ? GREEN : LIGHT} style={{ position: "absolute", left: 120, top: top - 74 }}>{name}</Tag>
      <Node left={120} top={top} title="checkout" note={`paid ${BASKET}\nonce`} />
      <Node left={AX2} top={top} title="order service" note={keyed ? `stores the key\nwith the order` : "creates what\nit is asked"} color={keyed && frame >= at.again ? GREEN : LIGHT} />
      <Arrow x1={AX1} x2={AX2 - 30} y={top + 70} at={at.call} label={`create order${k}`} />
      <Arrow x1={AX2 - 30} x2={AX1} y={top + 160} at={at.made + 14} lostAt={at.lost} label={frame >= at.lost ? "reply lost" : "reply"} color={MUTED} />
      <Arrow x1={AX1} x2={AX2 - 30} y={top + 250} at={at.retry} label={`retry${k}`} />
      <div style={{ position: "absolute", left: TX, top: top + 10, opacity: fade(frame, at.made) }}>
        <Ticket width={300} id={ORDER} tone={keyed && frame >= at.again ? "ok" : "plain"} />
      </div>
      {keyed ? (
        <Appear at={at.again} style={{ left: TX + 330, top: top + 50 }}>
          <Tag size={56} color={GREEN}>same order</Tag>
          <Muted size={44}>returned,</Muted>
          <Muted size={44}>not created</Muted>
        </Appear>
      ) : (
        <div style={{ position: "absolute", left: TX + 320, top: top + 10, opacity: fade(frame, at.again) }}>
          <Ticket width={300} id={ORDER2} tone="dup" />
        </div>
      )}
    </div>
  );
};

export const Timeout: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("05", w, n);
  const a1: LaneAt = { show: c("timeout"), call: c("call"), made: c("created."), lost: c("lost."), retry: c("retry"), again: c("again.") };
  const a2: LaneAt = { show: c("idempotency"), call: c("send"), made: c("stores"), lost: c("stores") + 40, retry: c("repeat"), again: c("returns") };
  const at = { know: c("know."), pay: c("payment,"), row: c("Row"), zero: c("zero."), miss: c("2,182"), no: c("no") };
  const lanes = useWin(0, at.row - 4);
  const result = useWin(at.row);
  return (
    <Scene id="05">
      <Title text="A timeout is a question" at={0} />
      <div style={{ position: "absolute", inset: 0, opacity: lanes }}>
        <Lane top={380} name="no key" keyed={false} at={a1} />
        <Appear at={at.know} until={a1.made} style={{ left: TX, top: 440 }}>
          <Tag size={150} color={MUTED} mono>?</Tag>
        </Appear>
        <Stamp at={at.pay} label="1 PAYMENT · 2 ORDERS" color={RED} size={46} style={{ left: TX - 10, top: 690 }} />
        <Lane top={900} name="the same key on every attempt" keyed at={a2} />
        <Appear at={c("checkout")} style={{ left: 120, top: 1220 }}>
          <Chip size={48} mono color={GREEN}>
            idempotency key = the checkout id <span style={{ color: GREEN }}>{KEY}</span>
          </Chip>
        </Appear>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: result }}>
        <LogTable top={340} rows={[{ i: 1, at: 0 }, { i: 2, at: at.row, dupAt: at.zero }]} lit={frame >= at.miss ? 1 : 2} />
        <Appear at={at.zero} style={{ left: 120, top: 800 }}>
          <Num value={`${fmt(logs.rows[1].dupes)} → 0`} note="duplicate orders" color={GREEN} size={150} />
        </Appear>
        <Appear at={at.miss} style={{ left: 1300, top: 800 }}>
          <Num value={fmt(logs.rows[2].missing)} note="paid orders still missing" color={RED} size={150} />
        </Appear>
        <Appear at={at.no} style={{ left: 120, top: 1160 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <Chip size={56} color={GREEN}>a key: the retry is safe</Chip>
            <Chip size={56} color={RED}>
              a “no” stays a “no”
            </Chip>
          </div>
        </Appear>
      </div>
      <Sfx name="buzz" from={a1.lost} volume={0.25} />
      <Sfx name="stamp" from={at.pay} volume={0.5} />
      <Sfx name="type" from={at.row} volume={0.3} />
    </Scene>
  );
};

// ---- Scene 6 ---------------------------------------------------------------------------------------------------

const Pile: React.FC<{ title: string; n: number; children?: React.ReactNode; dim?: boolean }> = ({ title, n, children, dim }) => (
  <Card color={dim ? GRAY : RED} style={{ width: 1090, height: 620, boxSizing: "border-box", opacity: dim ? 0.6 : 1 }}>
    <Tag size={60}>{title}</Tag>
    <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 190, color: dim ? LIGHT : RED, lineHeight: 1.1 }}>{fmt(n)}</div>
    {children}
  </Card>
);

const StepPill: React.FC<{ label: string; color?: string; dashed?: boolean }> = ({ label, color = LIGHT, dashed }) => (
  <div style={{ width: 560, height: 130, boxSizing: "border-box", borderRadius: 24, border: `5px ${dashed ? "dashed" : "solid"} ${color}`, background: CARD_BG, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 800, fontSize: 54, color: FG }}>{label}</div>
);

export const NoRetry: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("06", w, n);
  const at = {
    left: c("left."), said: c("no."), item: c("item"), slot: c("slot"), every: c("Every"), once: c("once"), roll: c("roll"), back: c("back.", 2),
    comp: c("compensation:"), refund: c("refund."), not: c("not"), saw: c("saw"), waits: c("waits"), fail: c("fail"), chain: c("chain"), undo: c("undo", 3), makes: c("makes", 2), saga: c("Saga"),
  };
  const A = useWin(0, at.once - 2);
  const B = useWin(at.once, at.chain - 2);
  const C = useWin(at.chain);
  const bounce = (k: number) => {
    const t = at.every + k * 16;
    const p = interpolate(frame, [t, t + 12, t + 24], [0, 1, 0], cl);
    return { opacity: frame >= t ? 1 : 0, transform: `translateX(${p * 60}px)` };
  };
  const roll = ease(interpolate(frame, [at.back - 20, at.back + 16], [0, 1], cl));
  const crack = interpolate(frame, [at.fail, at.fail + 14], [0, 1], cl);
  return (
    <Scene id="06">
      <Title text={frame < at.chain ? "You can't retry a “no”" : "The Saga pattern"} at={0} />
      <div style={{ position: "absolute", inset: 0, opacity: A }}>
        <Appear at={0} style={{ left: 120, top: 300 }}>
          <Muted size={52}>
            still paid, no order: <span style={{ fontFamily: MONO, color: FG }}>{fmt(logs.rows[2].missing)}</span>
          </Muted>
        </Appear>
        <Appear at={at.left} style={{ left: 120, top: 420 }}>
          <Pile title="the order service said no" n={logs.left.rejected}>
            <div style={{ display: "flex", gap: 20, marginTop: 6 }}>
              <div style={{ opacity: fade(frame, at.item) }}>
                <Chip size={42}>item sold out</Chip>
              </div>
              <div style={{ opacity: fade(frame, at.slot) }}>
                <Chip size={42}>delivery slot gone</Chip>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 30 }}>
              {[0, 1, 2].map((k) => (
                <div key={k} style={{ ...bounce(k), fontFamily: MONO, fontWeight: 800, fontSize: 48, color: LIGHT }}>retry →</div>
              ))}
              <div style={{ opacity: fade(frame, at.every), padding: "4px 26px", borderRadius: 14, background: RED, fontFamily: SANS, fontWeight: 800, fontSize: 56, color: "#1b1d21" }}>NO</div>
            </div>
          </Pile>
        </Appear>
        <Appear at={at.left + 12} style={{ left: 1350, top: 420 }}>
          <Pile title="the process died" n={logs.left.died} dim>
            <Muted size={46} style={{ marginTop: 6 }}>after the charge · later in this video</Muted>
          </Pile>
        </Appear>
      </div>

      <div style={{ position: "absolute", inset: 0, opacity: B }}>
        <div style={{ position: "absolute", left: 200, top: 420 }}>
          <BankCard width={640} glow={frame >= at.back ? undefined : GREEN} />
          <Tag size={60} style={{ marginTop: 26 }}>charged {BASKET}</Tag>
        </div>
        <Appear at={at.roll} style={{ left: 960, top: 380 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Tag size={64} color={MUTED} style={{ textDecoration: "line-through" }}>undo</Tag>
            <Cross size={72} />
          </div>
        </Appear>
        {/* the refund coin rolls back to the card */}
        <div style={{ position: "absolute", left: 2050 - 1010 * roll, top: 560, opacity: fade(frame, at.back - 20), transform: `rotate(${-360 * roll}deg)` }}>
          <Coin size={250} crack={crack} />
        </div>
        <Appear at={at.comp} style={{ left: 1500, top: 380 }}>
          <Tag size={84}>compensation</Tag>
          <Muted size={48}>the step that makes up for it</Muted>
        </Appear>
        <Appear at={at.refund} style={{ left: 1500, top: 600 }}>
          <Chip size={64} color={LIGHT}>a refund</Chip>
        </Appear>
        <div style={{ position: "absolute", left: 200, top: 1150, display: "flex", gap: 30 }}>
          {[
            ["the customer saw the charge", at.saw, GRAY],
            ["waits days for the money", at.waits, GRAY],
            ["a refund can fail too", at.fail, RED],
          ].map(([label, t, col]) => (
            <div key={label as string} style={{ opacity: fade(frame, t as number) }}>
              <Chip size={50} color={col as string}>{label}</Chip>
            </div>
          ))}
        </div>
        <Appear at={at.not} style={{ left: 200, top: 1010 }}>
          <Tag size={72}>a refund is not an undo</Tag>
        </Appear>
      </div>

      <div style={{ position: "absolute", inset: 0, opacity: C }}>
        <div style={{ position: "absolute", left: 200, top: 420, display: "flex", alignItems: "center", gap: 40 }}>
          {["charge the card", "create the order", "notify"].map((s, i) => (
            <React.Fragment key={s}>
              <StepPill label={s} />
              {i < 2 ? <Tag size={90} color={MUTED}>→</Tag> : null}
            </React.Fragment>
          ))}
        </div>
        <Appear at={at.undo - 10} style={{ left: 200, top: 580 }}>
          <Muted size={46} style={{ width: 560, textAlign: "center" }}>can't be undone</Muted>
        </Appear>
        <Appear at={at.makes} style={{ left: 200, top: 700 }}>
          <div style={{ width: 560, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 90, color: GREEN, lineHeight: 0.9 }}>↑</div>
          <StepPill label="refund" color={GREEN} dashed />
          <Muted size={46} style={{ width: 560, textAlign: "center", marginTop: 14 }}>its compensation</Muted>
        </Appear>
        <Appear at={at.saga} style={{ left: 960, top: 800 }}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 150, color: FG, lineHeight: 1.05 }}>Saga</div>
          <div style={{ marginTop: 16, width: 220 * fade(frame, at.saga + 6, 16), height: 10, borderRadius: 5, background: GOLD }} />
          <Muted size={54} style={{ marginTop: 22 }}>steps · and a step that makes up for each one you can't undo</Muted>
        </Appear>
      </div>
      <Sfx name="buzz" from={at.every} volume={0.25} />
      <Sfx name="reveal" from={at.saga} volume={0.4} />
    </Scene>
  );
};
