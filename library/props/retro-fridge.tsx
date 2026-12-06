// prop category=furniture h=1.65
// Small rounded 1930s "monitor-top" fridge: pale-blue body on short legs, a round ribbed compressor on top, chrome lever handle.
// Faces +z. The door hangs on the +x front edge: open 0..1 (1 = swung about 105 deg toward the camera side). The inside is a white
// cavity with a wire shelf; put things inside at local [0, 0.42..0.9, 0] (cavity floor y = 0.3). stone 0..1 turns the whole fridge
// to grey stone from the bottom up (a level line rising). Width 0.8, depth 0.7.
import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoundGeo } from "./_kit";

type P3 = [number, number, number];
const BLUE = "#a9d3e6", WHITE = "#f3f6f8", CHROME = "#d3d8dc", STONE = "#a7a39b", DARK = "#55595e";
type Part = { geo: React.ReactNode; p: P3; r?: P3; c: string; rough?: number };

export default function RetroFridge({ p = [0, 0, 0], rotY = 0, s = 1, open = 0, stone = 0 }: { p?: P3; rotY?: number; s?: number; open?: number; stone?: number }) {
  const { gl } = useThree(); gl.localClippingEnabled = true;
  const W = 0.8, H = 1.15, D = 0.7, y0 = 0.15, T = 0.06, top = y0 + H;
  const rb = (w: number, h: number, d: number, round = 0.3) => <RoundGeo args={[w, h, d]} round={round} />;
  const body: Part[] = [
    { geo: rb(W, H, T), p: [0, y0 + H / 2, -D / 2 + T / 2], c: BLUE },
    { geo: rb(T, H, D), p: [-W / 2 + T / 2, y0 + H / 2, 0], c: BLUE }, { geo: rb(T, H, D), p: [W / 2 - T / 2, y0 + H / 2, 0], c: BLUE },
    { geo: rb(W, T, D), p: [0, top - T / 2, 0], c: BLUE }, { geo: rb(W, T * 1.6, D), p: [0, y0 + T * 0.8, 0], c: BLUE },
    { geo: <planeGeometry args={[W - 2 * T, H - 2.6 * T]} />, p: [0, y0 + H / 2 + 0.02, -D / 2 + T + 0.002], c: WHITE },
    { geo: <planeGeometry args={[D - T, H - 2.6 * T]} />, p: [-W / 2 + T + 0.002, y0 + H / 2 + 0.02, T / 2], r: [0, Math.PI / 2, 0], c: WHITE },
    { geo: <planeGeometry args={[D - T, H - 2.6 * T]} />, p: [W / 2 - T - 0.002, y0 + H / 2 + 0.02, T / 2], r: [0, -Math.PI / 2, 0], c: WHITE },
    { geo: <planeGeometry args={[W - 2 * T, D - T]} />, p: [0, y0 + T * 1.6 + 0.002, T / 2], r: [-Math.PI / 2, 0, 0], c: WHITE },
    { geo: <planeGeometry args={[W - 2 * T, D - T]} />, p: [0, top - T - 0.002, T / 2], r: [Math.PI / 2, 0, 0], c: WHITE },
    // front rim around the opening
    { geo: rb(W, T * 1.2, 0.05), p: [0, top - T * 0.6, D / 2 - 0.02], c: BLUE }, { geo: rb(W, T * 1.8, 0.05), p: [0, y0 + T * 0.9, D / 2 - 0.02], c: BLUE },
    { geo: rb(T * 1.2, H, 0.05), p: [-W / 2 + T * 0.6, y0 + H / 2, D / 2 - 0.02], c: BLUE }, { geo: rb(T * 1.2, H, 0.05), p: [W / 2 - T * 0.6, y0 + H / 2, D / 2 - 0.02], c: BLUE },
    { geo: <RoundGeo args={[W - 2 * T - 0.01, 0.015, D - T - 0.04]} />, p: [0, y0 + H * 0.55, 0.0], c: "#dfe4e8" },
    ...[-1, 1].flatMap((k) => [-1, 1].map((j) => ({ geo: <cylinderGeometry args={[0.03, 0.04, y0, 32]} />, p: [k * (W / 2 - 0.08), y0 / 2, j * (D / 2 - 0.08)] as P3, c: DARK }))),
    // monitor-top compressor: a ribbed drum on a short neck
    { geo: <cylinderGeometry args={[0.16, 0.2, 0.08, 40]} />, p: [0, top + 0.04, -0.02], c: BLUE },
    { geo: <cylinderGeometry args={[0.27, 0.27, 0.26, 48]} />, p: [0, top + 0.21, -0.02], c: "#c9e3ef" },
    ...[0, 1, 2, 3].map((i) => ({ geo: <torusGeometry args={[0.275, 0.018, 16, 48]} />, p: [0, top + 0.11 + i * 0.065, -0.02] as P3, r: [Math.PI / 2, 0, 0] as P3, c: "#b7d8e6" })),
    { geo: <sphereGeometry args={[0.27, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />, p: [0, top + 0.34, -0.02], c: "#c9e3ef" },
  ];
  // door (child of the hinge group at the +x front edge)
  const door: Part[] = [
    { geo: rb(W, H, 0.08, 0.35), p: [-W / 2, 0, 0.04], c: BLUE },
    { geo: <planeGeometry args={[W - 0.14, H - 0.16]} />, p: [-W / 2, 0, -0.002], r: [0, Math.PI, 0], c: WHITE },
    { geo: <capsuleGeometry args={[0.022, 0.2, 8, 16]} />, p: [-W + 0.08, 0.05, 0.11], c: CHROME },
    { geo: <RoundGeo args={[0.05, 0.05, 0.05]} />, p: [-W + 0.08, 0.17, 0.09], c: CHROME },
  ];
  const ang = open * 1.85;
  const lvl = p[1] + (stone >= 1 ? 99 : stone * (top + 0.48)) * s;
  const below = React.useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []), above = React.useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  below.constant = lvl; above.constant = -lvl;
  const passes = stone <= 0 ? [{ col: null as string | null, planes: [] as THREE.Plane[] }] : stone >= 1 ? [{ col: STONE, planes: [] as THREE.Plane[] }]
    : [{ col: null, planes: [above] }, { col: STONE, planes: [below] }];
  const draw = (parts: Part[], tag: string) => passes.flatMap((ps, k) => parts.map((q, i) =>
    <mesh key={tag + k + "_" + i} position={q.p} rotation={q.r || [0, 0, 0]} castShadow receiveShadow>{q.geo}
      <meshStandardMaterial color={ps.col ? (q.c === WHITE ? "#b8b4ac" : ps.col) : q.c} emissive={!ps.col && q.c === WHITE ? "#f4f8fa" : "#000000"} emissiveIntensity={0.45} roughness={ps.col ? 0.9 : 0.4} clippingPlanes={ps.planes} clipShadows side={THREE.DoubleSide} /></mesh>));
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {draw(body, "b")}
    <group position={[W / 2, y0 + H / 2, D / 2]} rotation={[0, ang, 0]}>{draw(door, "d")}</group>
  </group>;
}
