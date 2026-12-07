// The dotted globe of the week 4 Shorts (src/shorts/04-response-time/Globe.tsx), made general for the long video:
// any canvas size, any number of pins and routes, and trips that fly a named route. Labels stay flat HTML, placed
// by projecting the 3D points with the same camera. The camera holds; a view change is one short eased turn.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import land from "../../lib/land.json";
import { FG, LIGHT } from "../../theme";

const FOV = 38;
const rad = Math.PI / 180;
export const sine = (t: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;

export const ll = (lat: number, lon: number, r = 1) =>
  new THREE.Vector3(r * Math.cos(lat * rad) * Math.sin(lon * rad), r * Math.sin(lat * rad), r * Math.cos(lat * rad) * Math.cos(lon * rad));

export const CITY = {
  sydney: ll(-33.87, 151.21),
  frankfurt: ll(50.11, 8.68),
  london: ll(51.51, -0.13),
};

/** Point on the route a -> b at u (0..1), lifted off the surface in the middle. */
export const arcPoint = (u: number, a: THREE.Vector3, b: THREE.Vector3, h = 0.3) => {
  const w = a.angleTo(b);
  const p = a
    .clone()
    .multiplyScalar(Math.sin((1 - u) * w))
    .add(b.clone().multiplyScalar(Math.sin(u * w)))
    .divideScalar(Math.sin(w));
  return p.multiplyScalar(1 + h * Math.sin(Math.PI * u));
};

/** A view: camera distance, the [lat, lon] that faces the camera, and where the globe sits (world units). */
export type View = { dist: number; face: [number, number]; dx?: number; dy?: number };
export const mixView = (a: View, b: View, t: number): View => ({
  dist: a.dist + (b.dist - a.dist) * t,
  face: [a.face[0] + (b.face[0] - a.face[0]) * t, a.face[1] + (b.face[1] - a.face[1]) * t],
  dx: (a.dx ?? 0) + ((b.dx ?? 0) - (a.dx ?? 0)) * t,
  dy: (a.dy ?? 0) + ((b.dy ?? 0) - (a.dy ?? 0)) * t,
});
const rotation = (v: View) => new THREE.Euler(v.face[0] * rad, -v.face[1] * rad, 0, "XYZ");

/** Screen position (px) of a point on the globe for this view and canvas size. */
export const project = (p: THREE.Vector3, v: View, w: number, h: number) => {
  const cam = new THREE.PerspectiveCamera(FOV, w / h, 0.1, 100);
  cam.position.set(-(v.dx ?? 0), -(v.dy ?? 0), v.dist);
  cam.lookAt(-(v.dx ?? 0), -(v.dy ?? 0), 0);
  cam.updateMatrixWorld();
  const q = p.clone().applyEuler(rotation(v)).project(cam);
  return { x: ((q.x + 1) / 2) * w, y: ((1 - q.y) / 2) * h };
};

const Cam: React.FC<{ v: View }> = ({ v }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(-(v.dx ?? 0), -(v.dy ?? 0), v.dist);
    camera.lookAt(-(v.dx ?? 0), -(v.dy ?? 0), 0);
    camera.updateProjectionMatrix();
  }, [camera, v.dist, v.dx, v.dy]);
  return null;
};

