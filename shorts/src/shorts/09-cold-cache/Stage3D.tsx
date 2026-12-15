// 3D stage of v1 (2026-12-13), kept for the 3D cover only; the Short itself uses the drawn stage in Short1.tsx (v2).
// Week 8 Short "Who pays the refill": one price edit deletes the cached menu; at 200 requests a second
// and a build of a third of a second, dozens find no menu and each builds it (41 rebuilds), all 20 database connections
// are busy and about 700 menu loads fail. The fix: the edit builds the new menu and writes it over the old one.
// Numbers from data.json (09-cold-cache/video_data.py). One stage for the whole Short, in the style of week 7: the cache
// (a glass box holding the menu) on the left, the database with its 20 connection slots on the right, requests as
// figures. Only the band above the stage changes. No camera motion. Everything read sits inside SAFE.
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { FG, GREEN, LIGHT, RED } from "../../theme";
import { Canvas } from "../03-uuid-keys/Short1";
import { CAM, Db3, LOOK, T, clamp, sine, useProject } from "../08-table-bloat/Short2";


// ---- the stage ---------------------------------------------------------------------------------------------------------

const CX = -1.75; // the cache
const CW = 2.2;
const CH = 2.0;
const CD = 1.3;
const DX = 1.75; // the database
const DR = 0.95;
const DSEG = 0.56;
const DTOP = 3 * DSEG + 0.16;

type Walker = { at: number; fail?: boolean }; // a request walking from the front to the database

type StageProps = {
  menu: number; // 0..1 the menu card in the cache (0 = the cache is empty)
  menuNew?: number; // -1 none; 0..1 a new menu rising from the database into the cache
  fresh?: boolean; // the card in the cache is the new menu (green edge)
  busy: number; // connection slots busy, 0..20
  walkers?: Walker[];
  dbGlow?: number;
};

const Person: React.FC<{ x: number; z: number; color: string; opacity: number }> = ({ x, z, color, opacity }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0.32, 0]}>
      <cylinderGeometry args={[0.12, 0.15, 0.5, 20]} />
      <meshStandardMaterial color="#2a2f36" emissive={color} emissiveIntensity={0.55} transparent opacity={opacity} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.72, 0]}>
      <sphereGeometry args={[0.15, 20, 16]} />
      <meshStandardMaterial color="#2a2f36" emissive={color} emissiveIntensity={0.55} transparent opacity={opacity} roughness={0.5} />
    </mesh>
  </group>
);

export const DB_SLOTS = 20;
const WALK = 40; // frames from the front to the database (1.3 s, sine eased)
const START: [number, number] = [-0.2, 4.2];
const END: [number, number] = [DX - 0.95, 1.3];

export const Stage: React.FC<StageProps> = ({ menu, menuNew = -1, fresh, busy, walkers = [], dbGlow = 0 }) => {
  const frame = useCurrentFrame();
  const project = useProject();
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(CW, CH, CD)), []);
  const cacheFoot = project(CX, 0, CD / 2);
  const dbFoot = project(DX, 0, DR);
  const cardY = CH / 2;
  const riseY = menuNew >= 0 ? interpolate(sine(menuNew), [0, 1], [DTOP + 0.6, cardY]) : 0;
  const riseX = menuNew >= 0 ? interpolate(sine(menuNew), [0, 1], [DX, CX]) : 0;
  const slots = Array.from({ length: 20 }, (_, i) => ({ x: DX - 0.6 + (i % 5) * 0.3, z: -0.45 + Math.floor(i / 5) * 0.3, on: i < busy }));
  const cardLabel = project(CX, cardY + 0.1, 0.1);
  return (
    <>
      <Canvas pos={CAM} look={LOOK}>
        <pointLight position={[0, 6, 6]} intensity={18} distance={18} color="#ffffff" />
        {/* the cache: a glass box */}
        <group position={[CX, 0, 0]}>
          <mesh position={[0, CH / 2, 0]}>
            <boxGeometry args={[CW, CH, CD]} />
            <meshStandardMaterial color="#2a3038" transparent opacity={0.22} depthWrite={false} roughness={0.2} metalness={0.1} />
          </mesh>
          <lineSegments geometry={boxEdges} position={[0, CH / 2, 0]}>
            <lineBasicMaterial color={menu < 0.5 && menuNew < 0 ? RED : LIGHT} />
          </lineSegments>
          {menu > 0.01 ? (
            <mesh position={[0, cardY - (1 - menu) * 0.5, 0]}>
              <boxGeometry args={[1.65, 1.35, 0.1]} />
              <meshStandardMaterial color="#d9d4ca" emissive={fresh ? GREEN : FG} emissiveIntensity={fresh ? 0.35 : 0.12} transparent={menu < 1} opacity={menu} roughness={0.6} />
            </mesh>
          ) : null}
        </group>
        {/* a new menu built by the database, rising into the cache */}
        {menuNew >= 0 && menuNew < 1 ? (
          <mesh position={[riseX, riseY, 0]}>
            <boxGeometry args={[1.65, 1.35, 0.1]} />
            <meshStandardMaterial color="#d9d4ca" emissive={GREEN} emissiveIntensity={0.35} transparent opacity={Math.min(1, menuNew * 4)} roughness={0.6} />
          </mesh>
        ) : null}
        {/* the database and its 20 connection slots */}
        <Db3 x={DX} r={DR} seg={DSEG} glow={dbGlow > 0 ? RED : LIGHT} glowAmount={0.1 + 0.25 * dbGlow} />
        {slots.map((s, i) => (
          <mesh key={i} position={[s.x, DTOP + 0.1, s.z]}>
            <boxGeometry args={[0.21, 0.16, 0.21]} />
            <meshStandardMaterial color={s.on ? "#7a2c30" : "#4a515b"} emissive={s.on ? RED : LIGHT} emissiveIntensity={s.on ? 0.6 : 0.08} roughness={0.5} />
          </mesh>
        ))}
        {/* requests walking to the database */}
        {walkers.map((w, i) => {
          const p = interpolate(frame, [w.at, w.at + WALK], [0, 1], clamp);
          if (frame < w.at - 2) return null;
          const q = sine(p);
          const out = interpolate(frame, [w.at + WALK + 6, w.at + WALK + 18], [1, 0], clamp);
          const x = START[0] + (END[0] - START[0]) * q + ((i % 3) - 1) * 0.35;
          const z = START[1] + (END[1] - START[1]) * q + ((i % 2) - 0.5) * 0.4;
          const color = w.fail && p >= 1 ? RED : LIGHT;
          return <Person key={i} x={x} z={z} color={color} opacity={Math.min(1, (frame - w.at + 2) / 8) * out} />;
        })}
      </Canvas>
      {/* names, always in the same place */}
      <div style={{ ...T.name, position: "absolute", left: cacheFoot.x - 200, top: cacheFoot.y + 22, width: 400, textAlign: "center", color: menu < 0.5 && menuNew < 0 ? RED : FG }}>
        {menu < 0.5 && menuNew < 0 ? "cache · empty" : "cache"}
      </div>
      <div style={{ ...T.name, position: "absolute", left: dbFoot.x - 200, top: dbFoot.y + 10, width: 400, textAlign: "center", color: dbGlow > 0.5 ? RED : FG }}>database</div>
      {menu > 0.5 ? <div style={{ ...T.note, position: "absolute", left: cardLabel.x - 100, top: cardLabel.y - 22, width: 200, textAlign: "center", color: "#2a2f36", fontWeight: 800, fontSize: 34, opacity: menu }}>menu</div> : null}
    </>
  );
};

