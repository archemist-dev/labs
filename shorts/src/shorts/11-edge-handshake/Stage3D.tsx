// The Short's one stage: a dotted globe facing the route, the server's rack standing at Frankfurt, the user's phone at
// Sydney, and (from the fix on) an edge rack next to the phone. Everything stands in the same place in every scene; only
// the trips between them change. Orthographic camera that never moves, 100 px per world unit, so a point given in
// screen pixels is a point on the stage and the flat labels need no projection.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import land from "../../lib/land.json";
import { RBox } from "../../long/07-saga/objects";
import { BG, FG, GREEN, LIGHT, MONO, RED } from "../../theme";
import { ll } from "../04-response-time/Globe";
import { sine } from "../08-table-bloat/Short2";

const W = 1080;
const H = 1920;
type P2 = [number, number]; // screen px
type V3 = [number, number, number];
const at = ([x, y]: P2, z = 0): V3 => [(x - W / 2) / 100, (H / 2 - y) / 100, z];

// where things stand (px). The pins are the real places on the globe; the objects stand on pads at them.
const GLOBE: P2 = [490, 1000];
const R = 3.3;
const FACE: P2 = [5, 80]; // the lat, lon that faces the viewer
export const RACK: P2 = [235, 815]; // foot of the server's rack, Frankfurt
export const EDGE: P2 = [560, 1222]; // foot of the edge rack
export const PHONE: P2 = [800, 1222]; // foot of the phone, Sydney
const Z = 6; // the objects stand in front of the globe
const TIP: V3 = [0.42, -0.5, 0]; // seen a little from above and from the side

const STEEL = "#aab1bc";

// ---- paths ----------------------------------------------------------------------------------------------------------------
export type From = "phone" | "edge";
/** The long trips bow apart, so three of them read as three. lane 0..2 */
const lanePath = (from: From, lane: number) => {
  const a: P2 = from === "phone" ? [812 - lane * 4, 1000 - lane * 6] : [572 + lane * 14, 1066];
  const b: P2 = [318, 790 - lane * 42];
  const c: P2 = from === "phone" ? [[540, 860], [600, 730], [680, 610]][lane] as P2 : [[440, 850], [540, 770], [640, 680]][lane] as P2;
  return new THREE.QuadraticBezierCurve3(new THREE.Vector3(...at(a, Z + 1)), new THREE.Vector3(...at(c, Z + 1)), new THREE.Vector3(...at(b, Z + 1)));
};
const shortPath = () => new THREE.QuadraticBezierCurve3(new THREE.Vector3(...at([748, 1130], Z + 1)), new THREE.Vector3(...at([690, 1085], Z + 1)), new THREE.Vector3(...at([632, 1130], Z + 1)));

export type Line = { from: From; lane: number; color: string; draw?: number; opacity?: number; thick?: number };
export type Bead = { path: From | "short"; lane?: number; u: number; color?: string };

const Tube: React.FC<Line> = ({ from, lane, color, draw = 1, opacity = 1, thick = 1 }) => {
  const [core, glow] = useMemo(() => {
    const p = lanePath(from, lane);
    return [new THREE.TubeGeometry(p, 90, 0.032 * thick, 8, false), new THREE.TubeGeometry(p, 90, 0.1 * thick, 8, false)];
  }, [from, lane, thick]);
  const n = Math.floor((core.index!.count / 3) * draw) * 3;
  useLayoutEffect(() => {
    core.setDrawRange(0, n);
    glow.setDrawRange(0, n);
  }, [core, glow, n]);
  if (opacity <= 0 || draw <= 0) return null;
  return (
    <>
      <mesh geometry={glow}>
        <meshBasicMaterial color={color} transparent opacity={0.16 * opacity} depthWrite={false} />
      </mesh>
      <mesh geometry={core}>
        <meshBasicMaterial color={color} transparent opacity={opacity} />
      </mesh>
    </>
  );
};

