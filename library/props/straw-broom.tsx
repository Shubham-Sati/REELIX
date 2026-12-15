// prop category=tool h=1.2
// Indian straw broom (jhadu-style on a stick, about 1.2 m): bamboo handle and a flared bundle of pale straw tied with a red cord.
// Handle along +y from the origin (grip) up; the straw head points down (-y) below the grip. Use in a palm with AtHand.
import React from "react";
import { Pill, Lathe, Ball } from "./_kit";
type P3 = [number, number, number];
const StrawBroom: React.FC<{ p?: P3; rot?: P3; s?: number }> = ({ p = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => <group position={p} rotation={rot} scale={s}>
  <Pill r={0.018} len={0.8} p={[0, -0.1, 0]} c="#c9a466" />
  <group position={[0, -0.5, 0]} rotation={[Math.PI, 0, 0]}>
    <Lathe c="#e2c77e" pts={[[0.03, 0], [0.05, 0.05], [0.09, 0.2], [0.15, 0.38], [0.17, 0.42], [0.001, 0.43]]} />
  </group>
  <mesh position={[0, -0.54, 0]}><torusGeometry args={[0.045, 0.012, 16, 48]} /><meshStandardMaterial color="#c0453a" roughness={0.6} /></mesh>
  <Ball r={0.022} p={[0, 0.31, 0]} c="#b08a50" />
</group>;
export default StrawBroom;
