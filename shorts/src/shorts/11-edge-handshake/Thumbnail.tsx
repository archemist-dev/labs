import React from "react";
import { AbsoluteFill } from "remotion";
import { BG, FG, GOLD, LIGHT, MONO, MUTED, RED, SANS } from "../../theme";
import data from "./data.json";
import { Stage } from "./Stage3D";

// Covers for "The 5 ms server that takes 790 ms" (2D and 3D). Key content inside the centre 4:5 area (y 285-1635).
// No Archemist mark, and the headline number is off-white (CLAUDE.md, Cover look, 2026-12-14). Three round trips: TCP,
// TLS 1.3, then the request, whose answer comes back on the third.
const Words: React.FC = () => (
  <>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 16, background: GOLD }} />
    <div style={{ position: "absolute", left: 80, top: 300, fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: 6, color: MUTED }}>UNDER THE HOOD · HTTPS</div>
    <div style={{ position: "absolute", left: 72, top: 366, fontFamily: MONO, fontWeight: 800, fontSize: 230, lineHeight: 1, color: FG, letterSpacing: -10, whiteSpace: "nowrap" }}>
      {data.shown.direct}
      <span style={{ fontSize: 120, letterSpacing: 0 }}> ms</span>
    </div>
    <div style={{ position: "absolute", left: 80, top: 598, width: 920, fontFamily: SANS, fontWeight: 800, fontSize: 80, lineHeight: 1.08, color: FG }}>
      3 round trips
      <br />
      for 1 request
    </div>
  </>
);

const lanes = [RED, RED, FG].map((color, lane) => ({ from: "phone" as const, lane, color }));

/** 3D: the Short's own stage held still, the three trips drawn. */
export const Thumbnail3D: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill style={{ transform: "translateY(200px)" }}>
      <Stage phone="waiting" lines={lanes} />
    </AbsoluteFill>
    <Words />
  </AbsoluteFill>
);

const Arrow: React.FC<{ y: number; color: string; label: string }> = ({ y, color, label }) => (
  <g>
    <line x1={318} x2={702} y1={y} y2={y} stroke={color} strokeWidth={9} />
    <path d={`M336 ${y - 20} L312 ${y} L336 ${y + 20}`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
    <path d={`M684 ${y - 20} L708 ${y} L684 ${y + 20}`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
    <text x={510} y={y - 26} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={46} fill={FG}>
      {label}
    </text>
  </g>
);

/** 2D: the same server, phone and three trips, flat. */
export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Words />
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <rect x={90} y={950} width={190} height={400} rx={16} fill="#39414d" stroke={LIGHT} strokeWidth={5} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={106} y={968 + i * 74} width={158} height={62} rx={8} fill="#1a1d22" />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={122 + k * 20} y={984 + i * 74} width={9} height={30} fill="#59626f" />
          ))}
          <circle cx={240} cy={999 + i * 74} r={9} fill={LIGHT} />
        </g>
      ))}
      <rect x={722} y={950} width={156} height={400} rx={34} fill="#0f1114" stroke={LIGHT} strokeWidth={10} />
      <rect x={772} y={976} width={56} height={10} rx={5} fill="#3a3f47" />
      <circle cx={800} cy={1150} r={42} fill="none" stroke="#343a44" strokeWidth={13} />
      <path d="M800 1108 A42 42 0 0 1 836 1171" fill="none" stroke={FG} strokeWidth={13} strokeLinecap="round" />
      <Arrow y={1040} color={RED} label="connect" />
      <Arrow y={1170} color={RED} label="encrypt" />
      <Arrow y={1300} color={FG} label="request" />
      <text x={185} y={1412} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={38} fill={FG}>Frankfurt</text>
      <text x={800} y={1412} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={38} fill={FG}>Sydney</text>
    </svg>
  </AbsoluteFill>
);
