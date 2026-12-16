// The Short's stage in 3D, visuals v5 (2026-12-15). Javlon on v4 (three dark slabs in a corner): "use proper visuals
// for cache, db etc., they are not square bricks, and the 3 objects are placed too close to each other".
// v5: an isometric stage, as architecture diagrams are drawn. Each thing has its own shape and stands on its own pad,
// spread along a diagonal and joined by cables on the floor:
//   - the customer's phone (bottom left): a real phone, facing the viewer, with the menu on its screen;
//   - the cache (middle): a memory chip with pins; the cached menu hovers above it as a page, or an empty red frame;
//   - the database (top right): the stacked cylinder, with its 20 connections as lights around it.
// Requests are beads that run along the cables. The camera is orthographic and never moves, so sizes stay equal front
// to back. Everything that is read (prices, names, the count) is flat HTML placed with the same projection.
// The 3D cover is this stage held still (Cover3D).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RBox } from "../../long/07-saga/objects";
import { BG, FG, GREEN, LIGHT, MONO, RED } from "../../theme";
import data from "./data.json";

const SLOTS = data.pool; // 20
export const NEW_PRICE = "£12.49";
const PRICES = ["£11.99", "£8.49", "£5.99", "£3.29", "£2.49"];
const BARS = [0.34, 0.26, 0.32, 0.2, 0.3];

export type PhoneState = "menu" | "loading" | "failed";
export type CacheState = "full" | "empty" | "fresh";
export type Req = { at: number; to: "cache" | "db"; fail?: boolean };
export const LEG = 15; // frames per leg of a request's path

// ---- the isometric camera ---------------------------------------------------------------------------------------------
const ZOOM = 100; // pixels per world unit in the video; the cover draws the same stage smaller
const ELEV = Math.PI / 6;
const S2 = Math.SQRT1_2;
const RIGHT = new THREE.Vector3(S2, 0, -S2); // screen right
const UP = new THREE.Vector3(-Math.sin(ELEV) * S2, Math.cos(ELEV), -Math.sin(ELEV) * S2); // screen up
const TOWARD = new THREE.Vector3(Math.cos(ELEV) * S2, Math.sin(ELEV), Math.cos(ELEV) * S2); // from the stage to the camera
const TURN = Math.PI / 4; // an upright object turned by this faces the viewer

/** The point the camera looks at, so that the world origin (the cache's pad) lands on screen at (cx, cy). */
const target = (w: number, h: number, cx: number, cy: number, zoom: number) => RIGHT.clone().multiplyScalar((w / 2 - cx) / zoom).add(UP.clone().multiplyScalar((cy - h / 2) / zoom));

const useProject = (cx: number, cy: number, zoom: number) => {
  const { width, height } = useVideoConfig();
  return useMemo(() => {
    const t = target(width, height, cx, cy, zoom);
    return (x: number, y: number, z: number) => {
      const p = new THREE.Vector3(x, y, z).sub(t);
      return { x: width / 2 + zoom * p.dot(RIGHT), y: height / 2 - zoom * p.dot(UP) };
    };
  }, [width, height, cx, cy, zoom]);
};

const IsoCam: React.FC<{ cx: number; cy: number; zoom: number }> = ({ cx, cy, zoom }) => {
  const camera = useThree((s) => s.camera);
  const { width, height } = useVideoConfig();
  useLayoutEffect(() => {
    const t = target(width, height, cx, cy, zoom);
    camera.position.copy(t.clone().add(TOWARD.clone().multiplyScalar(60)));
    camera.lookAt(t);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }, [camera, width, height, cx, cy, zoom]);
  return null;
};

// ---- small parts --------------------------------------------------------------------------------------------------------
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
type V3 = [number, number, number];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const Lit: React.FC<{ p: V3; s: V3; color: string; glow?: number; opacity?: number; rot?: V3 }> = ({ p, s, color, glow = 0.7, opacity = 1, rot = [0, 0, 0] }) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.5} transparent={opacity < 1} opacity={opacity} />
  </mesh>
);

