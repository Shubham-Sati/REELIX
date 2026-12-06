// prop category=truck h=2.0
// Small 1930s flatbed truck (Model AA style): long bonnet with a tall chrome grille, round headlamps on stalks, curved black
// fenders with running boards, a boxy cab with a flat roof, a wooden flatbed with stake sides. Faces +z. Length ~4 m, width ~1.7 m.
// wheel = wheel turn angle in radians (distance / 0.38 when driving).
import React from "react";
import { Box, Ball, Pill, mat } from "./_kit";

type P3 = [number, number, number];
const BODY = "#6f8a74", FENDER = "#3d3f42", TYRE = "#2b2b2e", CHROME = "#cfd3d7", GLASS = "#b9dcef", WOOD = "#b98a5a";

const Wheel: React.FC<{ p: P3; a: number }> = ({ p, a }) => <group position={p} rotation={[a, 0, 0]}>
  <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.22, 40]} />{mat(TYRE)}</mesh>
  <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.24, 32]} />{mat("#c9b48a")}</mesh>
  {[0, 1, 2, 3, 4].map((i) => <Ball key={i} r={0.025} p={[0.125, Math.cos(i * 1.2566) * 0.12, Math.sin(i * 1.2566) * 0.12]} c="#7a6a52" />)}
</group>;

export default function VintageTruck({ p = [0, 0, 0], rotY = 0, s = 1, wheel = 0 }: { p?: P3; rotY?: number; s?: number; wheel?: number }) {
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {/* chassis */}
    <Box s={[0.9, 0.16, 3.7]} p={[0, 0.5, 0]} c={FENDER} />
    {[[0.72, 1.25], [-0.72, 1.25], [0.72, -1.2], [-0.72, -1.2]].map(([x, z], i) => <Wheel key={i} p={[x, 0.38, z]} a={wheel} />)}
    {/* front fenders (curved over the wheels) and running boards */}
    {[1, -1].map((k) => <group key={"f" + k}>
      <mesh position={[k * 0.72, 0.62, 1.2]} scale={[0.17, 0.26, 0.55]} castShadow><sphereGeometry args={[1, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />{mat(FENDER)}</mesh>
      <mesh position={[k * 0.72, 0.62, -1.2]} scale={[0.17, 0.26, 0.52]} castShadow><sphereGeometry args={[1, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />{mat(FENDER)}</mesh>
      <Box s={[0.26, 0.05, 1.5]} p={[k * 0.72, 0.6, 0.0]} c={FENDER} />
    </group>)}
    {/* bonnet, grille, headlamps */}
    <Box s={[0.78, 0.55, 1.05]} p={[0, 0.98, 1.3]} c={BODY} round={0.25} />
    <Box s={[0.74, 0.7, 0.08]} p={[0, 1.0, 1.84]} c={CHROME} />
    {[-2, -1, 0, 1, 2].map((i) => <Box key={"g" + i} s={[0.05, 0.56, 0.02]} p={[i * 0.12, 1.0, 1.885]} c="#7d8288" />)}
    {[1, -1].map((k) => <group key={"h" + k}>
      <Pill r={0.025} len={0.25} p={[k * 0.48, 0.98, 1.72]} c={CHROME} />
      <Ball r={0.13} p={[k * 0.5, 1.18, 1.76]} c={CHROME} />
      <mesh position={[k * 0.5, 1.18, 1.86]}><circleGeometry args={[0.1, 48]} /><meshStandardMaterial color="#fff6d8" emissive="#fff2c8" emissiveIntensity={0.25} /></mesh>
    </group>)}
    {/* cab */}
    <Box s={[1.4, 1.0, 1.05]} p={[0, 1.35, 0.3]} c={BODY} round={0.12} />
    <Box s={[1.5, 0.08, 1.2]} p={[0, 1.89, 0.3]} c={FENDER} />
    <Box s={[1.1, 0.42, 0.03]} p={[0, 1.55, 0.83]} c={GLASS} />
    {[1, -1].map((k) => <Box key={"w" + k} s={[0.03, 0.4, 0.6]} p={[k * 0.71, 1.55, 0.35]} c={GLASS} />)}
    {/* flatbed with stake sides */}
    <Box s={[1.7, 0.12, 2.0]} p={[0, 0.82, -0.95]} c={WOOD} />
    {[1, -1].map((k) => <group key={"r" + k}>
      <Box s={[0.05, 0.08, 2.0]} p={[k * 0.83, 1.25, -0.95]} c="#9a6e44" />
      {[0, 1, 2, 3].map((i) => <Box key={i} s={[0.06, 0.45, 0.06]} p={[k * 0.83, 1.05, -1.9 + i * 0.63]} c="#9a6e44" />)}
    </group>)}
    <Box s={[1.7, 0.08, 0.05]} p={[0, 1.25, -1.93]} c="#9a6e44" />
  </group>;
}
