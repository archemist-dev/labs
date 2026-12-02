// Thumbnail for the Saga long video, 1920x1080. The hook as a picture: the charge is a green row in the provider's
// database (the box with the cloud mark), the order service has an empty red place where the order row should be, and
// the request between them is broken. 11 a day is logs.json (3,997 in the replayed year). No tech logo: the topic is a
// pattern, not one technology. Gold only as the line.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, GRAY, GREEN, LIGHT, MONO, RED, SANS } from "../../theme";
import { BASKET, fmt } from "./common";
import logs from "./logs.json";
import { ProcessIcon, ProviderIcon, ServiceIcon } from "./objects";

export const TW = 1920;
export const TH = 1080;

export const Thumb: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <div style={{ position: "absolute", left: 96, top: 70, fontFamily: SANS, fontWeight: 800, fontSize: 250, color: GREEN, lineHeight: 1 }}>PAID</div>
    <div style={{ position: "absolute", left: 104, top: 330, fontFamily: MONO, fontWeight: 800, fontSize: 96, color: LIGHT }}>{BASKET}</div>
    <div style={{ position: "absolute", left: 96, top: 510, fontFamily: SANS, fontWeight: 800, fontSize: 164, color: RED, lineHeight: 1, whiteSpace: "nowrap" }}>NOTHING ARRIVED</div>
    <div style={{ position: "absolute", left: 104, top: 730, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
    <div style={{ position: "absolute", left: 100, top: 800, fontFamily: SANS, fontWeight: 800, fontSize: 124, color: FG }}>
      <span style={{ fontFamily: MONO }}>{logs.a_day}</span> a day
    </div>
    <div style={{ position: "absolute", left: 1010, top: 70 }}>
      <ProviderIcon size={360} state="ok" />
    </div>
    <div style={{ position: "absolute", left: 1500, top: 70 }}>
      <ServiceIcon size={360} state="bad" ghost />
    </div>
    {/* the broken request between them */}
    <div style={{ position: "absolute", left: 1352, top: 262, width: 52, height: 16, borderRadius: 8, background: RED }} />
    <div style={{ position: "absolute", left: 1462, top: 262, width: 52, height: 16, borderRadius: 8, background: RED }} />
    <Img src={staticFile("long/archemist-logo-transparent-512.png")} style={{ position: "absolute", right: 70, bottom: 60, width: 150, height: 150, opacity: 0.9 }} />
  </AbsoluteFill>
);

// Two more covers for YouTube's "Test & compare" (title and thumbnail pairs; see the studio note for the pairing).
const Flask: React.FC = () => (
  <Img src={staticFile("long/archemist-logo-transparent-512.png")} style={{ position: "absolute", right: 70, bottom: 60, width: 150, height: 150, opacity: 0.9 }} />
);
const RETRY = logs.rows[1];

/** Stakes: what the plain retry cost in the replayed year. The orders database holds the same order as two rows. */
export const ThumbStakes: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <div style={{ position: "absolute", left: 92, top: 60, fontFamily: SANS, fontWeight: 800, fontSize: 270, color: RED, lineHeight: 0.98 }}>
      SENT
      <br />
      TWICE
    </div>
    <div style={{ position: "absolute", left: 104, top: 640, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
    <div style={{ position: "absolute", left: 96, top: 690, fontFamily: MONO, fontWeight: 800, fontSize: 170, color: FG, lineHeight: 1 }}>£{fmt(RETRY.dup_pounds)}</div>
    <div style={{ position: "absolute", left: 104, top: 890, fontFamily: SANS, fontWeight: 700, fontSize: 84, color: LIGHT }}>of food, in a year</div>
    <div style={{ position: "absolute", left: 1150, top: 110 }}>
      <ServiceIcon size={620} state="bad" print={1} dup={1} />
    </div>
    <Flask />
  </AbsoluteFill>
);

/** Mechanism: a timeout is a question. The request arrives, the reply is lost, and the caller can't know. */
export const ThumbQuestion: React.FC = () => {
  const X1 = 440, X2 = 1400;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <div style={{ position: "absolute", left: 96, top: 70, fontFamily: SANS, fontWeight: 800, fontSize: 210, color: FG, lineHeight: 1, whiteSpace: "nowrap" }}>DID IT WORK?</div>
      <div style={{ position: "absolute", left: 104, top: 330, width: 300, height: 14, borderRadius: 7, background: GOLD }} />
      <div style={{ position: "absolute", left: 100, top: 430 }}>
        <ProcessIcon size={320} />
      </div>
      <div style={{ position: "absolute", left: 1440, top: 430 }}>
        <ServiceIcon size={320} print={1} />
      </div>
      {/* the request arrives */}
      <div style={{ position: "absolute", left: X1, top: 500, width: X2 - X1 - 30, height: 14, borderRadius: 7, background: LIGHT }} />
      <div style={{ position: "absolute", left: X2 - 44, top: 475, width: 0, height: 0, borderTop: "32px solid transparent", borderBottom: "32px solid transparent", borderLeft: `48px solid ${LIGHT}` }} />
      {/* the reply is lost halfway */}
      <div style={{ position: "absolute", left: X1 + 500, top: 650, width: X2 - X1 - 500, height: 14, borderRadius: 7, background: RED }} />
      <div style={{ position: "absolute", left: X1, top: 652, width: 420, height: 0, borderTop: `10px dashed ${GRAY}` }} />
      <div style={{ position: "absolute", left: X1 + 400, top: 568, fontFamily: SANS, fontWeight: 800, fontSize: 150, color: RED, lineHeight: 1 }}>×</div>
      <div style={{ position: "absolute", left: 100, top: 850, fontFamily: SANS, fontWeight: 800, fontSize: 130, color: RED, lineHeight: 1 }}>reply lost</div>
      <div style={{ position: "absolute", left: 820, top: 872, fontFamily: SANS, fontWeight: 700, fontSize: 84, color: LIGHT }}>
        <span style={{ fontFamily: MONO, fontWeight: 800 }}>1</span> call in <span style={{ fontFamily: MONO, fontWeight: 800 }}>100</span>
      </div>
      <Flask />
    </AbsoluteFill>
  );
};
