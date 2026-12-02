// Scene 5: a timeout is a question. Two lanes (the checkout process as a window with a gear, the order service as a
// service box with the orders database) with the same three messages (create order, the lost reply, the retry):
// without a key the retry creates a second order; with the same key it returns the first one. Then log row 3.
// Scene 6: you can't retry a "no". What is left after the key (order rejected / process died, logs.json "left"), the
// refund as the step that makes up for the charge, and the chain of steps that is the Saga pattern.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GOLD, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import logs from "./logs.json";
import { Appear, Arrow, BankCard, BASKET, BellIcon, Card, CARD_BG, Chip, cl, Coin, Cross, cue, ease, fade, fmt, KEY, LogTable, Muted, Num, ORDER, ORDER2, ServiceIcon, ProcessIcon, Scene, Sounds, Stamp, Tag, ProviderIcon, Ticket, Title, useWin } from "./common";

const NODE_W = 300;
const AX1 = 120 + NODE_W + 30; // arrows run between the two nodes
const AX2 = 1330;
const TX = AX2 + NODE_W + 70; // tickets

/** A system in a lane: the drawn object, its name under it and one line of what it does. */
const Node: React.FC<{ left: number; top: number; title: string; note: string; color?: string; children: React.ReactNode }> = ({ left, top, title, note, color = FG, children }) => (
  <div style={{ position: "absolute", left: left - 150, top, width: NODE_W + 300, textAlign: "center" }}>
    <div style={{ display: "flex", justifyContent: "center", height: 236 }}>{children}</div>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 50, color, whiteSpace: "nowrap", lineHeight: 1.15 }}>{title}</div>
    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: MUTED, whiteSpace: "nowrap", marginTop: 4 }}>{note}</div>
  </div>
);

type LaneAt = { show: number; call: number; made: number; lost: number; retry: number; again: number };
const Lane: React.FC<{ top: number; name: string; keyed: boolean; at: LaneAt }> = ({ top, name, keyed, at }) => {
  const frame = useCurrentFrame();
  const k = keyed ? ` · key=${KEY}` : "";
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade(frame, at.show) }}>
      <Tag size={52} color={keyed ? GREEN : LIGHT} style={{ position: "absolute", left: 120, top: top - 74 }}>{name}</Tag>
      <Node left={120} top={top} title="checkout" note={`paid ${BASKET} once`}>
        <ProcessIcon size={236} />
      </Node>
      <Node left={AX2} top={top} title="order service" note={keyed ? "stores the key with the order" : "creates what it is asked"} color={keyed && frame >= at.again ? GREEN : FG}>
        <ServiceIcon size={236} print={fade(frame, at.made, 14)} dup={keyed ? 0 : fade(frame, at.again, 14)} state={frame < at.made ? "idle" : frame < at.again ? "ok" : keyed ? "ok" : "bad"} />
      </Node>
      <Arrow x1={AX1} x2={AX2 - 30} y={top + 60} at={at.call} label={`create order${k}`} />
      <Arrow x1={AX2 - 30} x2={AX1} y={top + 150} at={at.made + 14} lostAt={at.lost} label={frame >= at.lost ? "reply lost" : "reply"} color={MUTED} />
      <Arrow x1={AX1} x2={AX2 - 30} y={top + 240} at={at.retry} label={`retry${k}`} />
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
        <Stamp at={at.pay} label="1 PAYMENT · 2 ORDERS" color={RED} size={44} style={{ left: TX + 70, top: 672 }} />
        <Lane top={900} name="the same key on every attempt" keyed at={a2} />
        <Appear at={c("checkout")} style={{ left: 520, top: 1290 }}>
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
      <Sounds
        list={[
          ["whoosh", a1.call, 0.2], ["print", a1.made, 0.3], ["buzz", a1.lost, 0.25], ["cricket", at.know, 0.22], ["whoosh", a1.retry, 0.2], ["print", a1.again, 0.3], ["stamp", at.pay, 0.5],
          ["whoosh", a2.call, 0.2], ["print", a2.made, 0.3], ["whoosh", a2.retry, 0.2], ["chime", a2.again, 0.3],
          ["whoosh", at.row - 6, 0.25], ["type", at.row, 0.3], ["reveal", at.zero, 0.35], ["buzz", at.miss, 0.2],
        ]}
      />
    </Scene>
  );
};

