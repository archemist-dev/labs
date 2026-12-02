import type { Beat } from "../../lib/track";

// Week 6 Short "The saga that forgot" (the Saga topic), script v1 (2026-12-02), made after the Saga long video.
// hook: result (a belief that holds, then its exception with the first number, 378, in the second sentence, by about
// 6 s; rule 7). No punchline. The opening is one large moving object (the bank card flying into the provider's box).
// Ends on the principle, then the follow line. EN only.
// Numbers: long/07-saga/logs.json (saga with state in memory: 378 paid with no order; saga with saved state: 0).
export const short5: Record<"en", Beat[]> = {
  en: [
    { scene: "hook", text: "A refund step covered every failed order. Except {n}378 a year, in my test: paid, {no}no order, no {refund}refund.", hold: 2.2 },
    { scene: "steps", text: "The checkout takes the {money}money, then creates the {order}order, and refunds if the order {fails}fails.", hold: 1.6 },
    { scene: "memory", text: "Which step it has reached is kept in {memory}memory, inside the running process.", hold: 1.6 },
    { scene: "dies", text: "Then the process {dies}dies, right after the {charge}charge: a deploy, a {crash}crash.", hold: 1.6 },
    { scene: "nothing", text: "The memory is {gone}gone. Nothing knows a paid checkout is still {waiting}waiting.", hold: 2.0 },
    {
      scene: "fix",
      text: "The {fix}fix: before each step, save the progress to a {table}table. A {job}job reads that table, and finishes whatever stopped {halfway}halfway.",
      hold: 2.2,
    },
    { scene: "result", text: "Missing orders: {zero}zero. A saga's progress has to {outlive}outlive the process.", hold: 2.4 },
    { scene: "follow", text: "Follow for one tested architecture decision a week." },
  ],
};
