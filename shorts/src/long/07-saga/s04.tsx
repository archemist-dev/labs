// Scene 4: lab scene 1, a year of checkouts. The first row of the log lands before anything is explained (3,997
// paid with no order, 1 in 91); then the four assumed fault rates, labelled "assumed"; then the retry row: 2,182
// still missing and 1,869 duplicate orders. Every number is from logs.json (07-saga-compensation/long_video_data.py).
import React from "react";
import { useCurrentFrame } from "remotion";
import { FG, GRAY, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import logs from "./logs.json";
import { AMBER, Appear, BASKET, Card, Chip, cue, fade, fmt, HATCH, LogTable, Muted, Num, Scene, Sounds, Tag, Title, useWin } from "./common";

const [ONCE, RETRY] = logs.rows;
const RT = logs.rates;
const pct = (v: number) => `${v}%`;

export const LabYear: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("04", w, n);
  const at = {
    year: c("year"), day: c("thousand"), first: c("First,"), row1: c("3,997"), one: c("91."), where: c("Where"),
    r1: c("times"), r2: c("says"), r3: c("dies"), r4: c("refund"), assume: c("assumption."), hole: c("hole."),
    now: c("Now"), row2: c("2,182."), dup: c("1,869"), food: c("36,000"),
  };
  const setup = useWin(at.year, at.where - 2);
  const rates = useWin(at.where, at.now - 2);
  const retry = useWin(at.now);
  const rateRows: [string, string, number, string?][] = [
    ["the order call times out", pct(RT.timeout_pct), at.r1, `${RT.timeout_done_pct}% of those created the order anyway`],
    ["the order service says no", pct(RT.reject_pct), at.r2],
    ["the process dies after the charge", pct(RT.crash_pct), at.r3],
    ["a refund fails, per try", pct(RT.refund_fail_pct), at.r4],
  ];
  return (
    <Scene id="04">
      <Title text="A year of checkouts" at={0} />
      <LogTable top={320} rows={[{ i: 0, at: at.row1 - 16 }, { i: 1, at: at.row2 - 16, dupAt: at.dup }]} lit={frame >= at.dup ? 2 : frame >= at.row1 ? 1 : undefined} />

      {/* the setup, and what row 1 means */}
      <div style={{ position: "absolute", inset: 0, opacity: setup }}>
        <Card style={{ position: "absolute", left: 120, top: 760, width: 1180 }}>
          <Tag size={56} mono color={LIGHT}>a small delivery app</Tag>
          <div style={{ display: "flex", gap: 60, marginTop: 20 }}>
            <div style={{ opacity: fade(frame, at.day) }}>
              <Num value={fmt(logs.per_day)} note="checkouts a day" size={120} />
            </div>
            <div style={{ opacity: fade(frame, at.day + 10) }}>
              <Num value={`${logs.days}`} note="days" size={120} />
            </div>
          </div>
          <div style={{ marginTop: 22, fontFamily: MONO, fontSize: 40, color: MUTED }}>basket {BASKET} · East Rd, Cambridge CB1 1PT</div>
        </Card>
        <Appear at={at.first} style={{ left: 1400, top: 760 }}>
          <Chip size={52}>charge, then call once</Chip>
        </Appear>
        <Appear at={at.one} style={{ left: 1400, top: 920 }}>
          <Num value={`1 in ${logs.one_in}`} note="checkouts: money taken, no order" color={RED} size={170} />
        </Appear>
      </div>

      {/* the four faults: assumed */}
      <div style={{ position: "absolute", inset: 0, opacity: rates }}>
        <div style={{ position: "absolute", left: 120, top: 740, display: "flex", alignItems: "center", gap: 26 }}>
          <Tag size={64}>four faults</Tag>
          <div style={{ padding: "8px 26px", borderRadius: 14, border: `5px solid ${AMBER}`, fontFamily: SANS, fontWeight: 800, fontSize: 52, color: AMBER, letterSpacing: 3, opacity: 0.45 + 0.55 * fade(frame, at.assume) }}>ASSUMED RATES</div>
        </div>
        {rateRows.map(([label, v, t, note], i) => (
          <Appear key={label} at={t} style={{ left: 120 + (i % 2) * 1190, top: 880 + Math.floor(i / 2) * 220, width: 1130 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 30, padding: "22px 32px", borderRadius: 24, border: `4px solid ${GRAY}`, background: "#262a30", height: 150, boxSizing: "border-box" }}>
              <div style={{ width: 230, fontFamily: MONO, fontWeight: 800, fontSize: 84, color: FG }}>{v}</div>
              <div>
                <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 48, color: FG, whiteSpace: "nowrap" }}>{label}</div>
                {note ? <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, color: MUTED, whiteSpace: "nowrap" }}>{note}</div> : null}
              </div>
            </div>
          </Appear>
        ))}
        <Appear at={at.hole - 40} style={{ left: 120, top: 1330 }}>
          <Muted size={44}>the counts move with the rates · which fix closes which hole does not</Muted>
        </Appear>
      </div>

      {/* the retry */}
      <div style={{ position: "absolute", inset: 0, opacity: retry }}>
        <Appear at={at.now} style={{ left: 120, top: 780 }}>
          <Muted size={56}>the obvious fix</Muted>
          <Tag size={130}>a retry</Tag>
        </Appear>
        <Appear at={at.row2} style={{ left: 820, top: 780 }}>
          <Num value={`${fmt(ONCE.missing)} → ${fmt(RETRY.missing)}`} note="paid, no order" color={FG} size={120} />
        </Appear>
        <Appear at={at.dup} style={{ left: 820, top: 1040 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 50 }}>
            <div>
              <div style={{ display: "inline-block", fontFamily: MONO, fontWeight: 800, fontSize: 190, color: RED, lineHeight: 1.05, background: HATCH, borderRadius: 18, padding: "0 26px" }}>{fmt(RETRY.dupes)}</div>
              <Muted size={48} style={{ marginTop: 6 }}>duplicate orders</Muted>
            </div>
            <div style={{ opacity: fade(frame, at.food), paddingBottom: 6 }}>
              <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 110, color: RED, lineHeight: 1.05 }}>£{fmt(RETRY.dup_pounds)}</div>
              <Muted size={48} style={{ marginTop: 6 }}>of food, sent twice</Muted>
            </div>
          </div>
        </Appear>
      </div>
      <Sounds
        list={[
          ["pop", at.day, 0.25], ["type", at.row1 - 16, 0.3], ["reveal", at.one, 0.3], ["whoosh", at.where - 6, 0.25],
          ["pop", at.r1, 0.25], ["pop", at.r2, 0.25], ["powerdown", at.r3, 0.25], ["coin", at.r4, 0.25],
          ["whoosh", at.now - 6, 0.25], ["type", at.row2 - 16, 0.3], ["buzz", at.dup, 0.25], ["slap", at.food, 0.3],
        ]}
      />
    </Scene>
  );
};