const Ball: React.FC<Bead> = ({ path, lane = 0, u, color = FG }) => {
  const curve = useMemo(() => (path === "short" ? shortPath() : lanePath(path, lane)), [path, lane]);
  const p = curve.getPoint(Math.min(1, Math.max(0, u)));
  return (
    <group position={[p.x, p.y, p.z + 0.3]}>
      <mesh>
        <sphereGeometry args={[0.12, 20, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
};
/** There and back: 0 -> 1 -> 0 while p runs 0 -> 1. */
export const roundTrip = (p: number) => (p < 0.5 ? sine(p * 2) : sine(2 - p * 2));

// ---- objects --------------------------------------------------------------------------------------------------------------
const Pad: React.FC<{ r: number; rim: string; glow: number }> = ({ r, rim, glow }) => (
  <>
    {[1.18, 1.4, 1.7].map((k, i) => (
      <mesh key={k} position={[0, -0.09 - i * 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * k, 56]} />
        <meshBasicMaterial color={rim} transparent opacity={[0.14, 0.08, 0.04][i] * glow} depthWrite={false} />
      </mesh>
    ))}
    <mesh position={[0, -0.04, 0]}>
      <cylinderGeometry args={[r, r + 0.03, 0.1, 56]} />
      <meshStandardMaterial color="#2b3038" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r - 0.02, 0.022, 8, 64]} />
      <meshStandardMaterial color={rim} emissive={rim} emissiveIntensity={0.4 + 0.5 * glow} />
    </mesh>
  </>
);

/** A server rack: a cabinet with drawers, vents and status lights. */
const Rack: React.FC<{ foot: P2; units: number; w: number; rim: string; glow?: number; rise?: number }> = ({ foot, units, w, rim, glow = 0.6, rise = 1 }) => {
  const frame = useCurrentFrame();
  const u = 0.36;
  const h = units * u + 0.16;
  if (rise <= 0) return null;
  return (
    <group position={at(foot, Z)} rotation={TIP} scale={[rise, rise, rise]}>
      <Pad r={w * 0.86} rim={rim} glow={glow} />
      <RBox p={[0, h / 2, 0]} s={[w, h, w * 0.85]} r={0.06} color="#39414d" glow={0.12} rough={0.4} />
      {Array.from({ length: units }, (_, i) => {
        const y = 0.08 + u * (i + 0.5);
        const lit = Math.floor(frame / 24 + i * 1.7) % 4 !== 0; // slow status lights
        return (
          <React.Fragment key={i}>
            <RBox p={[0, y, w * 0.43]} s={[w - 0.12, u - 0.06, 0.06]} r={0.03} color="#1a1d22" glow={0.05} />
            {[0, 1, 2].map((k) => (
              <mesh key={k} position={[-w * 0.3 + k * 0.12, y, w * 0.43 + 0.04]}>
                <boxGeometry args={[0.05, 0.17, 0.01]} />
                <meshBasicMaterial color="#59626f" />
              </mesh>
            ))}
            <mesh position={[w * 0.32, y, w * 0.43 + 0.05]}>
              <sphereGeometry args={[0.045, 12, 10]} />
              <meshBasicMaterial color={lit ? rim : "#4a515b"} />
            </mesh>
          </React.Fragment>
        );
      })}
    </group>
  );
};

/** The user's phone: a spinner while it waits, the loaded page and a check when the answer is there. */
const Phone: React.FC<{ state: "waiting" | "done" }> = ({ state }) => {
  const frame = useCurrentFrame();
  const done = state === "done";
  const w = 1.12;
  const h = 2.1;
  const front = 0.1;
  return (
    <group position={at(PHONE, Z)} rotation={[0.2, -0.36, 0]}>
      <group rotation={[0.22, 0, 0]}>
        <Pad r={0.74} rim={done ? GREEN : LIGHT} glow={0.6} />
      </group>
      <RBox p={[0, h / 2 + 0.05, 0]} s={[w, h, 0.16]} r={0.14} color={STEEL} glow={0.15} rough={0.35} />
      <RBox p={[0, h / 2 + 0.05, 0.05]} s={[w - 0.12, h - 0.12, 0.1]} r={0.1} color="#0f1114" glow={0.04} />
      <mesh position={[0, h - 0.1, front + 0.02]}>
        <boxGeometry args={[0.26, 0.05, 0.01]} />
        <meshBasicMaterial color="#3a3f47" />
      </mesh>
      {done ? (
        <>
          {[[-0.13, 1.34, -Math.PI / 4, 0.26], [0.1, 1.42, Math.PI / 4, 0.5]].map(([x, y, r, len], i) => (
            <mesh key={i} position={[x, y, front + 0.03]} rotation={[0, 0, r]}>
              <boxGeometry args={[len, 0.1, 0.03]} />
              <meshBasicMaterial color={GREEN} />
            </mesh>
          ))}
          {[0.78, 0.58, 0.38].map((y, i) => (
            <mesh key={y} position={[-0.05 * i, y, front + 0.02]}>
              <boxGeometry args={[0.7 - i * 0.1, 0.08, 0.01]} />
              <meshBasicMaterial color="#6b727d" />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh position={[0, 1.15, front + 0.02]}>
            <torusGeometry args={[0.27, 0.045, 10, 48]} />
            <meshBasicMaterial color="#343a44" />
          </mesh>
          <mesh position={[0, 1.15, front + 0.03]} rotation={[0, 0, -frame * 0.1]}>
            <torusGeometry args={[0.27, 0.05, 10, 24, Math.PI * 0.6]} />
            <meshBasicMaterial color={FG} />
          </mesh>
        </>
      )}
    </group>
  );
};

const Globe: React.FC = () => {
  const dots = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0085, 8), new THREE.MeshBasicMaterial({ color: "#59616c", side: THREE.DoubleSide }), land.length);
    const o = new THREE.Object3D();
    (land as number[][]).forEach(([lat, lon], i) => {
      const p = ll(lat, lon, 1.002);
      o.position.copy(p);
      o.lookAt(p.clone().multiplyScalar(2));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, []);
  const rad = Math.PI / 180;
  return (
    <group position={at(GLOBE)} scale={[R, R, R]}>
      <mesh scale={[1.045, 1.045, 1.045]}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#6f8fb3" transparent opacity={0.09} side={THREE.BackSide} />
      </mesh>
      <group rotation={new THREE.Euler(FACE[0] * rad, -FACE[1] * rad, 0, "XYZ")}>
        <mesh>
          <sphereGeometry args={[1, 96, 96]} />
          <meshStandardMaterial color="#23272e" roughness={0.9} />
        </mesh>
        <primitive object={dots} />
      </group>
    </group>
  );
};

const Cam: React.FC = () => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(0, 0, 50);
    camera.lookAt(0, 0, 0);
    camera.zoom = 100;
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
};

/** A name tag: a small dark chip, centred on x. */
const Tag: React.FC<{ x: number; y: number; text: string; icon?: string; opacity?: number }> = ({ x, y, text, icon, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x - 200, top: y, width: 400, display: "flex", justifyContent: "center", opacity }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "5px 14px", borderRadius: 14, border: "3px solid #3a3f47", background: "rgba(20,22,26,0.9)", fontFamily: MONO, fontWeight: 800, fontSize: 32, color: FG }}>
      {icon ? <Img src={staticFile(icon)} style={{ width: 36, height: 36, borderRadius: 7 }} /> : null}
      {text}
    </div>
  </div>
);

