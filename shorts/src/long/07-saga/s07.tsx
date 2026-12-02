// Scene 7: the story (de-identified: "an on-demand delivery app"; nothing from it is a real number: the report rows
// are example data), Production's one line, then the hole a refund step can't close: log row 4 (378, the checkouts
// where the process died and took the saga's progress with it) and row 5 (the progress saved to a table, a job
// resumes it: 0 missing, 1,806 refunds, 32 failed refund tries). Numbers from logs.json.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ProductionFace } from "../../components/Production";
import { BG, FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import logs from "./logs.json";
import { Appear, BASKET, Card, CARD_BG, Check, Chip, cl, Cross, cue, fade, fmt, KEY, LogTable, Muted, Num, pounds, ServiceIcon, ProcessIcon, Scene, Sounds, Tag, ProviderIcon, Title, useWin } from "./common";

const MEM = logs.rows[3];
const DUR = logs.rows[4];
// example payments for the report: a few charges with no order beside them
const REPORT: [string, number, string | null][] = [
  ["c40", 1947, "#1039"],
  ["c41", 2396, "#1040"],
  ["c42", 1947, null],
  ["c43", 1199, "#1042"],
  ["c44", 3145, null],
  ["c45", 1947, "#1044"],
];

/** A step of the checkout: the drawn system that runs it, its name and its state. */
const Box: React.FC<{ left: number; top: number; w: number; title: string; color?: string; children?: React.ReactNode; dark?: boolean; icon: React.ReactNode }> = ({ left, top, w, title, color = LIGHT, children, dark, icon }) => (
  <div style={{ position: "absolute", left, top, width: w, height: 250, boxSizing: "border-box", borderRadius: 28, border: `5px solid ${color}`, background: dark ? "#15171a" : CARD_BG, padding: "20px 26px", display: "flex", alignItems: "center", gap: 24 }}>
    {icon}
    <div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 54, color: dark ? MUTED : FG, whiteSpace: "nowrap" }}>{title}</div>
      {children}
    </div>
  </div>
);

