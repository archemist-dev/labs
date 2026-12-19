// The stage, as one component: the stack of order tickets, the belt and the machine that prices them, in 3D, in the
// same place in every scene about the pricing job (the lower band of the frame). What changes on it is state: the
// engine on its front (the runtime), the part lowered onto it (the hot function, rewritten), how fast the tickets
// move, and the stopwatch. The band above the stage belongs to the scene.
import React from "react";
import { FG, GREEN, MONO } from "../../theme";
import { Stopwatch } from "../04-response-time/objects";
import { LW, Muted, proj, Stage, Tag } from "./common";
import { Logo, Machine3D, MACHINE } from "./objects";

export const BAND = { top: 690, h: 750 }; // the stage's band; a scene's own picture sits above it
const CAM = { pos: [0, 2.15, 8.3] as [number, number, number], look: [0, 1.42, 0] as [number, number, number], fov: 38 };
const P = (pt: [number, number, number]) => proj(CAM.pos, CAM.look, CAM.fov, pt, LW, BAND.h);

/** Frames for one ticket to cross the belt: slower for the start, faster as the job gets faster, never frantic. */
export const period = (x: number) => Math.max(15, 62 / (1 + Math.log2(Math.max(1, x))));

export type StageState = {
  frame: number;
  engine: string; // the runtime's name on the engine plate
  logo?: "python" | "rust";
  x?: number; // times faster than the start: sets the belt's speed
  lit?: string;
  module?: { name: string; color: string; drop: number; logo?: "rust" };
  watch?: { value: string; p: number; label: string; color?: string; running?: boolean };
  swaps?: number[]; // frames where the engine is swapped: its name lifts out and the new one settles in
};

export const StageBand: React.FC<{ s: StageState; opacity?: number }> = ({ s, opacity = 1 }) => {
  const per = period(s.x ?? 1);
  const plate = P([0, MACHINE.beltY + 0.62, MACHINE.d / 2 + 0.1]);
  const stackFoot = P([-MACHINE.belt / 2 + 0.45, 0, 1.3]);
  const outFoot = P([MACHINE.belt / 2 - 1.3, 0, 1.3]);
  const mod = P([0.55, MACHINE.beltY + MACHINE.h + 0.34, 0.85]);
  const k = Math.min(1, ...(s.swaps ?? []).map((f) => Math.abs(s.frame - f) / 9));
  return (
    <div style={{ position: "absolute", left: 0, top: BAND.top, width: LW, height: BAND.h, opacity }}>
      <Stage pos={CAM.pos} look={CAM.look} fov={CAM.fov} width={LW} height={BAND.h}>
        <pointLight position={[0, 7, 6]} intensity={16} distance={22} />
        <Machine3D feed={(s.frame / per) % 1} turn={(s.frame * 3.2) / per} lit={s.lit} module={s.module} />
      </Stage>
      <div style={{ position: "absolute", left: plate.x - 300, width: 600, top: plate.y - 40, display: "flex", alignItems: "center", justifyContent: "center", gap: 18, opacity: k, transform: `translateY(${(1 - k) * -28}px)` }}>
        <Logo name={s.logo ?? "python"} size={56} />
        <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 42, color: FG, whiteSpace: "nowrap" }}>{s.engine}</span>
      </div>
      {s.module && s.module.drop > 0.6 ? (
        <div style={{ position: "absolute", left: mod.x - 300, width: 600, top: mod.y - 32, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, opacity: (s.module.drop - 0.6) / 0.4 }}>
          {s.module.logo ? <Logo name={s.module.logo} size={54} /> : null}
          <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 42, color: s.module.color === GREEN ? "#10231a" : FG }}>{s.module.name}</span>
        </div>
      ) : null}
      <div style={{ position: "absolute", left: stackFoot.x - 330, width: 660, top: stackFoot.y + 6, textAlign: "center" }}>
        <Tag size={56} mono style={{ display: "inline-block" }}>100,000</Tag>
        <Muted size={40}>orders</Muted>
      </div>
      <div style={{ position: "absolute", left: outFoot.x - 300, width: 600, top: outFoot.y + 20, textAlign: "center" }}>
        <Muted size={40}>priced</Muted>
      </div>
      {s.watch ? <Stopwatch style={{ position: "absolute", left: 150, top: 30 }} p={s.watch.p} running={s.watch.running} value={s.watch.value} label={s.watch.label} color={s.watch.color ?? FG} size={190} /> : null}
    </div>
  );
};