export type StageProps = {
  phone: "waiting" | "done";
  edge?: number; // 0..1 the edge rack rising
  edgeBad?: boolean;
  icon?: number; // 0..1 the CloudFront mark on the edge's tag
  lines?: Line[];
  beads?: Bead[];
  serverLit?: boolean;
};

export const Stage: React.FC<StageProps> = ({ phone, edge = 0, edgeBad, icon = 0, lines = [], beads = [], serverLit }) => (
  <>
    <ThreeCanvas width={W} height={H} style={{ position: "absolute", inset: 0 }} orthographic camera={{ zoom: 100, near: 0.1, far: 200, position: [0, 0, 50] }}>
      <Cam />
      <ambientLight intensity={0.95} />
      <directionalLight position={[-4, 8, 10]} intensity={2.0} />
      <directionalLight position={[8, 2, 6]} intensity={0.8} color="#9db8ff" />
      <Globe />
      {lines.map((l, i) => (
        <Tube key={i} {...l} />
      ))}
      <Rack foot={RACK} units={5} w={1.25} rim={serverLit ? GREEN : LIGHT} glow={serverLit ? 1 : 0.6} />
      <Rack foot={EDGE} units={4} w={1.05} rim={edgeBad ? RED : GREEN} rise={edge} />
      <Phone state={phone} />
      {beads.map((b, i) => (b.u < 0 || b.u > 1 ? null : <Ball key={i} {...b} />))}
    </ThreeCanvas>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1240, height: 680, background: `linear-gradient(to bottom, transparent 0, ${BG} 70px)` }} />
    <Tag x={RACK[0]} y={RACK[1] + 62} text="Frankfurt" />
    <Tag x={PHONE[0] - 10} y={1254} text="Sydney" />
    <Tag x={EDGE[0]} y={1254} text="edge" icon={icon > 0.5 ? "tech/amazon-cloudfront.svg" : undefined} opacity={edge} />
  </>
);
