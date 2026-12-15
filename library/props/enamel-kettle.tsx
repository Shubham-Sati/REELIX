// prop category=kitchen h=1.75
// Round enamel kettle (spout to the right, +x), optionally on six slim insect legs. Origin = the ground under it; about 2 wide, 1.75 tall at s = 1.
import React from "react";
import * as THREE from "three";
import { Ball, Lathe, Pill, InsectLegs, Sweep, COL, M, ContactShadow, type LegSpec, type P3 } from "./_kit";
const LEGS: LegSpec[] = ([1, -1] as const).flatMap((z, k) => [[-0.3, -0.72], [0, 0.0], [0.3, 0.72]].map(([a, f], i) => ({ a: [a, 0, z * 0.3] as P3, f: [f, 0.022, z * (i === 1 ? 0.78 : 0.6)] as P3, g: ((i + k) % 2) as 0 | 1 })));
/** Spout mouth in the prop's frame (for steam). */
export const SPOUT: P3 = [1.12, 1.28, 0];
const Kettle: React.FC<{ p?: P3; rotY?: number; s?: number; c?: string; legC?: string; legs?: boolean; dy?: number; tilt?: number; lid?: number; lidTilt?: number; walk?: number; off?: (P3 | undefined)[] }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, c = COL.coral, legC = "#ee8a2c", legs = true, dy = 0, tilt = 0, lid = 0, lidTilt = 0, walk, off }) => {
  const y0 = legs ? 0.48 : 0.0;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <ContactShadow r={0.95} k={0.8} p={[0, 0.006, 0]} />
    {legs ? <InsectLegs legs={LEGS} body={([x, y, z]) => [x, y + y0 + dy + 0.06, z]} c={legC} w={0.05} walk={walk} off={off} knee={0.2} /> : null}
    <group position={[0, y0 + dy, 0]} rotation={[0, 0, tilt]}>
      <Lathe c={c} seg={64} pts={[[0, 0], [0.38, 0.0], [0.52, 0.06], [0.64, 0.25], [0.66, 0.42], [0.58, 0.62], [0.42, 0.77], [0.34, 0.81], [0, 0.81]]} />
      <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.35, 0.03, 16, 48]} /><M c="#fbf1dc" rough={0.35} /></mesh>
      <group position={[0, 0.81 + lid, 0]} rotation={[0, 0, lidTilt]}><Lathe c="#fbf1dc" seg={48} pts={[[0, 0], [0.33, 0], [0.34, 0.03], [0.26, 0.09], [0.12, 0.13], [0, 0.135]]} /><Ball r={0.06} p={[0, 0.18, 0]} c="#fbf1dc" /></group>
      {/* handle over the top */}
      <Sweep pts={[[-0.5, 0.66], [-0.54, 0.95], [-0.36, 1.2], [0, 1.29], [0.36, 1.2], [0.54, 0.95], [0.5, 0.66]].map(([x, y]) => new THREE.Vector3(x, y, 0))} r={(u) => 0.042 + 0.018 * Math.sin(u * Math.PI)} c="#fbf1dc" seg={48} />
      {([1, -1] as const).map((z) => <Pill key={z} r={0.05} len={0.04} p={[z * 0.5, 0.66, 0]} rot={[0, 0, z * 0.5]} c="#fbf1dc" />)}
      {/* spout */}
      <Sweep pts={[[0.5, 0.25], [0.72, 0.33], [0.88, 0.52], [0.96, 0.7], [1.1, 0.79]].map(([x, y]) => new THREE.Vector3(x, y, 0))} r={(u) => 0.17 - 0.095 * u} c={c} seg={30} />
      <mesh position={[1.095, 0.787, 0]} rotation={[0, 0, -1.0]}><cylinderGeometry args={[0.082, 0.078, 0.03, 32]} /><M c="#8d4a3c" /></mesh>
    </group>
  </group>;
};
export default Kettle;
