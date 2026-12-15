// prop category=furniture h=5.5
// Table lamp whose shade lifts off and whose bulb unscrews from a threaded metal shell; cut = sliced open from the front (blue wire to the shell, coral wire to the centre contact). Origin = centre of the base, faces +z. Use s=0.36 for a small lamp.
import React from "react";
import * as THREE from "three";
import { Metal, Wire, mixC, COL, P3 } from "./_kit";

const PI = Math.PI, PITCH = 0.21, V2 = (a: [number, number][]) => a.map(([x, y]) => new THREE.Vector2(x, y));
export const LAMP = { hold: 1.9, tip: 2.34, shell0: 2.24, shell1: 3.28, R: 0.56, pitch: PITCH };
const rad = (R: number, a: number, y: number, th: number) => R + a * Math.cos(2 * PI * y / PITCH - th);
/** Threaded metal sleeve between y0 and y1; a = thread depth, th0..th0+len = the part that is built (angle 0 = front). */
const thread = (R: number, a: number, y0: number, y1: number, th0 = 0, len = 2 * PI) => {
  const nt = 96, ny = 90, P: number[] = [], N: number[] = [], I: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nt; i++) { const y = y0 + (y1 - y0) * j / ny, th = th0 + len * i / nt, r = rad(R, a, y, th), ph = 2 * PI * y / PITCH - th;
    const ry = -a * Math.sin(ph) * 2 * PI / PITCH, rt = a * Math.sin(ph) / r, n = new THREE.Vector3(Math.sin(th) - rt * Math.cos(th), -ry, Math.cos(th) + rt * Math.sin(th)).normalize();
    P.push(r * Math.sin(th), y, r * Math.cos(th)); N.push(n.x, n.y, n.z);
    if (i < nt && j < ny) { const q = j * (nt + 1) + i, w = q + nt + 1; I.push(q, q + 1, w, q + 1, w + 1, w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
const lathe = (pts: [number, number][], th0 = 0, len = 2 * PI) => new THREE.LatheGeometry(V2(pts), 72, th0, len);
const sp = (p: [number, number][], n: number): [number, number][] => new THREE.SplineCurve(V2(p)).getPoints(n).map((v) => [v.x, v.y]);
const BODY: [number, number][] = [[0, 0], [1.2, 0], [1.28, 0.05], [1.28, 0.16], [1.2, 0.24], ...sp([[0.8, 0.28], [0.69, 0.36], [0.74, 0.6], [0.84, 0.85], [0.86, 1.05], [0.8, 1.3], [0.62, 1.55], [0.44, 1.74], [0.42, 1.86], [0.44, 1.92]], 48)];
const CUP: [number, number][] = [[0.44, 1.92], [0.66, 1.96], [0.7, 2.02], [0.7, 2.3], [0.67, 2.34], [0.585, 2.34]], CAV: [number, number][] = [[0.585, 2.34], [0.54, 2.22], [0.52, 2.08], [0, 2.08]];
const BOWL: [number, number][] = [[0.42, 0.96], [0.43, 1.06], [0.5, 1.2], [0.66, 1.42], [0.76, 1.62], [0.8, 1.84], [0.77, 2.05], [0.68, 2.25], [0.52, 2.42], [0.3, 2.54], [0.001, 2.58]];
const SHADE: [number, number][] = [[2.0, 2.45], [2.02, 2.5], [1.32, 5.2], [1.28, 5.22], [1.25, 5.2], [1.95, 2.5], [2.0, 2.45]];
const smooth = (p: [number, number][], n = 60): [number, number][] => new THREE.SplineCurve(V2(p)).getPoints(n).map((v) => [Math.max(0.001, v.x), v.y]);
const sect = (right: [number, number][]) => { const s = new THREE.Shape(V2(right)); return new THREE.ShapeGeometry(s); };
const wall = (side: 1 | -1) => { const a: [number, number][] = [], b: [number, number][] = []; for (let i = 0; i <= 80; i++) { const y = LAMP.shell0 + (LAMP.shell1 - LAMP.shell0) * i / 80, r = rad(LAMP.R, 0.03, y, side * PI / 2); a.push([side * r, y]); b.unshift([side * (r + 0.055), y]); } return sect([...a, ...b]); };
const FULL = [...BODY, ...CUP, ...CAV];
const G = { body: lathe(BODY), cup: lathe([...CUP, ...CAV]), cav: lathe(CAV, PI / 2, PI), bodyR: sect(FULL), bodyL: sect(FULL.map(([x, y]) => [-x, y] as [number, number])),
  shell: thread(LAMP.R, 0.03, LAMP.shell0, LAMP.shell1), half: thread(LAMP.R, 0.03, LAMP.shell0, LAMP.shell1, PI / 2, PI), wr: wall(1), wl: wall(-1),
  screw: thread(0.46, 0.03, 0.22, 0.98), glass: lathe(smooth(BOWL)), shade: lathe(SHADE), lip: new THREE.TorusGeometry(LAMP.R + 0.015, 0.035, 16, 72),
  ins: lathe([[0.1, 0.04], [0.2, 0.07], [0.42, 0.2], [0.44, 0.23]]) };
const FIL: P3[] = [[-0.2, 1.75, 0], [-0.13, 1.85, 0.05], [-0.07, 1.74, 0], [0, 1.86, 0.05], [0.07, 1.74, 0], [0.13, 1.85, 0.05], [0.2, 1.75, 0]];
/** A round bulb, origin = its bottom tip; lit 0..1. */
export const Bulb: React.FC<{ p?: P3; spin?: number; lit?: number }> = ({ p = [0, 0, 0], spin = 0, lit = 0 }) => <group position={p} rotation={[0, spin, 0]}>
  <mesh position={[0, 0.05, 0]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.12, 32, 24]} /><Metal c="#c9ced2" /></mesh>
  <mesh geometry={G.ins}><meshStandardMaterial color="#3a3d42" roughness={0.5} side={THREE.DoubleSide} /></mesh>
  <mesh geometry={G.screw} castShadow><Metal c="#c4ccd2" rough={0.28} side={THREE.DoubleSide} /></mesh>
  <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.06, 0.16, 0.45, 32]} /><meshStandardMaterial color="#e9f0f2" transparent opacity={0.7} /></mesh>
  <Wire pts={[[-0.05, 1.35, 0], [-0.14, 1.6, 0], [-0.2, 1.75, 0]]} r={0.014} c="#8d9499" seg={16} /><Wire pts={[[0.05, 1.35, 0], [0.14, 1.6, 0], [0.2, 1.75, 0]]} r={0.014} c="#8d9499" seg={16} />
  <Wire pts={FIL} r={0.02} c={mixC("#b98a4a", "#ffb638", lit)} e={0.6 * lit} seg={60} />
  <mesh geometry={G.glass} renderOrder={4}><meshStandardMaterial color={mixC("#e4f0f4", "#ffe6a0", lit)} roughness={0.08} transparent opacity={0.42 + 0.4 * lit} emissive="#ffd877" emissiveIntensity={0.5 * lit} depthWrite={false} side={THREE.DoubleSide} /></mesh>
  <mesh position={[-0.36, 2.06, 0.6]} rotation={[-0.35, -0.5, 0.5]} scale={[0.5, 1, 1]} renderOrder={5}><circleGeometry args={[0.16, 48]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.75} depthWrite={false} /></mesh>
