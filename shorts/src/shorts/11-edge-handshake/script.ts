import type { Beat } from "../../lib/track";

// Week 10 Short "The 5 ms server that takes 790 ms" (Put the Handshake Near the User; lab 11-edge-handshake),
// script v2 2026-12-23. hook: result; the second sentence is 790 (rule 7). No punchline. Ends on the follow line.
// EN only. Text follows the ElevenLabs take (v4, Javlon's voice). Numbers: data.json.
export const short1: Record<"en", Beat[]> = {
  en: [
    { scene: "hook", text: "This server answers in {five}five milliseconds. A user in {syd}Sydney, on a new connection, waits {n}790.", hold: 2.0 },
    { scene: "trips", text: "The server is in Frankfurt. A new HTTPS connection needs {three}three trips across the planet: one to {tcp}connect, one for {tls}encryption, one for the {req}request. About {each}260 milliseconds each.", hold: 2.0 },
    { scene: "edge", text: "The fix is an {edge}edge, a server near the user. The first {two}two trips end there, and the edge {keeps}keeps its connection to Frankfurt open. Through {cf}CloudFront: {n}260.", hold: 2.4 },
    { scene: "quiet", text: "Then I sent one request every {ten}ten seconds: {n}760." },
    { scene: "quiet", text: "By default, CloudFront {closes}closes an idle connection after {idle}five seconds, so the edge {makes}makes the three long trips itself.", hold: 1.8 },
    { scene: "set", text: "Set that {timeout}timeout to {sixty}sixty seconds: {n}273.", hold: 2.6 },
    { scene: "follow", text: "Follow for one tested architecture decision a week." },
  ],
};
