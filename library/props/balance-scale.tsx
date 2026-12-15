// prop category=tool h=4.9
// A giant toy balance scale (metres): round honey-wood base, a tall cream post, a long beam pivoting on a brass hub, and two wide shallow
// pans hanging level from the beam ends on three thin rods each. tilt (rad) > 0 lowers the LEFT (-x) pan. Children placed in a pan go in
// left / right (origin = the pan's top centre, so they ride up and down with it). Front = +z.
// BALANCE gives the sizes; panTop(tilt, side) is a pan's top centre in the scale's own frame (side -1 left, +1 right).
import React from "react";
import { Box, Ball, Rod, Pill, P3 } from "./_kit";

export const BALANCE = { pivotY: 4.5, half: 3.1, hang: 2.0, panR: 1.65, panH: 0.22 };
export const panTop = (tilt: number, side: 1 | -1): P3 => {
  const { pivotY, half, hang } = BALANCE;
  return [side * half * Math.cos(tilt), pivotY + side * half * Math.sin(tilt) - hang, 0];
};
const Pan: React.FC<{ at: P3; c: string; children?: React.ReactNode }> = ({ at, c, children }) => {
  const { hang, panR, panH } = BALANCE, top: P3 = [at[0], at[1] + hang, at[2]];
  return <group>
    {[0, 2.09, 4.19].map((a, i) => <Rod key={i} a={top} b={[at[0] + Math.cos(a) * panR * 0.92, at[1], at[2] + Math.sin(a) * panR * 0.92]} r={0.025} c="#b9a27a" />)}
    <Ball r={0.09} p={top} c="#d9a441" />
    <mesh position={[at[0], at[1] - panH / 2, at[2]]} castShadow receiveShadow><cylinderGeometry args={[panR, panR * 0.82, panH, 48]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>
    <mesh position={[at[0], at[1] + 0.005, at[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[panR * 0.94, 48]} /><meshStandardMaterial color="#efe3c4" roughness={0.6} /></mesh>
    <mesh position={[at[0], at[1], at[2]]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[panR, 0.05, 16, 64]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>
    <group position={at}>{children}</group>
  </group>;
};
const BalanceScale: React.FC<{ p?: P3; rotY?: number; s?: number; tilt?: number; c?: string; left?: React.ReactNode; right?: React.ReactNode }> = ({ p = [0, 0, 0], rotY = 0, s = 1, tilt = 0, c = "#e2b257", left, right }) => {
  const { pivotY, half } = BALANCE;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh position={[0, 0.12, 0]} castShadow receiveShadow><cylinderGeometry args={[1.1, 1.25, 0.24, 48]} /><meshStandardMaterial color="#c99a5e" roughness={0.6} /></mesh>
    <Pill r={0.16} len={pivotY - 0.4} p={[0, pivotY / 2 + 0.05, 0]} c="#f1e7d2" />
    <group position={[0, pivotY, 0]} rotation={[0, 0, tilt]}>
      <Box s={[half * 2 + 0.3, 0.22, 0.26]} c={c} round={0.4} />
      {[-1, 1].map((sd) => <Ball key={sd} r={0.17} p={[sd * half, 0, 0]} c="#d9a441" />)}
      {/* pointer */}
      <Pill r={0.05} len={0.9} p={[0, 0.6, 0.16]} c="#c0392b" />
    </group>
    <Ball r={0.26} p={[0, pivotY, 0.05]} c="#d9a441" />
    <Pan at={panTop(tilt, -1)} c={c}>{left}</Pan>
    <Pan at={panTop(tilt, 1)} c={c}>{right}</Pan>
  </group>;
};
export default BalanceScale;
