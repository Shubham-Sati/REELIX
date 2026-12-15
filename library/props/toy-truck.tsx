// prop category=truck h=1.5
// Chunky toy box truck (~2.5 m long, 1.4 m wide, 1.5 m tall): rounded cab and box in one body colour with a darker stripe painted
// along both sides (default pale gold with a darker gold stripe), pale windows, black wheels with a light hub bar. Faces +z.
// roll = metres driven (wheels turn).
import React from "react";
import { Box, P3 } from "./_kit";

const Wheel: React.FC<{ p: P3; a: number; r: number }> = ({ p, a, r }) => <group position={p} rotation={[a, 0, 0]}>
  <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[r, r, 0.24, 32]} /><meshStandardMaterial color="#2a2a2e" roughness={0.7} /></mesh>
  {[1, -1].map((s) => <group key={s} position={[s * 0.125, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.55, r * 0.55, 0.012, 32]} /><meshStandardMaterial color="#f1ead9" /></mesh>
    <Box s={[0.02, r * 1.0, 0.07]} p={[s * 0.006, 0, 0]} c="#8b8f96" />
  </group>)}
</group>;

const ToyTruck: React.FC<{ p?: P3; rotY?: number; s?: number; roll?: number; body?: string; stripe?: string }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, roll = 0, body = "#ecd27e", stripe = "#a8792a" }) => {
  const r = 0.27, a = roll / r, W = 1.4;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {[0.85, -0.8].map((z) => [1, -1].map((x) => <Wheel key={z + "_" + x} p={[x * (W / 2 - 0.06), r, z]} a={a} r={r} />))}
    <Box s={[W - 0.1, 0.18, 2.4]} p={[0, 0.36, 0]} c="#5a5f68" round={0.3} />
    {/* cab */}
    <Box s={[W, 0.62, 0.8]} p={[0, 0.76, 0.8]} c={body} round={0.14} />
    <Box s={[W - 0.06, 0.42, 0.62]} p={[0, 1.24, 0.72]} c={body} round={0.2} />
    <Box s={[W - 0.2, 0.3, 0.04]} p={[0, 1.25, 1.03]} c="#cbd9e3" />
    {[1, -1].map((x) => <Box key={x} s={[0.04, 0.28, 0.4]} p={[x * (W / 2 - 0.02), 1.25, 0.72]} c="#cbd9e3" />)}
    {[1, -1].map((x) => <mesh key={"h" + x} position={[x * 0.45, 0.78, 1.205]}><circleGeometry args={[0.09, 48]} /><meshStandardMaterial color="#fff6d6" emissive="#ffe9a0" emissiveIntensity={0.35} /></mesh>)}
    <Box s={[W + 0.04, 0.12, 0.1]} p={[0, 0.48, 1.2]} c="#9aa0a8" round={0.3} />
    {/* box back with the side stripe */}
    <Box s={[W, 1.1, 1.55]} p={[0, 1.0, -0.4]} c={body} round={0.08} />
    {[1, -1].map((x) => <Box key={"s" + x} s={[0.03, 0.2, 1.5]} p={[x * (W / 2 + 0.005), 1.0, -0.4]} c={stripe} round={0.3} />)}
    <Box s={[0.03, 0.2, 0.7]} p={[W / 2 + 0.005, 0.85, 0.82]} c={stripe} round={0.3} />
    <Box s={[0.03, 0.2, 0.7]} p={[-W / 2 - 0.005, 0.85, 0.82]} c={stripe} round={0.3} />
  </group>;
};
export default ToyTruck;
