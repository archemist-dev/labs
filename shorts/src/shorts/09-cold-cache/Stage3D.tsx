// The Short's stage in 3D (visuals v4, 2026-12-15; Javlon asked for the 3D the flat v2/v3 stage had dropped): the
// customer's phone, the cache and the database as solid slabs, in the same place in every scene; states happen on
// them (dishes on the phone, a spinner, a red cross; a menu page in the cache or an empty slot; 20 connection blocks
// turning red; requests as glowing beads). The camera sits a little to the side and never moves. Everything that is
// read (prices, names, the count) is flat HTML placed with the same camera, so no text sits in perspective.
// The 3D cover is this stage held still (Cover3D).
import React, { useMemo } from "react";
import { interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RBox } from "../../long/07-saga/objects";
import { FG, GREEN, LIGHT, MONO, RED } from "../../theme";
import { Canvas } from "../03-uuid-keys/Short1";
import data from "./data.json";

const SLOTS = data.pool; // 20
const CAM: [number, number, number] = [3.4, 4.6, 19];
const PX = -1.95; // phone
const BX = 1.0; // cache and database
const CY = 2.75;
const DY = 0.85;
const PAGE: [number, number, number] = [BX + 0.55, CY - 0.1, 0.3];
const ROW_Y = (i: number) => 3.0 - i * 0.62;
const PRICES = ["£11.99", "£8.49", "£5.99", "£3.29", "£2.49"];
const BARS = [0.3, 0.22, 0.28, 0.16, 0.26];
export const NEW_PRICE = "£12.49";

export type PhoneState = "menu" | "loading" | "failed";
export type CacheState = "full" | "empty" | "fresh";
export type Req = { at: number; to: "cache" | "db"; fail?: boolean };
export const LEG = 15; // frames per leg of a request's path

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const mix = (a: number[], b: number[], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const useProject = (look: [number, number, number]) => {
  const { width, height } = useVideoConfig();
  return useMemo(() => {
    const cam = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    cam.position.set(...CAM);
    cam.lookAt(...look);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    return (x: number, y: number, z: number) => {
      const v = new THREE.Vector3(x, y, z).project(cam);
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
    };
  }, [width, height, look[0], look[1], look[2]]);
};

const Glow: React.FC<{ p: [number, number, number]; s: [number, number, number]; color: string; rot?: number; glow?: number; opacity?: number }> = ({ p, s, color, rot = 0, glow = 0.7, opacity = 1 }) => (
  <mesh position={p} rotation={[0, 0, rot]}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.5} transparent={opacity < 1} opacity={opacity} />
  </mesh>
);

/** A menu page: a small slab with dish lines. */
const Page: React.FC<{ p: [number, number, number]; color: string; scale?: number; opacity?: number }> = ({ p, color, scale = 1, opacity = 1 }) => (
  <group position={p} scale={[scale, scale, scale]}>
    <Glow p={[0, 0, 0]} s={[0.8, 1.02, 0.08]} color={color === GREEN ? "#1f5a3c" : "#3d444e"} glow={0.35} opacity={opacity} />
    {[0.3, 0.1, -0.1, -0.3].map((y, i) => (
      <Glow key={y} p={[-0.02 - (i % 2) * 0.06, y, 0.06]} s={[0.5 - (i % 2) * 0.12, 0.07, 0.02]} color={color} glow={0.8} opacity={opacity} />
    ))}
  </group>
);