</group>;
/** on 0..1 = lit; lift = how far the shade is raised; rise = how far the bulb is unscrewed (0 = home); gleam 0..1 runs round the shell; blue / coral 0..1 = the shell / centre contact light up (cut view). */
const TableLamp: React.FC<{ p?: P3; rotY?: number; s?: number; on?: number; lift?: number; shade?: boolean; rise?: number; gleam?: number; cut?: boolean; blue?: number; coral?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, on = 0, lift = 0, shade = true, rise = 0, gleam = 0, cut, blue = 0, coral = 0 }) => {
  const wood = "#d7a56c", cer = "#f6efe0", sc = mixC(COL.brass, COL.blueLit, blue * 0.9), sm = <Metal c={sc} rough={0.28} e={COL.blueLit} ek={0.4 * blue} side={THREE.DoubleSide} />, ga = -2.2 + 4.4 * gleam;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {cut ? <>
      {[G.bodyR, G.bodyL].map((g, i) => <mesh key={i} geometry={g} receiveShadow><meshStandardMaterial color="#e9c596" roughness={0.8} side={THREE.DoubleSide} /></mesh>)}
      <mesh geometry={G.cav} receiveShadow><meshStandardMaterial color="#e3d8c2" roughness={0.8} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={G.half} receiveShadow>{sm}</mesh>
      {[G.wr, G.wl].map((g, i) => <mesh key={"w" + i} geometry={g} position={[0, 0, 0.004]}><meshStandardMaterial color={mixC("#b98d3e", "#2f8fd6", blue)} emissive={COL.blueLit} emissiveIntensity={0.25 * blue} side={THREE.DoubleSide} /></mesh>)}
      <Wire pts={[[0.2, -0.6, 0.05], [0.2, 0.4, 0.05], [0.22, 1.4, 0.05], [0.27, 1.8, 0.05], [0.52, 2.0, 0.05], [0.615, 2.18, 0.05], [0.615, 2.44, 0.05]]} r={0.058} c={mixC(COL.blue, COL.blueLit, blue)} e={0.35 * blue} />
      <Wire pts={[[-0.2, -0.6, 0.05], [-0.2, 0.4, 0.05], [-0.2, 1.3, 0.05], [-0.1, 1.65, 0.05], [0, 1.85, 0.05], [0, 2.1, 0.05]]} r={0.058} c={mixC(COL.coral, COL.coralLit, coral)} e={0.3 * coral} />
      <mesh position={[0, 2.18, 0.02]} castShadow><cylinderGeometry args={[0.085, 0.085, 0.22, 32]} /><meshStandardMaterial color={COL.coralLit} emissive={COL.coralLit} emissiveIntensity={0.3 * coral} /></mesh>
      <mesh position={[0, 2.3, 0.02]} castShadow><cylinderGeometry args={[0.17, 0.15, 0.07, 40]} /><meshStandardMaterial color={COL.coralLit} emissive={COL.coralLit} emissiveIntensity={0.3 * coral} /></mesh>
    </> : <>
      <mesh geometry={G.body} castShadow receiveShadow><meshStandardMaterial color={wood} roughness={0.5} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={G.cup} castShadow receiveShadow><meshStandardMaterial color={cer} roughness={0.45} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={G.shell} castShadow receiveShadow>{sm}</mesh>
      <mesh geometry={G.lip} position={[0, LAMP.shell1, 0]} rotation={[PI / 2, 0, 0]} castShadow><Metal c={sc} rough={0.25} /></mesh>
      {gleam > 0 && gleam < 1 ? [0.9, 0.65, 0.42, 0.2].map((w) => <mesh key={w} position={[0, (LAMP.shell0 + LAMP.shell1) / 2 + 0.04, 0]} renderOrder={6}><cylinderGeometry args={[LAMP.R + 0.05, LAMP.R + 0.05, LAMP.shell1 - LAMP.shell0 - 0.1, 32, 1, true, ga - w / 2, w]} /><meshBasicMaterial color="#fffbe6" transparent opacity={0.3} depthWrite={false} /></mesh>) : null}
    </>}
    <Bulb p={[0, LAMP.tip + rise, 0]} spin={rise / PITCH * 2 * PI} lit={on} />
    {shade ? <mesh geometry={G.shade} position={[0, lift, 0]} castShadow={lift < 0.01} receiveShadow><meshStandardMaterial color={mixC("#e6dcc6", "#ffe9b4", on)} roughness={0.8} emissive="#ffc861" emissiveIntensity={0.5 * on} side={THREE.DoubleSide} /></mesh> : null}
  </group>; };
export default TableLamp;