/** The round pad an object stands on, with a thin lit rim. */
const Pad: React.FC<{ at: [number, number]; r?: number; rim: string; glow?: number }> = ({ at, r = 1.15, rim, glow = 0.5 }) => (
  <group position={[at[0], 0, at[1]]}>
    {/* a soft contact shadow, then the rim's light spilling on the floor */}
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
      {[1.12, 1.3, 1.5].map((k, i) => (
        <mesh key={k} position={[0, 0, i * 0.001]}>
          <circleGeometry args={[r * k, 64]} />
          <meshBasicMaterial color="#000000" transparent opacity={[0.3, 0.16, 0.08][i]} depthWrite={false} />
        </mesh>
      ))}
      {[1.2, 1.45, 1.75, 2.1].map((k, i) => (
        <mesh key={k} position={[0, 0, 0.004 + i * 0.001]}>
          <circleGeometry args={[r * k, 64]} />
          <meshBasicMaterial color={rim} transparent opacity={[0.07, 0.045, 0.028, 0.016][i] * (0.4 + glow)} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
    <mesh position={[0, 0.07, 0]}>
      <cylinderGeometry args={[r, r + 0.04, 0.14, 64]} />
      <meshStandardMaterial color="#23272e" roughness={0.6} metalness={0.2} />
    </mesh>
    <mesh position={[0, 0.145, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r - 0.02, 0.025, 8, 72]} />
      <meshStandardMaterial color={rim} emissive={rim} emissiveIntensity={glow} />
    </mesh>
  </group>
);

/** A cable on the floor between two pads. */
const Cable: React.FC<{ a: V3; b: V3; color: string; glow: number }> = ({ a, b, color, glow }) => {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const rot: V3 = [0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0];
  const mid: V3 = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
  return (
    <>
      <Lit p={[mid[0], 0.03, mid[2]]} s={[0.26, 0.05, len]} rot={rot} color="#14161a" glow={0.05} />
      <Lit p={[mid[0], 0.065, mid[2]]} s={[0.09, 0.05, len]} rot={rot} color={color} glow={glow} />
      {[a, b].map((e, i) => (
        <Lit key={i} p={[e[0], 0.08, e[2]]} s={[0.34, 0.14, 0.3]} rot={rot} color="#2f3540" glow={0.15} />
      ))}
    </>
  );
};

/** A menu page: a thin sheet with dish lines, facing the viewer. */
const Page: React.FC<{ p: V3; tone: "plain" | "new"; scale?: number; opacity?: number }> = ({ p, tone, scale = 1, opacity = 1 }) => {
  const ink = tone === "new" ? GREEN : "#d7dbe2";
  return (
    <group position={p} rotation={[0, TURN, 0]} scale={[scale * 1.12, scale * 1.12, scale * 1.12]}>
      <RBox p={[0, 0, 0]} s={[1.12, 1.46, 0.07]} r={0.07} color={tone === "new" ? "#1d5136" : "#49525f"} glow={0.35} opacity={opacity} />
      <Lit p={[0, 0.5, 0.045]} s={[0.62, 0.1, 0.02]} color={ink} glow={0.9} opacity={opacity} />
      {[0.22, 0.0, -0.22, -0.44].map((y, i) => (
        <React.Fragment key={y}>
          <mesh position={[-0.38, y, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.02, 16]} />
            <meshStandardMaterial color={ink} emissive={ink} emissiveIntensity={0.9} transparent={opacity < 1} opacity={opacity} />
          </mesh>
          <Lit p={[0.04 - (i % 2) * 0.07, y, 0.045]} s={[0.56 - (i % 2) * 0.14, 0.06, 0.02]} color={ink} glow={0.75} opacity={opacity} />
        </React.Fragment>
      ))}
    </group>
  );
};

const Logo: React.FC<{ src: string; size: number; color: string }> = ({ src, size, color }) => (
  <div style={{ width: size, height: size, flexShrink: 0, background: color, WebkitMaskImage: `url(${staticFile(src)})`, WebkitMaskSize: "contain", WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center" }} />
);

const EDGE_C = "#3a3f47";
/** A name tag: a small dark chip, so the name reads on any background. */
const tag = (border: string, k: number): React.CSSProperties => ({ display: "flex", alignItems: "center", gap: 10 * k, padding: `${5 * k}px ${14 * k}px`, borderRadius: 14 * k, border: `${Math.max(2, 3 * k)}px solid ${border}`, background: "rgba(20,22,26,0.88)", fontFamily: MONO, fontWeight: 800, fontSize: 32 * k, boxShadow: "0 6px 20px rgba(0,0,0,0.5)" });

// ---- where things stand ---------------------------------------------------------------------------------------------------
// floor positions [x, z]; the cache is at the origin. On screen: 100 px right per unit along (1, 0, -1)/sqrt2 and
// 50 px up per unit along (-1, 0, -1)/sqrt2. Phone 320 px left and 150 px below the cache; database 330 px right and
// 245 px above it (above y 900, where the safe area reaches x 1000).
const along = (right: number, up: number): [number, number] => [(right - up) * S2, (-right - up) * S2];
const PP = along(-3.2, -3.0); // the phone
const DP = along(3.3, 4.9); // the database
const PAD = 0.14;
const PH_W = 2.5;
const PH_H = 4.8;
const ROW_Y = (i: number) => 3.98 - i * 0.8; // on the phone, from its foot (an app header sits above the rows)
const HOVER: V3 = [0, 2.35, 0]; // the cached page above the chip
const DISC = 0.62; // one database platter
const DB_R = 1.08;
/** A point on the phone (x across, y up from its foot, z out of the screen) in world space. */
const onPhone = (x: number, y: number, z: number): V3 => [PP[0] + x * Math.cos(TURN) + z * Math.sin(TURN), PAD + y, PP[1] - x * Math.sin(TURN) + z * Math.cos(TURN)];
/** A point on the floor line from a to b, `d` units from a. */
const toward = (a: [number, number], b: [number, number], d: number, y = 0.2): V3 => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [a[0] + ((b[0] - a[0]) * d) / l, y, a[1] + ((b[1] - a[1]) * d) / l];
};

export type Stage3Props = {
  phone: PhoneState;
  newPrice?: boolean;
  cache: CacheState;
  swap?: number; // 0..1 the new page settling above the chip
  incoming?: { p: number; from: "db" | "edit" }; // a new page on its way to the cache
  busy: number;
  dbBad?: boolean;
  reqs?: Req[];
  cx?: number; // where the cache's pad sits on screen
  cy?: number;
  zoom?: number; // pixels per world unit
  dbTag?: boolean; // the database's name and count (the cover leaves them out: its words say it)
  drain?: number; // 0..1 while the cache empties: the old page fades as the red frame comes up
  pop?: number; // 0..1 the red cross arriving on the phone
};

export const Stage3: React.FC<Stage3Props> = ({ phone, newPrice, cache, swap = 1, incoming, busy, dbBad, reqs = [], cx = 530, cy = 1085, zoom = ZOOM, dbTag: showDbTag = true, drain = 1, pop = 1 }) => {
  const k = zoom / ZOOM; // flat text follows the stage's size
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const project = useProject(cx, cy, zoom);
  const frameGeo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.12, 1.46, 0.07)), []);
  const count = Math.min(SLOTS, Math.round(busy));
  const empty = cache === "empty";
  const failed = phone === "failed";
  const loading = phone === "loading";
  const bob = Math.sin(frame / 22) * 0.04; // the page floats, slowly
  const accent = empty ? RED : cache === "fresh" ? GREEN : LIGHT;
  const dbTop = PAD + 3 * DISC + 0.2;
  const cacheTag = project(0, PAD + HOVER[1] + 0.95, 0);
  const dbTag = project(DP[0], dbTop + 0.3, DP[1]);
  // a request's path: out of the phone's pad, along the cable to the chip, on under it to the database
  const O: [number, number] = [0, 0];
  const A = toward(PP, O, 1.2);
  const B = toward(O, PP, 1.25);
  const D = toward(DP, O, 1.2);
  const from: V3 = incoming?.from === "db" ? [DP[0], dbTop + 0.6, DP[1]] : [0, HOVER[1] + 2.4, 0];
  const arc = incoming ? Math.sin(Math.PI * Math.min(1, Math.max(0, incoming.p))) * (incoming.from === "db" ? 1.2 : 0) : 0;
  return (
    <>
      <ThreeCanvas width={width} height={height} style={{ position: "absolute", inset: 0 }} orthographic camera={{ zoom: ZOOM, near: 0.1, far: 200, position: [20, 20, 20] }}>
        <IsoCam cx={cx} cy={cy} zoom={zoom} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[6, 12, 4]} intensity={2.0} />
        <directionalLight position={[-8, 5, 6]} intensity={0.9} color="#9db8ff" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color={BG} roughness={0.95} />
        </mesh>
        <gridHelper args={[80, 80, "#2c3036", "#24272c"]} />

        {/* cables on the floor */}
        <Cable a={toward(PP, O, 1.1)} b={toward(O, PP, 1.3)} color="#4a515b" glow={0.25} />
        <Cable a={toward(O, DP, 1.3)} b={toward(DP, O, 1.15)} color={empty ? RED : "#4a515b"} glow={empty ? 0.7 : 0.25} />

        {/* the customer's phone */}
        <Pad at={PP} r={1.2} rim={failed ? RED : LIGHT} glow={failed ? 0.9 : 0.4} />
        <group position={[PP[0], PAD, PP[1]]} rotation={[0, TURN, 0]}>
          <RBox p={[0, PH_H / 2 + 0.1, 0]} s={[PH_W, PH_H, 0.26]} r={0.26} color={failed ? "#8a2f33" : "#aab1bc"} glow={failed ? 0.55 : 0.12} rough={0.35} />
          <RBox p={[0, PH_H / 2 + 0.1, 0.1]} s={[PH_W - 0.2, PH_H - 0.2, 0.1]} r={0.18} color="#0d0f12" glow={0.04} />
          <Lit p={[0, PH_H - 0.08, 0.16]} s={[0.5, 0.08, 0.02]} color="#2c3036" glow={0.2} />
          {!failed && !loading ? (
            <>
              <Lit p={[-0.5, PH_H - 0.3, 0.16]} s={[0.78, 0.1, 0.02]} color="#8a93a3" glow={0.4} />
              <mesh position={[0.82, PH_H - 0.3, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.09, 0.09, 0.02, 20]} />
                <meshStandardMaterial color="#59626f" emissive="#59626f" emissiveIntensity={0.4} />
              </mesh>
            </>
          ) : null}
          <Lit p={[PH_W / 2 + 0.01, PH_H * 0.68, 0]} s={[0.05, 0.5, 0.08]} color="#7d8590" glow={0.2} />
          {!failed
            ? PRICES.map((_, i) => (
                <React.Fragment key={i}>
                  <RBox p={[0, ROW_Y(i), 0.16]} s={[PH_W - 0.46, 0.68, 0.05]} r={0.12} color={i === 0 && !loading ? "#3a424e" : "#1d2026"} glow={0.1} opacity={loading ? 0.5 : 1} />
                  {!loading ? (
                    <>
                      <mesh position={[-0.7, ROW_Y(i), 0.2]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.21, 0.21, 0.04, 32]} />
                        <meshStandardMaterial color={i === 0 ? "#c9ced6" : "#5c6370"} emissive={i === 0 ? "#c9ced6" : "#5c6370"} emissiveIntensity={0.35} roughness={0.5} />
                      </mesh>
                      <mesh position={[-0.7, ROW_Y(i), 0.22]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.12, 0.12, 0.03, 24]} />
                        <meshStandardMaterial color={i === 0 ? "#8a93a3" : "#727a87"} emissive={i === 0 ? "#8a93a3" : "#727a87"} emissiveIntensity={0.4} roughness={0.5} />
                      </mesh>
                      <Lit p={[-0.4 + BARS[i] / 2, ROW_Y(i), 0.2]} s={[BARS[i], 0.07, 0.02]} color={i === 0 ? LIGHT : "#4a515b"} glow={0.4} />
                    </>
                  ) : null}
                </React.Fragment>
              ))
            : null}
          {loading ? (
            <>
              <mesh position={[0, PH_H / 2 + 0.1, 0.24]}>
                <torusGeometry args={[0.52, 0.08, 12, 56]} />
                <meshStandardMaterial color="#343a44" emissive="#343a44" emissiveIntensity={0.3} />
              </mesh>
              <mesh position={[0, PH_H / 2 + 0.1, 0.25]} rotation={[0, 0, -frame * 0.1]}>
                <torusGeometry args={[0.52, 0.088, 12, 28, Math.PI * 0.6]} />
                <meshStandardMaterial color={FG} emissive={FG} emissiveIntensity={0.85} />
              </mesh>
            </>
          ) : null}
          {failed ? (
            <>
              <group position={[0, PH_H * 0.62, 0.2]} scale={[0.55 + 0.45 * sine(pop), 0.55 + 0.45 * sine(pop), 1]}>
                <Lit p={[0, 0, 0]} s={[1.3, 0.22, 0.08]} color={RED} rot={[0, 0, Math.PI / 4]} glow={0.9} opacity={Math.min(1, pop * 2)} />
                <Lit p={[0, 0, 0]} s={[1.3, 0.22, 0.08]} color={RED} rot={[0, 0, -Math.PI / 4]} glow={0.9} opacity={Math.min(1, pop * 2)} />
              </group>
              <Lit p={[0, PH_H * 0.33, 0.18]} s={[1.15, 0.1, 0.03]} color="#4a515b" glow={0.3} />
              <Lit p={[0, PH_H * 0.27, 0.18]} s={[0.75, 0.1, 0.03]} color="#4a515b" glow={0.3} />
            </>
          ) : null}
        </group>

        {/* the cache: a memory chip; what it holds hovers above it */}
        <Pad at={[0, 0]} r={1.32} rim={accent} glow={empty ? 0.9 : 0.5} />
        <group position={[0, PAD, 0]} scale={[1.2, 1.2, 1.2]}>
          <RBox p={[0, 0.22, 0]} s={[1.5, 0.34, 1.5]} r={0.07} color="#191c21" glow={0.05} rough={0.4} />
          <RBox p={[0, 0.42, 0]} s={[1.1, 0.08, 1.1]} r={0.03} color="#2f3540" glow={0.1} rough={0.3} />
          <Lit p={[0, 0.47, 0]} s={[0.78, 0.02, 0.78]} color={accent} glow={empty ? 0.9 : 0.45} opacity={0.85} />
          <Lit p={[0, 0.485, 0]} s={[0.6, 0.02, 0.6]} color="#20242b" glow={0.05} />
          <mesh position={[-0.42, 0.47, 0.42]}>
            <cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
            <meshStandardMaterial color="#aab1bc" emissive="#aab1bc" emissiveIntensity={0.5} />
          </mesh>
          {[-0.5, -0.25, 0, 0.25, 0.5].flatMap((k) => [
            <Lit key={`a${k}`} p={[0.82, 0.12, k]} s={[0.2, 0.07, 0.1]} color="#aab1bc" glow={0.25} />,
            <Lit key={`b${k}`} p={[-0.82, 0.12, k]} s={[0.2, 0.07, 0.1]} color="#aab1bc" glow={0.25} />,
            <Lit key={`c${k}`} p={[k, 0.12, 0.82]} s={[0.1, 0.07, 0.2]} color="#aab1bc" glow={0.25} />,
            <Lit key={`d${k}`} p={[k, 0.12, -0.82]} s={[0.1, 0.07, 0.2]} color="#aab1bc" glow={0.25} />,
          ])}
          {/* a soft beam from the chip to what it holds */}
          <mesh position={[0, 0.98, 0]} rotation={[0, TURN, 0]}>
            <boxGeometry args={[0.8, 0.98, 0.01]} />
            <meshBasicMaterial color={accent} transparent opacity={empty ? 0.06 : 0.1} depthWrite={false} />
          </mesh>
        </group>
        {empty ? (
          <>
            {drain < 1 ? <Page p={[HOVER[0], PAD + HOVER[1] + bob - drain * 0.25, HOVER[2]]} tone="plain" scale={1 - 0.15 * drain} opacity={1 - drain} /> : null}
            <group position={[HOVER[0], PAD + HOVER[1] + bob, HOVER[2]]} rotation={[0, TURN, 0]} scale={[1.12, 1.12, 1.12]}>
              <lineSegments geometry={frameGeo}>
                <lineBasicMaterial color={RED} transparent opacity={drain} />
              </lineSegments>
              <Lit p={[0, 0, 0]} s={[1.12, 1.46, 0.02]} color={RED} glow={0.7} opacity={0.14 * drain} />
            </group>
          </>
        ) : (
          <Page p={[HOVER[0], PAD + HOVER[1] + bob, HOVER[2]]} tone={cache === "fresh" ? "new" : "plain"} scale={0.82 + 0.18 * swap} />
        )}
        {incoming && incoming.p > 0 && incoming.p < 1 ? (
          <Page p={((): V3 => { const q = mix(from, [HOVER[0], PAD + HOVER[1], HOVER[2]], sine(incoming.p)); return [q[0], q[1] + arc, q[2]]; })()} tone="new" opacity={Math.min(1, incoming.p * 4)} />
        ) : null}

        {/* the database: three platters, 20 connections as lights around it */}
        <Pad at={DP} r={1.25} rim={dbBad ? RED : LIGHT} glow={dbBad ? 0.9 : 0.4} />
        <group position={[DP[0], PAD, DP[1]]}>
          {[0, 1, 2].map((i) => (
            <React.Fragment key={i}>
              <mesh position={[0, 0.06 + DISC * i + (DISC - 0.08) / 2, 0]}>
                <cylinderGeometry args={[DB_R, DB_R, DISC - 0.08, 64]} />
                <meshStandardMaterial color="#394150" emissive={dbBad ? RED : "#394150"} emissiveIntensity={dbBad ? 0.18 : 0.12} roughness={0.35} metalness={0.45} />
              </mesh>
              <mesh position={[0, 0.06 + DISC * i + DISC - 0.07, 0]}>
                <cylinderGeometry args={[DB_R + 0.03, DB_R + 0.03, 0.06, 64]} />
                <meshStandardMaterial color="#8a93a3" emissive="#8a93a3" emissiveIntensity={0.3} roughness={0.3} metalness={0.5} />
              </mesh>
            </React.Fragment>
          ))}
          <mesh position={[0, 0.06 + DISC * 3 - 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[DB_R * 0.6, 0.02, 8, 64]} />
            <meshStandardMaterial color="#c3c9d4" emissive="#c3c9d4" emissiveIntensity={0.35} />
          </mesh>
          {Array.from({ length: SLOTS }, (_, i) => {
            const a = TURN + ((i % 10) - 4.5) * 0.235;
            const y = 0.06 + DISC * (2 - Math.floor(i / 10)) + (DISC - 0.14) / 2;
            const lit = Math.min(1, Math.max(0, busy - i)); // 0..1 as this connection is taken
            return (
              <React.Fragment key={i}>
                <Lit p={[Math.sin(a) * (DB_R + 0.02), y, Math.cos(a) * (DB_R + 0.02)]} s={[0.17, 0.3, 0.06]} rot={[0, a, 0]} color="#59626f" glow={0.2} />
                {lit > 0 ? <Lit p={[Math.sin(a) * (DB_R + 0.035), y, Math.cos(a) * (DB_R + 0.035)]} s={[0.17 * (0.6 + 0.4 * lit), 0.3 * (0.6 + 0.4 * lit), 0.07]} rot={[0, a, 0]} color={RED} glow={0.95} opacity={lit} /> : null}
              </React.Fragment>
            );
          })}
        </group>

        {/* requests */}
        {reqs.map((r, i) => {
          const t = frame - r.at;
          const legs = r.to === "db" ? 2 : 1;
          if (t < 0 || t > legs * LEG + 8) return null;
          const at = (u: number): V3 => (u <= LEG ? mix(A, B, sine(Math.max(0, u) / LEG)) : r.to === "db" ? mix(B, D, sine(Math.min(1, (u - LEG) / LEG))) : B);
          const out = interpolate(t, [legs * LEG, legs * LEG + 8], [1, 0], clamp) * Math.min(1, t / 3);
          const color = r.fail ? RED : FG;
          return (
            <React.Fragment key={i}>
              {[4, 2].map((lag, j) => (
                <mesh key={lag} position={at(t - lag)}>
                  <sphereGeometry args={[0.07 + j * 0.02, 12, 10]} />
                  <meshBasicMaterial color={color} transparent opacity={(0.18 + j * 0.14) * out} depthWrite={false} />
                </mesh>
              ))}
              <mesh position={at(t)}>
                <sphereGeometry args={[0.125, 20, 14]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} transparent opacity={out} />
              </mesh>
              <mesh position={at(t)}>
                <sphereGeometry args={[0.26, 16, 12]} />
                <meshBasicMaterial color={color} transparent opacity={0.16 * out} depthWrite={false} blending={THREE.AdditiveBlending} />
              </mesh>
            </React.Fragment>
          );
        })}
      </ThreeCanvas>

      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(ellipse ${1100 * k}px ${640 * k}px at ${cx}px ${cy - 150 * k}px, transparent 55%, ${BG} 100%)` }} />
      {/* what is read: flat, placed with the same projection */}
      {phone === "menu"
        ? PRICES.map((price, i) => {
            const at = project(...onPhone(0.04, ROW_Y(i) + 0.16, 0.2));
            const edited = i === 0 && newPrice;
            return (
              <div key={price} style={{ position: "absolute", left: at.x, top: at.y, fontFamily: MONO, fontWeight: 800, fontSize: (i === 0 ? 27 : 24) * k, color: i === 0 ? (edited ? GREEN : FG) : LIGHT }}>
                {edited ? NEW_PRICE : price}
              </div>
            );
          })
        : null}
      <div style={{ position: "absolute", left: cacheTag.x - 150, top: cacheTag.y - 54 * k, width: 300, display: "flex", justifyContent: "center" }}>
        <div style={tag(empty ? RED : EDGE_C, k)}>
          <Logo src="tech/redis.svg" size={34 * k} color={empty ? RED : LIGHT} />
          <span style={{ color: empty ? RED : FG }}>cache</span>
        </div>
      </div>
      {showDbTag ? (
        <div style={{ position: "absolute", left: dbTag.x + (DB_R + 0.12) * zoom - 400, top: dbTag.y - 54 * k, width: 400, display: "flex", justifyContent: "flex-end" }}>
          <div style={tag(dbBad ? RED : EDGE_C, k)}>
            <Logo src="tech/postgresql-mono.svg" size={34 * k} color={dbBad ? RED : LIGHT} />
            <span style={{ color: dbBad ? RED : FG }}>database</span>
            <span style={{ fontSize: 28 * k, color: count >= SLOTS ? RED : LIGHT }}>
              {count}/{SLOTS}
            </span>
          </div>
        </div>
      ) : null}
    </>
  );
};

/** The 3D cover: the stage held at the failure, lower in the frame (the cover's words sit above it). */
export const Cover3D: React.FC = () => <Stage3 phone="failed" cache="empty" busy={SLOTS} dbBad cx={536} cy={1240} zoom={74} dbTag={false} />;