export const Story: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("07", w, n);
  const at = {
    hook: c("webhook,"), failed: c("failed"), hand: c("hand."), missed: c("missed."), paid: c("Paid,"), fin: c("finance"),
    fix: c("fix"), key: c("key"), refund: c("refund"), road: c("roadmap,"), edge: c("edge", 2),
    prod: c("only", 2) - 14, eleven: c("eleven"), replay: c("replay,"), row4: c("four."), n378: c("378."),
    those: c("Those"), died: c("died"), mem: c("memory,"), died2: c("died", 2), nothing: c("Nothing"),
    write: c("write"), table: c("table."), job: c("job"), row5: c("five."), zero: c("zero.", 2), price: c("1,800"), n32: c("32"), outlive: c("outlive"),
  };
  const A = useWin(0, at.fix - 2);
  const B = useWin(at.fix, at.prod);
  const PR = useWin(at.prod, at.replay - 2);
  const C = useWin(at.replay);
  const dead = frame >= at.died;
  const lostNote = interpolate(frame, [at.died2, at.died2 + 14], [1, 0], cl);
  const saved = frame >= at.table - 20;
  const resumed = frame >= at.job + 30;
  return (
    <Scene id="07">
      <Title text={frame < at.replay ? "An on-demand delivery app" : "The hole a refund step can't close"} at={0} />

      {/* A: paid, order failed, handled by hand, some missed */}
      <div style={{ position: "absolute", inset: 0, opacity: A }}>
        <Appear at={at.hook} style={{ left: 120, top: 320 }}>
          <Card color={GREEN} style={{ width: 1100, display: "flex", alignItems: "center", gap: 26 }}>
            <Check size={84} />
            <div>
              <Tag size={48} mono color={LIGHT}>webhook from the provider</Tag>
              <Tag size={68}>payment succeeded</Tag>
            </div>
          </Card>
        </Appear>
        <Appear at={at.failed} style={{ left: 120, top: 580 }}>
          <Card color={RED} style={{ width: 1100, display: "flex", alignItems: "center", gap: 26 }}>
            <Cross size={84} />
            <div>
              <Tag size={48} mono color={LIGHT}>then</Tag>
              <Tag size={68}>order creation failed</Tag>
            </div>
          </Card>
        </Appear>
        <Appear at={at.hand - 30} style={{ left: 120, top: 860 }}>
          <Muted size={50}>failed orders · handled by hand</Muted>
          <div style={{ display: "flex", gap: 22, marginTop: 16 }}>
            {[0, 1, 2, 3, 4].map((k) => {
              const miss = k === 3 && frame >= at.missed;
              const done = frame >= at.hand - 20 + k * 9 && !(k === 3);
              return (
                <div key={k} style={{ width: 190, height: 170, borderRadius: 20, border: `5px solid ${miss ? RED : GRAY}`, background: miss ? "#3a2224" : CARD_BG, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 44, color: FG }}>c{38 + k}</div>
                  {done ? <Check size={56} /> : miss ? <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 38, color: RED }}>missed</div> : <div style={{ height: 56 }} />}
                </div>
              );
            })}
          </div>
        </Appear>
        <Appear at={at.paid} style={{ left: 120, top: 1240 }}>
          <Tag size={64}>
            <span style={{ color: GREEN }}>paid</span> <span style={{ color: MUTED }}>·</span> <span style={{ color: RED }}>no order</span>
          </Tag>
        </Appear>
        <Appear at={at.fin - 10} style={{ left: 1380, top: 320 }}>
          <Card style={{ width: 1060 }}>
            <Tag size={52} mono color={LIGHT}>finance report · charges vs orders</Tag>
            <div style={{ marginTop: 14 }}>
              {REPORT.map(([k, p, o], i) => {
                const lit = !o && frame >= at.fin + 20 + i * 6;
                return (
                  <div key={k} style={{ display: "flex", fontFamily: MONO, fontSize: 52, lineHeight: 1.75, color: lit ? RED : FG, fontWeight: lit ? 800 : 400, background: lit ? "#3a2224" : "transparent", borderRadius: 10, padding: "0 16px" }}>
                    <div style={{ width: 200 }}>{k}</div>
                    <div style={{ width: 330 }}>{pounds(p)}</div>
                    <div>{o ?? "— no order"}</div>
                  </div>
                );
              })}
            </div>
          </Card>
        </Appear>
      </div>

      {/* B: the fix that was built, and what it cost */}
      <div style={{ position: "absolute", inset: 0, opacity: B }}>
        <Appear at={at.fix} style={{ left: 120, top: 330 }}>
          <Muted size={56}>the fix that was built</Muted>
        </Appear>
        <Appear at={at.key} style={{ left: 120, top: 440 }}>
          <Chip size={68} color={GREEN}>a key on order creation</Chip>
        </Appear>
        <Appear at={at.refund} style={{ left: 120, top: 620 }}>
          <Chip size={68} color={GREEN}>a refund step</Chip>
        </Appear>
        <Appear at={at.road - 20} style={{ left: 120, top: 880 }}>
          <Muted size={56}>the cost</Muted>
          <div style={{ display: "flex", marginTop: 16, width: 1700, height: 110, borderRadius: 18, overflow: "hidden", border: `4px solid ${GRAY}` }}>
            <div style={{ flex: 1, background: CARD_BG, display: "flex", alignItems: "center", paddingLeft: 30, fontFamily: SANS, fontWeight: 700, fontSize: 50, color: LIGHT }}>the roadmap</div>
            <div style={{ width: 620 * interpolate(frame, [at.road, at.road + 24], [0, 1], cl), background: LIGHT, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 800, fontSize: 50, color: BG, whiteSpace: "nowrap", overflow: "hidden" }}>time for this fix</div>
          </div>
        </Appear>
        <Appear at={at.edge - 20} style={{ left: 120, top: 1160 }}>
          <Chip size={60}>“it only happens on edge cases”</Chip>
        </Appear>
      </div>

      {/* Production */}
      <div style={{ position: "absolute", inset: 0, opacity: PR }}>
        <div style={{ position: "absolute", left: 420, top: 400 }}>
          <ProductionFace mood="deadpan" size={520} />
        </div>
        <div style={{ position: "absolute", left: 1040, top: 470, padding: "34px 44px", borderRadius: 32, background: CARD_BG, border: `4px solid ${LIGHT}` }}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 72, color: FG, whiteSpace: "nowrap", lineHeight: 1.35 }}>
            It only happens on edge cases.
            <br />
            <span style={{ opacity: fade(frame, at.eleven - 20) }}>
              I have <span style={{ fontFamily: MONO, fontWeight: 800, color: RED }}>{logs.a_day}</span> edge cases a day.
            </span>
          </div>
        </div>
      </div>

      {/* C: rows 4 and 5 */}
      <div style={{ position: "absolute", inset: 0, opacity: C }}>
        {/* the checkout as three steps; the process that runs them */}
        <Box left={120} top={330} w={560} title="charge" color={GREEN} icon={<ProviderIcon size={190} state="ok" />}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14 }}>
            <Check size={60} />
            <Tag size={52} mono>{BASKET}</Tag>
          </div>
        </Box>
        <Box left={790} top={330} w={760} title="the process" color={dead && !resumed ? RED : LIGHT} dark={dead && !resumed} icon={<ProcessIcon size={190} alive={!dead || resumed} />}>
          <div style={{ marginTop: 10, opacity: saved ? 0.25 : lostNote, fontFamily: MONO, fontWeight: 700, fontSize: 36, lineHeight: 1.3, color: FG, padding: "8px 16px", borderRadius: 12, border: `3px dashed ${LIGHT}`, display: "inline-block", whiteSpace: "nowrap" }}>
            in memory: paid ·
            <br />
            order not finished
          </div>
        </Box>
        <Box left={1660} top={330} w={780} title="create the order" color={resumed ? GREEN : GRAY} icon={<ServiceIcon size={190} print={fade(frame, at.job + 30, 16)} state={resumed ? "ok" : dead ? "dead" : "idle"} ghost={dead && !resumed} />}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14 }}>
            {resumed ? <Check size={60} /> : <Tag size={52} color={MUTED}>{dead ? "never ran" : "next"}</Tag>}
            {resumed ? <Tag size={46} color={GREEN}>finished by the job</Tag> : null}
          </div>
        </Box>
        <Appear at={at.nothing} until={at.write - 4} style={{ left: 520, top: 610 }}>
          <Tag size={56} color={RED}>nothing knows this checkout is waiting</Tag>
        </Appear>
        {/* the saga table: the progress, saved before each step */}
        <Appear at={at.table - 20} style={{ left: 520, top: 610 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <div style={{ padding: "18px 28px", borderRadius: 18, border: `5px solid ${GREEN}`, background: "#15171a", fontFamily: MONO, fontSize: 46, color: FG, whiteSpace: "nowrap" }}>
              <span style={{ color: MUTED }}>saga </span>
              {KEY}
              <span style={{ color: MUTED }}> · step </span>
              <span style={{ color: GREEN, fontWeight: 800 }}>{resumed ? "order created" : "charged"}</span>
            </div>
            <Muted size={46}>saved to a table</Muted>
            <div style={{ opacity: fade(frame, at.job) }}>
              <Chip size={46} color={GREEN}>a job resumes it</Chip>
            </div>
          </div>
        </Appear>

        <Appear at={at.outlive - 20} style={{ left: 520, top: 740 }}>
          <Tag size={56} color={GREEN}>the state outlives the process</Tag>
        </Appear>

        <LogTable top={860} size={50} rows={[{ i: 3, at: at.row4 - 10 }, { i: 4, at: at.row5 - 10, refAt: at.price }]} lit={frame >= at.price ? 3 : 1} />
        <Appear at={at.n378} until={at.row5 - 12} style={{ left: 120, top: 1180 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
            <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 130, color: RED }}>{fmt(MEM.missing)}</div>
            <Muted size={52}>the process died between the charge and the order</Muted>
          </div>
        </Appear>
        <Appear at={at.zero} style={{ left: 120, top: 1180 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
            <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 130, color: GREEN }}>{DUR.missing}</div>
            <Muted size={52}>missing</Muted>
            <div style={{ opacity: fade(frame, at.price), display: "flex", alignItems: "baseline", gap: 24, marginLeft: 50 }}>
              <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 100, color: FG }}>{fmt(DUR.refunds)}</div>
              <Muted size={52}>refunds</Muted>
            </div>
            <div style={{ opacity: fade(frame, at.n32), display: "flex", alignItems: "baseline", gap: 24, marginLeft: 50 }}>
              <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 100, color: LIGHT }}>{DUR.failed_refund_tries}</div>
              <Muted size={52}>failed tries, retried</Muted>
            </div>
          </div>
        </Appear>
      </div>
      <Sounds
        list={[
          ["chime", at.hook, 0.3], ["buzz", at.failed, 0.25], ["pop", at.hand - 20, 0.2], ["alarm", at.missed, 0.16], ["type", at.fin - 10, 0.25],
          ["whoosh", at.fix - 6, 0.25], ["pop", at.key, 0.25], ["coin", at.refund, 0.25], ["slap", at.prod, 0.3], ["buzz", at.prod + 10, 0.3],
          ["whoosh", at.replay - 6, 0.25], ["type", at.row4 - 10, 0.3], ["powerdown", at.died, 0.4], ["cricket", at.nothing, 0.25],
          ["pop", at.table - 20, 0.25], ["chime", at.job + 30, 0.3], ["print", at.job + 30, 0.25], ["type", at.row5 - 10, 0.3], ["reveal", at.zero, 0.4], ["coin", at.price, 0.25],
        ]}
      />
    </Scene>
  );
};
