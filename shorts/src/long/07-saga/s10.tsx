// Scene 10: the decision as a path, the trade-off as a balance (3D), the principle, the labs link and the one ask:
// the comment question. Same build as the table-bloat video's closing scene.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GOLD, GRAY, GREEN, LIGHT, MONO, MUTED, SANS } from "../../theme";
import { AMBER, Appear, Block, Card, cl, cue, ease, Muted, Scene, Sounds, Stage, Tag, Title } from "./common";

const BCAM = { pos: [0, 4.6, 11.5] as [number, number, number], look: [0, 3.3, 0] as [number, number, number], fov: 38 };

export const Decision: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("10", w, n);
  const rows = [
    { who: "checkout", what: "order first · PENDING · then charge", at: c("write") },
    { who: "calls that move money or create", what: "an idempotency key", at: c("Put") },
    { who: "a timeout", what: "ask again · same key", at: c("Treat") },
    { who: "a real “no”, after the charge", what: "refund · retried · then a person", at: c("Refund") },
    { who: "every day", what: "charges against orders · a job", at: c("compare") },
  ];
  const tradeAt = c("trade-off:");
  const prinAt = c("For", 2);
  const linkAt = c("code");
  const qAt = c("What", 2);
  const A = interpolate(frame, [tradeAt - 10, tradeAt], [1, 0], cl);
  const B = interpolate(frame, [tradeAt - 10, tradeAt, prinAt - 8, prinAt + 2], [0, 1, 1, 0], cl);
  const C = interpolate(frame, [prinAt - 8, prinAt + 2], [0, 1], cl);
  const costs = [
    { label: "a PENDING state everything must respect", at: c("pending", 2) },
    { label: "a sweeper to run", at: c("sweeper") },
    { label: "roadmap time for a rare failure", at: c("roadmap") },
  ];
  const nCost = costs.filter((k) => frame >= k.at).length;
  const tilt = ease(interpolate(frame, [tradeAt, tradeAt + 30], [0, 1], cl)) * 0.12 - nCost * 0.04;
  return (
    <Scene id="10">
      <div style={{ position: "absolute", inset: 0, opacity: A }}>
        <Title text="The decision" at={0} />
        {rows.map((r, i) => (
          <Appear key={r.who} at={r.at} style={{ left: 120, top: 320 + i * 196, display: "flex", alignItems: "center" }}>
            <div style={{ width: 960, fontFamily: SANS, fontWeight: 700, fontSize: 58, color: FG, whiteSpace: "nowrap" }}>{r.who}</div>
            <div style={{ width: 110, fontFamily: SANS, fontWeight: 700, fontSize: 60, color: MUTED }}>→</div>
            <div style={{ padding: "18px 34px", borderRadius: 22, border: `5px solid ${GREEN}`, background: "#20352a", fontFamily: SANS, fontWeight: 800, fontSize: 54, color: GREEN, whiteSpace: "nowrap" }}>{r.what}</div>
          </Appear>
        ))}
      </div>

      <div style={{ position: "absolute", inset: 0, opacity: B }}>
        <Stage pos={BCAM.pos} look={BCAM.look} fov={BCAM.fov}>
          <Block p={[0, 0.9, 0]} s={[0.5, 1.8, 0.5]} color={GRAY} glow={0.05} />
          <group position={[0, 1.9, 0]} rotation={[0, 0, tilt]}>
            <Block p={[0, 0, 0]} s={[7.6, 0.16, 0.4]} color={LIGHT} glow={0.06} />
            <group position={[-3.4, 0.1, 0]}>
              <Block p={[0, 0, 0]} s={[2.2, 0.1, 1.4]} color="#2a2e35" glow={0.02} />
              {[0, 1, 2].map((k) => (
                <Block key={k} p={[-0.6 + k * 0.6, 0.3, 0]} s={[0.5, 0.5, 0.5]} color={GREEN} glow={0.16} />
              ))}
            </group>
            <group position={[3.4, 0.1, 0]}>
              <Block p={[0, 0, 0]} s={[2.2, 0.1, 1.4]} color="#2a2e35" glow={0.02} />
              {costs.slice(0, nCost).map((_, k) => (
                <Block key={k} p={[-0.6 + k * 0.6, 0.3, 0]} s={[0.5, 0.5, 0.5]} color={GRAY} glow={0.1} />
              ))}
            </group>
          </group>
        </Stage>
        <Title text="The trade-off" at={tradeAt} />
        <Appear at={tradeAt + 6} style={{ left: 140, top: 330 }}>
          <div style={{ width: 820 }}>
            <Tag size={56} color={GREEN}>gains</Tag>
            {["no money taken without an order", "no double orders", "fewer refunds"].map((g) => (
              <Muted key={g} size={46} style={{ color: FG, marginTop: 6 }}>{g}</Muted>
            ))}
          </div>
        </Appear>
        <div style={{ position: "absolute", left: 1500, top: 330, width: 960 }}>
          <Appear at={costs[0].at - 6} style={{ position: "relative" }}>
            <Tag size={56} color={LIGHT}>costs</Tag>
          </Appear>
          {costs.map((k) => (
            <Appear key={k.label} at={k.at} style={{ position: "relative", marginTop: 6 }}>
              <Muted size={46} style={{ color: FG }}>{k.label}</Muted>
            </Appear>
          ))}
        </div>
      </div>

      <div style={{ position: "absolute", inset: 0, opacity: C }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 340, textAlign: "center" }}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 112, color: FG, lineHeight: 1.15 }}>
            For every step you can't undo,
            <br />
            design the step that makes up for it.
          </div>
          <div style={{ margin: "34px auto 0", width: 260 * interpolate(frame, [prinAt + 10, prinAt + 30], [0, 1], cl), height: 10, borderRadius: 5, background: GOLD }} />
        </div>
        <Appear at={linkAt} style={{ left: 0, right: 0, top: 800, textAlign: "center" }}>
          <Muted size={48}>
            Code and results: <span style={{ fontFamily: MONO, color: FG }}>github.com/archemist-dev/labs</span> · 07-saga-compensation
          </Muted>
        </Appear>
        <Appear at={qAt} style={{ left: 0, right: 0, top: 970, display: "flex", justifyContent: "center" }}>
          <Card color={AMBER} style={{ padding: "28px 48px", textAlign: "center" }}>
            <Tag size={56}>What does your checkout do today,</Tag>
            <Tag size={56}>when the order call times out after the payment?</Tag>
          </Card>
        </Appear>
      </div>
      <Sounds list={[...rows.map((r): [string, number, number] => ["pop", r.at, 0.25]), ["whoosh", tradeAt - 8, 0.25], ...costs.map((k): [string, number, number] => ["slap", k.at, 0.2]), ["reveal", prinAt, 0.4], ["pop", qAt, 0.25]]} />
    </Scene>
  );
};