const Dots: React.FC = () => {
  const mesh = useMemo(() => {
    const geo = new THREE.CircleGeometry(0.0085, 8);
    const mat = new THREE.MeshBasicMaterial({ color: "#59616c", side: THREE.DoubleSide });
    const m = new THREE.InstancedMesh(geo, mat, land.length);
    const o = new THREE.Object3D();
    (land as number[][]).forEach(([lat, lon], i) => {
      const p = ll(lat, lon, 1.001);
      o.position.copy(p);
      o.lookAt(p.clone().multiplyScalar(2));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, []);
  return <primitive object={mesh} />;
};

export type RouteSpec = { a: THREE.Vector3; b: THREE.Vector3; h?: number; color?: string; opacity?: number; draw?: number; width?: number };
const Route: React.FC<{ r: RouteSpec }> = ({ r }) => {
  const geo = useMemo(() => {
    const pts = Array.from({ length: 80 }, (_, i) => arcPoint(i / 79, r.a, r.b, r.h));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, r.width ?? 0.005, 6, false);
  }, [r.a, r.b, r.h, r.width]);
  const count = Math.floor((geo.index!.count / 3) * (r.draw ?? 1)) * 3;
  useLayoutEffect(() => geo.setDrawRange(0, count), [geo, count]);
  if (count === 0) return null;
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={r.color ?? LIGHT} transparent opacity={r.opacity ?? 0.45} />
    </mesh>
  );
};

export type PinSpec = { at: THREE.Vector3; color?: string; opacity?: number; size?: number };
const Pin: React.FC<{ pin: PinSpec; pulse: number }> = ({ pin, pulse }) => {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pin.at.clone().normalize()), [pin.at]);
  const k = pin.size ?? 1;
  const s = 1 + pulse * 1.6;
  const color = pin.color ?? FG;
  const o = pin.opacity ?? 1;
  if (o <= 0) return null;
  return (
    <group position={pin.at.clone().multiplyScalar(1.003)} quaternion={q} scale={[k, k, k]}>
      <mesh>
        <circleGeometry args={[0.026, 24]} />
        <meshBasicMaterial color={color} transparent opacity={o} />
      </mesh>
      <mesh scale={[s, s, s]}>
        <ringGeometry args={[0.04, 0.05, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.8 * (1 - pulse) * o} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/** One message flying a round trip on a route: there over the first half of [start, start + dur], back over the
 * second. Sine eased, one at a time, a small glow and a short trail (week 4: bright fast packets hurt the eyes). */
export type Trip = { a: THREE.Vector3; b: THREE.Vector3; h?: number; start: number; dur: number; color: string; size?: number };
export const tripU = (t: Trip, frame: number) => {
  const p = (frame - t.start) / t.dur;
  if (p < 0 || p > 1) return null;
  return { u: p < 0.5 ? sine(p * 2) : sine(2 - p * 2), there: p < 0.5 };
};
const Packet: React.FC<{ trip: Trip; frame: number }> = ({ trip, frame }) => {
  const s = tripU(trip, frame);
  if (!s) return null;
  const size = trip.size ?? 1;
  return (
    <group>
      {Array.from({ length: 7 }, (_, k) => {
        const uu = s.there ? s.u - k * 0.01 : s.u + k * 0.01;
        if (uu < 0 || uu > 1) return null;
        return (
          <mesh key={k} position={arcPoint(uu, trip.a, trip.b, trip.h)}>
            <sphereGeometry args={[0.026 * size * (1 - k / 8), 12, 12]} />
            <meshBasicMaterial color={k === 0 ? FG : trip.color} transparent opacity={k === 0 ? 1 : 0.6 * (1 - k / 7)} />
          </mesh>
        );
      })}
      <mesh position={arcPoint(s.u, trip.a, trip.b, trip.h)}>
        <sphereGeometry args={[0.055 * size, 16, 16]} />
        <meshBasicMaterial color={trip.color} transparent opacity={0.15} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const Globe: React.FC<{ v: View; w: number; h: number; pins?: PinSpec[]; routes?: RouteSpec[]; trips?: Trip[]; style?: React.CSSProperties }> = ({ v, w, h, pins = [], routes = [], trips = [], style }) => {
  const frame = useCurrentFrame();
  const pulse = (frame % 45) / 45;
  return (
    <ThreeCanvas width={w} height={h} style={{ position: "absolute", left: 0, top: 0, ...style }} camera={{ fov: FOV, position: [0, 0, v.dist] }}>
      <Cam v={v} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[-3, 4, 5]} intensity={1.4} />
      <group rotation={rotation(v)}>
        <mesh>
          <sphereGeometry args={[1, 96, 96]} />
          <meshStandardMaterial color="#23272e" roughness={0.9} />
        </mesh>
        <mesh scale={[1.035, 1.035, 1.035]}>
          <sphereGeometry args={[1, 64, 64]} />
          <meshBasicMaterial color="#6f8fb3" transparent opacity={0.07} side={THREE.BackSide} />
        </mesh>
        <Dots />
        {routes.map((r, i) => (
          <Route key={i} r={r} />
        ))}
        {pins.map((p, i) => (
          <Pin key={i} pin={p} pulse={(pulse + i * 0.5) % 1} />
        ))}
        {trips.map((t, i) => (
          <Packet key={i} trip={t} frame={frame} />
        ))}
      </group>
    </ThreeCanvas>
  );
};
