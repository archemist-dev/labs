import type { Beat } from "../../lib/track";

// Week 8 Short "Who pays the refill" (Cold Cache - Who Pays the Refill; lab 09-cold-cache), v1 2026-12-13.
// hook: result (41 rebuilds, then about 700 failed as the second sentence, rule 7). No punchline. Ends on the fix, then
// the follow line. Numbers from data.json (09-cold-cache/video_data.py, ORM build, delete + cache-aside, 200 reads/s).
// EN only. Text follows the ElevenLabs take (v4, Javlon's voice).
export const short1: Record<"en", Beat[]> = {
  en: [
    { scene: "hook", text: "One price {edit}edit made {n}41 requests rebuild the same {menu}menu. About {failed}700 menu loads failed.", hold: 2.2 },
    { scene: "cached", text: "The menu is {cached}cached, because building it takes many {queries}queries.", hold: 1.8 },
    { scene: "delete", text: "An edit {deletes}deletes the cached menu, and the next request {builds}builds a new one.", hold: 1.8 },
    {
      scene: "stampede",
      text: "But {rps}200 requests arrive every second, and one build takes a {third}third of a second. So dozens find no menu in the {empty}cache, and each one {again}builds it again.",
      hold: 2.0,
    },
    { scene: "pool", text: "In my test, all {pool}20 database connections were {busy}busy.", hold: 2.4 },
    { scene: "fix", text: "The fix: let the edit itself {build}build the new menu, and write it over the {old}old one.", hold: 1.2 },
    { scene: "fix", text: "{nobody}Nobody waits, and customers see the old menu for under {half}half a second.", hold: 2.6 },
    { scene: "follow", text: "Follow for one tested architecture decision a week." },
  ],
};
