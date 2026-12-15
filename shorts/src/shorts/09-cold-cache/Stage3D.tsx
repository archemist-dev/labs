// 3D version of the Short's stage, for the 3D cover (CLAUDE.md: the 3D cover uses the video's own objects): the
// customer's phone showing the failed load, the empty cache, the database with all 20 connections busy.
// A still: the camera sits a little to the side so the slabs show their depth. Names stay flat HTML on top.
import React, { useMemo } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { RBox } from "../../long/07-saga/objects";
import { FG, LIGHT, MONO, RED } from "../../theme";
import { Canvas } from "../03-uuid-keys/Short1";
import { DB_SLOTS } from "./Short1";

const CAM: [number, number, number] = [3.4, 4.6, 19];
const LOOK: [number, number, number] = [0.1, 3.3, 0];
const PX = -1.95; // phone
const BX = 1.0; // cache and database
const CY = 2.75;
const DY = 0.85;

const useProject = () => {
  const { width, height } = useVideoConfig();
  return useMemo(() => {
    const cam = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    cam.position.set(...CAM);
    cam.lookAt(...LOOK);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    return (x: number, y: number, z: number) => {
      const v = new THREE.Vector3(x, y, z).project(cam);
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
    };
  }, [width, height]);
};

const Glow: React.FC<{ p: [number, number, number]; s: [number, number, number]; color: string; rot?: number; glow?: number }> = ({ p, s, color, rot = 0, glow = 0.7 }) => (
  <mesh position={p} rotation={[0, 0, rot]}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.5} />
  </mesh>
);

export const Cover3D: React.FC = () => {
  const project = useProject();
  const slot = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, 0.8, 0.06)), []);
  const cacheName = project(BX - 1.1, CY + 0.52, 0.3);
  const dbName = project(BX - 1.1, DY + 0.52, 0.3);
  return (
    <>
      <Canvas pos={CAM} look={LOOK}>
        <pointLight position={[2, 6, 8]} intensity={30} distance={24} color="#ffffff" />
        {/* the phone: bezel, screen, the red cross, two lines of an error message */}
        <RBox p={[PX, 1.75, 0]} s={[1.9, 3.5, 0.24]} r={0.2} color="#7a2c30" glow={0.5} />
        <RBox p={[PX, 1.75, 0.1]} s={[1.72, 3.32, 0.08]} r={0.14} color="#101215" glow={0.05} />
        <Glow p={[PX, 2.25, 0.18]} s={[1.0, 0.17, 0.08]} color={RED} rot={Math.PI / 4} />
        <Glow p={[PX, 2.25, 0.18]} s={[1.0, 0.17, 0.08]} color={RED} rot={-Math.PI / 4} />
        <Glow p={[PX, 1.3, 0.16]} s={[0.95, 0.09, 0.04]} color="#4a515b" glow={0.3} />
        <Glow p={[PX, 1.08, 0.16]} s={[0.62, 0.09, 0.04]} color="#4a515b" glow={0.3} />
        {/* the cache: a slab with an empty slot */}
        <RBox p={[BX, CY, 0]} s={[2.7, 1.55, 0.5]} r={0.1} color="#2a2f36" glow={0.12} />
        <lineSegments geometry={slot} position={[BX + 0.55, CY - 0.1, 0.28]}>
          <lineBasicMaterial color={RED} />
        </lineSegments>
        <Glow p={[BX, CY + 0.79, 0]} s={[2.7, 0.05, 0.5]} color={RED} glow={0.9} />
        {/* the database: a slab with 20 connection blocks, all busy */}
        <RBox p={[BX, DY, 0]} s={[2.7, 1.55, 0.5]} r={0.1} color="#2a2f36" glow={0.12} />
        <Glow p={[BX, DY + 0.79, 0]} s={[2.7, 0.05, 0.5]} color={RED} glow={0.9} />
        {Array.from({ length: DB_SLOTS }, (_, i) => (
          <Glow key={i} p={[BX - 1.08 + (i % 10) * 0.24, DY - 0.05 - Math.floor(i / 10) * 0.42, 0.3]} s={[0.17, 0.3, 0.12]} color={RED} glow={0.75} />
        ))}
        {/* wires */}
        <Glow p={[(PX + 0.95 + BX - 1.35) / 2, CY, 0]} s={[BX - 1.35 - PX - 0.95, 0.06, 0.06]} color={LIGHT} glow={0.3} />
        <Glow p={[BX, (CY + DY) / 2, 0]} s={[0.06, CY - DY - 1.55, 0.06]} color={RED} glow={0.8} />
      </Canvas>
      <div style={{ position: "absolute", left: cacheName.x, top: cacheName.y - 6, fontFamily: MONO, fontWeight: 800, fontSize: 30, color: RED, textShadow: "0 4px 18px #000" }}>cache · empty</div>
      <div style={{ position: "absolute", left: dbName.x, top: dbName.y - 6, fontFamily: MONO, fontWeight: 800, fontSize: 30, color: FG, textShadow: "0 4px 18px #000" }}>
        database <span style={{ color: RED }}>{DB_SLOTS}/{DB_SLOTS}</span>
      </div>
    </>
  );
};
