// prop category=kitchen h=1.15
// Big round enamel cooking pot with two side handles, open top with water near the brim. Origin = the ground under it.
import React from "react";
import * as THREE from "three";
import { COL, ContactShadow, Lathe, M, Sweep, type P3 } from "./_kit";
const Pot: React.FC<{ p?: P3; s?: number; c?: string; rim?: string; water?: string; rz?: number }> = ({ p = [0, 0, 0], s = 1, c = COL.coral, rim = "#fbf1dc", water = "#bfe3f6", rz = 0 }) => <group position={p} scale={s} rotation={[0, 0, rz]}>
  <ContactShadow r={0.95} k={0.7} p={[0, 0.006, 0]} />
  <Lathe c={c} seg={72} side={THREE.DoubleSide} pts={[[0, 0], [0.66, 0], [0.77, 0.03], [0.83, 0.12], [0.85, 0.3], [0.85, 1.1], [0.8, 1.1], [0.8, 0.3], [0, 0.2]]} />
  <mesh position={[0, 1.11, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.835, 0.045, 16, 72]} /><M c={rim} rough={0.35} /></mesh>
  <mesh position={[0, 1.0, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.81, 64]} /><M c={water} rough={0.2} /></mesh>
  {([1, -1] as const).map((z) => <Sweep key={z} pts={[[0.84, -0.2], [0.98, -0.2], [1.05, -0.1], [1.05, 0.1], [0.98, 0.2], [0.84, 0.2]].map(([x, d]) => new THREE.Vector3(z * x, 0.84, d))} r={() => 0.045} c={rim} seg={30} />)}
</group>;
export default Pot;
