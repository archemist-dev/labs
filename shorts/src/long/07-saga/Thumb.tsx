// Thumbnail for the Saga long video, 1920x1080. The hook as a picture: the charge is a green row in the provider's
// database (the box with the cloud mark), the order service has an empty red place where the order row should be, and
// the request between them is broken. 11 a day is logs.json (3,997 in the replayed year). No tech logo: the topic is a
// pattern, not one technology. Gold only as the line.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BG, FG, GOLD, GREEN, LIGHT, MONO, RED, SANS } from "../../theme";
import { BASKET } from "./common";
import logs from "./logs.json";
import { ProviderIcon, ServiceIcon } from "./objects";

export const TW = 1920;
export const TH = 1080;

export const Thumb: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <div style={{ position: "absolute", left: 96, top: 70, fontFamily: SANS, fontWeight: 800, fontSize: 250, color: GREEN, lineHeight: 1 }}>PAID</div>
    <div style={{ position: "absolute", left: 104, top: 330, fontFamily: MONO, fontWeight: 800, fontSize: 96, color: LIGHT }}>{BASKET}</div>
    <div style={{ position: "absolute", left: 96, top: 500, fontFamily: SANS, fontWeight: 800, fontSize: 176, color: RED, lineHeight: 1, whiteSpace: "nowrap" }}>ORDER: none</div>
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