// ---- Scene 6 ---------------------------------------------------------------------------------------------------

const Pile: React.FC<{ title: string; n: number; children?: React.ReactNode; dim?: boolean; icon: React.ReactNode }> = ({ title, n, children, dim, icon }) => (
  <Card color={dim ? GRAY : RED} style={{ position: "relative", width: 1090, height: 620, boxSizing: "border-box", opacity: dim ? 0.6 : 1 }}>
    <div style={{ position: "absolute", right: 44, top: 96 }}>{icon}</div>
    <Tag size={60}>{title}</Tag>
    <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 190, color: dim ? LIGHT : RED, lineHeight: 1.1 }}>{fmt(n)}</div>
    {children}
  </Card>
);

const StepPill: React.FC<{ label: string; color?: string; dashed?: boolean; icon?: React.ReactNode }> = ({ label, color = LIGHT, dashed, icon }) => (
  <div style={{ width: 560, height: 150, boxSizing: "border-box", borderRadius: 24, border: `5px ${dashed ? "dashed" : "solid"} ${color}`, background: CARD_BG, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, fontFamily: SANS, fontWeight: 800, fontSize: 48, color: FG, whiteSpace: "nowrap" }}>
    {icon}
    {label}
  </div>
);
const STEP_ICONS = [<ProviderIcon key="t" size={104} state="ok" />, <ServiceIcon key="p" size={104} print={1} state="ok" />, <BellIcon key="b" size={84} />];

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
          <Pile title="the order service said no" n={logs.left.rejected} icon={<ServiceIcon size={250} state="bad" ghost />}>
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
          <Pile title="the process died" n={logs.left.died} dim icon={<ProcessIcon size={250} alive={false} />}>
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
              <StepPill label={s} icon={STEP_ICONS[i]} />
              {i < 2 ? <Tag size={90} color={MUTED}>→</Tag> : null}
            </React.Fragment>
          ))}
        </div>
        <Appear at={at.undo - 10} style={{ left: 200, top: 596 }}>
          <Muted size={46} style={{ width: 560, textAlign: "center" }}>can't be undone</Muted>
        </Appear>
        <Appear at={at.makes} style={{ left: 200, top: 716 }}>
          <div style={{ width: 560, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 90, color: GREEN, lineHeight: 0.9 }}>↑</div>
          <StepPill label="refund" color={GREEN} dashed icon={<Coin size={96} />} />
          <Muted size={46} style={{ width: 560, textAlign: "center", marginTop: 14 }}>its compensation</Muted>
        </Appear>
        <Appear at={at.saga} style={{ left: 960, top: 800 }}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 150, color: FG, lineHeight: 1.05 }}>Saga</div>
          <div style={{ marginTop: 16, width: 220 * fade(frame, at.saga + 6, 16), height: 10, borderRadius: 5, background: GOLD }} />
          <Muted size={54} style={{ marginTop: 22 }}>steps · and a step that makes up for each one you can't undo</Muted>
        </Appear>
      </div>
      <Sounds
        list={[
          ["pop", at.left, 0.25], ["pop", at.item, 0.2], ["pop", at.slot, 0.2], ["slap", at.every, 0.22], ["slap", at.every + 16, 0.22], ["slap", at.every + 32, 0.22], ["buzz", at.every + 44, 0.25],
          ["whoosh", at.once - 6, 0.25], ["buzz", at.roll, 0.18], ["coin", at.back - 6, 0.4], ["pop", at.comp, 0.25], ["slap", at.fail, 0.3],
          ["whoosh", at.chain - 6, 0.25], ["coin", at.makes, 0.3], ["reveal", at.saga, 0.4],
        ]}
      />
    </Scene>
  );
};
