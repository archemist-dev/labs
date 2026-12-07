// Scene 3: what the user waits for. The same stage as the hook. The user's stopwatch runs from the tap until the
// order is on the phone (response time); the server's stopwatch runs only while the request is inside the box, and
// the log line is written from it (service time). The parts the server never sees light up along the cable
// (latency), and then turn red: none of them is in the log.
// Scene 5: the first fix. Two copies of the stage, with the code that causes each above it: a client made inside
// the handler draws the cable again for every request and flies three trips; one shared client keeps the cable and
// its padlock and flies one. Then the measured result: 0.89 s down to 0.3 s (logs.json).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FG, GRAY, GREEN, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import { Appear, cl, cue, fade, Muted, PANEL, Scene, Sounds, Tag, Title, useWin } from "./common";
import logs from "./logs.json";
import { Stopwatch } from "./objects";
import { StageView, tripBead } from "./stage";

const NEW = logs.sydney.new;
const REUSED = logs.sydney.reused;
const TRIP = 78;

const Part: React.FC<{ at: number; label: string; red: boolean; top: number }> = ({ at, label, red, top }) => (
  <Appear at={at} style={{ left: 0, right: 0, top, display: "flex", justifyContent: "center" }}>
    <div style={{ padding: "12px 34px", borderRadius: 40, border: `4px solid ${red ? RED : LIGHT}`, background: "#262a30", fontFamily: SANS, fontWeight: 700, fontSize: 46, color: red ? RED : FG, whiteSpace: "nowrap" }}>{label}</div>
  </Appear>
);

export const Waits: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("03", w, n);
  const at = { all: c("everything"), log: c("log"), service: c("service"), latency: c("latency:"), open: c("opening"), travel: c("travelling,"), line: c("line."), none: c("None") };
  const end = TRIP * 3; // the answer is on the phone
  const p = frame / TRIP;
  const tb = tripBead(p % 1);
  const running = frame < end;
  const waited = running ? Math.round((NEW.total * frame) / end / 10) * 10 : NEW.total;
  const worked = frame >= TRIP * 2.5 ? NEW.app : 0; // the work happens once, on the third trip
  const red = frame >= at.none;
  return (
    <Scene id="03">
      <StageView
        s={{ t: frame, bead: running ? tb.bead : undefined, turn: running && tb.inBox && p >= 2 ? frame * 0.3 : 0, state: frame >= at.log ? "ok" : "idle", done: !running, logLit: frame >= at.log, message: running ? ["SYN", "ClientHello", "GET /order"][Math.min(2, Math.floor(p))] : undefined }}
      />
      <Stopwatch style={{ position: "absolute", left: 150, top: 110 }} p={Math.min(1, frame / end)} running={running} value={`${waited} ms`} label="the user waited" color={running ? FG : RED} size={230} />
      <Appear at={at.all - 4} style={{ left: 150, top: 392 }}>
        <Tag size={64}>response time</Tag>
        <Muted size={40}>everything the user waits for</Muted>
      </Appear>
      <Appear at={at.log - 6} style={{ left: 1560, top: 110 }}>
        <Stopwatch p={worked / NEW.total} value={`${worked} ms`} label="the server worked" color={GREEN} size={230} />
      </Appear>
      <Appear at={at.service - 4} style={{ left: 1560, top: 392 }}>
        <Tag size={64} color={GREEN}>service time</Tag>
        <Muted size={40}>the part the log shows</Muted>
      </Appear>
      {/* what the server never sees */}
      <Appear at={at.latency - 4} style={{ left: 0, right: 0, top: 470, textAlign: "center" }}>
        <Tag size={64} color={red ? RED : FG} style={{ display: "inline-block" }}>latency</Tag>
      </Appear>
      <Part at={at.open} label="open the connection" red={red} top={580} />
      <Part at={at.travel} label="travel" red={red} top={672} />
      <Part at={at.line} label="wait in line" red={red} top={764} />
      <Appear at={at.none} style={{ left: 0, right: 0, top: 1010, textAlign: "center" }}>
        <Tag size={52} color={RED} style={{ display: "inline-block" }}>none of it is in the log</Tag>
      </Appear>
      <Sounds list={[["ping", 0, 0.25], ["tick", at.all, 0.25], ["pop", at.log, 0.3], ["pop", at.service, 0.25], ["pop", at.open, 0.25], ["pop", at.travel, 0.25], ["pop", at.line, 0.25], ["error-thud", at.none, 0.3], ["success", end, 0.2]]} />
    </Scene>
  );
};

// ---- Scene 5 ----------------------------------------------------------------------------------------------------

const Code: React.FC<{ lines: [string, string?][]; color: string }> = ({ lines, color }) => (
  <div style={{ background: PANEL, border: `4px solid ${color}`, borderRadius: 22, padding: "20px 30px", fontFamily: MONO, fontSize: 38, lineHeight: 1.5, color: FG, whiteSpace: "pre" }}>
    {lines.map(([code, note], i) => (
      <div key={i}>
        {code}
        {note ? <span style={{ color }}>{`  # ${note}`}</span> : null}
      </div>
    ))}
  </div>
);

