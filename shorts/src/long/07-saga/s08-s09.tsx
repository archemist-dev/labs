// Scene 8: lab scene 2, write the order first. The same steps in another order (PENDING with the key, charge with
// the same key, CONFIRMED), what a rejection and a dead process now leave behind, then the full log table: row 6 is
// 0 / 0 / 0 (logs.json). One caution the test doesn't cover: the charge can time out too.
// Scene 9: three questions (two-phase commit, hold then capture, events or one place in charge).
import React from "react";
import { useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { AMBER, Appear, BankCard, BASKET, Card, CARD_BG, Chip, cue, Down, fade, KEY, LogTable, Muted, Scene, Sounds, Tag, ProviderIcon, Ticket, Title, useWin } from "./common";

const SX = [220, 1050, 1900]; // the three steps
const SY = 330;

export const OrderFirst: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("08", w, n);
  const at = {
    pending: c("pending,"), key: c("key."), charge: c("charge,"), confirm: c("confirm."), rej: c("rejection"), nothing: c("nothing"),
    dies: c("dies"), left: c("left"), sweeper: c("sweeper,"), asks: c("asks"), confirms: c("confirms"), row: c("Row", 2), miss: c("missing"), dup: c("duplicates."), ref: c("refunds"),
    caution: c("caution."), retry: c("retry"), ask: c("ask"), cover: c("cover"),
  };
  const flow = useWin(0, at.row - 4);
  const table = useWin(at.row);
  const confirmed = frame >= at.confirm;
  return (
    <Scene id="08">
      <Title text="Write the order first" at={0} />
      <div style={{ position: "absolute", inset: 0, opacity: flow }}>
        <Appear at={0} until={at.pending - 24} style={{ left: SX[0], top: SY + 60 }}>
          <Muted size={52}>so far</Muted>
          <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 14 }}>
            <Chip size={60}>1 · charge</Chip>
            <Tag size={80} color={MUTED}>→</Tag>
            <Chip size={60}>2 · create the order</Chip>
          </div>
        </Appear>
        {/* 1: the order, PENDING */}
        <Appear at={at.pending - 16} style={{ left: SX[0], top: SY }}>
          <Ticket width={400} status="PENDING" />
          <div style={{ marginTop: 14, opacity: fade(frame, at.key - 30) }}>
            <Chip size={44} mono>key = {KEY}</Chip>
          </div>
        </Appear>
        <Tag size={110} color={MUTED} style={{ position: "absolute", left: SX[0] + 520, top: SY + 80, opacity: fade(frame, at.charge - 10) }}>→</Tag>
        {/* 2: the charge, with the same key */}
        <Appear at={at.charge} style={{ left: SX[1] - 60, top: SY + 20 }}>
          <BankCard width={470} glow={GREEN} />
          <div style={{ marginTop: 14, display: "flex", gap: 16, alignItems: "center" }}>
            <Tag size={48}>charge {BASKET}</Tag>
            <Chip size={44} mono>key = {KEY}</Chip>
          </div>
        </Appear>
        <Tag size={110} color={MUTED} style={{ position: "absolute", left: SX[1] + 590, top: SY + 80, opacity: fade(frame, at.confirm - 10) }}>→</Tag>
        {/* 3: confirm */}
        <Appear at={at.confirm} style={{ left: SX[2], top: SY }}>
          <Ticket width={400} status="CONFIRMED" tone={confirmed ? "ok" : "plain"} />
        </Appear>

        {/* a rejection: before any money moves */}
        <Down x={SX[0] + 200} y={SY + 440} h={130} at={at.rej} color={LIGHT} />
        <Appear at={at.rej} style={{ left: SX[0] - 100, top: SY + 600 }}>
          <Card color={GRAY} style={{ width: 720 }}>
            <Tag size={54}>the order is rejected</Tag>
            <Muted size={46} style={{ marginTop: 6 }}>the customer sees an error</Muted>
            <Tag size={60} color={GREEN} style={{ marginTop: 12, opacity: fade(frame, at.nothing) }}>nothing taken</Tag>
          </Card>
        </Appear>
        {/* the process dies after the charge: a PENDING order is left, the sweeper finishes it */}
        <Down x={SX[1] + 175} y={SY + 440} h={130} at={at.dies} color={RED} />
        <Appear at={at.dies} style={{ left: SX[1] - 160, top: SY + 600 }}>
          <Card color={RED} style={{ width: 1500 }}>
            <Tag size={54}>the process dies after the charge</Tag>
            <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 16 }}>
              <div style={{ opacity: fade(frame, at.left) }}>
                <Chip size={46} mono color={LIGHT}>PENDING stays</Chip>
              </div>
              <Tag size={60} color={MUTED} style={{ opacity: fade(frame, at.sweeper) }}>→</Tag>
              <div style={{ opacity: fade(frame, at.sweeper) }}>
                <Chip size={46} color={GREEN}>a sweeper job</Chip>
              </div>
              <Tag size={60} color={MUTED} style={{ opacity: fade(frame, at.asks) }}>→</Tag>
              <div style={{ opacity: fade(frame, at.asks) }}>
                <Chip size={46}>
                  <ProviderIcon size={62} />
                  asks the provider
                </Chip>
              </div>
            </div>
            <Tag size={54} color={GREEN} style={{ marginTop: 14, opacity: fade(frame, at.confirms) }}>confirms it, or cancels it</Tag>
          </Card>
        </Appear>
      </div>

      <div style={{ position: "absolute", inset: 0, opacity: table }}>
        <LogTable top={330} rows={[0, 1, 2, 3, 4].map((i) => ({ i, at: 0 })).concat([{ i: 5, at: at.row }])} lit={frame >= at.ref ? 3 : frame >= at.dup ? 2 : frame >= at.miss ? 1 : undefined} />
        <Appear at={at.caution} style={{ left: 120, top: 1030 }}>
          <Tag size={60} color={AMBER}>the charge can time out too</Tag>
          <div style={{ display: "flex", gap: 24, marginTop: 18, alignItems: "center" }}>
            <div style={{ opacity: fade(frame, at.retry) }}>
              <Chip size={50} color={GREEN}>retry it with the same key</Chip>
            </div>
            <div style={{ opacity: fade(frame, at.ask) }}>
              <Chip size={50} color={GREEN}>or ask the provider</Chip>
            </div>
            <Muted size={46} style={{ opacity: fade(frame, at.ask + 20) }}>before you cancel the order</Muted>
          </div>
        </Appear>
        <Appear at={at.cover - 20} style={{ left: 120, top: 1290 }}>
          <Muted size={44} style={{ fontFamily: MONO }}>not in the test: a provider that fails</Muted>
        </Appear>
      </div>
      <Sounds
        list={[
          ["print", at.pending - 16, 0.3], ["pop", at.key - 30, 0.2], ["chime", at.charge, 0.3], ["stamp", at.confirm, 0.35], ["pop", at.rej, 0.25], ["powerdown", at.dies, 0.35],
          ["pop", at.sweeper, 0.25], ["pop", at.asks, 0.2], ["chime", at.confirms, 0.25], ["whoosh", at.row - 6, 0.25], ["type", at.row, 0.3], ["reveal", at.ref, 0.4], ["pop", at.caution, 0.25],
        ]}
      />
    </Scene>
  );
};

