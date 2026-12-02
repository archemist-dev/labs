// One stage for the week 6 Shorts made after the Saga long video ("You can't retry a no", "The saga that forgot"):
// the two systems of the long video stand in the same place in every scene. Left, the payment provider: a box in another
// cloud with its transactions database (the charge is a green row). Right, the order service: an in-house box with the
// orders database (an order is a new row; a missing one is an empty red place). Between them the request, labelled
// POST /orders. Only the band above the stage changes per scene. Objects: long/07-saga/objects.tsx.
import React, { useMemo } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { Cable3D, CloudMark, type Lamp, Provider3D, Service3D } from "../../long/07-saga/objects";
import { FG, GREEN, LIGHT, MONO, RED } from "../../theme";
import { Canvas } from "../03-uuid-keys/Short1";
import { T } from "../08-table-bloat/Short2";

// Shifted right by 0.5 so the stage sits left of the action column (SAFE.lowRight) below y 900.
export const CAM: [number, number, number] = [0.5, 5.2, 23];
export const LOOK: [number, number, number] = [0.5, 1.9, 0];
export const PX = -2.2; // payment provider
export const SX = 2.2; // order service
export const SC = 0.92;
const HALF = 1.25 * SC;
const CABLE_Y = 0.8;

export const useProject = () => {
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

export type StageProps = {
  paid?: boolean; // the charge is a green row in the provider's database
  card?: number; // 0..1: the bank card flies in; undefined = no card
  rows?: number[]; // order rows on the orders database, each 0..1 as it lands; the second is a duplicate (red)
  ghost?: boolean; // the empty red place of the order that was never made
  svc?: Lamp; // the order service's frame
  line?: "plain" | "bad" | "ok" | "none";
  broken?: boolean;
  bead?: number; // 0..1: the request travelling to the order service
  reply?: number; // 0..1: the answer travelling back
  replyBad?: boolean;
  label?: string; // the request's label
  children?: React.ReactNode; // extra 3D
};

export const Stage: React.FC<StageProps> = ({ paid, card, rows = [], ghost, svc = "idle", line = "plain", broken, bead, reply, replyBad, label = "POST /orders", children }) => {
  const project = useProject();
  const pFoot = project(PX, 0, 0.75 * SC);
  const sFoot = project(SX, 0, 0.75 * SC);
  const corner = project(PX - HALF, 2.8 * SC, -0.5 * SC);
  const mid = project(0, CABLE_Y, 0.3);
  const x1 = PX + HALF + 0.06;
  const x2 = SX - HALF - 0.06;
  const tone = line === "bad" || broken ? RED : line === "ok" ? GREEN : LIGHT;
  return (
    <>
      <Canvas pos={CAM} look={LOOK}>
        <pointLight position={[0, 7, 7]} intensity={22} distance={22} color="#ffffff" />
        <Provider3D x={PX} scale={SC} paid={paid} card={card ?? 1} showCard={card !== undefined} />
        <Service3D x={SX} scale={SC} state={svc} tickets={rows} ghost={ghost} />
        {line !== "none" ? <Cable3D x1={x1} x2={x2} y={CABLE_Y} z={0.3} broken={broken} bead={broken ? undefined : bead} color={tone} /> : null}
        {reply !== undefined && reply > 0 && reply < 1 ? (
          <mesh position={[x2 - (x2 - x1) * reply, CABLE_Y, 0.3]}>
            <sphereGeometry args={[0.2, 24, 16]} />
            <meshStandardMaterial color={replyBad ? RED : GREEN} emissive={replyBad ? RED : GREEN} emissiveIntensity={0.9} />
          </mesh>
        ) : null}
        {children}
      </Canvas>
      <div style={{ position: "absolute", left: Math.max(84, corner.x - 14), top: corner.y - 46 }}>
        <CloudMark size={108} color={paid ? GREEN : LIGHT} />
      </div>
      <div style={{ ...T.name, position: "absolute", left: Math.max(84, pFoot.x - 180), top: pFoot.y + 26, width: 460, textAlign: "left" }}>payment provider</div>
      <div style={{ ...T.name, position: "absolute", left: sFoot.x - 230, top: sFoot.y + 26, width: 460, textAlign: "center", color: svc === "bad" ? RED : svc === "ok" ? GREEN : FG }}>order service</div>
      {line !== "none" && label ? (
        <div style={{ position: "absolute", left: mid.x - 200, width: 400, top: mid.y - 74, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 28, color: tone, textShadow: "0 4px 18px #000", whiteSpace: "nowrap" }}>{label}</div>
      ) : null}
    </>
  );
};
