// prop category=boat h=3.2
// Dim old wooden ferry (about 7 m long, 1960s): weathered plank hull with a dark rub rail, a low wooden cabin with small dark
// windows, a short pole at the bow carrying ONE warm lantern (the only light), a thin stack. lamp 0..1 = lantern glow,
// dim 0..1 = how ghostly/grey the wood looks. Faces +z (bow toward +z).
import React from "react";
import { Box, Ball, Pill, Glow, mixHex, P3 } from "./_kit";

const OldFerry: React.FC<{ p?: P3; rotY?: number; s?: number; lamp?: number; dim?: number; roll?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, lamp = 1, dim = 0.4, roll = 0 }) => {
  const W = (c: string) => mixHex(c, "#7d8794", dim);
  const hull = W("#6f5a46"), plank = W("#5a4838"), cabin = W("#8a7660"), roof = W("#4e4540"), trim = W("#3f3631");
  return <group position={p} rotation={[0, rotY, roll]} scale={s}>
    {/* hull: rounded plank body with a pointed, rounded bow */}
    <Box s={[2.4, 1.0, 5.0]} p={[0, 0.15, -0.5]} c={hull} round={0.3} />
    <mesh position={[0, 0.15, 2.0]} scale={[1.2, 0.5, 1.7]} castShadow><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color={hull} roughness={0.8} /></mesh>
    {[-0.12, 0.2, 0.5].map((y) => <Box key={y} s={[2.44, 0.035, 5.02]} p={[0, y, -0.5]} c={plank} round={0.4} />)}
    <Box s={[2.5, 0.12, 5.1]} p={[0, 0.66, -0.5]} c={trim} round={0.4} />
    {/* deck */}
    <Box s={[2.2, 0.06, 6.0]} p={[0, 0.66, -0.1]} c={W("#7a6650")} />
    {/* low cabin aft with small dark windows */}
    <Box s={[1.7, 0.95, 2.6]} p={[0, 1.15, -1.3]} c={cabin} />
    {[1, -1].map((sd) => [-2.1, -1.5, -0.9, -0.3].map((z) => <mesh key={sd + "w" + z} position={[sd * 0.856, 1.25, z - 0.1]} rotation={[0, sd * Math.PI / 2, 0]}>
      <planeGeometry args={[0.3, 0.32]} /><meshStandardMaterial color={W("#3a3f48")} emissive="#ffb35a" emissiveIntensity={0.05 * lamp} roughness={0.4} /></mesh>))}
    {[-0.4, 0.4].map((x) => <mesh key={"f" + x} position={[x, 1.25, 0.006]}><planeGeometry args={[0.32, 0.32]} /><meshStandardMaterial color={W("#3a3f48")} roughness={0.4} /></mesh>)}
    <Box s={[1.9, 0.1, 2.8]} p={[0, 1.67, -1.3]} c={roof} />
    {/* thin stack */}
    <mesh position={[0, 2.05, -2.1]} castShadow><cylinderGeometry args={[0.13, 0.15, 0.7, 32]} /><meshStandardMaterial color={W("#3f3a37")} roughness={0.6} /></mesh>
    {/* side rails */}
    {[1, -1].map((sd) => <group key={"r" + sd}>
      <Pill r={0.02} len={3.0} p={[sd * 1.05, 0.98, 1.0]} rot={[Math.PI / 2, 0, 0]} c={trim} />
      {[0, 0.75, 1.5, 2.25].map((z) => <Pill key={z} r={0.018} len={0.3} p={[sd * 1.05, 0.83, z]} c={trim} />)}
    </group>)}
    {/* bow pole with the one lantern */}
    <Pill r={0.03} len={1.5} p={[0, 1.4, 2.6]} c={trim} />
    <Pill r={0.02} len={0.3} p={[0, 2.12, 2.72]} rot={[Math.PI / 2, 0, 0]} c={trim} />
    <group position={[0, 1.92, 2.86]}>
      <mesh position={[0, 0.12, 0]}><coneGeometry args={[0.1, 0.08, 32]} /><meshStandardMaterial color="#2f3236" /></mesh>
      <mesh><cylinderGeometry args={[0.07, 0.07, 0.18, 32]} /><meshStandardMaterial color="#ffd79a" emissive="#ffb35a" emissiveIntensity={0.15 + 0.55 * lamp} transparent opacity={0.92} /></mesh>
      <mesh position={[0, -0.1, 0]}><cylinderGeometry args={[0.085, 0.08, 0.03, 32]} /><meshStandardMaterial color="#2f3236" /></mesh>
      <Ball r={0.02} p={[0, 0.17, 0]} c="#2f3236" />
      {lamp > 0.02 ? <Glow r={0.45} c="#ffb055" k={0.5 * lamp} /> : null}
      {lamp > 0.02 ? <pointLight intensity={3.2 * lamp} distance={7} decay={1.5} color="#ffc27a" /> : null}
    </group>
  </group>;
};
export default OldFerry;
