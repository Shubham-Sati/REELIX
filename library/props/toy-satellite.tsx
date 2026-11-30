// prop category=space h=0.36
// Toy satellite: rounded gold body, two blue solar wings (with pale grid lines) on short arms along x, a white dish and a small
// antenna underneath pointing down (-y = the side that looks at the planet). Origin = body centre. Front = +z.
import React from "react";
import { Box, Ball, Pill, P3 } from "./_kit";

const ToySatellite: React.FC<{ p?: P3; rotY?: number; s?: number; tilt?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, tilt = 0 }) => (
  <group position={p} rotation={[tilt, rotY, 0]} scale={s}>
    <mesh castShadow><cylinderGeometry args={[0.09, 0.09, 0.19, 48]} /><meshStandardMaterial color="#f2c46b" roughness={0.45} /></mesh>
    <Ball r={0.09} p={[0, 0.095, 0]} s={[1, 0.25, 1]} c="#f2c46b" /><Ball r={0.09} p={[0, -0.095, 0]} s={[1, 0.25, 1]} c="#f2c46b" />
    <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.09, 0.012, 16, 48]} /><meshStandardMaterial color="#e0a94a" roughness={0.45} /></mesh>
    {[1, -1].map((sx) => <group key={sx} position={[sx * 0.1, 0, 0]}>
      <Pill r={0.012} len={0.07} p={[sx * 0.035, 0, 0]} rot={[0, 0, Math.PI / 2]} c="#c9ced3" />
      <group position={[sx * 0.24, 0, 0]}>
        <Box s={[0.32, 0.014, 0.15]} c="#6f9be8" round={0.3} />
        {[-0.08, 0, 0.08].map((x, i) => <Box key={i} s={[0.006, 0.016, 0.15]} p={[x, 0, 0]} c="#cfe0fb" round={0.2} />)}
        <Box s={[0.32, 0.016, 0.006]} c="#cfe0fb" round={0.2} />
      </group>
    </group>)}
    {/* dish + antenna underneath */}
    <mesh position={[0, -0.12, 0]} rotation={[Math.PI, 0, 0]} castShadow><sphereGeometry args={[0.07, 32, 24, 0, Math.PI * 2, 0, 1.0]} /><meshStandardMaterial color="#f4f4f1" roughness={0.45} side={2} /></mesh>
    <Pill r={0.006} len={0.06} p={[0, -0.12, 0]} c="#c9ced3" />
    <Ball r={0.014} p={[0, -0.155, 0]} c="#ff7a5c" />
    <Pill r={0.005} len={0.09} p={[0.05, 0.13, 0.03]} rot={[0, 0, -0.3]} c="#c9ced3" />
    <Ball r={0.012} p={[0.065, 0.18, 0.03]} c="#ff7a5c" />
  </group>
);
export default ToySatellite;
