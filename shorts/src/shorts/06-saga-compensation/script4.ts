import type { Beat } from "../../lib/track";

// Week 6 Short "You can't retry a no" (the Saga topic), script v1 (2026-12-02), made after the Saga long video.
// hook: belief, then its turn with the first number (2,182) in the second sentence, by about 6 s (rule 7). No punchline.
// The opening is one large moving object (the bank card flying into the provider's box). Ends on the follow line.
// EN only. Numbers: long/07-saga/logs.json (retry + idempotency key: 2,182 paid with no order; 1,804 of them rejected).
export const short4: Record<"en", Beat[]> = {
  en: [
    { scene: "hook", text: "A failed call? Retry it. In my test, retries left {n}2,182 paid customers with no order.", hold: 2.2 },
    { scene: "flow", text: "The customer {pays}pays first. Then the app asks the order service to {create}create the order.", hold: 1.6 },
    { scene: "timeout", text: "When that call times {out}out, a retry is {right}right: a timeout means {unknown}unknown.", hold: 1.8 },
    {
      scene: "no",
      text: "But about {n}1,800 times a year, the order service answered {no}no: the item was sold {sold}out. Ask {again}again, and it is {still}still no.",
      hold: 1.2,
    },
    { scene: "no", text: "And the money is already {taken}taken.", hold: 2.0 },
    { scene: "fix", text: "The {fix}fix: add a step that makes up for the charge, a {refund}refund, and run it on every real {no}no.", hold: 2.0 },
    { scene: "saga", text: "A step, and the step that makes up for {it}it: that is the {saga}Saga pattern.", hold: 2.2 },
    { scene: "follow", text: "Follow for one tested architecture decision a week." },
  ],
};
