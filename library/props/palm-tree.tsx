// prop category=tree h=4.2
// Coconut palm: one smooth curved trunk (single tube, ringed colour), a crown of 8 drooping fronds (one shared leaf geometry) and coconuts.
// p = base, rotY, s = scale (s=1 about 4.2 m tall), lean = trunk bend (m of sideways offset at the top, toward +x), sway = time for a gentle wind sway.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Ball, mat } from "./_kit";
type P3 = [number, number, number];
const frondGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g;
  const NS = 16, NW = 4, pos: number[] = [], idx: number[] = [], Lf = 2.0;
  for (let i = 0; i <= NS; i++) { const s = i / NS, z = s * Lf, y = 0.55 * s - 1.25 * s * s, w = 0.32 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.08)), 0.7) + 0.02;
    for (let j = 0; j <= NW; j++) { const v = j / NW * 2 - 1; pos.push(v * w, y - Math.abs(v) * w * 0.35, z); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }; })();
const leafMats = new Map<string, THREE.MeshStandardMaterial>();
const leafMat = (c: string) => { if (!leafMats.has(c)) leafMats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide })); return leafMats.get(c)!; };
const PalmTree: React.FC<{ p?: P3; rotY?: number; s?: number; lean?: number; sway?: number; leaf?: string; trunk?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, lean = 0.6, sway = 0, leaf = "#5fa548", trunk = "#a8875e" }) => {
  const H = 3.8, topP = new THREE.Vector3(lean, H, 0);
  const trunkG = useMemo(() => { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.1, H * 0.55, 0), topP);
    const g = new THREE.TubeGeometry(cv, 24, 1, 12, false), P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= 24; i++) { const u = i / 24, c = cv.getPointAt(u), r = 0.16 - 0.07 * u + 0.012 * Math.sin(u * 60);
      for (let j = 0; j <= 12; j++) { const q = i * 13 + j; P.setXYZ(q, c.x + (P.getX(q) - c.x) * r, c.y + (P.getY(q) - c.y) * r, c.z + (P.getZ(q) - c.z) * r); } }
    g.computeVertexNormals(); return g; }, [lean]);
  const sw = Math.sin(sway * 1.3) * 0.05;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={trunkG} castShadow receiveShadow>{mat(trunk)}</mesh>
    <group position={[topP.x, topP.y, 0]} rotation={[0, 0, sw]}>
      {Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + 0.2, droop = 0.15 + (i % 2) * 0.2;
        return <group key={i} rotation={[0, a, 0]}><mesh geometry={frondGeo()} material={leafMat(i % 3 ? leaf : "#4b9a3e")} rotation={[droop, 0, 0]} castShadow /></group>; })}
      {[0, 2.1, 4.2].map((a, i) => <Ball key={i} r={0.1} p={[Math.cos(a) * 0.13, -0.12, Math.sin(a) * 0.13]} c="#7a5a32" />)}
    </group>
  </group>;
};
export default PalmTree;