const Logo: React.FC<{ src: string; size: number; color: string }> = ({ src, size, color }) => (
  <div style={{ width: size, height: size, flexShrink: 0, background: color, WebkitMaskImage: `url(${staticFile(src)})`, WebkitMaskSize: "contain", WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center" }} />
);

export type Stage3Props = {
  phone: PhoneState;
  newPrice?: boolean;
  cache: CacheState;
  swap?: number; // 0..1 the new page settling in the cache
  incoming?: { p: number; from: "db" | "edit" }; // a new page on its way into the cache
  busy: number;
  dbBad?: boolean;
  reqs?: Req[];
  lookY?: number; // where the camera looks: sets how high the stage sits in the frame
};

export const Stage3: React.FC<Stage3Props> = ({ phone, newPrice, cache, swap = 1, incoming, busy, dbBad, reqs = [], lookY = 2.1 }) => {
  const frame = useCurrentFrame();
  const look: [number, number, number] = [0.1, lookY, 0];
  const project = useProject(look);
  const slot = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, 1.1, 0.06)), []);
  const empty = cache === "empty";
  const failed = phone === "failed";
  const cacheName = project(BX - 1.2, CY + 0.58, 0.3);
  const dbName = project(BX - 1.2, DY + 0.58, 0.3);
  const dbCount = project(BX + 0.62, DY + 0.58, 0.3);
  const A = [PX + 0.95, CY, 0.3];
  const B = [BX - 1.35, CY, 0.3];
  const M = [BX - 1.5, DY + 0.75, 0.4]; // down the outside edge, clear of the "database" label
  const D = [BX - 1.08, DY - 0.08, 0.5]; // the first connection block
  const from = incoming ? (incoming.from === "db" ? [BX, DY + 0.9, 0.6] : [BX + 0.9, CY + 1.9, 0.9]) : PAGE;
  return (
    <>
      <Canvas pos={CAM} look={look}>
        <pointLight position={[2, 6, 8]} intensity={30} distance={24} color="#ffffff" />
        {/* the phone */}
        <RBox p={[PX, 1.75, 0]} s={[1.9, 3.5, 0.24]} r={0.2} color={failed ? "#7a2c30" : "#5c6370"} glow={failed ? 0.5 : 0.18} />
        <RBox p={[PX, 1.75, 0.1]} s={[1.72, 3.32, 0.08]} r={0.14} color="#101215" glow={0.05} />
        {phone !== "failed"
          ? PRICES.map((_, i) => (
              <React.Fragment key={i}>
                <RBox p={[PX, ROW_Y(i), 0.16]} s={[1.5, 0.5, 0.06]} r={0.08} color={i === 0 && phone === "menu" ? "#3d444e" : "#22262c"} glow={0.1} opacity={phone === "loading" ? 0.45 : 1} />
                {phone === "menu" ? (
                  <>
                    <mesh position={[PX - 0.5, ROW_Y(i), 0.21]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.15, 0.15, 0.04, 28]} />
                      <meshStandardMaterial color={i === 0 ? LIGHT : "#4a515b"} emissive={i === 0 ? LIGHT : "#4a515b"} emissiveIntensity={0.35} roughness={0.5} />
                    </mesh>
                    <Glow p={[PX - 0.3 + BARS[i] / 2, ROW_Y(i), 0.2]} s={[BARS[i], 0.07, 0.03]} color={i === 0 ? LIGHT : "#4a515b"} glow={0.35} />
                  </>
                ) : null}
              </React.Fragment>
            ))
          : null}
        {phone === "loading" ? (
          <>
            <mesh position={[PX, 1.75, 0.26]}>
              <torusGeometry args={[0.36, 0.06, 12, 48]} />
              <meshStandardMaterial color="#3a3f47" emissive="#3a3f47" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[PX, 1.75, 0.27]} rotation={[0, 0, -frame * 0.1]}>
              <torusGeometry args={[0.36, 0.065, 12, 24, Math.PI * 0.6]} />
              <meshStandardMaterial color={FG} emissive={FG} emissiveIntensity={0.8} />
            </mesh>
          </>
        ) : null}
        {failed ? (
          <>
            <Glow p={[PX, 2.25, 0.18]} s={[1.0, 0.17, 0.08]} color={RED} rot={Math.PI / 4} />
            <Glow p={[PX, 2.25, 0.18]} s={[1.0, 0.17, 0.08]} color={RED} rot={-Math.PI / 4} />
            <Glow p={[PX, 1.3, 0.16]} s={[0.95, 0.09, 0.04]} color="#4a515b" glow={0.3} />
            <Glow p={[PX, 1.08, 0.16]} s={[0.62, 0.09, 0.04]} color="#4a515b" glow={0.3} />
          </>
        ) : null}
        {/* the cache */}
        <RBox p={[BX, CY, 0]} s={[2.7, 1.55, 0.5]} r={0.1} color="#2a2f36" glow={0.12} />
        {empty ? (
          <>
            <Glow p={[BX, CY + 0.79, 0]} s={[2.7, 0.05, 0.5]} color={RED} glow={0.9} />
            <lineSegments geometry={slot} position={PAGE}>
              <lineBasicMaterial color={RED} />
            </lineSegments>
            <Glow p={PAGE} s={[0.95, 1.1, 0.04]} color={RED} glow={0.6} opacity={0.16} />
          </>
        ) : (
          <Page p={PAGE} color={cache === "fresh" ? GREEN : LIGHT} scale={0.85 + 0.15 * swap} />
        )}
        {incoming && incoming.p > 0 && incoming.p < 1 ? <Page p={mix(from, PAGE, sine(incoming.p))} color={GREEN} opacity={Math.min(1, incoming.p * 4)} /> : null}
        {/* the database and its 20 connections */}
        <RBox p={[BX, DY, 0]} s={[2.7, 1.55, 0.5]} r={0.1} color="#2a2f36" glow={0.12} />
        {dbBad ? <Glow p={[BX, DY + 0.79, 0]} s={[2.7, 0.05, 0.5]} color={RED} glow={0.9} /> : null}
        {Array.from({ length: SLOTS }, (_, i) => (
          <Glow key={i} p={[BX - 1.08 + (i % 10) * 0.24, DY - 0.08 - Math.floor(i / 10) * 0.42, 0.3]} s={[0.17, 0.3, 0.12]} color={i < busy ? RED : "#3a3f47"} glow={i < busy ? 0.75 : 0.15} />
        ))}
        {/* wires */}
        <Glow p={[(A[0] + B[0]) / 2, CY, 0]} s={[B[0] - A[0], 0.06, 0.06]} color={LIGHT} glow={0.3} />
        <Glow p={[BX, (CY + DY) / 2, 0]} s={[0.06, CY - DY - 1.55, 0.06]} color={empty ? RED : LIGHT} glow={empty ? 0.8 : 0.3} />
        {/* requests */}
        {reqs.map((r, i) => {
          const t = frame - r.at;
          const legs = r.to === "db" ? 2 : 1;
          if (t < 0 || t > legs * LEG + 8) return null;
          const pos = t <= LEG ? mix(A, B, sine(t / LEG)) : r.to === "db" ? (t - LEG < LEG / 2 ? mix(B, M, (t - LEG) / (LEG / 2)) : mix(M, D, sine(Math.min(1, (t - LEG * 1.5) / (LEG / 2))))) : (B as [number, number, number]);
          const out = interpolate(t, [legs * LEG, legs * LEG + 8], [1, 0], clamp);
          const color = r.fail ? RED : FG;
          return (
            <mesh key={i} position={pos}>
              <sphereGeometry args={[0.085, 16, 12]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} transparent opacity={Math.min(1, t / 3) * out} />
            </mesh>
          );
        })}
      </Canvas>
      {/* what is read: flat, placed with the same camera */}
      {phone === "menu"
        ? PRICES.map((price, i) => {
            const at = project(PX + 0.08, ROW_Y(i) + 0.13, 0.2);
            const edited = i === 0 && newPrice;
            return (
              <div key={price} style={{ position: "absolute", left: at.x, top: at.y, fontFamily: MONO, fontWeight: 800, fontSize: i === 0 ? 26 : 24, color: i === 0 ? (edited ? GREEN : FG) : LIGHT }}>
                {edited ? NEW_PRICE : price}
              </div>
            );
          })
        : null}
      <div style={{ position: "absolute", left: cacheName.x, top: cacheName.y, display: "flex", alignItems: "center", gap: 12, fontFamily: MONO, fontWeight: 800, fontSize: 34, color: empty ? RED : FG, textShadow: "0 4px 18px #000" }}>
        <Logo src="tech/redis.svg" size={36} color={empty ? RED : LIGHT} />
        cache
      </div>
      <div style={{ position: "absolute", left: dbName.x, top: dbName.y, display: "flex", alignItems: "center", gap: 12, fontFamily: MONO, fontWeight: 800, fontSize: 34, color: dbBad ? RED : FG, textShadow: "0 4px 18px #000" }}>
        <Logo src="tech/postgresql-mono.svg" size={36} color={dbBad ? RED : LIGHT} />
        database
      </div>
      <div style={{ position: "absolute", left: dbCount.x, top: dbCount.y + 4, fontFamily: MONO, fontWeight: 800, fontSize: 30, color: busy >= SLOTS ? RED : LIGHT, textShadow: "0 4px 18px #000" }}>
        {busy}/{SLOTS}
      </div>
    </>
  );
};

/** The 3D cover: the stage held at the failure. */
export const Cover3D: React.FC = () => <Stage3 phone="failed" cache="empty" busy={SLOTS} dbBad lookY={3.3} />;