// ---- Scene 9 ---------------------------------------------------------------------------------------------------

const QCard: React.FC<{ i: number; at: number; q: string; children: React.ReactNode }> = ({ i, at, q, children }) => (
  <Appear at={at} style={{ left: 120 + i * 790, top: 320 }}>
    <div style={{ width: 740, height: 960, boxSizing: "border-box", borderRadius: 30, border: `5px solid ${LIGHT}`, background: CARD_BG, padding: "36px 40px" }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 66, color: FG, lineHeight: 1.15, height: 170 }}>{q}</div>
      {children}
    </div>
  </Appear>
);
const Line: React.FC<{ at: number; color?: string; size?: number; mono?: boolean; children: React.ReactNode }> = ({ at, color = FG, size = 52, mono, children }) => {
  const frame = useCurrentFrame();
  return <div style={{ opacity: fade(frame, at), fontFamily: mono ? MONO : SANS, fontWeight: 700, fontSize: size, color, marginTop: 30, lineHeight: 1.25 }}>{children}</div>;
};

export const Questions: React.FC = () => {
  const c = (w: string, n = 1) => cue("09", w, n);
  const at = {
    q1: c("Two-phase"), not: c("Not"), join: c("join"), q2: c("Hold"), yes: c("Yes,"), rel: c("releases"), many: c("many"),
    q3: c("Events,"), two: c("two"), three: c("three", 2), table: c("table,"), engine: c("workflow"), temporal: c("Temporal."),
  };
  return (
    <Scene id="09">
      <Title text="Three questions" at={0} />
      <QCard i={0} at={at.q1} q="Two-phase commit?">
        <Line at={at.not} color={RED} size={76}>not available</Line>
        <Line at={at.join} color={LIGHT}>the provider won't join your transaction</Line>
      </QCard>
      <QCard i={1} at={at.q2} q="Hold the money, capture later?">
        <Line at={at.yes} color={GREEN} size={76}>yes</Line>
        <Line at={at.yes + 12} color={LIGHT}>where your payment method allows it</Line>
        <Line at={at.rel} color={FG}>
          rejected order → release the hold
          <br />
          <span style={{ color: GREEN }}>nothing to refund</span>
        </Line>
        <Line at={at.many} color={AMBER}>many methods charge at once</Line>
      </QCard>
      <QCard i={2} at={at.q3} q="Events, or one place in charge?">
        <Line at={at.two} mono size={60}>
          2 services
        </Line>
        <Line at={at.two + 14} color={GREEN}>react to each other's events</Line>
        <Line at={at.three} mono size={60}>
          3 or more
        </Line>
        <Line at={at.three + 14} color={GREEN}>one place in charge of the steps</Line>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 22 }}>
          <Appear at={at.table} style={{ position: "relative" }}>
            <Chip size={36}>a saga table</Chip>
          </Appear>
          <Appear at={at.engine} style={{ position: "relative" }}>
            <Chip size={36}>a workflow engine</Chip>
          </Appear>
        </div>
        <Appear at={at.temporal - 4} style={{ position: "relative", marginTop: 10 }}>
          <Muted size={34}>e.g. Temporal, Cadence</Muted>
        </Appear>
      </QCard>
      <Sounds list={[["whoosh", at.q1, 0.22], ["buzz", at.not, 0.2], ["whoosh", at.q2, 0.22], ["chime", at.yes, 0.25], ["whoosh", at.q3, 0.22], ["pop", at.two, 0.2], ["pop", at.three, 0.2]]} />
    </Scene>
  );
};
