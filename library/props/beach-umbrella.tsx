// prop category=travel h=2.7
// Striped beach umbrella on a wooden pole. open 0..1 (0 = folded, 0.5 = stuck half open, 1 = full dome). Origin = where the pole goes into the sand.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { P3 } from "./_kit";
const PI = Math.PI;
/** panels of one colour: which = 0 or 1 */
const canopy = (k: number, which: number, N: number, L: number) => { const ns = 26, nv = 14, P: number[] = [], I: number[] = [], rib: [number, number][] = [[0, 0]]; for (let i = 1; i <= ns; i++) { const x = (i - 0.5) / ns, a = 0.13 + (1.46 - 0.85 * x - 0.13) * k, q = rib[i - 1]; rib.push([q[0] + Math.sin(a) * L / ns, q[1] - Math.cos(a) * L / ns]); }
  for (let n = which; n < N; n += 2) { const b = P.length / 3; for (let i = 0; i <= ns; i++) for (let j = 0; j <= nv; j++) { const v = j / nv, m = Math.sin(PI * v), x = i / ns, a = (n + v) / N * PI * 2, w = 1 - m * x * (0.05 + 0.2 * (1 - k)), r = rib[i][0] * w + 0.012, y = rib[i][1] + m * x * x * 0.09; P.push(Math.cos(a) * r, y, Math.sin(a) * r); } for (let i = 0; i < ns; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; I.push(a, a + 1, c, c, a + 1, c + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
const BeachUmbrella: React.FC<{ p?: P3; r?: P3; s?: number; open?: number; c?: [string, string]; h?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, open = 1, c = ["#f08d86", "#fdf6e6"], h = 2.6 }) => { const g = useMemo(() => [0, 1].map((i) => canopy(open, i, 10, 1.35)), [open]); useEffect(() => () => g.forEach((q) => q.dispose()), [g]);
  return <group position={p} rotation={r} scale={s}><mesh position={[0, h / 2 - 0.1, 0]} castShadow><cylinderGeometry args={[0.042, 0.042, h + 0.2, 32]} /><meshStandardMaterial color="#d4b27e" roughness={0.6} /></mesh>
    <mesh position={[0, h + 0.03, 0]}><sphereGeometry args={[0.075, 32, 24]} /><meshStandardMaterial color="#d4b27e" roughness={0.5} /></mesh>
    {g.map((q, i) => <mesh key={i} geometry={q} position={[0, h, 0]} castShadow receiveShadow><meshStandardMaterial color={c[i]} roughness={0.7} side={THREE.DoubleSide} /></mesh>)}</group>; };
export default BeachUmbrella;
