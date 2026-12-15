// prop category=tool h=0.95
// Red push lawnmower (no person): rounded red cutting deck on four black wheels, grey engine with a dark cap, grass catcher bag at the
// back and a tall bent handle bar trailing behind. Faces +z (the front of the deck); the handle rises toward -z.
// spin = wheel turn angle (radians), so it can roll.
import React from "react";
import { Box, Ball, Pill, Lathe, Stick } from "./_kit";
type P3 = [number, number, number];
const RED = "#d8483a", DARK = "#2a2626", GREY = "#b8bcc0";
const PushLawnmower: React.FC<{ p?: P3; rotY?: number; s?: number; spin?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, spin = 0 }) => <group position={p} rotation={[0, rotY, 0]} scale={s}>
  {/* deck */}
  <Box s={[0.46, 0.13, 0.5]} p={[0, 0.15, 0.02]} c={RED} round={0.4} />
  <Box s={[0.5, 0.04, 0.54]} p={[0, 0.1, 0.02]} c={"#b9372c"} round={0.3} />
  {/* engine */}
  <Lathe c={GREY} pts={[[0.11, 0], [0.12, 0.05], [0.11, 0.12], [0.07, 0.15], [0.001, 0.155]]} p={[0, 0.21, 0.05]} />
  <Ball r={0.045} p={[0, 0.37, 0.05]} c={DARK} s={[1, 0.5, 1]} />
  <Box s={[0.05, 0.06, 0.04]} p={[0.11, 0.27, 0.12]} c={DARK} round={0.3} />
  {/* wheels */}
  {[[0.25, 0.2], [-0.25, 0.2], [0.25, -0.17], [-0.25, -0.17]].map(([x, z], i) => <group key={i} position={[x, 0.085, z]} rotation={[spin, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.085, 0.085, 0.05, 32]} /><meshStandardMaterial color={DARK} roughness={0.7} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[Math.sign(x) * 0.027, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.012, 32]} /><meshStandardMaterial color={GREY} roughness={0.4} /></mesh>
    <Box s={[0.012, 0.1, 0.02]} p={[Math.sign(x) * 0.03, 0, 0]} c={GREY} round={0.3} /></group>)}
  {/* grass catcher bag */}
  <Box s={[0.34, 0.2, 0.22]} p={[0, 0.2, -0.32]} c={"#4f5a4a"} round={0.45} />
  {/* handle: two bars up and back, joined by a grip */}
  {[0.17, -0.17].map((x) => <Stick key={x} a={[x, 0.16, -0.18]} b={[x * 0.95, 0.88, -0.66]} r={0.014} c={DARK} />)}
  <Pill r={0.022} len={0.36} p={[0, 0.89, -0.67]} rot={[0, 0, Math.PI / 2]} c={DARK} />
  <Pill r={0.01} len={0.3} p={[0, 0.82, -0.6]} rot={[0, 0, Math.PI / 2]} c={RED} />
</group>;
export default PushLawnmower;