const HALF = 1280;
export const Reuse: React.FC = () => {
  const frame = useCurrentFrame();
  const c = (w: string, n = 1) => cue("05", w, n);
  const at = { reuse: c("Reuse"), mistake: c("mistake"), each: c("Each"), create: c("Create"), share: c("share"), check: c("check"), driver: c("database"), services: c("services."), test: c("test,"), was: c("0.89"), now: c("0.3.") };
  // left: every request is a new connection: the cable is drawn, the padlock closes, three trips fly, all is dropped
  const CYC = TRIP * 3 + 30;
  const lf = Math.max(0, frame - at.mistake);
  const lp = (lf % CYC) / TRIP; // 0..3 inside a cycle, then a pause while the connection is thrown away
  const lOn = lp < 3;
  const lb = tripBead(lp % 1);
  // right: one connection, kept; every request is one trip
  const rf = Math.max(0, frame - at.create);
  const rp = (rf % (TRIP + 24)) / TRIP;
  const rb = tripBead(Math.min(1, rp));
  const code = useWin(at.mistake - 6, at.test - 4);
  const result = useWin(at.test);
  return (
    <Scene id="05">
      <Title text="The first fix: reuse connections" at={0} />
      <div style={{ position: "absolute", inset: 0, opacity: fade(frame, at.mistake - 6) }}>
        <StageView left={0} top={500} width={HALF} height={760} dist={11.2} lookY={2.3} lookX={0.3}
          s={{ t: frame, cable: lOn ? Math.min(1, lp * 2.2) : 0, bead: lOn && lp > 0.45 ? lb.bead : undefined, lock: lOn ? (lp >= 2 ? 1 : lp >= 1.9 ? (lp - 1.9) * 10 : 0) : undefined, turn: lOn && lp >= 2 && lb.inBox ? frame * 0.3 : 0, done: false, names: false, message: lOn ? ["SYN", "ClientHello", "GET /order"][Math.min(2, Math.floor(lp))] : "connection closed", cableColor: RED }} />
        <Tag size={56} color={RED} style={{ position: "absolute", left: 120, top: 1215 }}>
          <span style={{ fontFamily: MONO }}>3</span> round trips per call
        </Tag>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: fade(frame, at.create - 6) }}>
        <StageView left={HALF} top={500} width={HALF} height={760} dist={11.2} lookY={2.3} lookX={0.3}
          s={{ t: frame, cable: 1, bead: rp < 1 ? rb.bead : undefined, lock: 1, turn: rp < 1 && rb.inBox ? frame * 0.3 : 0, state: "ok", done: rp >= 1, names: false, message: "GET /order", logLit: true, cableColor: GREEN }} />
        <Tag size={56} color={GREEN} style={{ position: "absolute", left: HALF + 120, top: 1215 }}>
          <span style={{ fontFamily: MONO }}>1</span> round trip per call
        </Tag>
      </div>

      {/* the code that causes each */}
      <div style={{ position: "absolute", inset: 0, opacity: code }}>
        <Appear at={at.mistake - 6} style={{ left: 120, top: 250 }}>
          <Muted size={44} style={{ marginBottom: 12 }}>a new client for every request</Muted>
          <Code color={RED} lines={[["def handle(request):"], ["    client = HttpClient()", "new connection"], ["    return client.get(URL)"]]} />
        </Appear>
        <Appear at={at.create - 6} style={{ left: HALF + 120, top: 250 }}>
          <Muted size={44} style={{ marginBottom: 12 }}>one client, made when the app starts</Muted>
          <Code color={GREEN} lines={[["client = HttpClient()", "once"], ["def handle(request):"], ["    return client.get(URL)"]]} />
        </Appear>
      </div>
      {/* where else to look */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1310, display: "flex", justifyContent: "center", gap: 28, opacity: code }}>
        {[["your HTTP client", at.check], ["your database driver", at.driver], ["calls between your services", at.services]].map(([label, t]) => (
          <div key={label as string} style={{ opacity: fade(frame, t as number), padding: "10px 30px", borderRadius: 40, border: `4px solid ${GRAY}`, background: "#262a30", fontFamily: SANS, fontWeight: 700, fontSize: 40, color: FG, whiteSpace: "nowrap" }}>{label}</div>
        ))}
      </div>

      {/* the measured result */}
      <div style={{ position: "absolute", inset: 0, opacity: result }}>
        <Appear at={at.was - 4} style={{ left: 190, top: 270 }}>
          <Stopwatch p={1} value={`${(NEW.total / 1000).toFixed(2)} s`} label="Sydney · a new connection" color={RED} size={250} />
        </Appear>
        <Appear at={at.now - 4} style={{ left: HALF + 190, top: 270 }}>
          <Stopwatch p={REUSED.total / NEW.total} value={`${(REUSED.total / 1000).toFixed(1)} s`} label="Sydney · the connection reused" color={GREEN} size={250} />
        </Appear>
      </div>
      <Sounds list={[["pop", at.mistake - 6, 0.25], ["ping", at.mistake, 0.2], ["lock", at.mistake + TRIP * 2, 0.25], ["pop", at.create - 6, 0.25], ["ping", at.create, 0.2], ["pop", at.driver, 0.2], ["pop", at.services, 0.2], ["whoosh", at.test, 0.2], ["reveal", at.was, 0.3], ["success", at.now, 0.3]]} />
    </Scene>
  );
};
