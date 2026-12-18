// prop category=tool h=0.5
// Fat toy battery lying along x, metal tip toward -x. len = whole length with the tip, r = radius. Origin = its middle.
import React from "react";
import type { P3 } from "./_kit";
const Cyl: React.FC<{ x0: number; x1: number; r: number; c: string; rough?: number }> = ({ x0, x1, r, c, rough = 0.4 }) => <mesh position={[(x0 + x1) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[r, r, x1 - x0, 56]} /><meshStandardMaterial color={c} roughness={rough} /></mesh>;
const FatBattery: React.FC<{ p?: P3; r?: P3; s?: number; len?: number; rad?: number; c?: string }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, len = 0.74, rad = 0.45, c = "#58b7c9" }) => { const a = -len / 2, t = len * 0.11; return <group position={p} rotation={r} scale={s}>
  <Cyl x0={a} x1={a + t + 0.02} r={rad * 0.36} c="#c3cad0" rough={0.3} />
  <Cyl x0={a + t} x1={a + t + len * 0.14} r={rad} c="#d5dadd" rough={0.3} />
  <Cyl x0={a + t + len * 0.14} x1={len / 2 - len * 0.05} r={rad * 0.995} c={c} />
  <Cyl x0={len / 2 - len * 0.05} x1={len / 2} r={rad * 0.97} c="#c3cad0" rough={0.3} /></group>; };
export default FatBattery;
